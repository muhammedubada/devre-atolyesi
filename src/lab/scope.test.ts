import { describe, it, expect } from 'vitest';
import { solveTransient } from '@/engine';
import { toNetlist } from './netlist';
import { autoChannels, autoScale, floor125, indexAt, nice125, signalOptions, signalSeries, suggestTiming } from './scope';
import type { LabCircuit } from './types';

const RC: LabCircuit = {
  version: 1,
  components: [
    { id: 'V1', kind: 'pulse', x: 0, y: 0, rot: 90, params: { Vlow: 0, Vhigh: 5, f: 100, duty: 0.5 }, label: 'V1' },
    { id: 'R1', kind: 'resistor', x: 0, y: 0, rot: 0, params: { R: 1000 }, label: 'R1' },
    { id: 'C1', kind: 'capacitor', x: 4, y: 0, rot: 90, params: { C: 1e-6 }, label: 'C1' },
    { id: 'GND', kind: 'ground', x: 0, y: 4, rot: 0, params: {} },
  ],
  wires: [{ id: 'w1', points: [{ x: 0, y: 4 }, { x: 4, y: 4 }] }],
};

describe('osiloskop yardımcıları', () => {
  it('1-2-5 yuvarlama', () => {
    expect(nice125(0.7)).toBe(1);
    expect(nice125(1.2)).toBeCloseTo(2);
    expect(nice125(3)).toBe(5);
    expect(nice125(0.0031)).toBeCloseTo(0.005);
    expect(floor125(0.7)).toBeCloseTo(0.5);
    expect(floor125(1e-5)).toBeCloseTo(1e-5);
  });
  it('önerilen süre: kare dalganın 3 periyodu, adım yarım periyodun en fazla 1/20’si', () => {
    const t = suggestTiming(RC);
    expect(t.tEnd).toBeCloseTo(0.05); // 30 ms → 5 ms/div → 50 ms
    expect(t.dt).toBeLessThanOrEqual(0.005 / 20);
    expect(suggestTiming({ version: 1, components: [], wires: [] }).tEnd).toBeCloseTo(0.01);
  });
  it('kanallar ve seriler: kaynak çıkışı ve kondansatör düğümü', () => {
    const m = toNetlist(RC);
    const keys = autoChannels(RC, m);
    expect(keys).toEqual(['p:V1:0', 'p:C1:0']);
    const opts = signalOptions(RC, m);
    expect(opts.some((o) => o.key === 'i:R1' && o.unit === 'A')).toBe(true);
    const tr = solveTransient(m.netlist, { tEnd: 0.01, dt: 1e-5 });
    if (!tr.ok) throw new Error(tr.error.message);
    const vc = signalSeries('p:C1:0', tr, m)!;
    // τ = 1 ms; 5 ms (yarım periyot) sonunda ≈ 5 V
    expect(vc[indexAt(tr.t, 0.0049)]).toBeGreaterThan(4.9);
    expect(signalSeries('p:GND:0', tr, m)!.every((v) => v === 0)).toBe(true);
  });
  it('ölçü aleti varsa otomatik kanal odur', () => {
    const c: LabCircuit = { ...RC, components: [...RC.components, { id: 'VM1', kind: 'voltmeter', x: 8, y: 0, rot: 90, params: {} }] };
    expect(autoChannels(c, toNetlist(c))).toEqual(['v:VM1']);
  });
  it('otomatik ölçek sıfırı ve sinyali kapsar', () => {
    const { perDiv, center } = autoScale([0, 5, 2.5]);
    expect(perDiv).toBe(1);
    expect(center).toBeCloseTo(2.5);
    expect(autoScale([0, 0]).perDiv).toBeGreaterThan(0);
  });
});
