/**
 * Eleman sonuçları (i, v, p), durum (ok/warning/burnt), Türkçe mesajlar ve ek bilgiler.
 */
import type { ElementResult, ElementStatus, NodeId } from './types';
import { type Compiled, type SimState, elementIV, nodeV } from './circuit';
import { DEFAULTS, param, optParam, nmosParams, pmosParams, bjtParams, potParams, fuseParams, OFF, ON } from './models';
import { msg } from './messages';

const RANK: Record<ElementStatus, number> = { ok: 0, warning: 1, burnt: 2 };

export function worse(a: ElementStatus, b: ElementStatus): ElementStatus {
  return RANK[a] >= RANK[b] ? a : b;
}

export function rank(s: ElementStatus): number {
  return RANK[s];
}

export function elementResult(c: Compiled, st: SimState, x: Float64Array, k: number): ElementResult {
  const e = c.elements[k];
  const { i, v, aux } = elementIV(c, st, x, k);
  let p = e.kind === 'vsource' ? param(e, 'V', 0) * i : v * i;
  let status: ElementStatus = 'ok';
  const messages: string[] = [];
  let extra: Record<string, number> | undefined;
  const burn = (m: string) => { status = 'burnt'; messages.push(m); };

  switch (e.kind) {
    case 'ammeter': case 'voltmeter': case 'ground': p = 0; break;
    case 'resistor': {
      const pmax = optParam(e, 'Pmax');
      if (pmax !== undefined && pmax > 0) {
        if (p > pmax) burn(msg.resistorBurnt(p, pmax));
        else if (p > pmax / 2) { status = 'warning'; messages.push(msg.resistorWarning(p, pmax)); }
      }
      break;
    }
    case 'load': {
      const pnom = param(e, 'Pnom', DEFAULTS.LOAD_PNOM);
      extra = { brightness: pnom > 0 ? Math.max(0, p) / pnom : 0 };
      break;
    }
    case 'led': case 'diode': case 'schottky': {
      const on = st.pwl[k] !== OFF;
      extra = { conducting: on ? 1 : 0 };
      if (e.kind === 'led') {
        const imax = param(e, 'Imax', DEFAULTS.IMAX_LED);
        extra.brightness = imax > 0 ? Math.min(1, Math.max(0, i) / imax) : 0;
        if (imax > 0 && i > imax) burn(msg.ledBurnt(i, imax));
        if (v < -0.1) messages.push(msg.ledReverse());
        const vrrm = optParam(e, 'Vrrm');
        if (vrrm !== undefined && -v > vrrm) burn(msg.diodeReverseBreakdown(-v, vrrm));
      } else {
        const imax = optParam(e, 'Imax');
        if (imax !== undefined && i > imax) burn(msg.diodeOverCurrent(i, imax));
        const vrrm = optParam(e, 'Vrrm');
        if (vrrm !== undefined && -v > vrrm) burn(msg.diodeReverseBreakdown(-v, vrrm));
      }
      break;
    }
    case 'zener': {
      extra = { conducting: st.pwl[k] !== OFF ? 1 : 0 };
      const pmax = optParam(e, 'Pmax');
      if (pmax !== undefined && p > pmax) burn(msg.zenerBurnt(p, pmax));
      break;
    }
    case 'nmos': {
      const np = nmosParams(e);
      const pins = c.pins[k];
      const vgs = nodeV(x, pins[0]) - nodeV(x, pins[2]);
      const on = st.pwl[k] !== OFF;
      if (on) p = i * i * np.rdson;
      const tj = np.tamb + p * np.rthja;
      extra = { vgs, on: on ? 1 : 0, tj };
      if (tj > np.tjmax) burn(msg.nmosHot(tj, np.tjmax));
      if (np.vdsMax !== undefined && Math.abs(v) > np.vdsMax) burn(msg.nmosVds(Math.abs(v), np.vdsMax));
      break;
    }
    case 'pmos': {
      const np = pmosParams(e);
      const pins = c.pins[k];
      const vsg = nodeV(x, pins[2]) - nodeV(x, pins[0]);
      const on = st.pwl[k] !== OFF;
      if (on) p = i * i * np.rdson;
      const tj = np.tamb + p * np.rthja;
      extra = { vsg, on: on ? 1 : 0, tj };
      if (tj > np.tjmax) burn(msg.pmosHot(tj, np.tjmax));
      if (np.vdsMax !== undefined && Math.abs(v) > np.vdsMax) burn(msg.pmosVds(Math.abs(v), np.vdsMax));
      break;
    }
    case 'npn': case 'pnp': {
      const bp = bjtParams(e);
      const ib = aux?.ib ?? 0, vbe = aux?.vbe ?? 0;
      p = v * i + vbe * ib;
      extra = { ib, vbe, region: st.pwl[k] };
      if (bp.pmax !== undefined && bp.pmax > 0) {
        if (p > bp.pmax) {
          burn(msg.bjtBurnt(p, bp.pmax));
          if (ib > 0.1) messages.push(msg.bjtBaseHint(ib));
        } else if (p > bp.pmax / 2) { status = 'warning'; messages.push(msg.bjtWarning(p, bp.pmax)); }
      }
      break;
    }
    case 'potentiometer': {
      const pp = potParams(e);
      p = aux?.p ?? 0;
      extra = { iw: aux?.iw ?? 0, vw: aux?.vw ?? 0 };
      if (pp.pmax !== undefined && pp.pmax > 0 && p > pp.pmax) burn(msg.potBurnt(p, pp.pmax));
      break;
    }
    case 'isource': {
      if (Math.abs(v) > 1e4) { status = 'warning'; messages.push(msg.isourceOpen(v)); }
      break;
    }
    case 'pulse': break;
    case 'fuse': {
      const blown = st.blown[k] === 1;
      extra = { blown: blown ? 1 : 0 };
      if (blown) burn(msg.fuseBlown(st.blowI[k], fuseParams(e).irated));
      break;
    }
    case 'relay': {
      extra = { closed: st.pwl[k] === ON ? 1 : 0, ic: aux?.ic ?? 0 };
      break;
    }
    case 'ecap': {
      if (v < -DEFAULTS.ECAP_REVERSE_WARN) { status = 'warning'; messages.push(msg.ecapReverse(v)); }
      const vmax = optParam(e, 'Vmax');
      if (vmax !== undefined && vmax > 0 && v > vmax) burn(msg.ecapOverVoltage(v, vmax));
      break;
    }
    case 'buzzer': case 'motor': {
      const pnom = param(e, 'Pnom', DEFAULTS.LOAD_PNOM);
      const level = pnom > 0 ? Math.max(0, p) / pnom : 0;
      if (e.kind === 'buzzer') {
        extra = { level: v > 0 ? level : 0 };
        if (v < -0.1) messages.push(msg.buzzerReverse());
      } else extra = { speed: level, dir: i > 0 ? 1 : i < 0 ? -1 : 0 };
      if (pnom > 0 && p > DEFAULTS.LOAD_OVER_RATIO * pnom) {
        status = 'warning';
        messages.push(msg.overPower(e.kind === 'buzzer' ? 'buzzer' : 'motor', p, pnom));
      }
      break;
    }
  }
  const r: ElementResult = { i, v, p, status, messages };
  if (extra) r.extra = extra;
  return r;
}

export function nodeVoltages(c: Compiled, x: Float64Array): Record<NodeId, number> {
  const out: Record<NodeId, number> = {};
  for (const n of c.allNodes) {
    const idx = c.nodeIndex.get(n);
    out[n] = idx === undefined ? 0 : x[idx];
  }
  return out;
}

export function allResults(c: Compiled, st: SimState, x: Float64Array): Record<string, ElementResult> {
  const out: Record<string, ElementResult> = {};
  c.elements.forEach((e, k) => { out[e.id] = elementResult(c, st, x, k); });
  return out;
}
