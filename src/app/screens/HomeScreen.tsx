import { Link } from 'react-router-dom';
import s from './home.module.css';
import { ProgressBar, LinkButton, Eyebrow, Badge, cx } from '@/ui';
import { useProgress } from '@/store/progress';
import { goalStats, nextLesson, lessonStatus } from '@/store/selectors';
import { roadmap, lessons, lessonsOfStage, lessonById } from '@/content';
import { IconLock, IconBook, IconJournal, IconMap, IconLab, IconCheck } from '../icons';

function lastDays(n: number) {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(x.toISOString().slice(0, 10)); }
  return out;
}

const fmtDay = (iso: string) => {
  const d = new Date(iso);
  const key = d.toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (key === today) return 'Bugün';
  if (key === y.toISOString().slice(0, 10)) return 'Dün';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
};
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

/** Yuvarlak ilerleme göstergesi (yalnızca görsel; değer yanında metinle yazılır) */
function Ring({ pct }: { pct: number }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg className={s.ring} viewBox="0 0 120 120" aria-hidden="true">
      <circle className={s.ringTrack} cx="60" cy="60" r={r} />
      {Array.from({ length: 40 }, (_, i) => (
        <line key={i} className={s.ringTick} x1="60" y1="2" x2="60" y2={i % 5 === 0 ? 7 : 5} transform={`rotate(${i * 9} 60 60)`} />
      ))}
      <circle className={s.ringValue} cx="60" cy="60" r={r} strokeDasharray={`${(c * pct) / 100} ${c}`} transform="rotate(-90 60 60)" />
    </svg>
  );
}

/** Karşılama alanındaki osiloskop çizimi (süs) */
function Scope() {
  const sine = Array.from({ length: 61 }, (_, i) => { const x = 10 + i * 5; const y = 70 - 34 * Math.sin((i / 60) * Math.PI * 4); return `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`; }).join(' ');
  const rc = Array.from({ length: 61 }, (_, i) => { const x = 10 + i * 5; const t = (i % 30) / 30; const up = i < 30; const v = up ? 1 - Math.exp(-t * 5) : Math.exp(-t * 5); return `${i ? 'L' : 'M'}${x} ${(170 - 56 * v).toFixed(1)}`; }).join(' ');
  return (
    <svg className={s.scope} viewBox="0 0 320 200" aria-hidden="true">
      <rect className={s.scopeScreen} x="0.5" y="0.5" width="319" height="199" rx="14" />
      {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} className={i === 4 ? s.scopeAxis : s.scopeGrid} x1={10 + i * 37.5} y1="10" x2={10 + i * 37.5} y2="190" />)}
      {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} className={i === 3 ? s.scopeAxis : s.scopeGrid} x1="10" y1={10 + i * 30} x2="310" y2={10 + i * 30} />)}
      <path className={cx(s.trace, s.traceVolt)} d={sine} pathLength={1} />
      <path className={cx(s.trace, s.traceAmp)} d={rc} pathLength={1} />
      <text className={s.scopeLabel} x="18" y="26">CH1</text>
      <text className={cx(s.scopeLabel, s.scopeLabelAmp)} x="18" y="184">CH2</text>
    </svg>
  );
}

