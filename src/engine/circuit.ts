/**
 * Netlistin derlenmesi (düğüm/dal indeksleri), topoloji denetimleri (GND, kısa devre, askıdaki düğüm),
 * MNA damgalama ve parça parça doğrusal durum yinelemesi.
 */
import type { Element, Netlist, NodeId, SimError } from './types';
import { MnaSystem } from './mna';
import {
  DEFAULTS, param, resistance, diodeVf, diodeRon, zenerVz, nmosParams, pmosParams, bjtParams, potParams, fuseParams, relayParams,
  pulseValue, isDiodeLike, isSwitchLike, isBjt, isVSourceLike, OFF, ON, FWD, REV,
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
  /** PWL durumlu elemanlar (diyotlar, zener, nmos, pmos, npn, pnp, röle) */
  pwlIdx: number[];
  /** Sigortalar (çözümden sonra denetlenir) */
  fuseIdx: number[];
  /** Röleler */
  relayIdx: number[];
}

/** BJT bölge kodları (st.pwl) */
export const BJT_OFF = 0, BJT_ACTIVE = 1, BJT_SAT = 2;

const PIN_COUNT: Record<Element['kind'], number> = {
  vsource: 2, ground: 1, resistor: 2, capacitor: 2, switch: 2, button: 2, diode: 2, schottky: 2,
  zener: 2, led: 2, nmos: 3, load: 2, inductor: 2, voltmeter: 2, ammeter: 2,
  npn: 3, pnp: 3, pmos: 3, potentiometer: 3, isource: 2, pulse: 2, fuse: 2, relay: 4, ecap: 2, buzzer: 2, motor: 2,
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
  const fuseIdx: number[] = [];
  const relayIdx: number[] = [];
  elements.forEach((e, i) => {
    if (isVSourceLike(e.kind) || e.kind === 'ammeter') branch[i] = k++;
    if (isDiodeLike(e.kind) || e.kind === 'zener' || e.kind === 'nmos' || e.kind === 'pmos' || isBjt(e.kind) || e.kind === 'relay') pwlIdx.push(i);
    if (e.kind === 'fuse') fuseIdx.push(i);
    if (e.kind === 'relay') relayIdx.push(i);
  });
  return { c: { elements, pins, branch, nodeNames, allNodes, nodeIndex, nNodes, size: k, pwlIdx, fuseIdx, relayIdx } };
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
 * Sıfır dirençli kenarlar: ampermetre, kapalı anahtar/buton, kapalı röle kontağı (closed[k], pin 2–3).
 */
export function checkShorts(c: Compiled, closed: Uint8Array): SimError | null {
  const zero = new DSU(c.nNodes + 1);
  const zeroEdges: number[] = [];
  c.elements.forEach((e, k) => {
    if (e.kind === 'ammeter' || (isSwitchLike(e.kind) && closed[k])) {
      zero.union(g(c, c.pins[k][0]), g(c, c.pins[k][1]));
      zeroEdges.push(k);
    } else if (e.kind === 'relay' && closed[k]) {
      zero.union(g(c, c.pins[k][2]), g(c, c.pins[k][3]));
      zeroEdges.push(k);
    }
  });
  const sources: number[] = [];
  c.elements.forEach((e, k) => { if (isVSourceLike(e.kind)) sources.push(k); });
  for (const k of sources) {
    const e = c.elements[k];
    const a = g(c, c.pins[k][0]), b = g(c, c.pins[k][1]);
    if (e.nodes[0] === e.nodes[1] || a === b) return errors.shortSelf(e.id, e.label);
    if (zero.find(a) === zero.find(b)) {
      const root = zero.find(a);
      const path = zeroEdges.filter((z) => zero.find(g(c, c.pins[z][c.elements[z].kind === 'relay' ? 2 : 0])) === root).map((z) => c.elements[z].id);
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
 * Voltmetre, akım kaynağı, MOSFET gate'i ve BJT bazı yol sayılmaz.
 * relayClosed: verilirse röle kontağı yalnızca kapalıyken yol sayılır; verilmezse her zaman yol sayılır.
 */
export function findFloating(c: Compiled, includeCaps: boolean, relayClosed?: Uint8Array): SimError | null {
  const d = new DSU(c.nNodes + 1);
  c.elements.forEach((e, k) => {
    const p = c.pins[k];
    switch (e.kind) {
      case 'ground': case 'voltmeter': case 'isource': return;
      case 'capacitor': case 'ecap': if (!includeCaps) return; break;
      case 'nmos': case 'pmos': d.union(g(c, p[1]), g(c, p[2])); return;
      case 'npn': case 'pnp': d.union(g(c, p[1]), g(c, p[2])); return;
      case 'potentiometer': d.union(g(c, p[0]), g(c, p[1])); d.union(g(c, p[1]), g(c, p[2])); return;
      case 'relay':
        d.union(g(c, p[0]), g(c, p[1]));
        if (!relayClosed || relayClosed[k]) d.union(g(c, p[2]), g(c, p[3]));
        return;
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
  /** PWL durumları (diyot: OFF/ON, zener: OFF/FWD/REV, nmos/pmos: OFF/ON, BJT: kesim/aktif/doyum, röle kontağı: OFF/ON) */
  pwl: Uint8Array;
  /** Bir önceki adımdaki kondansatör gerilimi / bobin akımı */
  capV: Float64Array;
  indI: Float64Array;
  /** Zaman (s); DC'de null (kare dalga t = 0 değerini verir) */
  time: number | null;
  /** Sigorta attı mı (kalıcı) ve attığı andaki akım */
  blown: Uint8Array;
  blowI: Float64Array;
}

export function newState(c: Compiled, tran: boolean, h: number): SimState {
  const n = c.elements.length;
  return {
    tran, h, closed: new Uint8Array(n), pwl: new Uint8Array(n), capV: new Float64Array(n), indI: new Float64Array(n),
    time: null, blown: new Uint8Array(n), blowI: new Float64Array(n),
  };
}

/** Bir eleman için doğrusal model: i_ab = G·v_ab + J  (iki uçlu; nmos için drain-source) */
function linearModel(c: Compiled, st: SimState, k: number): { G: number; J: number } | null {
  const e = c.elements[k];
  switch (e.kind) {
    case 'resistor': case 'load': case 'buzzer': case 'motor': return { G: 1 / resistance(e), J: 0 };
    case 'fuse': { const f = fuseParams(e); return { G: st.blown[k] ? 1 / DEFAULTS.R_OFF : 1 / f.r, J: 0 }; }
    case 'isource': return { G: 0, J: -param(e, 'I', 0) };
    case 'pmos': {
      const { rdson } = pmosParams(e);
      return { G: st.pwl[k] === ON ? 1 / rdson : 1 / DEFAULTS.R_OFF, J: 0 };
    }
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
    case 'capacitor': case 'ecap': {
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

/** Damgalama için iki uç (nmos: drain, source; pmos: source, drain) */
function terminals(c: Compiled, k: number): [number, number] {
  const p = c.pins[k];
  const kind = c.elements[k].kind;
  return kind === 'nmos' ? [p[1], p[2]] : kind === 'pmos' ? [p[2], p[1]] : [p[0], p[1]];
}

/**
 * BJT'nin cihaz yönlü uçları: d = baz-emiter eklemi (anot, katot), o = çıkış (kollektör–emiter) akımının yönü.
 * npn: d = (B, E), o = (C, E). pnp: d = (E, B), o = (E, C). Böylece iki tür aynı denklemlerle çözülür.
 */
function bjtTerminals(c: Compiled, k: number): { dA: number; dK: number; oA: number; oK: number } {
  const [b, col, em] = c.pins[k];
  return c.elements[k].kind === 'npn' ? { dA: b, dK: em, oA: col, oK: em } : { dA: em, dK: b, oA: em, oK: col };
}

function stampBjt(c: Compiled, st: SimState, sys: MnaSystem, k: number): void {
  const e = c.elements[k];
  const bp = bjtParams(e);
  const { dA, dK, oA, oK } = bjtTerminals(c, k);
  const s = st.pwl[k];
  if (s === BJT_OFF) {
    sys.stampTwoTerminal(dA, dK, 1 / DEFAULTS.R_OFF);
    sys.stampTwoTerminal(oA, oK, 1 / DEFAULTS.R_OFF);
    return;
  }
  const G = 1 / bp.ron;
  sys.stampTwoTerminal(dA, dK, G, -G * bp.vbe);
  if (s === BJT_ACTIVE) sys.stampVCCS(oA, oK, dA, dK, bp.beta * G, -bp.beta * G * bp.vbe);
  else sys.stampTwoTerminal(oA, oK, G, -G * bp.vcesat);
}

/** BJT akımları (cihaz yönünde): ib (npn: baza giren, pnp: bazdan çıkan), ic (npn: kollektöre giren, pnp: kollektörden çıkan) */
export function bjtIV(c: Compiled, st: SimState, x: Float64Array, k: number) {
  const bp = bjtParams(c.elements[k]);
  const { dA, dK, oA, oK } = bjtTerminals(c, k);
  const vd = nodeV(x, dA) - nodeV(x, dK);
  const vo = nodeV(x, oA) - nodeV(x, oK);
  const s = st.pwl[k];
  if (s === BJT_OFF) return { vd, vo, ib: vd / DEFAULTS.R_OFF, ic: vo / DEFAULTS.R_OFF };
  const G = 1 / bp.ron;
  const ib = G * (vd - bp.vbe);
  const ic = s === BJT_ACTIVE ? bp.beta * ib : G * (vo - bp.vcesat);
  return { vd, vo, ib, ic };
}

export function assemble(c: Compiled, st: SimState, sys: MnaSystem): void {
  sys.reset();
  for (let i = 0; i < c.nNodes; i++) sys.stampShunt(i, DEFAULTS.GMIN);
  c.elements.forEach((e, k) => {
    const p = c.pins[k];
    switch (e.kind) {
      case 'vsource': sys.stampVoltageSource(p[0], p[1], c.branch[k], param(e, 'V', 0)); return;
      case 'pulse': sys.stampVoltageSource(p[0], p[1], c.branch[k], pulseValue(e, st.time)); return;
      case 'ammeter': sys.stampVoltageSource(p[0], p[1], c.branch[k], 0); return;
      case 'npn': case 'pnp': stampBjt(c, st, sys, k); return;
      case 'potentiometer': {
        const pp = potParams(e);
        sys.stampTwoTerminal(p[0], p[1], 1 / pp.r1);
        sys.stampTwoTerminal(p[1], p[2], 1 / pp.r2);
        return;
      }
      case 'relay': {
        const rp = relayParams(e);
        sys.stampTwoTerminal(p[0], p[1], 1 / rp.rcoil);
        sys.stampTwoTerminal(p[2], p[3], st.pwl[k] === ON ? 1 / DEFAULTS.R_SWITCH_ON : 1 / DEFAULTS.R_OFF);
        return;
      }
    }
    const m = linearModel(c, st, k);
    if (!m) return;
    const [a, b] = terminals(c, k);
    sys.stampTwoTerminal(a, b, m.G, m.J);
  });
}

export const nodeV = (x: Float64Array, i: number) => (i < 0 ? 0 : x[i]);

/**
 * Elemanın akımı (nodes[0]→nodes[1]; nmos drain→source; pmos source→drain; vsource/pulse/isource artı (çıkış) uçtan devreye;
 * BJT kollektör akımı) ve gerilimi. aux: çok uçlu elemanların ek akımları.
 */
export function elementIV(c: Compiled, st: SimState, x: Float64Array, k: number): { i: number; v: number; aux?: Record<string, number> } {
  const e = c.elements[k];
  const p = c.pins[k];
  if (e.kind === 'ground') return { i: 0, v: 0 };
  if (isVSourceLike(e.kind)) return { i: -x[c.branch[k]], v: nodeV(x, p[0]) - nodeV(x, p[1]) };
  if (e.kind === 'ammeter') return { i: x[c.branch[k]], v: nodeV(x, p[0]) - nodeV(x, p[1]) };
  if (e.kind === 'isource') return { i: param(e, 'I', 0), v: nodeV(x, p[0]) - nodeV(x, p[1]) };
  if (e.kind === 'npn' || e.kind === 'pnp') {
    const b = bjtIV(c, st, x, k);
    return { i: b.ic, v: b.vo, aux: { ib: b.ib, vbe: b.vd } };
  }
  if (e.kind === 'potentiometer') {
    const pp = potParams(e);
    const v0 = nodeV(x, p[0]), vw = nodeV(x, p[1]), v2 = nodeV(x, p[2]);
    const i1 = (v0 - vw) / pp.r1, i2 = (vw - v2) / pp.r2;
    return { i: i1, v: v0 - v2, aux: { iw: i2 - i1, vw: vw - v2, i2, p: i1 * i1 * pp.r1 + i2 * i2 * pp.r2 } };
  }
  if (e.kind === 'relay') {
    const rp = relayParams(e);
    const v = nodeV(x, p[0]) - nodeV(x, p[1]);
    const gc = st.pwl[k] === ON ? 1 / DEFAULTS.R_SWITCH_ON : 1 / DEFAULTS.R_OFF;
    return { i: v / rp.rcoil, v, aux: { ic: gc * (nodeV(x, p[2]) - nodeV(x, p[3])) } };
  }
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
  if (e.kind === 'pmos') {
    const vsg = nodeV(x, p[2]) - nodeV(x, p[0]);
    const { vth } = pmosParams(e);
    return { s: vsg >= vth ? ON : OFF, viol: Math.abs(vsg - vth) };
  }
  if (e.kind === 'npn' || e.kind === 'pnp') {
    const bp = bjtParams(e);
    const { vd, vo, ib, ic } = bjtIV(c, st, x, k);
    if (vd < bp.vbe - VTOL) return { s: BJT_OFF, viol: bp.vbe - vd };
    if (cur === BJT_OFF) return vd > bp.vbe + VTOL ? { s: BJT_ACTIVE, viol: vd - bp.vbe } : { s: BJT_OFF, viol: 0 };
    if (cur === BJT_ACTIVE) return vo < bp.vcesat - VTOL ? { s: BJT_SAT, viol: bp.vcesat - vo } : { s: BJT_ACTIVE, viol: 0 };
    // Doyum: Ic ≤ β·Ib olmalı; aşıyorsa transistör aslında aktif bölgede
    const lim = bp.beta * ib;
    if (ic > lim + 1e-12 + 1e-9 * Math.abs(lim)) return { s: BJT_ACTIVE, viol: (ic - lim) * bp.ron };
    return { s: BJT_SAT, viol: 0 };
  }
  if (e.kind === 'relay') {
    const rp = relayParams(e);
    const ic = Math.abs(nodeV(x, p[0]) - nodeV(x, p[1])) / rp.rcoil;
    let s = cur;
    if (ic >= rp.ion) s = ON; else if (ic < rp.ioff) s = OFF;
    return { s, viol: Math.abs(ic - (s === ON ? rp.ioff : rp.ion)) * rp.rcoil };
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

/**
 * Tam çözüm: PWL yinelemesi; ardından anma akımını aşan sigortalar atar (kalıcı) ve devre yeniden çözülür.
 * Kapalı röle kontakları kısa devre denetimine katılır.
 */
export function solveFull(c: Compiled, st: SimState, sys: MnaSystem): { x: Float64Array } | { error: SimError } {
  for (let round = 0; round <= c.fuseIdx.length; round++) {
    const r = solvePWL(c, st, sys);
    if ('error' in r) return r;
    let blew = false;
    for (const k of c.fuseIdx) {
      if (st.blown[k]) continue;
      const { i } = elementIV(c, st, r.x, k);
      if (Math.abs(i) > fuseParams(c.elements[k]).irated) { st.blown[k] = 1; st.blowI[k] = i; blew = true; }
    }
    if (!blew) {
      if (c.relayIdx.some((k) => st.pwl[k] === ON)) {
        const closed = Uint8Array.from(st.closed);
        for (const k of c.relayIdx) closed[k] = st.pwl[k] === ON ? 1 : 0;
        const sh = checkShorts(c, closed);
        if (sh) return { error: sh };
      }
      return r;
    }
  }
  return solvePWL(c, st, sys);
}
