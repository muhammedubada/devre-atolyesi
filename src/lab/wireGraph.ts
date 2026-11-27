/**
 * Tel ağı ve tel akımları.
 *
 * Teller, netlist.ts'deki bağlantı kurallarıyla aynı şekilde bir grafa çevrilir: köşeler (tel noktaları ve pinler),
 * kenarlar (tellerin doğru parçaları; üstüne düşen her köşe noktasında bölünür). Uçsuz kesişmeler köşe oluşturmaz.
 *
 * Tel akımı yaklaşımı: motor yalnızca eleman akımlarını verir. Her pinin tel ağına verdiği akım bilinir (KCL kaynağı).
 * Bir ağaç biçimli tel ağında her kenarın akımı KCL ile tek türlüdür. Döngülü ağlarda (aynı düğümde paralel teller)
 * akım tek türlü değildir; bu durumda her tel parçası boyuyla orantılı küçük bir direnç gibi düşünülür ve
 * akım "en az enerji" çözümüyle (ağırlıklı en küçük kareler = Laplace denklemi) dağıtılır. Ağaçta bu çözüm KCL'nin
 * tek çözümüyle aynıdır. GND pinleri ortak 0 potansiyel kabul edilir: ayrı yerlerdeki GND sembolleri arasındaki
 * dönüş akımı ("toprak üzerinden") her ağın kendi GND pinlerine dağılır.
 */
import type { LabCircuit, GridPoint } from './types';
import { pinPositions } from './geometry';

const key = (p: GridPoint) => `${p.x},${p.y}`;

function onSegment(p: GridPoint, a: GridPoint, b: GridPoint): boolean {
  const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  if (Math.abs(cross) > 1e-9) return false;
  return p.x >= Math.min(a.x, b.x) - 1e-9 && p.x <= Math.max(a.x, b.x) + 1e-9 && p.y >= Math.min(a.y, b.y) - 1e-9 && p.y <= Math.max(a.y, b.y) + 1e-9;
}

export interface GraphEdge {
  wireId: string;
  a: number; // köşe indisi
  b: number;
  len: number;
}

export interface WireGraph {
  points: GridPoint[];
  index: Map<string, number>;
  edges: GraphEdge[];
  /** köşe → bağlı pin anahtarları (`${id}:${pin}`) */
  pinsAt: Map<number, string[]>;
  /** GND pinlerinin köşeleri */
  groundVertices: Set<number>;
  /** Her köşenin bağlı bileşen numarası */
  comp: number[];
  compCount: number;
}

export function buildWireGraph(circuit: LabCircuit): WireGraph {
  const points: GridPoint[] = [];
  const index = new Map<string, number>();
  const add = (p: GridPoint) => {
    const k = key(p);
    let i = index.get(k);
    if (i === undefined) { i = points.length; points.push({ x: p.x, y: p.y }); index.set(k, i); }
    return i;
  };
  const pinsAt = new Map<number, string[]>();
  const groundVertices = new Set<number>();
  for (const c of circuit.components) {
    pinPositions(c).forEach((p, i) => {
      const v = add(p);
      const arr = pinsAt.get(v) ?? [];
      arr.push(`${c.id}:${i}`);
      pinsAt.set(v, arr);
      if (c.kind === 'ground') groundVertices.add(v);
    });
  }
  for (const w of circuit.wires) w.points.forEach(add);

  const edges: GraphEdge[] = [];
  for (const w of circuit.wires) {
    for (let s = 0; s < w.points.length - 1; s++) {
      const A = w.points[s], B = w.points[s + 1];
      if (A.x === B.x && A.y === B.y) continue;
      // Parçanın üzerindeki bütün köşeler (uçlar dahil), A'dan uzaklığa göre sıralı
      const on: { i: number; t: number }[] = [];
      const L = Math.hypot(B.x - A.x, B.y - A.y);
      points.forEach((p, i) => {
        if (onSegment(p, A, B)) on.push({ i, t: Math.hypot(p.x - A.x, p.y - A.y) / L });
      });
      on.sort((m, n) => m.t - n.t);
      for (let k = 0; k < on.length - 1; k++) {
        const len = (on[k + 1].t - on[k].t) * L;
        if (len > 1e-9) edges.push({ wireId: w.id, a: on[k].i, b: on[k + 1].i, len });
      }
    }
  }

  // Bağlı bileşenler (tel kenarları üzerinden)
  const comp = new Array(points.length).fill(-1);
  const adj: number[][] = points.map(() => []);
  for (const e of edges) { adj[e.a].push(e.b); adj[e.b].push(e.a); }
  let compCount = 0;
  for (let i = 0; i < points.length; i++) {
    if (comp[i] !== -1) continue;
    const stack = [i];
    comp[i] = compCount;
    while (stack.length) {
      const v = stack.pop()!;
      for (const u of adj[v]) if (comp[u] === -1) { comp[u] = compCount; stack.push(u); }
    }
    compCount++;
  }
  return { points, index, edges, pinsAt, groundVertices, comp, compCount };
}

