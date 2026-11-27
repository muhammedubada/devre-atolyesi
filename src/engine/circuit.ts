/**
 * Netlistin derlenmesi (düğüm/dal indeksleri), topoloji denetimleri (GND, kısa devre, askıdaki düğüm),
 * MNA damgalama ve parça parça doğrusal durum yinelemesi.
 */
import type { Element, Netlist, NodeId, SimError } from './types';
import { MnaSystem } from './mna';
import {
  DEFAULTS, param, resistance, diodeVf, diodeRon, zenerVz, nmosParams,
  isDiodeLike, isSwitchLike, OFF, ON, FWD, REV,
} from './models';
import { errors } from './messages';

export interface Compiled {
  elements: Element[];
  /** Her eleman için düğüm indeksleri (-1 = GND) */
  pins: Int32Array[];
  /** Her eleman için dal akımı değişkeni indeksi (-1 = yok) */
  branch: Int32Array;
  /** GND dışındaki düğümler */
  nodeNames: NodeId[];
  /** Çıktıya yazılacak bütün düğümler (GND düğümleri dahil) */
  allNodes: NodeId[];
  nodeIndex: Map<NodeId, number>;
  nNodes: number;
  size: number;
  /** PWL durumlu elemanlar (diyotlar, zener, nmos) */
  pwlIdx: number[];
}

const PIN_COUNT: Record<Element['kind'], number> = {
  vsource: 2, ground: 1, resistor: 2, capacitor: 2, switch: 2, button: 2, diode: 2, schottky: 2,
  zener: 2, led: 2, nmos: 3, load: 2, inductor: 2, voltmeter: 2, ammeter: 2,
};

export function compile(net: Netlist): { c: Compiled } | { error: SimError } {
  const elements = net?.elements ?? [];
  if (!elements.some((e) => e.kind !== 'ground')) return { error: errors.empty() };
  const grounds = new Set<NodeId>();
  for (const e of elements) if (e.kind === 'ground' && e.nodes[0] !== undefined) grounds.add(e.nodes[0]);
  if (grounds.size === 0) return { error: errors.noGround() };

  const nodeIndex = new Map<NodeId, number>();
  const nodeNames: NodeId[] = [];
  const allNodes: NodeId[] = [];
  const seen = new Set<NodeId>();
  const pins: Int32Array[] = [];
  for (const e of elements) {
    const cnt = PIN_COUNT[e.kind] ?? e.nodes.length;
    const arr = new Int32Array(cnt);
    for (let i = 0; i < cnt; i++) {
      // Eksik pin: kendine ait (askıda) bir düğüm say
      const name = e.nodes[i] ?? `${e.id}:${i}`;
      if (!seen.has(name)) { seen.add(name); allNodes.push(name); }
      if (grounds.has(name)) { arr[i] = -1; continue; }
      let idx = nodeIndex.get(name);
      if (idx === undefined) { idx = nodeNames.length; nodeIndex.set(name, idx); nodeNames.push(name); }
      arr[i] = idx;
    }
    pins.push(arr);
  }
  const nNodes = nodeNames.length;
  const branch = new Int32Array(elements.length).fill(-1);
  let k = nNodes;
  const pwlIdx: number[] = [];
  elements.forEach((e, i) => {
    if (e.kind === 'vsource' || e.kind === 'ammeter') branch[i] = k++;
    if (isDiodeLike(e.kind) || e.kind === 'zener' || e.kind === 'nmos') pwlIdx.push(i);
  });
  return { c: { elements, pins, branch, nodeNames, allNodes, nodeIndex, nNodes, size: k, pwlIdx } };
}

class DSU {
  p: Int32Array;
  constructor(n: number) { this.p = new Int32Array(n); for (let i = 0; i < n; i++) this.p[i] = i; }
  find(a: number): number { while (this.p[a] !== a) { this.p[a] = this.p[this.p[a]]; a = this.p[a]; } return a; }
  union(a: number, b: number) { this.p[this.find(a)] = this.find(b); }
}

/** GND = nNodes indeksli tek düğüm olarak */
const g = (c: Compiled, i: number) => (i < 0 ? c.nNodes : i);

/**
 * İdeal kaynak kısa devre denetimi. closed[k]: anahtar/buton k kapalı mı.
 * Sıfır dirençli kenarlar: ampermetre, kapalı anahtar/buton.
 */
