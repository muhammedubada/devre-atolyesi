/** Ders sonu özeti: lessonStatus'a göre; tamamlanınca completeLesson ve hedef işaretleme. */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Lesson } from '@/schema/content';
import type { LessonStatus } from '@/store/selectors';
import { useProgress } from '@/store/progress';
import { allGoals } from '@/content';
import { Badge, Button, Callout, ProgressBar } from '@/ui';
import s from './lesson.module.css';

export function LessonSummary({ lesson, status, nextLesson }: { lesson: Lesson; status: LessonStatus; nextLesson?: Lesson }) {
  const completedAt = useProgress((p) => p.lessons[lesson.id]?.completedAt);
  const completeLesson = useProgress((p) => p.completeLesson);
  const goalsState = useProgress((p) => p.goals);
  const setGoal = useProgress((p) => p.setGoal);
  const hydrated = useProgress((p) => p.hydrated);

  useEffect(() => {
    if (hydrated && status.complete && !completedAt) completeLesson(lesson.id);
  }, [hydrated, status.complete, completedAt, completeLesson, lesson.id]);

  const goals = lesson.goalIds.map((id) => ({ id, text: allGoals().find((g) => g.id === id)?.text ?? id }));
  const allMarked = goals.length > 0 && goals.every((g) => goalsState[g.id]?.done);

  const rows: { label: string; done: number; total: number; hint: string }[] = [
    { label: 'Sorular', done: status.questionsCorrect, total: status.questionsTotal, hint: 'Doğru cevaplanan sorular (çözümü açılanlar sayılmaz).' },
    { label: 'Devre görevleri', done: status.tasksDone, total: status.tasksTotal, hint: 'Laboratuvarda bütün senaryoları geçen görevler.' },
    { label: 'Masadaki deney', done: status.experimentsDone, total: status.experimentsTotal, hint: 'En az bir ölçüm kaydı olan deneyler.' },
  ].filter((r) => r.total > 0);

  return (
    <section className={s.summary} aria-labelledby="ders-sonu">
      <div className={s.secHead}><span className={s.secType}>Ders sonu</span></div>
      <h2 id="ders-sonu" tabIndex={-1} className={s.secTitle}>{status.complete ? 'Ders bitti' : 'Dersi bitirmek için'}</h2>
      <div className={s.summaryRows}>
        {rows.map((r) => (
          <div key={r.label} className={s.summaryRow}>
            <div>
              <div className={s.summaryLabel}>{r.label}</div>
              <div className={s.muted}>{r.hint}</div>
            </div>
            <div className={s.summaryMeter}>
              <ProgressBar value={r.done} max={r.total} showValue={false} hideLabel label={r.label} />
            </div>
            <div className={s.summaryValue}>
              <span className="num">{r.done}/{r.total}</span>
              {r.done === r.total ? <Badge tone="ok">✓ Tamam</Badge> : <Badge tone="warn">Eksik</Badge>}
            </div>
          </div>
        ))}
      </div>
      {status.complete ? (
        <>
          <Callout tone="ok" title="Tebrikler, bu ders tamamlandı.">
            {completedAt && <>Bitiş: <span className="num">{new Date(completedAt).toLocaleDateString('tr-TR')}</span>. </>}
            Ölçümün hesapla uyuşuyorsa hedef listesinde ilgili kutuyu işaretle.
          </Callout>
          {goals.length > 0 && (
            <div className={s.goals}>
              <ul className={s.goalList}>
                {goals.map((g) => (
                  <li key={g.id}>{goalsState[g.id]?.done ? <Badge tone="ok">✓ İşaretli</Badge> : <Badge>İşaretsiz</Badge>} {g.text}</li>
                ))}
              </ul>
              <Button variant={allMarked ? 'default' : 'primary'} disabled={allMarked} onClick={() => goals.forEach((g) => setGoal(g.id, true))}>
                {allMarked ? 'Hedef listesinde işaretli' : 'Hedef listesinde işaretle'}
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className={s.muted}>Ders; sorular, devre görevleri ve masadaki deney tamamlanınca biter. Yukarıdaki bölümlere dönüp eksikleri tamamlayabilirsin.</p>
      )}
      <div className={s.continue}>
        <Link to="/dersler" className={s.btnLink}>Ders listesi</Link>
        {nextLesson && <Link to={`/ders/${nextLesson.id}`} className={status.complete ? `${s.btnLink} ${s.btnLinkPrimary}` : s.btnLink}>Sonraki ders: {nextLesson.title}</Link>}
      </div>
    </section>
  );
}
