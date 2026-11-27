/**
 * Ajan 7 — Görev denetimi (bütün dersler).
 * - Her devre görevinin başlangıç devresi geçmemeli.
 * - Kur görevlerinde hedef şema (reference) geçmeli.
 * - Tasarla / hata bul görevleri için bu dosyada, açıklamadaki (explanation) çözüme göre kurulmuş
 *   bir çözüm devresi geçmeli (çözümler Ajan 7 tarafından yazıldı; içerikte çözüm devresi yok).
 * - Her derste en az 2 kur, 2 tasarla, 1 hata bul görevi olmalı (şartname bölüm 6).
 * - Parça seç görevlerinde doğru satır ve gerekçe id'leri tabloda var olmalı.
 */
import { describe, it, expect } from 'vitest';
import { tasks, lessons } from '@/content';
import type { LabCircuit, PlacedComponent, Wire } from '@/lab/types';
import { validateTask, type CircuitTask, type PickTask } from '@/tasks/validate';

const clone = (c: LabCircuit): LabCircuit => JSON.parse(JSON.stringify(c));
const w = (id: string, ...pts: [number, number][]): Wire => ({ id, points: pts.map(([x, y]) => ({ x, y })) });
const part = (id: string, kind: PlacedComponent['kind'], x: number, y: number, rot: 0 | 90 | 180 | 270, params: Record<string, number>, extra: Partial<PlacedComponent> = {}): PlacedComponent => ({ id, kind, x, y, rot, params, label: id, ...extra });

function add(base: LabCircuit, comps: PlacedComponent[], wires: Wire[] = []): LabCircuit {
  const c = clone(base);
  c.components.push(...comps);
  c.wires.push(...wires);
  return c;
}
function patch(base: LabCircuit, id: string, p: Partial<PlacedComponent>): LabCircuit {
  const c = clone(base);
  const x = c.components.find((k) => k.id === id);
  if (!x) throw new Error(`parça yok: ${id}`);
  Object.assign(x, { ...p, params: { ...x.params, ...(p.params ?? {}) } });
  return c;
}
const dropWires = (base: LabCircuit, ...ids: string[]): LabCircuit => ({ ...clone(base), wires: base.wires.filter((x) => !ids.includes(x.id)) });

