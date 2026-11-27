/**
 * DC çalışma noktası: kondansatör açık devre, bobin küçük direnç, anahtarlar başlangıç durumunda (toggleAt yok sayılır).
 */
import type { DCResult, Netlist, SimError } from './types';
import { compile, checkShorts, findFloating, newState, solvePWL } from './circuit';
import { MnaSystem } from './mna';
import { switchClosedAt, isSwitchLike } from './models';
import { allResults, nodeVoltages } from './results';

export function solveDC(netlist: Netlist): DCResult {
  const comp = compile(netlist);
  if ('error' in comp) return { ok: false, error: comp.error };
  const c = comp.c;
  const st = newState(c, false, 0);
  c.elements.forEach((e, k) => { if (isSwitchLike(e.kind)) st.closed[k] = switchClosedAt(e, null) ? 1 : 0; });
  const short = checkShorts(c, st.closed);
  if (short) return { ok: false, error: short };
  const warnings: SimError[] = [];
  const fl = findFloating(c, false);
  if (fl) warnings.push(fl);
  const sys = new MnaSystem(c.size);
  const r = solvePWL(c, st, sys);
  if ('error' in r) return { ok: false, error: r.error };
  return { ok: true, nodeVoltages: nodeVoltages(c, r.x), elements: allResults(c, st, r.x), warnings };
}
