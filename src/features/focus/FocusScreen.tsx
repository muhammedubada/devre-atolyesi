/** Odak zamanlayıcı (/odak): ayarlanabilir çalışma ve mola süreleri; bitince isteğe bağlı günlük notu. */
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { lessons, lessonById } from '@/content';
import { Button, Callout, Eyebrow, ProgressBar } from '@/ui';
import { useProgress } from '@/store/progress';
import { nextLesson } from '@/store/selectors';
import { useFeatures } from '../store';
import { lessonLabel } from '../labels';
import { clampMinutes, finishEarly, fmtClock, idleTimer, isPaused, isRunning, journalText, pause, remainingMs, resume, spokenTime, startBreak, startWork, workedMinutes, MAX_MINUTES, MIN_MINUTES } from './timer';
import { logFinished, useNow } from './useFocus';
import p from '../page.module.css';
import s from './focus.module.css';

const PRESETS: [number, number][] = [[25, 5], [50, 10], [90, 15]];

/** Varsayılan ders: en son açılan ders sayfası, yoksa bitmemiş ilk ders */
function defaultLessonId(): string | undefined {
  const st = useProgress.getState();
  const m = st.last?.path.match(/^\/ders\/([^/?#]+)/);
  if (m && lessonById(m[1])) return m[1];
  return nextLesson(st)?.id;
}

export function FocusScreen() {
  const touch = useProgress((x) => x.touch);
  useEffect(() => touch('/odak', 'Odak zamanlayıcı'), [touch]);

  const { timer, focus, setTimer, setFocus, hydrated } = useFeatures();
  const progressHydrated = useProgress((x) => x.hydrated);
  const running = isRunning(timer);
  const paused = isPaused(timer);
  const now = useNow(running);
  const left = remainingMs(timer, now);
  const uid = useId();

  // Ders seçimi ilk kez boşsa son çalışılan derse ayarla
  useEffect(() => {
    if (hydrated && progressHydrated && focus.lessonId === undefined) setFocus({ lessonId: defaultLessonId() ?? '' });
  }, [hydrated, progressHydrated, focus.lessonId, setFocus]);

  const [workText, setWorkText] = useState(String(focus.workMin));
  const [breakText, setBreakText] = useState(String(focus.breakMin));
  useEffect(() => { setWorkText(String(focus.workMin)); setBreakText(String(focus.breakMin)); }, [focus.workMin, focus.breakMin]);
  const commit = (which: 'workMin' | 'breakMin', text: string) => {
    const n = clampMinutes(Number(text.replace(',', '.')));
    setFocus({ [which]: n });
    if (which === 'workMin') setWorkText(String(n)); else setBreakText(String(n));
  };

  const [logMsg, setLogMsg] = useState<string | null>(null);
  const lessonTitle = focus.lessonId ? lessonById(focus.lessonId)?.title : undefined;

  const begin = () => { setLogMsg(null); setTimer(startWork(focus.workMin, Date.now(), focus.lessonId || undefined)); };
  const stopEarly = () => {
    const done = finishEarly(timer, Date.now());
    setTimer(done);
    if (focus.logToJournal) {
      const text = logFinished(done);
      setLogMsg(text ? `Günlüğe eklendi: “${text}”` : 'Bir dakikadan kısa oturum günlüğe yazılmadı.');
    }
  };
  const logNow = () => {
    const text = logFinished(timer);
    setLogMsg(text ? `Günlüğe eklendi: “${text}”` : 'Bir dakikadan kısa oturum günlüğe yazılmadı.');
  };

  const phaseLabel = timer.phase === 'work' ? (paused ? 'Çalışma (duraklatıldı)' : 'Çalışma') : timer.phase === 'break' ? (paused ? 'Mola (duraklatıldı)' : 'Mola') : timer.phase === 'work-done' ? 'Oturum bitti' : 'Hazır';
  const elapsedRatio = timer.plannedMs ? 1 - left / timer.plannedMs : 0;
  const workedMin = workedMinutes(timer.workedMs ?? 0);
  const editable = timer.phase === 'idle' || timer.phase === 'work-done';

  return (
    <div className={p.page}>
      <header className={p.head}>
        <div>
          <Eyebrow>Çalışma düzeni</Eyebrow>
          <h1>Odak zamanlayıcı</h1>
          <p className={p.lead}>
            Belirlediğin süre boyunca tek bir derse odaklan, sonra kısa bir mola ver. Sayaç başka ekranlara geçince de çalışır;
            istersen oturum bitince günlüğüne “kaç dakika, hangi ders” notu düşer.
          </p>
        </div>
      </header>

      <section className={s.clockCard} aria-labelledby={`${uid}-phase`} data-phase={timer.phase}>
        <div className={s.phase} id={`${uid}-phase`}>{phaseLabel}{timer.phase === 'work' && timer.lessonId && lessonById(timer.lessonId) ? ` · ${lessonById(timer.lessonId)!.title}` : ''}</div>
        {timer.phase === 'work-done' ? (
          <div className={s.doneText}>
            <strong className="num">{workedMin}</strong> dakika çalıştın.
          </div>
        ) : (
          <div className={s.clock} role="timer" aria-label={`Kalan süre: ${spokenTime(timer.phase === 'idle' ? focus.workMin * 60_000 : left)}`}>
            {fmtClock(timer.phase === 'idle' ? focus.workMin * 60_000 : left)}
          </div>
        )}
        {(timer.phase === 'work' || timer.phase === 'break') && (
          <div className={s.bar}><ProgressBar value={Math.round(elapsedRatio * 100)} max={100} label={timer.phase === 'work' ? 'Çalışma oturumunun geçen kısmı' : 'Molanın geçen kısmı'} showValue={false} hideLabel /></div>
        )}

        <div className={s.controls}>
          {timer.phase === 'idle' && <Button variant="primary" onClick={begin}>Çalışmayı başlat ({focus.workMin} dk)</Button>}
          {(timer.phase === 'work' || timer.phase === 'break') && (
            paused
              ? <Button variant="primary" onClick={() => setTimer(resume(timer, Date.now()))}>Sürdür</Button>
              : <Button variant="primary" onClick={() => setTimer(pause(timer, Date.now()))}>Duraklat</Button>
          )}
          {timer.phase === 'work' && <Button onClick={stopEarly}>Şimdi bitir</Button>}
          {timer.phase === 'work' && <Button variant="ghost" onClick={() => setTimer(idleTimer())}>Vazgeç (kaydetme)</Button>}
          {timer.phase === 'break' && <Button onClick={() => setTimer(idleTimer())}>Molayı bitir</Button>}
          {timer.phase === 'work-done' && (
            <>
              <Button variant="primary" onClick={() => setTimer(startBreak(focus.breakMin, Date.now()))}>Mola ver ({focus.breakMin} dk)</Button>
              <Button onClick={begin}>Yeni oturum</Button>
              {!timer.logged && workedMin >= 1 && <Button onClick={logNow}>Günlüğe ekle</Button>}
              <Button variant="ghost" onClick={() => setTimer(idleTimer())}>Kapat</Button>
            </>
          )}
        </div>
        <div aria-live="polite" className={s.logMsg}>
          {logMsg ? <span>{logMsg} <Link to="/gunluk" className={p.link}>Günlüğü aç</Link></span>
            : timer.phase === 'work-done' && timer.logged ? <span>Günlüğe eklendi. <Link to="/gunluk" className={p.link}>Günlüğü aç</Link></span> : null}
        </div>
      </section>

      <section className={s.settings} aria-labelledby={`${uid}-set`}>
        <h2 id={`${uid}-set`} className={s.h2}>Ayarlar</h2>
        {!editable && <p className={p.muted}>Süreler bir sonraki oturumda geçerli olur.</p>}
        <ul className={p.chips} aria-label="Hazır süreler">
          {PRESETS.map(([w, b]) => (
            <li key={w}>
              <button type="button" className={p.chip} aria-pressed={focus.workMin === w && focus.breakMin === b} onClick={() => setFocus({ workMin: w, breakMin: b })}>
                {w} dk çalışma / {b} dk mola
              </button>
            </li>
          ))}
        </ul>
        <div className={s.fields}>
          <label className={p.label}>
            Çalışma süresi (dakika)
            <input className={s.num} type="number" inputMode="numeric" min={MIN_MINUTES} max={MAX_MINUTES} step={1} value={workText}
              onChange={(e) => setWorkText(e.target.value)} onBlur={() => commit('workMin', workText)} onKeyDown={(e) => { if (e.key === 'Enter') commit('workMin', workText); }} />
          </label>
          <label className={p.label}>
            Mola süresi (dakika)
            <input className={s.num} type="number" inputMode="numeric" min={MIN_MINUTES} max={MAX_MINUTES} step={1} value={breakText}
              onChange={(e) => setBreakText(e.target.value)} onBlur={() => commit('breakMin', breakText)} onKeyDown={(e) => { if (e.key === 'Enter') commit('breakMin', breakText); }} />
          </label>
          <label className={p.label}>
            Ne çalışıyorsun?
            <select className={p.select} value={focus.lessonId ?? ''} onChange={(e) => setFocus({ lessonId: e.target.value })}>
              <option value="">Ders belirtme</option>
              {lessons.map((l) => <option key={l.id} value={l.id}>{lessonLabel(l)}</option>)}
            </select>
          </label>
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={focus.logToJournal} onChange={(e) => setFocus({ logToJournal: e.target.checked })} />
          <span>
            Oturum bitince günlüğe not ekle
            <span className={p.muted}> — örnek: “{journalText(focus.workMin, lessonTitle)}”</span>
          </span>
        </label>
      </section>

      <Callout title="Neden kısa oturumlar?">
        Ders başına yaklaşık bir saat ayırıyorsun. 25 dakikalık iki oturum ve aradaki mola, uzun bir çözümlü örnekte ya da hesapta dikkati toplu tutar.
        Süreleri kendi temposuna göre değiştirebilirsin.
      </Callout>
    </div>
  );
}