export function checkShorts(c: Compiled, closed: Uint8Array): SimError | null {
  const zero = new DSU(c.nNodes + 1);
  const zeroEdges: number[] = [];
  c.elements.forEach((e, k) => {
    if (e.kind === 'ammeter' || (isSwitchLike(e.kind) && closed[k])) {
      zero.union(g(c, c.pins[k][0]), g(c, c.pins[k][1]));
      zeroEdges.push(k);
    }
  });
  const sources: number[] = [];
  c.elements.forEach((e, k) => { if (e.kind === 'vsource') sources.push(k); });
  for (const k of sources) {
    const e = c.elements[k];
    const a = g(c, c.pins[k][0]), b = g(c, c.pins[k][1]);
    if (e.nodes[0] === e.nodes[1] || a === b) return errors.shortSelf(e.id, e.label);
    if (zero.find(a) === zero.find(b)) {
      const root = zero.find(a);
      const path = zeroEdges.filter((z) => zero.find(g(c, c.pins[z][0])) === root).map((z) => c.elements[z].id);
      return errors.shortPath(e.id, e.label, path);
    }
  }
  // Kaynak döngüleri (paralel ideal kaynaklar)
  const loop = new DSU(c.nNodes + 1);
  for (let i = 0; i < loop.p.length; i++) loop.p[i] = zero.find(i);
  const used: number[] = [];
  for (const k of sources) {
    const a = loop.find(g(c, c.pins[k][0])), b = loop.find(g(c, c.pins[k][1]));
    if (a === b) {
      const root = a;
      const ids = [...used.filter((u) => loop.find(g(c, c.pins[u][0])) === root), k];
      return errors.sourceLoop(ids.map((u) => c.elements[u].id), ids.map((u) => c.elements[u].label || c.elements[u].id));
    }
    loop.union(a, b);
    used.push(k);
  }
  return null;
}

/**
 * GND'ye hiçbir iletken yolu olmayan düğümler. includeCaps: zaman analizinde kondansatör de yol sayılır.
 * Voltmetre ve MOSFET gate'i yol sayılmaz.
 */
export function findFloating(c: Compiled, includeCaps: boolean): SimError | null {
  const d = new DSU(c.nNodes + 1);
  c.elements.forEach((e, k) => {
    const p = c.pins[k];
    switch (e.kind) {
      case 'ground': case 'voltmeter': return;
      case 'capacitor': if (!includeCaps) return; break;
      case 'nmos': d.union(g(c, p[1]), g(c, p[2])); return;
    }
    d.union(g(c, p[0]), g(c, p[1]));
  });
  const groundRoot = d.find(c.nNodes);
  const floatingNodes = new Set<number>();
  for (let i = 0; i < c.nNodes; i++) if (d.find(i) !== groundRoot) floatingNodes.add(i);
  if (floatingNodes.size === 0) return null;
  const ids = c.elements.filter((e, k) => e.kind !== 'ground' && Array.from(c.pins[k]).some((n) => floatingNodes.has(n))).map((e) => e.id);
  return errors.floating(ids);
}

/** Bir çözümdeki dinamik durum */
export interface SimState {
  /** true: zaman analizi (geri Euler), false: DC */
  tran: boolean;
  /** Geri Euler adımı (s) */
  h: number;
  /** Anahtar/buton kapalı mı */
  closed: Uint8Array;
  /** PWL durumları (diyot: OFF/ON, zener: OFF/FWD/REV, nmos: OFF/ON) */
  pwl: Uint8Array;
  /** Bir önceki adımdaki kondansatör gerilimi / bobin akımı */
  capV: Float64Array;
  indI: Float64Array;
}

export function newState(c: Compiled, tran: boolean, h: number): SimState {
  const n = c.elements.length;
  return { tran, h, closed: new Uint8Array(n), pwl: new Uint8Array(n), capV: new Float64Array(n), indI: new Float64Array(n) };
}

/** Bir eleman için doğrusal model: i_ab = G·v_ab + J  (iki uçlu; nmos için drain-source) */
function linearModel(c: Compiled, st: SimState, k: number): { G: number; J: number } | null {
  const e = c.elements[k];
  switch (e.kind) {
    case 'resistor': case 'load': return { G: 1 / resistance(e), J: 0 };
    case 'switch': case 'button': return { G: st.closed[k] ? 1 / DEFAULTS.R_SWITCH_ON : 1 / DEFAULTS.R_OFF, J: 0 };
    case 'diode': case 'schottky': case 'led': {
      if (st.pwl[k] === ON) { const G = 1 / diodeRon(e); return { G, J: -G * diodeVf(e) }; }
      return { G: 1 / DEFAULTS.R_OFF, J: 0 };
    }
    case 'zener': {
      const G = 1 / diodeRon(e);
      if (st.pwl[k] === FWD) return { G, J: -G * diodeVf(e) };
      if (st.pwl[k] === REV) return { G, J: G * zenerVz(e) };
      return { G: 1 / DEFAULTS.R_OFF, J: 0 };
    }
    case 'nmos': {
      const { rdson } = nmosParams(e);
      return { G: st.pwl[k] === ON ? 1 / rdson : 1 / DEFAULTS.R_OFF, J: 0 };
    }
    case 'capacitor': {
      if (!st.tran) return null;
      const G = Math.max(param(e, 'C', 0), 0) / st.h;
      return { G, J: -G * st.capV[k] };
    }
    case 'inductor': {
      if (!st.tran) return { G: 1 / DEFAULTS.R_INDUCTOR_DC, J: 0 };
      const L = param(e, 'L', 0);
      if (!(L > 0)) return { G: 1 / DEFAULTS.R_INDUCTOR_DC, J: 0 };
      return { G: st.h / L, J: st.indI[k] };
    }
    default: return null;
  }
}

