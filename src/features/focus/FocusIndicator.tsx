/**
 * Küçük durum hapı: odak oturumu sürerken her ekranda kalan süreyi gösterir ve /odak'a götürür.
 * Sekme başlığına da kalan süreyi yazar. Duyurular (oturum bitti) ekran okuyucuya iletilir.
 */
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useFeatures } from '../store';
import { FEATURE_PATHS } from '../screens';
import { fmtClock, isPaused, isRunning, remainingMs } from './timer';
import { useFocusTicker, useNow } from './useFocus';
import { IconTimer } from '../icons';
import s from './focus.module.css';

export function FocusIndicator() {
  const announce = useFocusTicker();
  const timer = useFeatures((x) => x.timer);
  const running = isRunning(timer);
  const now = useNow(running);
  const { pathname } = useLocation();
  const left = remainingMs(timer, now);
  const baseTitle = useRef<string | null>(null);

  // Sekme başlığı: "▶ 12:34 · Devre Atölyesi"
  useEffect(() => {
    if (baseTitle.current === null) baseTitle.current = document.title;
    const base = baseTitle.current;
    if (timer.phase === 'work' || timer.phase === 'break') {
      document.title = `${isPaused(timer) ? '❚❚' : timer.phase === 'work' ? '●' : '☕'} ${fmtClock(left)} · ${base}`;
    } else if (timer.phase === 'work-done') {
      document.title = `✓ Oturum bitti · ${base}`;
    } else {
      document.title = base;
    }
  }, [timer, left]);
  useEffect(() => () => { if (baseTitle.current !== null) document.title = baseTitle.current; }, []);

  const show = timer.phase !== 'idle' && pathname !== FEATURE_PATHS.focus;
  const text =
    timer.phase === 'work-done' ? 'Oturum bitti'
      : `${timer.phase === 'work' ? 'Odak' : 'Mola'} ${fmtClock(left)}${isPaused(timer) ? ' (duraklatıldı)' : ''}`;

  return (
    <>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">{announce}</div>
      {show && (
        <Link to={FEATURE_PATHS.focus} className={s.pill} data-phase={timer.phase} aria-label={`Odak zamanlayıcı: ${text}. Ayrıntılar için aç.`}>
          <IconTimer />
          <span className="num">{text}</span>
        </Link>
      )}
    </>
  );
}
