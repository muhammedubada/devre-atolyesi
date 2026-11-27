/**
 * Özelliklerin kendi küçük kalıcı deposu (IndexedDB, 'features' anahtarı).
 * Ana ilerleme deposuna (src/store/progress.ts) dokunmaz; review, focus ve recent alanları JSON yedeğine girer (src/store/backup.ts).
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { kv } from '@/store/db';
import type { TimerState } from './focus/timer';
import { idleTimer } from './focus/timer';

export interface ReviewMark {
  /** Tekrar listesinde en son doğru çözüldüğü an */
  okAt?: string;
  /** Tekrar listesindeki deneme sayısı */
  tries: number;
}

export interface FocusPrefs {
  workMin: number;
  breakMin: number;
  /** Oturum bitince günlüğe not ekle */
  logToJournal: boolean;
  /** Notta adı geçecek ders (boşsa ders adı yazılmaz) */
  lessonId?: string;
}

export interface FeatureData {
  version: 1;
  review: Record<string, ReviewMark>;
  focus: FocusPrefs;
  timer: TimerState;
  /** Komut paletinde son açılan kayıtlar (id) */
  recent: string[];
}

export const emptyFeatures = (): FeatureData => ({
  version: 1,
  review: {},
  focus: { workMin: 25, breakMin: 5, logToJournal: true },
  timer: idleTimer(),
  recent: [],
});

interface Actions {
  markReview(key: string, ok: boolean): void;
  unmarkReview(key: string): void;
  setFocus(patch: Partial<FocusPrefs>): void;
  setTimer(next: TimerState): void;
  pushRecent(id: string): void;
}

export type FeatureStore = FeatureData & Actions & { hydrated: boolean };

export const useFeatures = create<FeatureStore>()(
  persist(
    (set) => ({
      ...emptyFeatures(),
      hydrated: false,
      markReview: (key, ok) =>
        set((s) => {
          const m = s.review[key] ?? { tries: 0 };
          return { review: { ...s.review, [key]: { tries: m.tries + 1, okAt: ok ? new Date().toISOString() : m.okAt } } };
        }),
      unmarkReview: (key) =>
        set((s) => {
          const m = s.review[key];
          if (!m) return {};
          return { review: { ...s.review, [key]: { tries: m.tries } } };
        }),
      setFocus: (patch) => set((s) => ({ focus: { ...s.focus, ...patch } })),
      setTimer: (next) => set(() => ({ timer: next })),
      pushRecent: (id) => set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 8) })),
    }),
    {
      name: 'features',
      version: 1,
      storage: createJSONStorage(() => ({
        getItem: (k) => kv.get(k),
        setItem: (k, v) => kv.set(k, v),
        removeItem: (k) => kv.del(k),
      })),
      partialize: (s) => ({ version: s.version, review: s.review, focus: s.focus, timer: s.timer, recent: s.recent }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<FeatureData>;
        return { ...current, ...p, focus: { ...current.focus, ...p.focus }, timer: p.timer ?? current.timer };
      },
      onRehydrateStorage: () => () => useFeatures.setState({ hydrated: true }),
    },
  ),
);
