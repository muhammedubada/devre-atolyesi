import { describe, it, expect } from 'vitest';
import { buildWireGraph, wireCurrents, junctions } from './wireGraph';
import { solveLab, pinInflow, dotSpeed } from './sim';
import type { LabCircuit } from './types';

/** Çözüp tel akımlarını hesaplar */
function currentsOf(circuit: LabCircuit) {
  const { result } = solveLab(circuit);
  if (!result.ok) throw new Error(result.error.message);
  const g = buildWireGraph(circuit);
  const kind = new Map(circuit.components.map((c) => [c.id, c.kind]));
  const cur = wireCurrents(g, (pk) => {
    const [id, pin] = pk.split(':');
    return pinInflow(kind.get(id)!, Number(pin), result.elements[id].i);
  });
  return { cur, result, g };
}

// Slayt 6: 24 V, 10 kΩ, GND
const slide6: LabCircuit = {
  version: 1,
  components: [
    { id: 'V1', kind: 'vsource', x: 0, y: 0, rot: 90, params: { V: 24 } },
    { id: 'R1', kind: 'resistor', x: 8, y: 0, rot: 90, params: { R: 10000 } },
    { id: 'G1', kind: 'ground', x: 4, y: 6, rot: 0, params: {} },
  ],
  wires: [
    { id: 'w1', points: [{ x: 0, y: 0 }, { x: 8, y: 0 }] },
    { id: 'w2', points: [{ x: 0, y: 4 }, { x: 0, y: 6 }, { x: 8, y: 6 }, { x: 8, y: 4 }] },
  ],
};

describe('tel akımları (KCL)', () => {
  it('seri devrede akım + uçtan dirence, dirençten GND üzerinden − uca akar', () => {
    const { cur } = currentsOf(slide6);
    const top = cur.filter((e) => e.wireId === 'w1');
    expect(top).toHaveLength(1);
    expect(top[0].i).toBeCloseTo(0.0024, 6);
    expect(top[0].from).toEqual({ x: 0, y: 0 });
    expect(top[0].to).toEqual({ x: 8, y: 0 });
    // Dönüş: (8,4) → (8,6) → (4,6) GND → (0,6) → (0,4); GND'de bölünmez, aynı akım geçer
    const ret = cur.filter((e) => e.wireId === 'w2');
    for (const e of ret) expect(e.i).toBeCloseTo(0.0024, 6);
    const right = ret.find((e) => e.from.x === 8 && e.from.y === 4)!;
    expect(right.to).toEqual({ x: 8, y: 6 });
    const left = ret.find((e) => e.to.x === 0 && e.to.y === 4)!;
    expect(left.from).toEqual({ x: 0, y: 6 });
  });

  it('paralel dirençlerde T bağlantısında akım bölünür (1 kΩ ∥ 2,2 kΩ, 24 V)', () => {
    const c: LabCircuit = {
      version: 1,
      components: [
        { id: 'V1', kind: 'vsource', x: 0, y: 0, rot: 90, params: { V: 24 } },
        { id: 'R1', kind: 'resistor', x: 6, y: 0, rot: 90, params: { R: 1000 } },
        { id: 'R2', kind: 'resistor', x: 10, y: 0, rot: 90, params: { R: 2200 } },
        { id: 'G1', kind: 'ground', x: 3, y: 6, rot: 0, params: {} },
      ],
      wires: [
        { id: 'w1', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] },
        { id: 'w2', points: [{ x: 0, y: 4 }, { x: 0, y: 6 }, { x: 10, y: 6 }, { x: 10, y: 4 }] },
        { id: 'w3', points: [{ x: 6, y: 4 }, { x: 6, y: 6 }] },
      ],
    };
    const { cur, g } = currentsOf(c);
    const seg = (ax: number, bx: number) => cur.find((e) => e.wireId === 'w1' && Math.min(e.from.x, e.to.x) === ax && Math.max(e.from.x, e.to.x) === bx)!;
    expect(seg(0, 6).i).toBeCloseTo(0.024 + 24 / 2200, 6); // toplam 34,9 mA
    expect(seg(6, 10).i).toBeCloseTo(24 / 2200, 6);
    expect(seg(6, 10).to.x).toBe(10);
    // T bağlantısı (6,0) ve (6,6) noktalarında bağlantı noktası çizilir
    const j = junctions(g).map((p) => `${p.x},${p.y}`);
    expect(j).toContain('6,0');
    expect(j).toContain('6,6');
  });

  it('tel döngüsünde akım boy oranında paylaşılır ve KCL sağlanır', () => {
    const c: LabCircuit = {
      version: 1,
      components: [
        { id: 'V1', kind: 'vsource', x: 0, y: 0, rot: 90, params: { V: 10 } },
        { id: 'R1', kind: 'resistor', x: 10, y: 0, rot: 90, params: { R: 1000 } },
        { id: 'G1', kind: 'ground', x: 0, y: 4, rot: 0, params: {} },
      ],
      wires: [
        // Üstte iki paralel yol: düz (0,0)→(10,0) ve yukarıdan dolaşan
        { id: 'a', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] },
        { id: 'b', points: [{ x: 0, y: 0 }, { x: 0, y: -2 }, { x: 10, y: -2 }, { x: 10, y: 0 }] },
        { id: 'r', points: [{ x: 10, y: 4 }, { x: 0, y: 4 }] },
      ],
    };
    const { cur } = currentsOf(c);
    const ia = cur.filter((e) => e.wireId === 'a').reduce((s, e) => s + e.i, 0);
    const ib = cur.find((e) => e.wireId === 'b')!.i;
    expect(ia + ib).toBeCloseTo(0.01, 8);
    expect(ia / ib).toBeCloseTo(14 / 10, 6); // düz yol 10 birim, dolaşan 14 birim
  });

  it('akımsız (açık anahtarlı) devrede tel akımı görünür eşiğin altındadır', () => {
    const c: LabCircuit = {
      version: 1,
      components: [
        { id: 'V1', kind: 'vsource', x: 0, y: 0, rot: 90, params: { V: 24 } },
        { id: 'S1', kind: 'switch', x: 0, y: 0, rot: 0, params: { closed: 0 } },
        { id: 'R1', kind: 'resistor', x: 4, y: 0, rot: 90, params: { R: 1000 } },
        { id: 'G1', kind: 'ground', x: 0, y: 4, rot: 0, params: {} },
      ],
      wires: [{ id: 'r', points: [{ x: 4, y: 4 }, { x: 0, y: 4 }] }],
    };
    const { cur } = currentsOf(c);
    for (const e of cur) expect(dotSpeed(e.i)).toBe(0);
  });

  it('nokta hızı logaritmik artar', () => {
    expect(dotSpeed(0)).toBe(0);
    expect(dotSpeed(1e-6)).toBeLessThan(dotSpeed(1e-3));
    expect(dotSpeed(1e-3)).toBeLessThan(dotSpeed(1));
    expect(dotSpeed(1)).toBeLessThanOrEqual(140);
  });
});