/** Bir köşedeki bağlantı sayısı (tel kenarları + pinler); ≥ 3 ise şemada bağlantı noktası çizilir */
export function junctions(g: WireGraph): GridPoint[] {
  const deg = new Array(g.points.length).fill(0);
  for (const e of g.edges) { deg[e.a]++; deg[e.b]++; }
  for (const [v, pins] of g.pinsAt) deg[v] += pins.length;
  const out: GridPoint[] = [];
  deg.forEach((d, i) => { if (d >= 3) out.push(g.points[i]); });
  return out;
}

export interface EdgeCurrent {
  wireId: string;
  /** Akım yönünde başlangıç → bitiş (ızgara birimi) */
  from: GridPoint;
  to: GridPoint;
  /** Büyüklük (A, ≥ 0) */
  i: number;
}

/**
 * Tel parçalarındaki akımlar.
 * @param pinInflow pin anahtarı → o pinden parçanın İÇİNE giren akım (A). Tel ağına verilen akım bunun eksisidir.
 */
export function wireCurrents(g: WireGraph, pinInflow: (pinKey: string) => number): EdgeCurrent[] {
  const n = g.points.length;
  const inj = new Float64Array(n);
  for (const [v, pins] of g.pinsAt) for (const pk of pins) inj[v] -= pinInflow(pk) || 0;

  const phi = new Float64Array(n);
  // Bileşen başına çöz
  const byComp: number[][] = Array.from({ length: g.compCount }, () => []);
  for (let i = 0; i < n; i++) byComp[g.comp[i]].push(i);
  const edgesByComp: GraphEdge[][] = Array.from({ length: g.compCount }, () => []);
  for (const e of g.edges) edgesByComp[g.comp[e.a]].push(e);

  for (let c = 0; c < g.compCount; c++) {
    const verts = byComp[c];
    const es = edgesByComp[c];
    if (!es.length) continue;
    // Referans: GND köşeleri (hepsi 0), yoksa ilk köşe
    const fixed = new Set(verts.filter((v) => g.groundVertices.has(v)));
    if (!fixed.size) fixed.add(verts[0]);
    const free = verts.filter((v) => !fixed.has(v));
    const m = free.length;
    if (!m) continue;
    const col = new Map<number, number>();
    free.forEach((v, k) => col.set(v, k));
    const A = Array.from({ length: m }, () => new Float64Array(m + 1));
    for (const e of es) {
      const gc = 1 / e.len;
      const ia = col.get(e.a), ib = col.get(e.b);
      if (ia !== undefined) { A[ia][ia] += gc; if (ib !== undefined) A[ia][ib] -= gc; }
      if (ib !== undefined) { A[ib][ib] += gc; if (ia !== undefined) A[ib][ia] -= gc; }
    }
    free.forEach((v, k) => { A[k][m] = inj[v]; });
    const x = gaussSolve(A, m);
    free.forEach((v, k) => { phi[v] = x[k]; });
  }

  return g.edges.map((e) => {
    const flow = (phi[e.a] - phi[e.b]) / e.len; // a → b
    const pa = g.points[e.a], pb = g.points[e.b];
    return flow >= 0 ? { wireId: e.wireId, from: pa, to: pb, i: flow } : { wireId: e.wireId, from: pb, to: pa, i: -flow };
  });
}

function gaussSolve(A: Float64Array[], m: number): Float64Array {
  for (let c = 0; c < m; c++) {
    let piv = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (Math.abs(A[piv][c]) < 1e-15) continue; // bağımsız (asılı) köşe
    if (piv !== c) { const t = A[c]; A[c] = A[piv]; A[piv] = t; }
    for (let r = 0; r < m; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      if (f === 0) continue;
      for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k];
    }
  }
  const x = new Float64Array(m);
  for (let r = 0; r < m; r++) x[r] = Math.abs(A[r][r]) < 1e-15 ? 0 : A[r][m] / A[r][r];
  return x;
}

/** Düğüm gerilimi etiketinin yeri: o düğümün en uzun yatay tel parçasının ortası (yoksa dikey, yoksa pin) */
export function voltageAnchors(g: WireGraph, wireNode: Record<string, string>, pinNode: Record<string, string>): { node: string; at: GridPoint; horizontal: boolean }[] {
  const best = new Map<string, { at: GridPoint; score: number; horizontal: boolean }>();
  for (const e of g.edges) {
    const node = wireNode[e.wireId];
    if (!node || node === '0') continue;
    const a = g.points[e.a], b = g.points[e.b];
    const horizontal = a.y === b.y;
    const score = e.len + (horizontal ? 1000 : 0);
    const cur = best.get(node);
    if (!cur || score > cur.score) best.set(node, { at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, score, horizontal });
  }
  // Telsiz düğümler: yalnızca birden çok pinin doğrudan birleştiği yerlerde (tek, boşta kalan pinde etiket yok)
  for (const [v, pins] of g.pinsAt) {
    if (pins.length < 2) continue;
    const node = pinNode[pins[0]];
    if (!node || node === '0' || best.has(node)) continue;
    best.set(node, { at: g.points[v], score: 0, horizontal: true });
  }
  return [...best.entries()].map(([node, b]) => ({ node, at: b.at, horizontal: b.horizontal }));
}
