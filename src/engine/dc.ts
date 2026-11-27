/**
 * DC çalışma noktası: kondansatör açık devre, bobin küçük direnç, anahtarlar başlangıç durumunda (toggleAt yok sayılır).
 * Kare dalga kaynağı t = 0 değerini verir. Anma akımını aşan sigorta atar (açık devre olur).
 */
import type { DCResult, Netlist, SimError } from './types';
import { compile, checkShorts, findFloating, newState, solveFull } from './circuit';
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
  const sys = new MnaSystem(c.size);
  const r = solveFull(c, st, sys);
  if ('error' in r) return { ok: false, error: r.error };
  // Askıda düğüm denetimi çözümden sonra: röle kontağı yalnızca kapalıysa yol sayılır
  const warnings: SimError[] = [];
  const relayClosed = Uint8Array.from(st.pwl);
  const fl = findFloating(c, false, c.relayIdx.length ? relayClosed : undefined);
  if (fl) warnings.push(fl);
  return { ok: true, nodeVoltages: nodeVoltages(c, r.x), elements: allResults(c, st, r.x), warnings };
}
