import { describe, it, expect } from 'vitest';
import { addComponent, addWire, moveComponent, rotateComponent, flipComponent, nextLabel, parseCircuitJSON, simplifyPoints, deleteComponent } from './editOps';
import { pinPositions } from './geometry';
import { toNetlist } from './netlist';
import type { LabCircuit } from './types';

const empty: LabCircuit = { version: 1, components: [], wires: [] };

describe('editör işlemleri', () => {
  it('etiketleri sırayla verir; diyot aileleri D önekini paylaşır', () => {
    let c = empty;
    c = addComponent(c, 'resistor', 0, 0).circuit;
    c = addComponent(c, 'resistor', 0, 4).circuit;
    c = addComponent(c, 'diode', 0, 8).circuit;
    expect(c.components.map((x) => x.label)).toEqual(['R1', 'R2', 'D1']);
    expect(nextLabel(c, 'zener')).toBe('D2');
    expect(nextLabel(c, 'ground')).toBeUndefined();
    expect(nextLabel(c, 'vsource')).toBe('V1');
  });

  it('taşıyınca bağlı tel uçları izler ve dik açı korunur', () => {
    let c = addComponent(empty, 'resistor', 2, 0).circuit; // pin0 (0,0), pin1 (4,0)
    const id = c.components[0].id;
    c = addWire(c, [{ x: 4, y: 0 }, { x: 8, y: 0 }]).circuit;
    c = moveComponent(c, id, 0, 2);
    expect(pinPositions(c.components[0])[1]).toEqual({ x: 4, y: 2 });
    const pts = c.wires[0].points;
    expect(pts[0]).toEqual({ x: 4, y: 2 });
    expect(pts[pts.length - 1]).toEqual({ x: 8, y: 0 });
    for (let i = 0; i < pts.length - 1; i++) expect(pts[i].x === pts[i + 1].x || pts[i].y === pts[i + 1].y).toBe(true);
  });

  it('döndürme merkez etrafında yapılır, iki tur sonra başa döner; aynalama pinleri değiştirir', () => {
    let c = addComponent(empty, 'resistor', 2, 0).circuit;
    const id = c.components[0].id;
    const before = pinPositions(c.components[0]);
    c = rotateComponent(c, id);
    const r90 = pinPositions(c.components[0]);
    expect(r90).toEqual([{ x: 2, y: -2 }, { x: 2, y: 2 }]);
    for (let i = 0; i < 3; i++) c = rotateComponent(c, id);
    expect(pinPositions(c.components[0])).toEqual(before);
    c = flipComponent(c, id);
    expect(pinPositions(c.components[0])).toEqual([before[1], before[0]]);
  });

  it('kilitli parça taşınmaz ve silinmez', () => {
    const c: LabCircuit = { version: 1, components: [{ id: 'R1', kind: 'resistor', x: 0, y: 0, rot: 0, params: { R: 1 }, locked: true }], wires: [] };
    expect(moveComponent(c, 'R1', 1, 1).components[0].x).toBe(0);
    expect(deleteComponent(c, 'R1').components).toHaveLength(1);
    expect(rotateComponent(c, 'R1').components[0].rot).toBe(0);
  });

  it('tel sadeleştirme T bağlantısı noktasını korur', () => {
    const c: LabCircuit = { version: 1, components: [], wires: [{ id: 'v', points: [{ x: 5, y: -5 }, { x: 5, y: 0 }] }] };
    const r = addWire(c, [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }]);
    expect(r.circuit.wires[1].points).toHaveLength(3);
    const m = toNetlist(r.circuit);
    expect(m.wireNode.v).toBe(m.wireNode[r.id!]);
    expect(simplifyPoints([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }])).toHaveLength(2);
  });

  it('JSON içe aktarma doğrular', () => {
    const good = JSON.stringify({ version: 1, components: [{ id: 'R1', kind: 'resistor', x: 0, y: 0, rot: 90, params: { R: 100 } }], wires: [{ id: 'w', points: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }] });
    const r = parseCircuitJSON(good);
    expect(r.ok).toBe(true);
    expect(parseCircuitJSON('{').ok).toBe(false);
    expect(parseCircuitJSON(JSON.stringify({ version: 2, components: [], wires: [] })).ok).toBe(false);
    expect(parseCircuitJSON(JSON.stringify({ version: 1, components: [{ id: 'X', kind: 'warp', x: 0, y: 0 }], wires: [] })).ok).toBe(false);
  });
});
