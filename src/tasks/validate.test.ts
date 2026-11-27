import { describe, it, expect } from 'vitest';
import { taskById, tasks } from '@/content';
import type { LabCircuit, PlacedComponent, Wire } from '@/lab/types';
import { validateTask, validatePick, type CircuitTask, type PickTask } from './validate';

const ct = (id: string) => {
  const t = taskById(id);
  if (!t || t.type === 'pick') throw new Error(`görev yok: ${id}`);
  return t as CircuitTask;
};

/** Başlangıç devresine parça ve tel ekler */
function extend(base: LabCircuit, comps: PlacedComponent[], wires: Wire[] = []): LabCircuit {
  const c: LabCircuit = JSON.parse(JSON.stringify(base));
  c.components.push(...comps);
  c.wires.push(...wires);
  return c;
}
function patch(base: LabCircuit, id: string, p: Partial<PlacedComponent>): LabCircuit {
  const c: LabCircuit = JSON.parse(JSON.stringify(base));
  const x = c.components.find((k) => k.id === id)!;
  Object.assign(x, p, p.params ? { params: { ...x.params, ...p.params } } : {});
  return c;
}
const w = (id: string, ...pts: [number, number][]): Wire => ({ id, points: pts.map(([x, y]) => ({ x, y })) });

const d1 = tasks.filter((t) => t.lessonId === 'a1-d1');

describe('Ders 1 görevleri: başlangıç devresi geçmemeli', () => {
  it('Ders 1’de en az 5 görev var', () => expect(d1.length).toBeGreaterThanOrEqual(5));
  for (const t of d1) {
    if (t.type === 'pick') continue;
    it(t.id, () => {
      const r = validateTask(t as CircuitTask, t.start);
      expect(r.passed).toBe(false);
    });
  }
});

describe('Kur görevleri: hedef şema geçmeli', () => {
  for (const t of d1) {
    if (t.type !== 'build') continue;
    it(t.id, () => {
      expect(t.reference).toBeDefined();
      const r = validateTask(t as CircuitTask, t.reference!);
      const failed = r.scenarios.flatMap((s) => s.checks.filter((c) => !c.passed).map((c) => `${s.name}: ${c.message} (${c.actual})`));
      expect(failed).toEqual([]);
      expect(r.passed).toBe(true);
    });
  }

  it('kur-cevre: 4,7 kΩ direnç kalır ve ölçülen akımı Türkçe yazar', () => {
    const t = ct('a1-d1-kur-cevre');
    const bad = patch(t.reference!, 'R1', { params: { R: 4700 } });
    const r = validateTask(t, bad);
    expect(r.passed).toBe(false);
    const c = r.scenarios[0].checks.find((x) => !x.passed)!;
    expect(c.actual).toMatch(/ölçülen: 5,1\d? mA/);
  });

  it('kur-cevre: dönüş yolu (eksi uç–GND teli) yoksa kalır', () => {
    const t = ct('a1-d1-kur-cevre');
    const bad: LabCircuit = { ...t.reference!, wires: t.reference!.wires.filter((x) => x.id !== 'w2') };
    expect(validateTask(t, bad).passed).toBe(false);
  });

  it('kur-bolucu: dirençler yer değiştirirse (10 kΩ üstte) kalır', () => {
    const t = ct('a1-d1-kur-bolucu');
    let bad = patch(t.reference!, 'R1', { params: { R: 10000 } });
    bad = patch(bad, 'R2', { params: { R: 68000 } });
    const r = validateTask(t, bad);
    expect(r.passed).toBe(false);
    expect(r.scenarios[0].checks.find((c) => c.label.startsWith('Voltmetre'))?.passed).toBe(false);
  });
});

describe('Tasarla: 30 V en kötü durum bölücü', () => {
  const t = ct('a1-d1-tasarla-bolucu-30v');
  const withR1 = (R: number) =>
    extend(t.start, [{ id: 'R1', kind: 'resistor', x: 6, y: 0, rot: 90, params: { R }, label: 'R1', pkg: '0805' }], [w('w1', [0, 4], [0, 0], [6, 0]), w('w2', [6, 4], [6, 8])]);

  it('R1 = 100 kΩ geçer (30 V’ta 2,73 V, 24 V’ta 2,18 V)', () => {
    const r = validateTask(t, withR1(100000));
    expect(r.scenarios.map((s) => s.passed)).toEqual([true, true]);
    expect(r.passed).toBe(true);
  });
  it('R1 = 68 kΩ (Slayt 16 değeri) 30 V senaryosunda kalır: ölçülen 3,85 V', () => {
    const r = validateTask(t, withR1(68000));
    expect(r.passed).toBe(false);
    expect(r.scenarios[0].passed).toBe(false);
    expect(r.scenarios[0].checks.find((c) => !c.passed)?.actual).toBe('ölçülen: 3,85 V');
  });
  it('R1 = 1 MΩ (çok büyük) 24 V senaryosunda kalır', () => {
    const r = validateTask(t, withR1(1e6));
    expect(r.scenarios[0].passed).toBe(true);
    expect(r.scenarios[1].passed).toBe(false);
  });
});

