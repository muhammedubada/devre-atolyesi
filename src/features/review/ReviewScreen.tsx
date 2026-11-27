/** Tekrar listesi (/tekrar): yanlış cevaplanan, ipucuyla ya da çözüme bakarak geçilen sorular. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { lessons } from '@/content';
import { Button, Eyebrow, RichText } from '@/ui';
import { useProgress } from '@/store/progress';
import { useFeatures } from '../store';
import { collectReview, splitReview, countByReason, REASON_LABEL, type ReviewReason } from './collect';
import { ReviewCard } from './ReviewCard';
import { lessonLabel, lessonShort } from '../labels';
import p from '../page.module.css';
import s from './review.module.css';

const REASONS: ReviewReason[] = ['unsolved', 'revealed', 'struggled'];
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

export function ReviewScreen() {
  const touch = useProgress((x) => x.touch);
  useEffect(() => touch('/tekrar', 'Tekrar listesi'), [touch]);

  const progressLessons = useProgress((x) => x.lessons);
  const hydrated = useProgress((x) => x.hydrated);
  const marks = useFeatures((x) => x.review);
  const unmark = useFeatures((x) => x.unmarkReview);

  const items = useMemo(() => collectReview(lessons, progressLessons, marks), [progressLessons, marks]);
  /** Bu ziyarette çözülenler kart olarak yerinde kalır (okurken kaybolmasın) */
  const [solvedNow, setSolvedNow] = useState<Set<string>>(() => new Set());
  const [reason, setReason] = useState<ReviewReason | null>(null);
  const [lessonId, setLessonId] = useState<string>('');

  /** İlk görülen sıra korunur: çözülen soru, nedeni değişse de listede yer değiştirmez */
  const order = useRef(new Map<string, number>());
  const { due, done } = useMemo(() => {
    const sp = splitReview(items);
    for (const i of items) if (!order.current.has(i.key)) order.current.set(i.key, order.current.size);
    const pos = (k: string) => order.current.get(k) ?? 0;
    const dueList = items.filter((i) => !i.reviewedAt || solvedNow.has(i.key)).sort((a, b) => pos(a.key) - pos(b.key));
    return { due: dueList, done: sp.done.filter((i) => !solvedNow.has(i.key)) };
  }, [items, solvedNow]);

  const counts = countByReason(due.filter((i) => !solvedNow.has(i.key)));
  const lessonsInList = lessons.filter((l) => due.some((i) => i.lesson.id === l.id));
  const shown = due.filter((i) => (!reason || i.reason === reason) && (!lessonId || i.lesson.id === lessonId));
  const remaining = due.length - solvedNow.size;

  return (
    <div className={p.page}>
      <header className={p.head}>
        <div>
          <Eyebrow>Tekrar</Eyebrow>
          <h1>Tekrar listesi</h1>
          <p className={p.lead}>
            Derslerde yanlış cevapladığın, ipucuyla çözdüğün ya da çözümüne baktığın sorular. Önce henüz çözülmemişler gelir.
            Bir soruyu burada kendi cevabınla doğru çözünce “tekrar edildi” bölümüne geçer.
          </p>
        </div>
      </header>

      {!hydrated ? (
        <p className={p.muted}>Kayıtlar yükleniyor…</p>
      ) : items.length === 0 ? (
        <div className={p.empty}>
          <p><strong>Tekrar edilecek soru yok.</strong></p>
          <p>Derslerde bir soruyu yanlış cevapladığında ya da ipucu gördüğünde burada listelenir.</p>
          <p><Link to="/dersler" className={p.link}>Derslere git</Link></p>
        </div>
      ) : (
        <>
          <div className={s.summary} role="status">
            {remaining > 0 ? (
              <span><strong className="num">{remaining}</strong> soru tekrar bekliyor{solvedNow.size > 0 && <> · bu oturumda <span className="num">{solvedNow.size}</span> soru tekrar edildi</>}</span>
            ) : (
              <span>Bekleyen soru kalmadı{solvedNow.size > 0 && <> · bu oturumda <span className="num">{solvedNow.size}</span> soru tekrar edildi</>}.</span>
            )}
          </div>

          {due.length > 0 && (
            <div className={p.toolbar}>
              <ul className={p.chips} aria-label="Nedene göre süz">
                <li><button type="button" className={p.chip} aria-pressed={reason === null} onClick={() => setReason(null)}>Hepsi <span className={p.count}>{due.length}</span></button></li>
                {REASONS.filter((r) => counts[r] > 0 || reason === r).map((r) => (
                  <li key={r}><button type="button" className={p.chip} aria-pressed={reason === r} onClick={() => setReason(reason === r ? null : r)}>{REASON_LABEL[r]} <span className={p.count}>{counts[r]}</span></button></li>
                ))}
              </ul>
              {lessonsInList.length > 1 && (
                <label className={p.label}>
                  <span className="visually-hidden">Derse göre süz</span>
                  <select className={p.select} value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
                    <option value="">Bütün dersler</option>
                    {lessonsInList.map((l) => <option key={l.id} value={l.id}>{lessonLabel(l)}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}

          {shown.length > 0 ? (
            <div className={s.list}>
              {shown.map((i) => <ReviewCard key={i.key} item={i} onSolved={(k) => setSolvedNow((x) => new Set(x).add(k))} />)}
            </div>
          ) : due.length > 0 ? (
            <div className={p.empty}><p>Bu süzgece uyan soru yok.</p><p><Button size="sm" onClick={() => { setReason(null); setLessonId(''); }}>Süzgeci temizle</Button></p></div>
          ) : null}

          {done.length > 0 && (
            <details className={s.done}>
              <summary>Tekrar ettiklerin <span className={p.count}>{done.length}</span></summary>
              <ul className={s.doneList}>
                {done.map((i) => (
                  <li key={i.key} className={s.doneItem}>
                    <div className={s.doneText}>
                      <span className={p.muted}>{lessonShort(i.lesson)} · {i.question.source} · {i.reviewedAt ? `${fmtDate(i.reviewedAt)} tekrar edildi` : ''}</span>
                      <div className={s.donePrompt}><RichText text={i.question.prompt.split('\n')[0]} /></div>
                    </div>
                    <Button size="sm" onClick={() => unmark(i.key)} aria-label={`Yeniden tekrar listesine al: ${i.question.source}`}>Yeniden listeye al</Button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
