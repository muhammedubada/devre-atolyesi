/**
 * Zaman analizi: geri Euler, her adımda PWL yinelemesi.
 * Başlangıç: kondansatör V0 (varsayılan 0), bobin I0 (varsayılan 0) — DC çalışma noktasından başlamaz.
 * t = 0 örneği çok küçük bir adımla (dt·1e-6) çözülür: kondansatör gerilimi ve bobin akımı korunur.
 * Anahtar/buton durumu t ≥ toggleAt olduğunda ters çevrilir.
 * Yanma durumu kalıcıdır: herhangi bir anda yanan eleman 'final' içinde de yanık görünür.
 * Kare dalga kaynağı her adımda t anındaki değeri verir; atan sigorta sonraki adımlarda da açıktır; röle durumu adımdan adıma taşınır (histerezis).
 */
import type { ElementResult, Netlist, NodeId, SimError, TransientOptions, TransientResult } from './types';
import { compile, checkShorts, findFloating, newState, solveFull } from './circuit';
import { MnaSystem } from './mna';
import { switchClosedAt, isSwitchLike, isCapLike, param } from './models';
import { errors } from './messages';
import { elementResult, nodeVoltages, rank } from './results';

const MAX_STEPS = 1_000_000;

export function solveTransient(netlist: Netlist, opts: TransientOptions): TransientResult {
  const { tEnd, dt } = opts ?? ({} as TransientOptions);
  if (!(tEnd > 0) || !(dt > 0) || !Number.isFinite(tEnd) || !Number.isFinite(dt)) return { ok: false, error: errors.badOptions() };
  const steps = Math.max(1, Math.round(tEnd / dt));
  if (steps > MAX_STEPS) return { ok: false, error: errors.badOptions() };

  const comp = compile(netlist);
  if ('error' in comp) return { ok: false, error: comp.error };
  const c = comp.c;
  const st = newState(c, true, dt);
  const swIdx: number[] = [];
  c.elements.forEach((e, k) => {
    if (isSwitchLike(e.kind)) swIdx.push(k);
    if (isCapLike(e.kind)) st.capV[k] = param(e, 'V0', 0);
    if (e.kind === 'inductor') st.indI[k] = param(e, 'I0', 0);
  });

  const warnings: SimError[] = [];
  const fl = findFloating(c, true);
  if (fl) warnings.push(fl);

  // Kayıt seyreltme
  const total = steps + 1;
  const maxS = opts.maxSamples && opts.maxSamples > 1 ? Math.floor(opts.maxSamples) : total;
  const stride = total > maxS ? Math.ceil((total - 1) / (maxS - 1)) : 1;

  const t: number[] = [];
  const nodeSeries: Record<NodeId, number[]> = {};
  for (const n of c.allNodes) nodeSeries[n] = [];
  const elSeries: Record<string, { i: number[]; v: number[]; p: number[] }> = {};
  for (const e of c.elements) elSeries[e.id] = { i: [], v: [], p: [] };
  const worst: (ElementResult | null)[] = c.elements.map(() => null);

  const sys = new MnaSystem(c.size);
  let lastKey = '';
  let finalX: Float64Array | null = null;
  let finalResults: ElementResult[] = [];

  for (let s = 0; s <= steps; s++) {
    const time = s === steps ? tEnd : s * dt;
    // Anahtar durumları ve kısa devre denetimi (yalnızca durum değiştiğinde)
    let key = '';
    for (const k of swIdx) { const cl = switchClosedAt(c.elements[k], time) ? 1 : 0; st.closed[k] = cl; key += cl; }
    if (key !== lastKey || s === 0) {
      const sh = checkShorts(c, st.closed);
      if (sh) return { ok: false, error: sh };
      lastKey = key;
    }
    st.h = s === 0 ? dt * 1e-6 : time - (s - 1) * dt;
    st.time = time;
    const r = solveFull(c, st, sys);
    if ('error' in r) return { ok: false, error: r.error };
    const x = r.x;
    const res = c.elements.map((_, k) => elementResult(c, st, x, k));
    // Durumu ilerlet
    if (s > 0) {
      c.elements.forEach((e, k) => {
        if (isCapLike(e.kind)) st.capV[k] = res[k].v;
        else if (e.kind === 'inductor') st.indI[k] = res[k].i;
      });
    }
    res.forEach((er, k) => {
      const w = worst[k];
      if (!w || rank(er.status) > rank(w.status)) worst[k] = er;
    });
    if (s % stride === 0 || s === steps) {
      t.push(time);
      const nv = nodeVoltages(c, x);
      for (const n of c.allNodes) nodeSeries[n].push(nv[n]);
      c.elements.forEach((e, k) => {
        const ser = elSeries[e.id];
        ser.i.push(res[k].i); ser.v.push(res[k].v); ser.p.push(res[k].p);
      });
    }
    finalX = x;
    finalResults = res;
  }

  const elements: Record<string, ElementResult> = {};
  c.elements.forEach((e, k) => {
    const fr = finalResults[k];
    const w = worst[k];
    if (w && rank(w.status) > rank(fr.status)) {
      // Kalıcı yanma/uyarı: o anki mesajları taşı
      elements[e.id] = { ...fr, status: w.status, messages: [...w.messages, ...fr.messages.filter((m) => !w.messages.includes(m))] };
    } else elements[e.id] = fr;
  });
  return {
    ok: true,
    t,
    nodeVoltages: nodeSeries,
    elements: elSeries,
    final: { ok: true, nodeVoltages: nodeVoltages(c, finalX!), elements, warnings },
  };
}
