/** Çözümlü örnek: adımlar tek tek açılır; tahmin istenen adımda önce kullanıcı sonucu girer. */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button, NumberInput, RichText } from '@/ui';
import { CircuitView } from '@/lab';
import { fmtNum } from '@/i18n';
import { useProgress } from '@/store/progress';
import { checkPart } from '../check';
import { solveCircuit } from '../sim';
import { Note } from './Static';
import s from '../lesson.module.css';
import type { SectionProps } from '../types';

type Feedback = { ok: boolean; given: string } | { skipped: true };

export function WorkedExampleSection({ section, lessonId, index }: SectionProps<'worked-example'>) {
  const key = `s${index}`;
  const stored = useProgress((st) => st.lessons[lessonId]?.revealedSteps[key]);
  const setRevealed = useProgress((st) => st.setRevealedSteps);
  const initial = section.steps[0].predict ? 0 : 1;
  const revealed = Math.min(section.steps.length, stored ?? initial);
  const [feedback, setFeedback] = useState<Record<number, Feedback>>({});
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const invalidId = useId();
  const focusStep = useRef<number | null>(null);

  // Kullanıcı bir adım açtığında odağı o adıma taşı (klavye ve ekran okuyucu için).
  useEffect(() => {
    if (focusStep.current === null) return;
    listRef.current?.querySelector<HTMLElement>(`[data-step="${focusStep.current}"]`)?.focus();
    focusStep.current = null;
  }, [revealed]);

  const solved = useMemo(() => (section.circuit ? solveCircuit(section.circuit) : null), [section.circuit]);
  const next = section.steps[revealed];
  const reveal = (fb?: Feedback) => {
    if (fb) setFeedback((f) => ({ ...f, [revealed]: fb }));
    setDraft('');
    setInvalid(false);
    focusStep.current = revealed;
    setRevealed(lessonId, key, revealed + 1);
  };
  const submit = () => {
    if (!next?.predict) return;
    const v = checkPart(next.predict, draft);
    if (v === 'empty' || v === 'invalid') { setInvalid(true); return; }
    reveal({ ok: v === 'correct', given: draft.trim() });
  };

  return (
    <>
      {section.circuit && solved && (
        <div className={s.stage}>
          <CircuitView circuit={section.circuit} result={solved.result} showVoltages ariaLabel={`${section.title}: örnek devre`} height={200} />
        </div>
      )}
      <ol className={s.steps} ref={listRef}>
        {section.steps.slice(0, revealed).map((st, i) => {
          const fb = feedback[i];
          return (
            <li key={i} className={s.step} data-step={i} tabIndex={-1}>
              <span className={s.stepNo} aria-hidden>{i + 1}</span>
              <div>
                {fb && 'ok' in fb && (
                  <p className={fb.ok ? s.fbOk : s.fbBad}>
                    <strong>{fb.ok ? 'Tahminin doğru.' : 'Tahminin tutmadı.'}</strong> Senin cevabın: <span className="num">{fb.given} {st.predict?.unit}</span>
                  </p>
                )}
                <div className={s.prose}><RichText text={st.text} /></div>
              </div>
            </li>
          );
        })}
      </ol>
      {next && (
        next.predict ? (
          <div className={s.predict}>
            <div className={s.predictHead}>
              <span className={s.stepNo} aria-hidden>{revealed + 1}</span>
              <span>Adım {revealed + 1}: önce sen tahmin et{next.predict.label ? ` (${next.predict.label.toLocaleLowerCase('tr')})` : ''}.</span>
            </div>
            <div className={s.answerRow}>
              <NumberInput label={`${next.predict.label ?? 'Tahmin'} (${next.predict.unit})`} unit={next.predict.unit} value={draft}
                onChange={(v) => { setDraft(v); setInvalid(false); }} onEnter={submit} state={invalid ? 'bad' : undefined} describedBy={invalid ? invalidId : undefined} />
              <Button variant="primary" onClick={submit}>Kontrol et</Button>
              <Button variant="ghost" onClick={() => reveal({ skipped: true })}>Atla, adımı aç</Button>
            </div>
            {invalid && <p id={invalidId} className={s.fbBad} role="status">Bir sayı gir (ondalık için virgül: 2,4).</p>}
          </div>
        ) : (
          <div className={s.answerRow}>
            <Button onClick={() => reveal()}>{revealed === 0 ? 'İlk adımı aç' : 'Sonraki adım'}</Button>
            <span className={s.muted}><span className="num">{revealed} / {section.steps.length}</span> adım açık</span>
          </div>
        )
      )}
      {!next && section.takeaway && (
        <div className={s.takeaway}>
          <div className={s.takeawayTitle}>{section.takeaway.title}</div>
          <div className={s.prose}><RichText text={section.takeaway.body} /></div>
        </div>
      )}
      {!next && !section.takeaway && <p className={s.muted}>Bütün adımlar açık ({fmtNum(section.steps.length)}).</p>}
      <Note text={section.note} />
    </>
  );
}