export function HomeScreen() {
  const p = useProgress();
  const stats = goalStats(p);
  const next = nextLesson(p);
  const days = lastDays(28);
  const studied = new Set(p.studyDays);
  const streak = (() => { let c = 0; for (const d of [...days].reverse()) { if (studied.has(d)) c++; else if (c > 0 || d !== days[days.length - 1]) break; } return c; })();
  const studiedCount = days.filter((d) => studied.has(d)).length;
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const lessonsDone = lessons.filter((l) => lessonStatus(l, p).complete).length;

  const lastLessonId = p.last?.path.startsWith('/ders/') ? p.last.path.slice('/ders/'.length) : undefined;
  const lastLesson = lastLessonId ? lessonById(lastLessonId) : undefined;
  const lastStatus = lastLesson ? lessonStatus(lastLesson, p) : undefined;
  const nextStatus = next ? lessonStatus(next, p) : undefined;

  const currentStage = roadmap.stages.find((st) => st.available && lessonsOfStage(st.id).some((l) => !lessonStatus(l, p).complete))?.id;
  const notes = [...p.journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const today = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className={s.page}>
      {/* Karşılama */}
      <header className={s.hero}>
        <div className={s.heroText}>
          <Eyebrow>Elektronik tasarım yol haritası</Eyebrow>
          <h1 className={s.heroTitle}>Merhaba, bugün ne kuruyoruz?</h1>
          <p className={s.lead}>Ohm kanunundan Gerber dosyasına: kendi çizdiğin ilk kartı çalıştırmak için her konu, devre ve ölçümüyle.</p>
          <ul className={s.heroStats}>
            <li><span className={s.heroStatNum}>{stats.done}<small>/{stats.total}</small></span><span className={s.heroStatLbl}>hedef</span></li>
            <li><span className={s.heroStatNum}>{lessonsDone}<small>/{lessons.length}</small></span><span className={s.heroStatLbl}>ders bitti</span></li>
            <li><span className={s.heroStatNum}>{studiedCount}</span><span className={s.heroStatLbl}>gün · son 4 hafta</span></li>
          </ul>
        </div>
        <div className={s.heroArt}>
          <div className={s.date}>{today}</div>
          <Scope />
        </div>
      </header>

      <div className={s.dash}>
        {/* Kaldığın yerden devam */}
        <section className={s.resume} aria-labelledby="home-resume">
          <div className={s.resumeHead}>
            <Eyebrow>Bugünkü öneri</Eyebrow>
            <h2 id="home-resume" className={s.cardTitle}>{p.last ? 'Kaldığın yerden devam et' : 'Buradan başla'}</h2>
          </div>
          <div className={s.resumeBody}>
            <span className={s.resumeIcon} aria-hidden="true">{p.last && !lastLesson ? <IconLab /> : <IconBook />}</span>
            <div className={s.resumeInfo}>
              {p.last ? (
                <>
                  <p className={s.resumeTitle}>{p.last.title}</p>
                  {lastLesson && <p className={s.resumeSub}>{lastLesson.subtitle} · {lastLesson.duration}</p>}
                </>
              ) : next ? (
                <>
                  <p className={s.resumeTitle}>{next.title}: {next.subtitle}</p>
                  <p className={s.resumeSub}>{next.duration}</p>
                </>
              ) : (
                <p className={s.resumeTitle}>Aşama 1'in bütün dersleri bitti. Pratik ve Kart 1 sırada.</p>
              )}
              {(lastStatus ?? nextStatus) && (
                <div className={s.resumeBar}>
                  <ProgressBar value={Math.round(((lastStatus ?? nextStatus)!.ratio) * 100)} max={100} label="Ders ilerlemesi" hideLabel />
                  <span className="num">%{Math.round(((lastStatus ?? nextStatus)!.ratio) * 100)}</span>
                </div>
              )}
            </div>
          </div>
          {(lastLesson ?? next) && (
            <p className={s.goal}><span className={s.goalTag}>Hedef</span> {(lastLesson ?? next)!.goal}</p>
          )}
          <div className={s.row}>
            {p.last && <LinkButton to={p.last.path} variant="primary">Devam et</LinkButton>}
            {next && (!p.last || !p.last.path.endsWith(next.id)) && <LinkButton to={`/ders/${next.id}`} variant={p.last ? 'default' : 'primary'}>{p.last ? `Sıradaki: ${next.title}` : 'Başla'}</LinkButton>}
          </div>
        </section>

        {/* Genel ilerleme */}
        <section className={s.overall} aria-labelledby="home-progress">
          <Eyebrow>Genel ilerleme</Eyebrow>
          <div className={s.overallTop}>
            <div className={s.ringWrap}>
              <Ring pct={pct} />
              <span className={s.ringPct}><span className="num">%{pct}</span></span>
            </div>
            <div className={s.overallText}>
              <h2 id="home-progress" className={s.stat}>{stats.done}<span className={s.muted}> / {stats.total} hedef</span></h2>
              <p className={s.muted}>Yol haritasında işaretlediğin hedefler. Bir hedefi ölçüm ya da çalışan devreyle kanıtladığında işaretle.</p>
            </div>
          </div>
          <div className={s.activity}>
            <div className={s.activityHead}>
              <span>Son 4 hafta</span>
              <span>{streak > 0 ? `${streak} gün üst üste` : 'bugün henüz çalışılmadı'}</span>
            </div>
            <div className={s.days} role="img" aria-label={`Son 28 günde ${studiedCount} gün çalışıldı`}>
              {days.map((d, i) => <div key={d} className={cx(s.day, studied.has(d) && s.dayOn, i === days.length - 1 && s.dayToday)} title={d} />)}
            </div>
          </div>
        </section>
      </div>

      {/* Aşamalar */}
      <section className={s.section} aria-labelledby="home-stages">
        <div className={s.sectionHead}>
          <h2 id="home-stages">Aşamalar</h2>
          <Link to="/yol-haritasi" className={s.more}><IconMap /> Yol haritasını aç</Link>
        </div>
        <div className={s.stages}>
          {roadmap.stages.map((st) => {
            const g = stats.byStage.find((b) => b.stageId === st.id)!;
            const ls = lessonsOfStage(st.id);
            const lDone = ls.filter((l) => lessonStatus(l, p).complete).length;
            const complete = g.total > 0 && g.done === g.total;
            const isCurrent = st.id === currentStage;
            const sp = g.total ? (g.done / g.total) * 360 : 0;
            return (
              <Link key={st.id} to={st.available ? '/dersler' : '/yol-haritasi'} className={cx(s.stage, !st.available && s.stageLocked, isCurrent && s.stageCurrent)}>
                <div className={s.stageTop}>
                  <span className={cx(s.stageNo, complete && s.stageNoDone)} style={{ ['--p' as string]: `${sp}deg` }} aria-hidden="true">
                    <span>{complete ? <IconCheck /> : st.order}</span>
                  </span>
                  {isCurrent ? <span className={s.here}>Şu an buradasın</span>
                    : !st.available ? <Badge><span className={s.lockIcon}><IconLock /></span> Yakında</Badge>
                    : complete ? <Badge tone="ok">Tamamlandı</Badge> : null}
                </div>
                <div className={s.stageMeta}>Aşama {st.order} · {st.period}</div>
                <h3 className={s.stageTitle}>{st.title}</h3>
                <p className={s.stageGoal}>{st.goal}</p>
                <div className={s.stageFoot}>
                  <ProgressBar value={g.done} max={g.total} label="Hedefler" />
                  {ls.length > 0 && <p className={s.stageLessons}>{lDone} / {ls.length} ders bitti</p>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Son günlük notları */}
      <section className={s.section} aria-labelledby="home-notes">
        <div className={s.sectionHead}>
          <h2 id="home-notes">Son günlük notları</h2>
          <Link to="/gunluk" className={s.more}><IconJournal /> Günlüğe git</Link>
        </div>
        {notes.length === 0 ? (
          <div className={s.empty}>
            <span className={s.emptyIcon} aria-hidden="true"><IconJournal /></span>
            <p>Henüz not yok. Ölçtüğün bir değeri ya da takıldığın bir yeri günlüğe yaz; burada son üç notun görünür.</p>
          </div>
        ) : (
          <ol className={s.notes}>
            {notes.map((n) => (
              <li key={n.id} className={cx(s.note, n.stuck && s.noteStuck)}>
                <div className={s.noteMeta}>
                  <span className="num">{fmtDay(n.date)} · {fmtTime(n.date)}</span>
                  {n.stuck && <Badge tone="warn">Takıldım</Badge>}
                </div>
                <p className={s.noteText}>{n.text}</p>
                {n.tags.length > 0 && <div className={s.tags}>{n.tags.map((tg) => <span key={tg} className={s.tag}>#{tg}</span>)}</div>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
