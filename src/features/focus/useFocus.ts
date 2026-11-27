/** Odak zamanlayıcının React tarafı: sayaç, günlüğe yazma ve duyurular */
import { useEffect, useState } from 'react';
import { lessonById } from '@/content';
import { useProgress } from '@/store/progress';
import { useFeatures } from '../store';
import { isRunning, journalText, tick, workedMinutes, type TimerState } from './timer';

/** Çalışırken her saniye güncellenen "şimdi" */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/** Oturumu günlüğe yazar; 1 dakikadan kısa oturumlar yazılmaz. Yazılan metni döndürür. */
export function logSession(ms: number, lessonId?: string): string | null {
  const minutes = workedMinutes(ms);
  if (minutes < 1) return null;
  const lesson = lessonId ? lessonById(lessonId) : undefined;
  const text = journalText(minutes, lesson?.title);
  useProgress.getState().addJournal({ text, stuck: false, tags: ['odak'], link: lesson ? { type: 'lesson', id: lesson.id } : undefined });
  return text;
}

/** Bitmiş oturumu günlüğe yazar ve durumu "yazıldı" yapar */
export function logFinished(state: TimerState): string | null {
  if (state.phase !== 'work-done' || state.logged) return null;
  const text = logSession(state.workedMs ?? 0, state.lessonId);
  useFeatures.getState().setTimer({ ...state, logged: true });
  return text;
}

/**
 * Arka plan sayacı (FeatureGlobals içinde bir kez çalışır): süre dolunca evre değiştirir,
 * ayar açıksa günlüğe yazar ve ekran okuyucuya duyurur. Sekme başlığında kalan süreyi gösterir.
 */
export function useFocusTicker(): string {
  const hydrated = useFeatures((x) => x.hydrated);
  const timer = useFeatures((x) => x.timer);
  const running = hydrated && isRunning(timer);
  const now = useNow(running);
  const [announce, setAnnounce] = useState('');

  useEffect(() => {
    if (!hydrated) return;
    const st = useFeatures.getState();
    const r = tick(st.timer, Date.now());
    if (!r.event) return;
    st.setTimer(r.state);
    if (r.event.type === 'work-finished') {
      let msg = `Çalışma oturumu bitti: ${r.event.minutes} dakika.`;
      if (st.focus.logToJournal) {
        const text = logFinished(r.state);
        if (text) msg += ` Günlüğe eklendi: ${text}.`;
      }
      setAnnounce(msg);
    } else {
      setAnnounce('Mola bitti.');
    }
  }, [hydrated, now, timer]);

  return announce;
}
