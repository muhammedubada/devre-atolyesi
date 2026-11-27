import { describe, it, expect } from 'vitest';
import { emptyHistory, historyReducer, HISTORY_LIMIT } from './history';
import type { LabCircuit } from './types';

const c = (n: number): LabCircuit => ({ version: 1, components: [], wires: [{ id: `w${n}`, points: [{ x: 0, y: 0 }, { x: n, y: 0 }] }] });

describe('geri al / yinele indirgeyicisi', () => {
  it('commit → undo → redo', () => {
    let h = emptyHistory();
    h = historyReducer(h, { type: 'commit', prev: c(0) }).history; // c0 → c1
    h = historyReducer(h, { type: 'commit', prev: c(1) }).history; // c1 → c2
    const u1 = historyReducer(h, { type: 'undo', current: c(2) });
    expect(u1.circuit).toEqual(c(1));
    const u2 = historyReducer(u1.history, { type: 'undo', current: c(1) });
    expect(u2.circuit).toEqual(c(0));
    expect(historyReducer(u2.history, { type: 'undo', current: c(0) }).circuit).toBeNull();
    const r1 = historyReducer(u2.history, { type: 'redo', current: c(0) });
    expect(r1.circuit).toEqual(c(1));
    const r2 = historyReducer(r1.history, { type: 'redo', current: c(1) });
    expect(r2.circuit).toEqual(c(2));
    expect(historyReducer(r2.history, { type: 'redo', current: c(2) }).circuit).toBeNull();
  });
  it('yeni değişiklik yinele yığınını temizler', () => {
    let h = historyReducer(emptyHistory(), { type: 'commit', prev: c(0) }).history;
    h = historyReducer(h, { type: 'undo', current: c(1) }).history;
    expect(h.future.length).toBe(1);
    h = historyReducer(h, { type: 'commit', prev: c(0) }).history;
    expect(h.future.length).toBe(0);
  });
  it('geçmiş sınırlıdır', () => {
    let h = emptyHistory();
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) h = historyReducer(h, { type: 'commit', prev: c(i) }).history;
    expect(h.past.length).toBe(HISTORY_LIMIT);
    expect(h.past[0]).toEqual(c(20));
  });
});