/** Tasarla / hata bul çözümleri (açıklama metnindeki değerlerle) */
const SOLUTIONS: Record<string, (start: LabCircuit) => LabCircuit> = {
  'a1-d1-tasarla-bolucu-30v': (s) => add(s, [part('R1', 'resistor', 6, 0, 90, { R: 100e3 }, { pkg: '0805' })], [w('w1', [0, 4], [0, 0], [6, 0]), w('w2', [6, 4], [6, 8])]),
  'a1-d1-tasarla-gpio-led': (s) => add(s, [part('R1', 'resistor', 3, 0, 0, { R: 680 }, { pkg: '0603' })], [w('w1', [0, 2], [0, 0], [3, 0]), w('w2', [7, 0], [10, 0], [10, 2])]),
  'a1-d1-hata-led-direnci': (s) => patch(s, 'R1', { pkg: '1206' }),
  'a1-d2-tasarla-adc-filtre': (s) => add(s, [part('C1', 'capacitor', 10, 0, 90, { C: 150e-9 })], [w('wc', [10, 4], [10, 8])]),
  'a1-d2-tasarla-buton-tau': (s) => add(s, [part('C1', 'capacitor', 14, 6, 90, { C: 1e-6 })], [w('wc', [14, 10], [14, 12])]),
  'a1-d2-hata-en-rc': (s) => add(dropWires(patch(s, 'C1', { x: 11, y: 0, rot: 90 }), 'w6', 'w7'), [], [w('wc', [11, 4], [11, 8])]),
  'a1-d3-tasarla-zener-pin': (s) => add(s, [part('R1', 'resistor', 3, 0, 0, { R: 10e3 }, { pkg: '1206' })], [w('w1', [0, 2], [0, 0], [3, 0]), w('wr', [7, 0], [10, 0])]),
  'a1-d3-tasarla-zener-5v1': (s) => add(s, [part('R1', 'resistor', 3, 0, 0, { R: 1500 }, { pkg: '0805' })], [w('w1', [0, 2], [0, 0], [3, 0]), w('wr', [7, 0], [10, 0])]),
  'a1-d3-hata-serbest-gecis': (s) => patch(s, 'D1', { x: 12, y: 6, rot: 270 }),
  'a1-d4-tasarla-valf': (s) =>
    add(patch(s, 'M1', { params: { Rdson: 0.1, Vds_max: 60 } }), [part('D1', 'diode', 22, 4, 270, { Vf: 0.7 })], [w('wd1', [18, 0], [22, 0]), w('wd2', [18, 4], [22, 4])]),
  'a1-d4-tasarla-en-buyuk-yuk': (s) => patch(s, 'L1', { params: { R: 11 } }),
  'a1-d4-hata-pulldown': (s) => add(s, [part('R2', 'resistor', 14, 6, 90, { R: 10e3 }, { pkg: '0805' })]),
  'a1-d4-hata-diyot': (s) => patch(s, 'D1', { x: 22, y: 4, rot: 270 }),
  'a1-d5-tasarla-5v': (s) => add(s, [part('R1', 'resistor', 6, 0, 90, { R: 162e3 }, { pkg: '0603' })], [w('w1', [0, 4], [0, 0], [6, 0]), w('w2', [6, 4], [6, 8])]),
  'a1-d5-tasarla-vfb-08': (s) => add(s, [part('R1', 'resistor', 6, 0, 90, { R: 31.6e3 }, { pkg: '0603' })], [w('w1', [0, 4], [0, 0], [6, 0]), w('w2', [6, 4], [6, 8])]),
  'a1-d5-hata-fb-ters': (s) => patch(patch(s, 'R1', { params: { R: 100e3 } }), 'R2', { params: { R: 22.1e3 } }),
  'a1-d6-tasarla-led-gosterge': (s) =>
    add(s, [part('R1', 'resistor', 2, 0, 0, { R: 1000 }, { pkg: '0603' }), part('LED1', 'led', 8, 0, 90, { Vf: 2, Imax: 0.02 })], [w('wa', [0, 2], [0, 0], [2, 0]), w('wb', [6, 0], [8, 0]), w('wc', [8, 4], [8, 8], [0, 8])]),
  'a1-d6-tasarla-role-surucu': (s) =>
    add(
      s,
      [
        part('Q1', 'nmos', 12, 10, 0, { Vth: 2, Rdson: 0.05, RthJA: 250, Tamb: 45 }, { pkg: 'SOT-23' }),
        part('G4', 'ground', 14, 14, 0, {}, { label: undefined }),
        part('R1', 'resistor', 6, 10, 0, { R: 100 }, { pkg: '0805' }),
        part('R2', 'resistor', 11, 12, 90, { R: 10e3 }, { pkg: '0805' }),
        part('G3', 'ground', 11, 18, 0, {}, { label: undefined }),
        part('D1', 'schottky', 18, 6, 270, { Vf: 0.4, Imax: 3, Vrrm: 40 }),
      ],
      [
        w('w4', [14, 6], [14, 8]), w('w5', [14, 12], [14, 14]), w('w6', [2, 10], [6, 10]), w('w7', [10, 10], [12, 10]),
        w('w8', [11, 10], [11, 12]), w('w9', [11, 16], [11, 18]), w('w10', [18, 2], [18, 0], [14, 0]), w('w11', [18, 6], [18, 7], [14, 7]),
      ],
    ),
  'a1-d6-hata-diyot-ters': (s) => patch(s, 'D1', { x: 18, y: 6, rot: 270 }),
};

const circuitTasks = tasks.filter((t): t is CircuitTask => t.type !== 'pick');
const fails = (t: CircuitTask, c: LabCircuit) => {
  const r = validateTask(t, c);
  return r.scenarios.flatMap((s) => [...(s.error ? [`${s.name}: motor hatası ${s.error}`] : []), ...s.checks.filter((x) => !x.passed).map((x) => `${s.name}: ${x.label} (${x.actual ?? ''})`)]);
};

describe('Görevler: başlangıç devresi geçmez', () => {
  for (const t of circuitTasks) it(t.id, () => expect(validateTask(t, t.start).passed).toBe(false));
});

