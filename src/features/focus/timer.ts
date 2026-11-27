/**
 * Odak zamanlayıcı (saf mantık). Zaman damgalarıyla çalışır; sekme uyurken ya da sayfa
 * yeniden yüklenince de doğru kalan süreyi verir.
 */

export type TimerPhase = 'idle' | 'work' | 'work-done' | 'break';

export interface TimerState {
  phase: TimerPhase;
  /** Bu evrenin planlanan süresi (ms) */
  plannedMs: number;
  /** Çalışırken bitiş anı (epoch ms); duraklatılmışsa yok */
  endsAt?: number;
  /** Duraklatılmışsa kalan süre (ms) */
  pausedLeftMs?: number;
  /** Notta adı geçecek ders */
  lessonId?: string;
  /** work-done: çalışılan süre (ms) */
  workedMs?: number;
  /** work-done: günlüğe yazıldı mı */
  logged?: boolean;
}

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;
const MIN = 60_000;

export const idleTimer = (): TimerState => ({ phase: 'idle', plannedMs: 0 });

export function clampMinutes(n: number): number {
  if (!Number.isFinite(n)) return MIN_MINUTES;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(n)));
}

export function startWork(minutes: number, now: number, lessonId?: string): TimerState {
  const ms = clampMinutes(minutes) * MIN;
  return { phase: 'work', plannedMs: ms, endsAt: now + ms, lessonId };
}

export function startBreak(minutes: number, now: number): TimerState {
  const ms = clampMinutes(minutes) * MIN;
  return { phase: 'break', plannedMs: ms, endsAt: now + ms };
}

export const isRunning = (s: TimerState) => (s.phase === 'work' || s.phase === 'break') && s.endsAt !== undefined;
export const isPaused = (s: TimerState) => (s.phase === 'work' || s.phase === 'break') && s.pausedLeftMs !== undefined;

export function remainingMs(s: TimerState, now: number): number {
  if (s.phase !== 'work' && s.phase !== 'break') return 0;
  if (s.pausedLeftMs !== undefined) return s.pausedLeftMs;
  return Math.max(0, (s.endsAt ?? now) - now);
}

export function pause(s: TimerState, now: number): TimerState {
  if (!isRunning(s)) return s;
  return { ...s, endsAt: undefined, pausedLeftMs: remainingMs(s, now) };
}

export function resume(s: TimerState, now: number): TimerState {
  if (!isPaused(s)) return s;
  return { ...s, endsAt: now + (s.pausedLeftMs ?? 0), pausedLeftMs: undefined };
}

export type TimerEvent = { type: 'work-finished'; minutes: number; lessonId?: string } | { type: 'break-finished' };

/** Süre dolduysa bir sonraki evreye geçer. Değişiklik yoksa aynı nesneyi döndürür. */
export function tick(s: TimerState, now: number): { state: TimerState; event?: TimerEvent } {
  if (!isRunning(s) || (s.endsAt ?? Infinity) > now) return { state: s };
  if (s.phase === 'work') {
    return {
      state: { phase: 'work-done', plannedMs: s.plannedMs, workedMs: s.plannedMs, lessonId: s.lessonId, logged: false },
      event: { type: 'work-finished', minutes: workedMinutes(s.plannedMs), lessonId: s.lessonId },
    };
  }
  return { state: idleTimer(), event: { type: 'break-finished' } };
}

/** Çalışma oturumunu erken bitirir: geçen süre kadar çalışılmış sayılır. */
export function finishEarly(s: TimerState, now: number): TimerState {
  if (s.phase !== 'work') return s;
  const worked = Math.max(0, s.plannedMs - remainingMs(s, now));
  return { phase: 'work-done', plannedMs: s.plannedMs, workedMs: worked, lessonId: s.lessonId, logged: false };
}

export const workedMinutes = (ms: number) => Math.round(ms / MIN);

/** 1500000 → "25:00"; saniyeler yukarı yuvarlanır (0,4 s kaldıysa "00:01") */
export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** Ekran okuyucu için: "24 dakika 30 saniye" */
export function spokenTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  if (m && sec) return `${m} dakika ${sec} saniye`;
  if (m) return `${m} dakika`;
  return `${sec} saniye`;
}

/** Günlük notu: "25 dakika çalıştım: Ohm ve Kirchhoff" */
export function journalText(minutes: number, lessonTitle?: string): string {
  return lessonTitle ? `${minutes} dakika çalıştım: ${lessonTitle}` : `${minutes} dakika çalıştım`;
}
