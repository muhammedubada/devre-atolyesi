import s from './screens.module.css';
import { Card, ProgressBar, Eyebrow, Badge } from '@/ui';
import { useProgress } from '@/store/progress';
import { goalStats } from '@/store/selectors';
import { roadmap } from '@/content';

export function RoadmapScreen() {
  const p = useProgress();
  const stats = goalStats(p);
  return (
    <div className={s.page}>
      <div className={s.head}>
        <div>
          <Eyebrow>Yol haritası</Eyebrow>
          <h1>7 aşama, {stats.total} hedef</h1>
          <p className={s.lead}>Bir hedefi, ölçüm ya da çalışan devre ile kanıtladığında işaretle. Her aşamaya hedef ve bitiş tarihi yazabilirsin.</p>
        </div>
        <div style={{ minWidth: 240 }}><ProgressBar value={stats.done} max={stats.total} label="Toplam" /></div>
      </div>
      {roadmap.stages.map((st) => {
        const g = stats.byStage.find((b) => b.stageId === st.id)!;
        const dates = p.stageTargets[st.id] ?? {};
        return (
          <Card key={st.id} eyebrow={`Aşama ${st.order} · ${st.period}`} title={st.title} actions={st.available ? <Badge tone={g.done === g.total ? 'ok' : 'muted'}>{g.done}/{g.total}</Badge> : <Badge>Dersler yakında</Badge>}>
            <p className={s.muted}>Hedef: {st.goal}</p>
            <div className={s.row} style={{ marginBottom: 12 }}>
              <label className={s.muted}>Hedef tarih <input type="date" value={dates.target ?? ''} onChange={(e) => p.setStageTarget(st.id, { target: e.target.value })} /></label>
              <label className={s.muted}>Bitiş tarihi <input type="date" value={dates.finished ?? ''} onChange={(e) => p.setStageTarget(st.id, { finished: e.target.value })} /></label>
            </div>
            {st.groups.map((grp) => (
              <div key={grp.title} style={{ marginBottom: 12 }}>
                <h4 style={{ marginBottom: 4 }}>{grp.title}</h4>
                {grp.goals.map((goal) => {
                  const done = !!p.goals[goal.id]?.done;
                  return (
                    <label key={goal.id} className={s.goal}>
                      <input type="checkbox" checked={done} onChange={(e) => p.setGoal(goal.id, e.target.checked)} />
                      <span className={done ? s.goalDone : ''}>{goal.text}</span>
                    </label>
                  );
                })}
              </div>
            ))}
          </Card>
        );
      })}
    </div>
  );
}