describe('Tasarla: GPIO’dan LED', () => {
  const t = ct('a1-d1-tasarla-gpio-led');
  const withR = (R: number, pkg?: string) =>
    extend(t.start, [{ id: 'R1', kind: 'resistor', x: 3, y: 0, rot: 0, params: { R }, label: 'R1', ...(pkg ? { pkg } : {}) }], [w('w1', [0, 2], [0, 0], [3, 0]), w('w2', [7, 0], [10, 0], [10, 2])]);

  it('680 Ω, 0603 geçer', () => expect(validateTask(t, withR(680, '0603')).passed).toBe(true));
  it('kılıf seçilmezse kalır', () => {
    const r = validateTask(t, withR(680));
    expect(r.passed).toBe(false);
    expect(r.scenarios[0].checks.find((c) => !c.passed)?.actual).toContain('kılıf seçilmemiş');
  });
  it('100 Ω (akım çok yüksek) kalır', () => expect(validateTask(t, withR(100, '0603')).passed).toBe(false));
  it('direnç yerine düz tel: LED yanar, kalır', () => {
    const c = extend(t.start, [], [w('w1', [0, 2], [0, 0], [10, 0], [10, 2])]);
    expect(validateTask(t, c).passed).toBe(false);
  });
});

describe('Hata bul: yanan LED direnci', () => {
  const t = ct('a1-d1-hata-led-direnci');
  it('başlangıçta direnç yanıyor ve mesajı gösteriliyor', () => {
    const r = validateTask(t, t.start);
    const nb = r.scenarios[0].checks.find((c) => c.label === 'Yanan parça yok')!;
    expect(nb.passed).toBe(false);
    expect(nb.actual).toContain('R1');
  });
  it('1206 kılıf geçer', () => expect(validateTask(t, patch(t.start, 'R1', { pkg: '1206' })).passed).toBe(true));
  it('10 kΩ, 0603 geçer', () => expect(validateTask(t, patch(t.start, 'R1', { params: { R: 10000 } })).passed).toBe(true));
  it('0805 kılıf (sınırda) kalır', () => {
    const r = validateTask(t, patch(t.start, 'R1', { pkg: '0805' }));
    expect(r.passed).toBe(false);
    expect(r.scenarios[0].checks.find((c) => !c.passed)?.actual).toContain('sınırda');
  });
  it('100 kΩ (LED akımı çok düşük) kalır', () => expect(validateTask(t, patch(t.start, 'R1', { params: { R: 100000 }, pkg: '1206' })).passed).toBe(false));
});

describe('Motor hataları ve seçiciler', () => {
  const t = ct('a1-d1-kur-cevre');
  it('GND yoksa senaryo motor mesajıyla düşer', () => {
    const c: LabCircuit = { ...t.reference!, components: t.reference!.components.filter((x) => x.kind !== 'ground') };
    const r = validateTask(t, c);
    expect(r.passed).toBe(false);
    expect(r.scenarios[0].error).toMatch(/GND/);
    expect(r.scenarios[0].checks.some((x) => x.skipped)).toBe(true);
  });
  it('match any: en az biri yeterli', () => {
    const task: CircuitTask = {
      ...t,
      scenarios: [{ name: 'x', overrides: [], checks: [{ type: 'pkg', target: { kind: 'resistor', match: 'any' }, oneOf: ['1206'], message: 'm' }] }],
    };
    const c = extend(t.reference!, [{ id: 'R9', kind: 'resistor', x: 20, y: 0, rot: 0, params: { R: 1 }, pkg: '1206' }]);
    expect(validateTask(task, c).passed).toBe(true);
    const all: CircuitTask = { ...task, scenarios: [{ ...task.scenarios[0], checks: [{ type: 'pkg', target: { kind: 'resistor' }, oneOf: ['1206'], message: 'm' }] }] };
    expect(validateTask(all, c).passed).toBe(false);
  });
  it('override uygulanır, özgün devre değişmez', () => {
    const task: CircuitTask = {
      ...t,
      scenarios: [{ name: '12 V', overrides: [{ target: { id: 'V1' }, param: 'V', value: 12 }], checks: [{ type: 'element', target: { id: 'R1' }, field: 'i', min: 0.00119, max: 0.00121, message: 'm' }] }],
    };
    expect(validateTask(task, t.reference!).passed).toBe(true);
    expect(t.reference!.components.find((c) => c.id === 'V1')!.params.V).toBe(24);
  });
  it('param ve voltage (b ile) kontrolleri', () => {
    const task: CircuitTask = {
      ...t,
      scenarios: [{
        name: 'x', overrides: [], checks: [
          { type: 'param', target: { label: 'R1' }, param: 'R', min: 9000, max: 11000, message: 'm' },
          { type: 'voltage', a: { target: { id: 'V1' }, pin: 0 }, b: { target: { id: 'R1' }, pin: 1 }, min: 23.9, max: 24.1, message: 'm' },
        ],
      }],
    };
    expect(validateTask(task, t.reference!).passed).toBe(true);
  });
});

describe('Parça seç', () => {
  const pick: PickTask = {
    id: 'p', lessonId: 'a1-d1', type: 'pick', title: 't', brief: 'b', requirements: ['r'], hints: [], source: 's',
    table: { headers: ['a'], rows: [{ id: 'r1', cells: ['x'] }, { id: 'r2', cells: ['y'] }] },
    correctRowIds: ['r2'],
    reasons: [{ id: 'a', text: 'a', correct: true }, { id: 'b', text: 'b', correct: false }],
    explanation: 'e',
  };
  it('doğru satır ve gerekçe geçer', () => expect(validatePick(pick, ['r2'], ['a']).passed).toBe(true));
  it('yanlış gerekçe eklenirse kalır', () => {
    const r = validatePick(pick, ['r2'], ['a', 'b']);
    expect(r.passed).toBe(false);
    expect(r.rowsCorrect).toBe(true);
    expect(r.wrongReasons).toEqual(['b']);
  });
  it('yanlış satır kalır', () => expect(validatePick(pick, ['r1'], ['a']).rowsCorrect).toBe(false));
});
