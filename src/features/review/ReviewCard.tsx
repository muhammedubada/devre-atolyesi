/**
 * Tekrar listesinde tek soru kartı. Ders oynatıcının bileşenlerini kullanmaz;
 * cevap kontrolü ve ipucu seçimi src/lesson/check.ts'deki saf işlevlerle yapılır.
 */
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Callout, NumberInput, RichText } from '@/ui';
import { checkAnswers, pickHint, pickOptionHint, REVEAL_AFTER, type PartVerdict, type PickedHint } from '@/lesson/check';
import { useProgress } from '@/store/progress';
import { useFeatures } from '../store';
import { REASON_LABEL, type ReviewItem } from './collect';
import { lessonShort, sectionHref } from '../labels';
import { IconArrowRight } from '../icons';
import p from '../page.module.css';
import s from './review.module.css';

const VERDICT_TEXT: Partial<Record<PartVerdict, string>> = { correct: 'doğru', wrong: 'yanlış', invalid: 'sayı değil' };

export function ReviewCard({ item, onSolved }: { item: ReviewItem; onSolved: (key: string) => void }) {
  const q = item.question;
  const uid = useId();
  const record = useProgress((x) => x.recordQuestion);
  const markReview = useFeatures((x) => x.markReview);
  const [wrong, setWrong] = useState(0);
  const [generalShown, setGeneralShown] = useState(0);
  const [hint, setHint] = useState<PickedHint | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const statusRef = useRef<HTMLDivElement>(null);

  // Sayısal soru
  const [raws, setRaws] = useState<string[]>(() => (q.type === 'numeric' ? q.answers.map(() => '') : []));
  const [verdicts, setVerdicts] = useState<PartVerdict[]>([]);
  const [numericOk, setNumericOk] = useState(false);
  // Seçmeli soru ya da ek soru
  const [pick, setPick] = useState<number | null>(null);

  /** Ana ilerleme deposuna yalnızca derste henüz doğru sayılmamış sorular için yazılır (oynatıcıyla aynı anlam) */
  const recordMain = (ok: boolean) => {
    const st = useProgress.getState().lessons[item.lesson.id]?.questions[q.id];
    if (st?.correct) return;
    record(item.lesson.id, q.id, { attempts: (st?.attempts ?? 0) + 1, ...(ok ? { correct: true } : {}) });
  };

  const fail = (h: PickedHint | null) => {
    setWrong((w) => w + 1);
    setHint(h);
    if (h?.kind === 'general') setGeneralShown((n) => n + 1);
    markReview(item.key, false);
    recordMain(false);
  };

  const succeed = () => {
    setSolved(true);
    setHint(null);
    setMessage(null);
    markReview(item.key, true);
    recordMain(true);
    onSolved(item.key);
    requestAnimationFrame(() => statusRef.current?.focus());
  };

  const checkNumeric = () => {
    if (q.type !== 'numeric') return;
    const r = checkAnswers(q.answers, raws);
    setVerdicts(r.verdicts);
    if (!r.complete) { setMessage('Bütün alanlara bir sayı gir (ondalık için virgül).'); return; }
    setMessage(null);
    if (r.allCorrect) {
      if (q.followUp) { setNumericOk(true); setHint(null); return; }
      succeed();
      return;
    }
    fail(pickHint(q.hints, r.wrongValues, generalShown));
  };

  const checkOption = () => {
    if (pick === null) { setMessage('Önce bir seçenek işaretle.'); return; }
    setMessage(null);
    if (q.type === 'choice') {
      if (pick === q.correct) succeed();
      else fail(pickOptionHint(q.hints, pick, generalShown));
    } else if (q.followUp) {
      if (pick === q.followUp.correct) succeed();
      else fail(pickOptionHint(q.followUp.hints ?? [], pick, generalShown));
    }
  };

  const options = q.type === 'choice' ? q.options : q.followUp?.options;
  const optionPrompt = q.type === 'numeric' ? q.followUp?.prompt : undefined;
  const showOptions = q.type === 'choice' || numericOk;
  const hid = `${uid}-h`;

  return (
    <article className={`${s.card} ${solved ? s.cardSolved : ''}`} aria-labelledby={hid}>
      <div className={s.meta}>
        <Badge tone={item.reason === 'unsolved' ? 'warn' : 'muted'}>{REASON_LABEL[item.reason]}</Badge>
        {item.wrongAttempts > 0 && <span className={p.muted}>Derste {item.wrongAttempts} yanlış deneme</span>}
        <span className={s.source}>{q.source}</span>
      </div>
      <h3 id={hid} className={s.where}>{lessonShort(item.lesson)} · {item.sectionTitle}</h3>
      <div className={s.prompt}><RichText text={q.prompt} /></div>

      {q.type === 'numeric' && (
        <div className={s.answers}>
          {q.answers.map((a, i) => {
            const v = verdicts[i];
            const label = a.label ?? (q.answers.length > 1 ? `Cevap ${i + 1}` : 'Cevap');
            return (
              <div key={i} className={s.answer}>
                <span className={s.answerLabel} id={`${uid}-l${i}`} aria-hidden="true">{label}</span>
                <NumberInput
                  label={`${label} (${a.unit})`}
                  unit={a.unit}
                  value={raws[i] ?? ''}
                  disabled={solved || numericOk}
                  state={v === 'correct' ? 'ok' : v === 'wrong' || v === 'invalid' ? 'bad' : undefined}
                  onChange={(val) => setRaws((r) => r.map((x, j) => (j === i ? val : x)))}
                  onEnter={checkNumeric}
                />
                {v && VERDICT_TEXT[v] && <span className={s.verdict}>{v === 'correct' ? '✓ ' : '✗ '}{VERDICT_TEXT[v]}</span>}
              </div>
            );
          })}
          {!numericOk && !solved && <Button variant="primary" onClick={checkNumeric}>Kontrol et</Button>}
        </div>
      )}

      {showOptions && options && !solved && (
        <fieldset className={s.options}>
          <legend className={s.legend}>{optionPrompt ? <RichText text={optionPrompt} /> : 'Bir seçenek işaretle'}</legend>
          {options.map((o, i) => (
            <label key={i} className={s.option}>
              <input type="radio" name={`${uid}-opt`} checked={pick === i} onChange={() => setPick(i)} />
              <span>{o}</span>
            </label>
          ))}
          <div><Button variant="primary" onClick={checkOption}>Kontrol et</Button></div>
        </fieldset>
      )}

      <div aria-live="polite" className={s.live}>
        {message && <p className={s.message}>{message}</p>}
        {hint && !solved && (
          <Callout tone="warn" title="Yanlış. İpucu:">
            <RichText text={hint.text} />
          </Callout>
        )}
        {numericOk && !solved && <p className={s.message}>Sayısal cevap doğru. Şimdi ek soruyu cevapla.</p>}
      </div>

      {solved && (
        <div ref={statusRef} tabIndex={-1} className={s.solvedBox}>
          <Callout tone="ok" title="✓ Doğru. Tekrar edildi olarak işaretlendi.">
            <RichText text={q.solution} />
          </Callout>
        </div>
      )}

      {!solved && showSolution && (
        <Callout title="Çözüm">
          <RichText text={q.solution} />
          <p className={p.muted}>Çözüme baktığın için soru listede kalıyor; kendi cevabınla doğru çözünce tekrar edildi sayılır.</p>
        </Callout>
      )}

      <div className={s.actions}>
        {!solved && !showSolution && wrong >= REVEAL_AFTER && <Button size="sm" variant="ghost" onClick={() => setShowSolution(true)}>Çözümü göster</Button>}
        <Link className={p.link} to={sectionHref(item.lesson.id, item.sectionIndex)}>Derste aç <IconArrowRight /></Link>
      </div>
    </article>
  );
}
