/** Sorular: sayısal (çok parçalı, isteğe bağlı ek seçenek sorusu) ve seçmeli. */
import { useId, useState } from 'react';
import { Badge, Button, Callout, NumberInput, RichText } from '@/ui';
import type { Question } from '@/schema/content';
import { useProgress, type QuestionState } from '@/store/progress';
import { checkAnswers, pickHint, pickOptionHint, REVEAL_AFTER, type PartVerdict } from '../check';
import s from '../lesson.module.css';
import type { SectionProps } from '../types';

export function QuestionsSection({ section, lessonId }: SectionProps<'questions'>) {
  return (
    <ol className={s.questions}>
      {section.questions.map((q, i) => (
        <li key={q.id} className={s.question}>
          {q.type === 'numeric' ? <NumericQ q={q} n={i + 1} lessonId={lessonId} /> : <ChoiceQ q={q} n={i + 1} lessonId={lessonId} />}
        </li>
      ))}
    </ol>
  );
}

type NumericQuestion = Extract<Question, { type: 'numeric' }>;
type ChoiceQuestion = Extract<Question, { type: 'choice' }>;

function useQuestion(lessonId: string, qid: string) {
  const st = useProgress((p) => p.lessons[lessonId]?.questions[qid]) as QuestionState | undefined;
  const record = useProgress((p) => p.recordQuestion);
  return [st, (patch: Partial<QuestionState>) => record(lessonId, qid, patch)] as const;
}

function QHead({ n, prompt, st, source }: { n: number; prompt: string; st?: QuestionState; source: string }) {
  return (
    <div className={s.qHead}>
      <span className={s.qNo}>S{n}</span>
      <div className={s.qPrompt}><RichText text={prompt} /></div>
      <div className={s.qMeta}>
        {st?.correct ? <Badge tone="ok">✓ Doğru</Badge> : st?.revealed ? <Badge tone="warn">Çözüm açıldı</Badge> : st?.attempts ? <Badge>{st.attempts} deneme</Badge> : <Badge>Cevaplanmadı</Badge>}
        <span className={s.source}>{source}</span>
      </div>
    </div>
  );
}

const FU = 'followUp:';
/** İçerikte uygun ipucu yoksa gösterilen nötr metin */
const FALLBACK_OPTION_HINT = 'Soruyu yeniden oku ve seçenekleri hesabınla karşılaştır.';

function NumericQ({ q, n, lessonId }: { q: NumericQuestion; n: number; lessonId: string }) {
  const [st, record] = useQuestion(lessonId, q.id);
  const saved = st?.lastAnswer ?? [];
  const [raws, setRaws] = useState<string[]>(() => q.answers.map((_, i) => saved[i] ?? ''));
  const [verdicts, setVerdicts] = useState<PartVerdict[] | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [generalShown, setGeneralShown] = useState(0);
  const [incomplete, setIncomplete] = useState(false);
  const savedFu = saved.find((x) => x.startsWith(FU));
  const [fuPick, setFuPick] = useState<number | null>(savedFu ? Number(savedFu.slice(FU.length)) : null);
  const [fuHint, setFuHint] = useState<string | null>(null);
  const [fuGeneralShown, setFuGeneralShown] = useState(0);
  const uid = useId();
  const partFbId = (i: number) => `${uid}-fb-${i}`;
  const hintId = `${uid}-hint`;

  const attempts = st?.attempts ?? 0;
  const wrongCount = st?.correct ? 0 : attempts;
  const savedNumeric = saved.filter((x) => !x.startsWith(FU));
  const pristine = raws.every((r, i) => r === (savedNumeric[i] ?? ''));
  // Sayısal parça çözüldü mü: bu oturumda kontrol edildiyse onun sonucu, değilse kayıtlı son cevap.
  const numericSolved = verdicts
    ? verdicts.every((v) => v === 'correct')
    : pristine && savedNumeric.length > 0 && checkAnswers(q.answers, savedNumeric).allCorrect;
  const fuCorrect = !q.followUp || fuPick === q.followUp.correct;
  const solved = !!st?.correct;

  const check = () => {
    const r = checkAnswers(q.answers, raws);
    if (!r.complete) { setIncomplete(true); setVerdicts(r.verdicts); return; }
    setIncomplete(false);
    setVerdicts(r.verdicts);
    if (r.allCorrect) {
      setHint(null);
      const done = !q.followUp || fuPick === q.followUp.correct;
      record({ attempts: attempts + 1, correct: done || !!st?.correct, lastAnswer: [...raws, ...(fuPick !== null ? [FU + fuPick] : [])] });
    } else {
      const h = pickHint(q.hints, r.wrongValues, generalShown);
      if (h?.kind === 'general') setGeneralShown((g) => g + 1);
      setHint(h?.text ?? 'Adımlarını yeniden kontrol et: verilenler, formül, birim.');
      record({ attempts: attempts + 1, lastAnswer: raws });
    }
  };
  const pickFollowUp = (i: number) => {
    if (!q.followUp) return;
    setFuPick(i);
    const ok = i === q.followUp.correct;
    if (ok) setFuHint(null);
    else {
      const h = pickOptionHint(q.followUp.hints ?? [], i, fuGeneralShown);
      if (h?.kind === 'general') setFuGeneralShown((g) => g + 1);
      setFuHint(h?.text ?? FALLBACK_OPTION_HINT);
    }
    record({ attempts: ok ? attempts : attempts + 1, correct: ok || !!st?.correct, lastAnswer: [...raws, FU + i] });
  };

  return (
    <>
      <QHead n={n} prompt={q.prompt} st={st} source={q.source} />
      <div className={s.answerGrid}>
        {q.answers.map((a, i) => {
          const v = verdicts?.[i];
          return (
            <div key={i} className={s.answerPart}>
              <span className={s.partLabel}>{a.label ?? 'Cevap'}</span>
              <NumberInput label={`${a.label ?? 'Cevap'} (${a.unit})`} unit={a.unit} value={raws[i]} onEnter={check}
                state={v === 'correct' ? 'ok' : v === 'wrong' || v === 'invalid' ? 'bad' : undefined}
                describedBy={[v && v !== 'empty' ? partFbId(i) : '', hint && !numericSolved ? hintId : '', incomplete ? `${uid}-incomplete` : ''].filter(Boolean).join(' ') || undefined}
                onChange={(val) => { setRaws((rs) => rs.map((x, j) => (j === i ? val : x))); setVerdicts(null); }} />
              {v && v !== 'empty' && <span id={partFbId(i)} className={v === 'correct' ? s.fbOk : s.fbBad}>{v === 'correct' ? '✓ doğru' : v === 'invalid' ? 'sayı değil' : '✗ yanlış'}</span>}
            </div>
          );
        })}
        <Button variant="primary" onClick={check}>Kontrol et</Button>
      </div>
      <div aria-live="polite">
        {incomplete && <p id={`${uid}-incomplete`} className={s.fbBad}>Her kutuya bir sayı gir (ondalık için virgül: 2,4).</p>}
        {hint && !numericSolved && <div id={hintId}><Callout tone="warn" title="İpucu">{hint}</Callout></div>}
        {numericSolved && q.followUp && (
          <div className={s.followUp}>
            <div className={s.qPrompt}><RichText text={q.followUp.prompt} /></div>
            <Options options={q.followUp.options} picked={fuPick} correct={q.followUp.correct} onPick={pickFollowUp} name={`${q.id}-fu`} />
            {fuPick !== null && !fuCorrect && (
              <>
                <p className={s.fbBad}>Bu seçenek doğru değil. Yeniden dene.</p>
                {fuHint && <Callout tone="warn" title="İpucu">{fuHint}</Callout>}
              </>
            )}
          </div>
        )}
        {solved && fuCorrect && <Callout tone="ok" title="Doğru. Çözüm"><RichText text={q.solution} /></Callout>}
        {!solved && st?.revealed && <Callout title="Çözüm"><RichText text={q.solution} /><p className={s.muted}>Çözüm açıldığı için bu soru doğru sayılmadı. Kendi cevabını girip yeniden deneyebilirsin.</p></Callout>}
        {!solved && !st?.revealed && wrongCount >= REVEAL_AFTER && (
          <Button variant="ghost" onClick={() => record({ revealed: true })}>Çözümü göster</Button>
        )}
      </div>
    </>
  );
}

