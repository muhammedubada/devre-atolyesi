import { describe, it, expect } from 'vitest';
import { startWork, startBreak, tick, pause, resume, remainingMs, finishEarly, fmtClock, spokenTime, journalText, clampMinutes, workedMinutes, idleTimer, isPaused } from './timer';

const MIN = 60_000;

describe('odak zamanlayıcı', () => {
  it('çalışma oturumu süresi dolunca work-done olur ve olay üretir', () => {
    const s = startWork(25, 0, 'a1-d1');
    expect(remainingMs(s, 10 * MIN)).toBe(15 * MIN);
    expect(tick(s, 24 * MIN).state).toBe(s);
    const r = tick(s, 25 * MIN);
    expect(r.state.phase).toBe('work-done');
    expect(r.event).toEqual({ type: 'work-finished', minutes: 25, lessonId: 'a1-d1' });
  });

  it('uygulama kapalıyken dolan süre açılınca yakalanır', () => {
    const r = tick(startWork(25, 0), 3 * 60 * MIN);
    expect(r.event?.type).toBe('work-finished');
  });

  it('mola bitince boşa döner', () => {
    const r = tick(startBreak(5, 0), 5 * MIN + 1);
    expect(r.state.phase).toBe('idle');
    expect(r.event).toEqual({ type: 'break-finished' });
  });

  it('duraklatma kalan süreyi dondurur, sürdürme kaldığı yerden devam eder', () => {
    let s = startWork(25, 0);
    s = pause(s, 5 * MIN);
    expect(isPaused(s)).toBe(true);
    expect(remainingMs(s, 60 * MIN)).toBe(20 * MIN);
    expect(tick(s, 60 * MIN).event).toBeUndefined();
    s = resume(s, 60 * MIN);
    expect(remainingMs(s, 70 * MIN)).toBe(10 * MIN);
    expect(tick(s, 80 * MIN).event?.type).toBe('work-finished');
  });

  it('erken bitirince geçen süre sayılır', () => {
    const s = finishEarly(startWork(25, 0), 12 * MIN + 20_000);
    expect(s.phase).toBe('work-done');
    expect(workedMinutes(s.workedMs ?? 0)).toBe(12);
  });

  it('süre sınırları', () => {
    expect(clampMinutes(0)).toBe(1);
    expect(clampMinutes(999)).toBe(180);
    expect(clampMinutes(NaN)).toBe(1);
    expect(clampMinutes(24.6)).toBe(25);
  });

  it('biçimler', () => {
    expect(fmtClock(25 * MIN)).toBe('25:00');
    expect(fmtClock(400)).toBe('00:01');
    expect(fmtClock(-5)).toBe('00:00');
    expect(spokenTime(24 * MIN + 30_000)).toBe('24 dakika 30 saniye');
    expect(spokenTime(5 * MIN)).toBe('5 dakika');
    expect(journalText(25, 'Ohm ve Kirchhoff')).toBe('25 dakika çalıştım: Ohm ve Kirchhoff');
    expect(journalText(10)).toBe('10 dakika çalıştım');
  });

  it('boş durumda kalan süre 0', () => {
    expect(remainingMs(idleTimer(), 0)).toBe(0);
  });
});
