import { Link } from 'react-router-dom';
import s from './screens.module.css';
import { Card, ProgressBar, Button, Eyebrow, Badge } from '@/ui';
import { useProgress } from '@/store/progress';
import { goalStats, nextLesson, lessonStatus } from '@/store/selectors';
import { roadmap, lessonsOfStage } from '@/content';
import { IconLock } from '../icons';

function lastDays(n: number) {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(x.toISOString().slice(0, 10)); }
  return out;
}

export function HomeScreen() {
  const p = useProgress();
  const stats = goalStats(p);
  const next = nextLesson(p);
  const days = lastDays(28);
  const studied = new Set(p.studyDays);
  const streak = (() => { let c = 0; for (const d of [...days].reverse()) { if (studied.has(d)) c++; else if (c > 0 || d !== days[days.length - 1]) break; } return c; })();

  return (
    <div className={s.page}>
      <div className={s.head}>
        <div>
          <Eyebrow>Elektronik tasarım yol haritası</Eyebrow>
          <h1>Merhaba, bugün ne kuruyoruz?</h1>
          <p className={s.lead}>Ohm kanunundan Gerber dosyasına: kendi çizdiğin ilk kartı çalıştırmak için her konu, devre ve ölçümüyle.</p>
        </div>
      </div>

      <div className={s.grid2}>
        <Card eyebrow="Bugünkü öneri" title={p.last ? 'Kaldığın yerden devam et' : 'Buradan başla'}>
          {p.last ? (
            <p>{p.last.title}</p>
          ) : next ? (
            <p>{next.title}: {next.subtitle}</p>
          ) : (
            <p>Aşama 1'in bütün dersleri bitti. Pratik ve Kart 1 sırada.</p>
          )}
          <div className={s.row}>
            {p.last && <Link to={p.last.path}><Button variant="primary">Devam et</Button></Link>}
            {next && (!p.last || !p.last.path.endsWith(next.id)) && <Link to={`/ders/${next.id}`}><Button variant={p.last ? 'default' : 'primary'}>{p.last ? `Sıradaki: ${next.title}` : 'Başla'}</Button></Link>}
          </div>
        </Card>
        <Card eyebrow="Genel ilerleme" title={<span className={s.stat}>{stats.done}<span className={s.muted}> / {stats.total} hedef</span></span>}>
          <ProgressBar value={stats.done} max={stats.total} label="Yol haritası" />
          <div style={{ marginTop: 16 }}>
            <div className={s.muted} style={{ marginBottom: 6 }}>Son 4 hafta · {streak > 0 ? `${streak} gün üst üste` : 'bugün henüz çalışılmadı'}</div>
            <div className={s.days} role="img" aria-label={`Son 28 günde ${days.filter((d) => studied.has(d)).length} gün çalışıldı`}>
              {days.map((d) => <div key={d} className={`${s.day} ${studied.has(d) ? s.dayOn : ''}`} title={d} />)}
            </div>
          </div>
        </Card>
      </div>

      <section>
        <h2>Aşamalar</h2>
        <div className={s.grid3}>
          {roadmap.stages.map((st) => {
            const g = stats.byStage.find((b) => b.stageId === st.id)!;
            const ls = lessonsOfStage(st.id);
            const lessonsDone = ls.filter((l) => lessonStatus(l, p).complete).length;
            return (
              <Link key={st.id} to={st.available ? '/dersler' : '/yol-haritasi'} className={`${s.stage} ${st.available ? '' : s.stageLocked}`}>
                <Card eyebrow={`Aşama ${st.order} · ${st.period}`} title={st.title} actions={!st.available ? <Badge><span style={{ width: 12, display: 'inline-flex' }}><IconLock /></span> Yakında</Badge> : undefined}>
                  <p className={s.muted}>{st.goal}</p>
                  <ProgressBar value={g.done} max={g.total} label="Hedefler" />
                  {ls.length > 0 && <p className={s.muted} style={{ marginTop: 8, marginBottom: 0 }}>{lessonsDone} / {ls.length} ders bitti</p>}
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
