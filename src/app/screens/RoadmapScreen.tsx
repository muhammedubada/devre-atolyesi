import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import s from './roadmap.module.css';
import { ProgressBar, Eyebrow, Badge, Button, cx } from '@/ui';
import { useProgress } from '@/store/progress';
import { goalStats, lessonStatus } from '@/store/selectors';
import { roadmap, lessons, experiments } from '@/content';

const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Hedef → onu işleyen dersler ve deneyler */
function useGoalLinks() {
  return useMemo(() => {
    const m: Record<string, { lessons: typeof lessons; experiments: typeof experiments }> = {};
    const get = (id: string) => (m[id] ??= { lessons: [], experiments: [] });
    for (const l of lessons) for (const g of l.goalIds) get(g).lessons.push(l);
    for (const e of experiments) for (const g of e.goalIds ?? []) get(g).experiments.push(e);
    return m;
  }, []);
}

function Ring({ done, total, n }: { done: number; total: number; n: number }) {
  const pct = total ? done / total : 0;
  const full = total > 0 && done === total;
  return (
    <span className={cx(s.ring, full && s.ringFull)} style={{ ['--p' as string]: `${pct * 360}deg` }} aria-hidden="true">
      <span className={s.ringIn}>{full ? '✓' : n}</span>
    </span>
  );
}

export function RoadmapScreen() {
  const p = useProgress();
  const stats = goalStats(p);
  const links = useGoalLinks();
  const firstOpen = roadmap.stages.find((st) => {
    const g = stats.byStage.find((b) => b.stageId === st.id)!;
    return g.done < g.total;
  })?.id;
  const [open, setOpen] = useState<Record<string, boolean>>(() => (firstOpen ? { [firstOpen]: true } : {}));
  const toggle = (id: string) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <Eyebrow>Yol haritası</Eyebrow>
          <h1>7 aşama, {stats.total} hedef</h1>
          <p className={s.lead}>Bir hedefi, ölçüm ya da çalışan devre ile kanıtladığında işaretle. Her aşamaya hedef ve bitiş tarihi yazabilirsin.</p>
        </div>
        <div className={s.total}>
          <span className={s.totalNum}>{Math.round((stats.done / Math.max(1, stats.total)) * 100)}%</span>
          <ProgressBar value={stats.done} max={stats.total} label={`${stats.done}/${stats.total} hedef`} showValue={false} />
        </div>
      </header>

      <nav className={s.strip} aria-label="Aşamalar">
        {roadmap.stages.map((st) => {
          const g = stats.byStage.find((b) => b.stageId === st.id)!;
          return (
            <a key={st.id} href={`#${st.id}`} className={s.chip} onClick={(e) => { e.preventDefault(); setOpen((o) => ({ ...o, [st.id]: true })); document.getElementById(st.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
              <Ring done={g.done} total={g.total} n={st.order} />
              <span className={s.chipText}><b>{st.title}</b><small>{g.done}/{g.total}</small></span>
            </a>
          );
        })}
      </nav>

      <ol className={s.timeline}>
        {roadmap.stages.map((st) => {
          const g = stats.byStage.find((b) => b.stageId === st.id)!;
          const dates = p.stageTargets[st.id] ?? {};
          const complete = g.total > 0 && g.done === g.total;
          const overdue = !complete && !dates.finished && dates.target && dates.target < today();
          const isOpen = !!open[st.id];
          const stageLessons = lessons.filter((l) => l.stageId === st.id);
          return (
            <li key={st.id} id={st.id} className={cx(s.stage, complete && s.stageDone)}>
              <div className={s.rail}><Ring done={g.done} total={g.total} n={st.order} /></div>
              <div className={s.body}>
                <button type="button" className={s.stageHead} aria-expanded={isOpen} aria-controls={`${st.id}-panel`} onClick={() => toggle(st.id)}>
                  <span className={s.stageMeta}>Aşama {st.order} · {st.period}</span>
                  <span className={s.stageTitle}>{st.title}</span>
                  <span className={s.stageGoal}>{st.goal}</span>
                  <span className={s.stageBadges}>
                    {complete ? <Badge tone="ok">Tamamlandı</Badge> : <Badge>{g.done}/{g.total} hedef</Badge>}
                    {!st.available && <Badge>Dersler yakında</Badge>}
                    {st.available && stageLessons.length > 0 && <Badge>{stageLessons.length} ders</Badge>}
                    {overdue && <Badge tone="danger">Hedef tarih geçti ({fmtDate(dates.target!)})</Badge>}
                    {dates.finished && <Badge tone="ok">Bitti: {fmtDate(dates.finished)}</Badge>}
                  </span>
                  <span className={s.chev} aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
                <div className={s.bar}><ProgressBar value={g.done} max={g.total} label={`Aşama ${st.order} ilerlemesi`} hideLabel /></div>

                {isOpen && (
                  <div id={`${st.id}-panel`} className={s.panel}>
                    <div className={s.dates}>
                      <label>Hedef tarih <input type="date" value={dates.target ?? ''} onChange={(e) => p.setStageTarget(st.id, { target: e.target.value })} /></label>
                      <label>Bitiş tarihi <input type="date" value={dates.finished ?? ''} onChange={(e) => p.setStageTarget(st.id, { finished: e.target.value })} /></label>
                      {complete && !dates.finished && <Button size="sm" variant="primary" onClick={() => p.setStageTarget(st.id, { finished: today() })}>Bugünü bitiş tarihi yap</Button>}
                    </div>
                    {st.groups.map((grp) => {
                      const gDone = grp.goals.filter((x) => p.goals[x.id]?.done).length;
                      return (
                        <section key={grp.title} className={s.group}>
                          <h3 className={s.groupTitle}><span>{grp.title}</span><small>{gDone}/{grp.goals.length}</small></h3>
                          <ul className={s.goals}>
                            {grp.goals.map((goal) => {
                              const done = !!p.goals[goal.id]?.done;
                              const l = links[goal.id];
                              const lessonDone = l?.lessons.some((x) => lessonStatus(x, p).complete);
                              return (
                                <li key={goal.id} className={cx(s.goal, done && s.goalDone)}>
                                  <label className={s.goalLabel}>
                                    <input type="checkbox" checked={done} onChange={(e) => p.setGoal(goal.id, e.target.checked)} />
                                    <span className={s.goalText}>{goal.text}</span>
                                  </label>
                                  {(l?.lessons.length || l?.experiments.length) ? (
                                    <span className={s.goalLinks}>
                                      {l.lessons.map((x) => <Link key={x.id} to={`/ders/${x.id}`} className={s.pill}>{x.kind === 'practice' ? x.title : `Ders ${x.order}`} →</Link>)}
                                      {l.experiments.map((x) => <Link key={x.id} to={`/uygulama/${x.id}`} className={cx(s.pill, s.pillExp)}>Deney →</Link>)}
                                      {!done && lessonDone && <span className={s.hint}>Ders bitti; kanıtladıysan işaretle</span>}
                                    </span>
                                  ) : null}
                                </li>
                              );
                            })}
                          </ul>
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