function Options({ options, picked, correct, onPick, name, locked }: { options: string[]; picked: number | null; correct: number; onPick: (i: number) => void; name: string; locked?: boolean }) {
  return (
    <div className={s.options} role="group" aria-label="Seçenekler">
      {options.map((o, i) => {
        const isPicked = picked === i;
        const verdict = isPicked ? (i === correct ? 'ok' : 'bad') : undefined;
        return (
          <button key={i} type="button" className={s.option} data-verdict={verdict} aria-pressed={isPicked} disabled={locked && !isPicked}
            onClick={() => onPick(i)} id={`${name}-${i}`}>
            <span className={s.optionKey} aria-hidden>{String.fromCharCode(65 + i)}</span>
            <span className={s.optionText}>{o}</span>
            {verdict && <span className={verdict === 'ok' ? s.fbOk : s.fbBad}>{verdict === 'ok' ? '✓ doğru' : '✗ yanlış'}</span>}
          </button>
        );
      })}
    </div>
  );
}

function ChoiceQ({ q, n, lessonId }: { q: ChoiceQuestion; n: number; lessonId: string }) {
  const [st, record] = useQuestion(lessonId, q.id);
  const last = st?.lastAnswer?.[0];
  const [picked, setPicked] = useState<number | null>(last !== undefined ? Number(last) : null);
  const [generalShown, setGeneralShown] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const attempts = st?.attempts ?? 0;
  const solved = !!st?.correct;

  const pick = (i: number) => {
    setPicked(i);
    const ok = i === q.correct;
    if (ok) { setHint(null); record({ attempts: attempts + 1, correct: true, lastAnswer: [String(i)] }); return; }
    const h = pickOptionHint(q.hints, i, generalShown);
    if (h?.kind === 'general') setGeneralShown((g) => g + 1);
    setHint(h?.text ?? FALLBACK_OPTION_HINT);
    record({ attempts: attempts + 1, lastAnswer: [String(i)] });
  };

  return (
    <>
      <QHead n={n} prompt={q.prompt} st={st} source={q.source} />
      <Options options={q.options} picked={picked} correct={q.correct} onPick={pick} name={q.id} />
      <div aria-live="polite">
        {hint && picked !== q.correct && <Callout tone="warn" title="İpucu">{hint}</Callout>}
        {solved && picked === q.correct && <Callout tone="ok" title="Doğru. Çözüm"><RichText text={q.solution} /></Callout>}
        {!solved && st?.revealed && <Callout title="Çözüm"><RichText text={q.solution} /><p className={s.muted}>Çözüm açıldığı için bu soru doğru sayılmadı.</p></Callout>}
        {!solved && !st?.revealed && attempts >= REVEAL_AFTER && <Button variant="ghost" onClick={() => record({ revealed: true })}>Çözümü göster</Button>}
      </div>
    </>
  );
}