describe('Görevler: kur görevinin hedef şeması geçer', () => {
  for (const t of circuitTasks.filter((x) => x.type === 'build')) {
    it(t.id, () => {
      expect(t.reference, 'hedef şema yok').toBeDefined();
      expect(fails(t, t.reference!)).toEqual([]);
    });
  }
});

describe('Görevler: tasarla / hata bul için açıklamadaki çözüm geçer', () => {
  for (const t of circuitTasks.filter((x) => x.type !== 'build')) {
    it(t.id, () => {
      const sol = SOLUTIONS[t.id];
      expect(sol, 'Ajan 7 çözüm devresi yazılmamış').toBeDefined();
      expect(fails(t, sol(t.start))).toEqual([]);
    });
  }
});

describe('Görevler: içerik bütünlüğü', () => {
  it('her derste en az 2 kur, 2 tasarla, 1 hata bul görevi var (şartname §6)', () => {
    const bad: string[] = [];
    for (const L of lessons.filter((l) => l.kind === 'lesson')) {
      const ids = L.sections.flatMap((s) => (s.type === 'circuit-task' ? s.taskIds : []));
      const ts = tasks.filter((t) => ids.includes(t.id));
      const n = (ty: string) => ts.filter((t) => t.type === ty).length;
      if (n('build') < 2 || n('design') < 2 || n('fix') < 1) bad.push(`${L.id}: kur ${n('build')}, tasarla ${n('design')}, hata bul ${n('fix')}`);
    }
    expect(bad).toEqual([]);
  });

  it('görevin lessonId alanı onu listeleyen dersle aynı', () => {
    const bad: string[] = [];
    for (const L of lessons) for (const s of L.sections) if (s.type === 'circuit-task') for (const id of s.taskIds) {
      const t = tasks.find((x) => x.id === id);
      if (t && t.lessonId !== L.id) bad.push(`${id}: lessonId ${t.lessonId}, listeleyen ${L.id}`);
    }
    expect(bad).toEqual([]);
  });

  it('başlangıç devresindeki teller pinlere ya da başka tellere oturur (sarkan tel ucu yok)', async () => {
    const { pinPositions } = await import('@/lab/geometry');
    const bad: string[] = [];
    const check = (id: string, c: LabCircuit) => {
      const pins = new Set(c.components.flatMap((p) => pinPositions(p).map((q) => `${q.x},${q.y}`)));
      const onAnyOther = (wid: string, x: number, y: number) =>
        c.wires.some((o) => o.id !== wid && o.points.some((p, i) => {
          const q = o.points[i + 1];
          if (!q) return p.x === x && p.y === y;
          return (x - p.x) * (q.y - p.y) === (y - p.y) * (q.x - p.x) && x >= Math.min(p.x, q.x) && x <= Math.max(p.x, q.x) && y >= Math.min(p.y, q.y) && y <= Math.max(p.y, q.y);
        }));
      for (const wi of c.wires) for (const end of [wi.points[0], wi.points[wi.points.length - 1]]) {
        if (!pins.has(`${end.x},${end.y}`) && !onAnyOther(wi.id, end.x, end.y)) bad.push(`${id}: tel ${wi.id} ucu (${end.x},${end.y}) boşta`);
      }
    };
    for (const t of circuitTasks) { check(`${t.id} start`, t.start); if (t.reference) check(`${t.id} reference`, t.reference); }
    expect(bad).toEqual([]);
  });

  it('parça seç: doğru satırlar tabloda var, en az bir doğru ve bir yanlış gerekçe var', () => {
    const bad: string[] = [];
    for (const t of tasks.filter((x): x is PickTask => x.type === 'pick')) {
      const rows = new Set(t.table.rows.map((r) => r.id));
      t.correctRowIds.forEach((r) => rows.has(r) || bad.push(`${t.id}: satır ${r} yok`));
      if (!t.reasons.some((r) => r.correct) || !t.reasons.some((r) => !r.correct)) bad.push(`${t.id}: gerekçe listesi tek yönlü`);
      t.table.rows.forEach((r) => r.cells.length !== t.table.headers.length && bad.push(`${t.id}: satır ${r.id} sütun sayısı ${r.cells.length} ≠ ${t.table.headers.length}`));
    }
    expect(bad).toEqual([]);
  });
});
