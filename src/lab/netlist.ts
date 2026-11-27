/**
 * Editör belgesinden (LabCircuit) motor netlistine dönüşüm.
 * Bağlantı kuralları:
 * - Aynı noktadaki pinler birbirine bağlıdır.
 * - Telin her köşe noktası/ucu, üzerine düştüğü pine bağlanır.
 * - Bir telin ucu (ya da köşesi) başka bir telin herhangi bir noktasına (köşe ya da doğru parçası üstü) değiyorsa bağlıdır (T bağlantısı).
 * - Uçsuz kesişen teller BAĞLI DEĞİLDİR (şema kuralı: “nokta varsa bağlı”).
 * Düğüm adları: GND'ye bağlı küme "0"; diğerleri "n1", "n2", ...
 */
import type { LabCircuit, NetlistMapping, GridPoint } from './types';
import type { Element } from '@/engine/types';
import { pinPositions } from './geometry';

const key = (p: GridPoint) => `${p.x},${p.y}`;

function onSegment(p: GridPoint, a: GridPoint, b: GridPoint): boolean {
  const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  if (Math.abs(cross) > 1e-9) return false;
  return p.x >= Math.min(a.x, b.x) - 1e-9 && p.x <= Math.max(a.x, b.x) + 1e-9 && p.y >= Math.min(a.y, b.y) - 1e-9 && p.y <= Math.max(a.y, b.y) + 1e-9;
}

class DSU {
  parent = new Map<string, string>();
  find(a: string): string {
    if (!this.parent.has(a)) this.parent.set(a, a);
    let r = a;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    let c = a;
    while (this.parent.get(c) !== r) { const n = this.parent.get(c)!; this.parent.set(c, r); c = n; }
    return r;
  }
  union(a: string, b: string) { const ra = this.find(a), rb = this.find(b); if (ra !== rb) this.parent.set(ra, rb); }
}

export function toNetlist(circuit: LabCircuit): NetlistMapping {
  const dsu = new DSU();
  const pinPos: Record<string, GridPoint> = {};
  for (const c of circuit.components) {
    pinPositions(c).forEach((p, i) => {
      const id = `${c.id}:${i}`;
      pinPos[id] = p;
      dsu.union(`pin:${id}`, `pt:${key(p)}`);
    });
  }
  for (const w of circuit.wires) {
    // Bir telin bütün noktaları kendi içinde bağlıdır
    w.points.forEach((p) => dsu.union(`wire:${w.id}`, `pt:${key(p)}`));
  }
  // T bağlantıları: bir telin köşe/uç noktası başka bir telin doğru parçası üzerinde
  for (const w of circuit.wires) {
    for (const p of w.points) {
      for (const o of circuit.wires) {
        if (o.id === w.id) continue;
        for (let i = 0; i < o.points.length - 1; i++) {
          if (onSegment(p, o.points[i], o.points[i + 1])) { dsu.union(`wire:${w.id}`, `wire:${o.id}`); break; }
        }
      }
    }
  }
  // Pin bir telin doğru parçası üzerinde duruyorsa da bağlıdır
  for (const [pid, p] of Object.entries(pinPos)) {
    for (const o of circuit.wires) {
      for (let i = 0; i < o.points.length - 1; i++) {
        if (onSegment(p, o.points[i], o.points[i + 1])) { dsu.union(`pin:${pid}`, `wire:${o.id}`); break; }
      }
    }
  }

  // Düğüm adları
  const groundRoots = new Set(circuit.components.filter((c) => c.kind === 'ground').map((c) => dsu.find(`pin:${c.id}:0`)));
  const names = new Map<string, string>();
  let n = 0;
  const nameOf = (root: string) => {
    if (groundRoots.has(root)) return '0';
    if (!names.has(root)) names.set(root, `n${++n}`);
    return names.get(root)!;
  };

  const pinNode: Record<string, string> = {};
  for (const pid of Object.keys(pinPos)) pinNode[pid] = nameOf(dsu.find(`pin:${pid}`));
  const wireNode: Record<string, string> = {};
  for (const w of circuit.wires) wireNode[w.id] = nameOf(dsu.find(`wire:${w.id}`));

  const elements: Element[] = circuit.components.map((c) => {
    const params = { ...c.params };
    if (c.kind === 'resistor' && params.Pmax === undefined && c.pkg) {
      const pm = PACKAGE_PMAX[c.pkg];
      if (pm !== undefined) params.Pmax = pm;
    }
    return {
      id: c.id,
      kind: c.kind,
      nodes: pinPositions(c).map((_, i) => pinNode[`${c.id}:${i}`]),
      params,
      label: c.label,
    };
  });
  return { netlist: { elements }, pinNode, wireNode };
}

/** Kılıf güç sınırları (Slayt 8; bacaklı dirençler deney slaytlarından) */
export const PACKAGE_PMAX: Record<string, number> = {
  '0603': 0.1,
  '0805': 0.125,
  '1206': 0.25,
  'THT-0.25W': 0.25,
  'THT-0.5W': 0.5,
  'THT-1W': 1,
  'THT-5W': 5,
};
