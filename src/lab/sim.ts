/**
 * Görünüm için simülasyon "karesi": DC sonucu ya da zaman analizinin belirli bir andaki değerleri tek biçimde.
 */
import { solveDC, type DCResult, type TransientResult, type ElementStatus, type SimError, type ElementKind } from '@/engine';
import { ENGINE_DEFAULTS as D } from '@/engine';
import { toNetlist } from './netlist';
import type { LabCircuit, NetlistMapping, PlacedComponent } from './types';

export interface ElementFrame {
  i: number;
  v: number;
  p: number;
  status: ElementStatus;
  messages: string[];
  extra?: Record<string, number>;
}

export interface SimFrame {
  ok: boolean;
  error?: SimError;
  warnings: SimError[];
  nodeV: Record<string, number>;
  el: Record<string, ElementFrame>;
}

export function safeSolve(mapping: NetlistMapping): DCResult {
  try {
    return solveDC(mapping.netlist);
  } catch (e) {
    return { ok: false, error: { code: 'SINGULAR', message: `Devre çözülemedi (${e instanceof Error ? e.message : 'bilinmeyen hata'}).` } };
  }
}

export function solveLab(circuit: LabCircuit): { mapping: NetlistMapping; result: DCResult } {
  const mapping = toNetlist(circuit);
  return { mapping, result: safeSolve(mapping) };
}

/** Sıralı dizide en yakın örneğin indisi */
export function nearestIndex(t: number[], time: number): number {
  if (!t.length) return -1;
  let lo = 0, hi = t.length - 1;
  if (time <= t[0]) return 0;
  if (time >= t[hi]) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t[mid] <= time) lo = mid; else hi = mid;
  }
  return time - t[lo] <= t[hi] - time ? lo : hi;
}

export function frameFromDC(r: DCResult): SimFrame {
  if (!r.ok) return { ok: false, error: r.error, warnings: [], nodeV: {}, el: {} };
  return { ok: true, warnings: r.warnings, nodeV: r.nodeVoltages, el: r.elements };
}

/**
 * Zaman analizinin `time` anındaki değerleri (en yakın örnek). Durum ve mesajlar `statusFrom` sonucundan
 * (verilmezse zaman analizinin son anından) alınır; LED/lamba parlaklığı o andaki akım/güçten hesaplanır.
 */
export function frameFromTransient(tr: Extract<TransientResult, { ok: true }>, time: number, circuit: LabCircuit, statusFrom?: DCResult): SimFrame {
  const idx = nearestIndex(tr.t, time);
  const base = statusFrom && statusFrom.ok ? statusFrom : tr.final;
  const nodeV: Record<string, number> = {};
  for (const [n, arr] of Object.entries(tr.nodeVoltages)) nodeV[n] = arr[idx] ?? 0;
  const el: Record<string, ElementFrame> = {};
  const byId = new Map(circuit.components.map((c) => [c.id, c]));
  for (const [id, s] of Object.entries(tr.elements)) {
    const fin = base.elements[id];
    const i = s.i[idx] ?? 0, v = s.v[idx] ?? 0, p = s.p[idx] ?? 0;
    const extra = fin?.extra ? { ...fin.extra } : undefined;
    const c = byId.get(id);
    if (c && extra && 'brightness' in extra) extra.brightness = brightnessOf(c, i, p);
    if (c && extra && (c.kind === 'buzzer' || c.kind === 'motor')) {
      const pn = c.params.Pnom ?? D.LOAD_PNOM;
      const lv = pn > 0 ? Math.max(0, p) / pn : 0;
      if (c.kind === 'buzzer') extra.level = v > 0 ? lv : 0;
      else { extra.speed = lv; extra.dir = i > 0 ? 1 : i < 0 ? -1 : 0; }
    }
    el[id] = { i, v, p, status: fin?.status ?? 'ok', messages: fin?.messages ?? [], extra };
  }
  return { ok: true, warnings: base.warnings, nodeV, el };
}

function brightnessOf(c: PlacedComponent, i: number, p: number): number {
  if (c.kind === 'led') {
    const imax = c.params.Imax ?? D.IMAX_LED;
    return imax > 0 ? Math.min(1, Math.max(0, i) / imax) : 0;
  }
  if (c.kind === 'load') {
    const pn = c.params.Pnom ?? D.LOAD_PNOM;
    return pn > 0 ? Math.max(0, p) / pn : 0;
  }
  return 0;
}

/**
 * Pinden parçanın içine giren akım (motorun işaret kuralından):
 * iki uçlular i: nodes[0] → nodes[1] (pin 0'dan girer); vsource/pulse/isource i: artı (çıkış) uçtan devreye verilen (pin 0'dan çıkar);
 * nmos i: drain → source; pmos i: source → drain; ampermetre giriş → çıkış; voltmetre ve GND 0.
 * Çok uçlular ek akımları `extra`dan okur: npn/pnp ib, potansiyometre iw, röle ic.
 */
export function pinInflow(kind: ElementKind, pin: number, i: number, extra?: Record<string, number>): number {
  switch (kind) {
    case 'ground': case 'voltmeter': return 0;
    case 'vsource': case 'pulse': case 'isource': return pin === 0 ? -i : i;
    case 'nmos': return pin === 1 ? i : pin === 2 ? -i : 0;
    case 'pmos': return pin === 2 ? i : pin === 1 ? -i : 0;
    case 'npn': { const ib = extra?.ib ?? 0; return pin === 0 ? ib : pin === 1 ? i : -(i + ib); }
    case 'pnp': { const ib = extra?.ib ?? 0; return pin === 0 ? -ib : pin === 1 ? -i : i + ib; }
    case 'potentiometer': { const iw = extra?.iw ?? 0; return pin === 0 ? i : pin === 1 ? iw : -(i + iw); }
    case 'relay': { const ic = extra?.ic ?? 0; return pin === 0 ? i : pin === 1 ? -i : pin === 2 ? ic : -ic; }
    default: return pin === 0 ? i : -i;
  }
}

/** Görünür akım eşiği (A): açık anahtar (1 GΩ) sızıntısı gibi değerleri "akım yok" sayar */
export const CURRENT_EPS = 1e-7;

/**
 * Nokta hızı (px/s), logaritmik: 1 µA ≈ 8 px/s, 1 mA ≈ 45 px/s, 1 A ≈ 120 px/s (üstü sınırlı).
 */
export function dotSpeed(i: number): number {
  const a = Math.abs(i);
  if (a < CURRENT_EPS) return 0;
  const decades = Math.log10(a) + 6; // 1 µA → 0, 1 A → 6
  const s = 8 + (Math.max(-1, Math.min(7, decades)) / 6) * 112;
  return Math.max(3, s);
}