/** Damgalama için iki uç (nmos: drain, source) */
function terminals(c: Compiled, k: number): [number, number] {
  const p = c.pins[k];
  return c.elements[k].kind === 'nmos' ? [p[1], p[2]] : [p[0], p[1]];
}

export function assemble(c: Compiled, st: SimState, sys: MnaSystem): void {
  sys.reset();
  for (let i = 0; i < c.nNodes; i++) sys.stampShunt(i, DEFAULTS.GMIN);
  c.elements.forEach((e, k) => {
    if (e.kind === 'vsource') { sys.stampVoltageSource(c.pins[k][0], c.pins[k][1], c.branch[k], param(e, 'V', 0)); return; }
    if (e.kind === 'ammeter') { sys.stampVoltageSource(c.pins[k][0], c.pins[k][1], c.branch[k], 0); return; }
    const m = linearModel(c, st, k);
    if (!m) return;
    const [a, b] = terminals(c, k);
    sys.stampTwoTerminal(a, b, m.G, m.J);
  });
}

export const nodeV = (x: Float64Array, i: number) => (i < 0 ? 0 : x[i]);

/** Elemanın akımı (nodes[0]→nodes[1]; nmos drain→source; vsource artı uçtan devreye) ve gerilimi. */
export function elementIV(c: Compiled, st: SimState, x: Float64Array, k: number): { i: number; v: number } {
  const e = c.elements[k];
  const p = c.pins[k];
  if (e.kind === 'ground') return { i: 0, v: 0 };
  if (e.kind === 'vsource') return { i: -x[c.branch[k]], v: nodeV(x, p[0]) - nodeV(x, p[1]) };
  if (e.kind === 'ammeter') return { i: x[c.branch[k]], v: nodeV(x, p[0]) - nodeV(x, p[1]) };
  const [a, b] = terminals(c, k);
  const v = nodeV(x, a) - nodeV(x, b);
  const m = linearModel(c, st, k);
  return { i: m ? m.G * v + m.J : 0, v };
}

const VTOL = 1e-9;

/** PWL tutarlılık: elemanın çözümle uyumlu durumu ve ihlal büyüklüğü (V). */
function desiredState(c: Compiled, st: SimState, x: Float64Array, k: number): { s: number; viol: number } {
  const e = c.elements[k];
  const p = c.pins[k];
  const cur = st.pwl[k];
  if (e.kind === 'nmos') {
    const vgs = nodeV(x, p[0]) - nodeV(x, p[2]);
    const { vth } = nmosParams(e);
    const s = vgs >= vth ? ON : OFF;
    return { s, viol: Math.abs(vgs - vth) };
  }
  const v = nodeV(x, p[0]) - nodeV(x, p[1]);
  const vf = diodeVf(e);
  if (e.kind === 'zener') {
    const vz = zenerVz(e);
    let s = OFF;
    if (v > vf + VTOL) s = FWD; else if (v < -vz - VTOL) s = REV;
    else if (cur === FWD && v >= vf - VTOL) s = FWD;
    else if (cur === REV && v <= -vz + VTOL) s = REV;
    const viol = s === FWD ? Math.abs(v - vf) : s === REV ? Math.abs(v + vz) : Math.min(Math.abs(v - vf), Math.abs(v + vz));
    return { s, viol };
  }
  let s = cur;
  if (v > vf + VTOL) s = ON; else if (v < vf - VTOL) s = OFF;
  return { s, viol: Math.abs(v - vf) };
}

/**
 * PWL durum yinelemesi: tahmin et, çöz, tutarlılığı denetle. st.pwl yerinde güncellenir.
 */
export function solvePWL(c: Compiled, st: SimState, sys: MnaSystem): { x: Float64Array } | { error: SimError } {
  const changed: number[] = [];
  for (let iter = 0; iter < DEFAULTS.MAX_ITER; iter++) {
    assemble(c, st, sys);
    const x = sys.solve();
    if (!x) return { error: errors.singular() };
    changed.length = 0;
    let worst = -1, worstViol = -1, worstState = 0;
    for (const k of c.pwlIdx) {
      const d = desiredState(c, st, x, k);
      if (d.s !== st.pwl[k]) {
        changed.push(k);
        if (d.viol > worstViol) { worstViol = d.viol; worst = k; worstState = d.s; }
      }
    }
    if (changed.length === 0) return { x };
    if (iter < DEFAULTS.MAX_ITER / 2) {
      for (const k of changed) st.pwl[k] = desiredState(c, st, x, k).s;
    } else {
      // Salınımı kırmak için yalnızca en çok ihlal eden elemanı değiştir
      st.pwl[worst] = worstState;
    }
  }
  return { error: errors.noConvergence(changed.map((k) => c.elements[k].id)) };
}
