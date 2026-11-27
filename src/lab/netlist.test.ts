import { describe, it, expect } from 'vitest';
import { toNetlist } from './netlist';
import type { LabCircuit } from './types';

// 24 V kaynak (dikey, artı üstte) — direnç (yatay) — GND
const circuit: LabCircuit = {
  version: 1,
  components: [
    { id: 'V1', kind: 'vsource', x: 0, y: 0, rot: 90, params: { V: 24 } },
    { id: 'R1', kind: 'resistor', x: 4, y: 0, rot: 90, params: { R: 10000 }, pkg: '0805' },
    { id: 'G', kind: 'ground', x: 0, y: 4, rot: 0, params: {} },
  ],
  wires: [
    { id: 'w1', points: [{ x: 0, y: 0 }, { x: 4, y: 0 }] },
    { id: 'w2', points: [{ x: 4, y: 4 }, { x: 0, y: 4 }] },
  ],
};

describe('toNetlist', () => {
  it('pinleri tellerle düğümlere bağlar', () => {
    const { netlist, pinNode } = toNetlist(circuit);
    expect(pinNode['V1:1']).toBe('0');
    expect(pinNode['R1:1']).toBe('0');
    expect(pinNode['V1:0']).toBe(pinNode['R1:0']);
    expect(pinNode['V1:0']).not.toBe('0');
    expect(netlist.elements.find((e) => e.id === 'R1')!.params.Pmax).toBe(0.125);
  });
  it('T bağlantısını tanır, uçsuz kesişmeyi bağlamaz', () => {
    const c: LabCircuit = {
      version: 1,
      components: [],
      wires: [
        { id: 'a', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] },
        { id: 'b', points: [{ x: 5, y: 0 }, { x: 5, y: 5 }] },   // T: ucu a'nın üstünde
        { id: 'c', points: [{ x: 2, y: -3 }, { x: 2, y: 3 }] },  // a'yı uçsuz keser
      ],
    };
    const { wireNode } = toNetlist(c);
    expect(wireNode.a).toBe(wireNode.b);
    expect(wireNode.c).not.toBe(wireNode.a);
  });
});
