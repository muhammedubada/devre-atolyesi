/** Görünüm ve editörün ortak React kancaları */
import { useEffect, useMemo, useState } from 'react';
import type { DCResult, TransientResult } from '@/engine';
import { useProgress } from '@/store/progress';
import type { LabCircuit } from './types';
import { toNetlist } from './netlist';
import { buildWireGraph, wireCurrents } from './wireGraph';
import { frameFromDC, frameFromTransient, pinInflow, safeSolve } from './sim';

/** Uygulama ayarı ya da sistem tercihi "hareketi azalt" ise true */
export function useReducedMotion(): boolean {
  const pref = useProgress((s) => s.settings.reducedMotion);
  const [media, setMedia] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setMedia(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return pref || media;
}

/**
 * Devre → netlist eşlemesi, tel grafı, (gerekirse) DC çözümü, o anki simülasyon karesi ve tel akımları.
 * enabled false ise çözüm yapılmaz (frame null).
 */
export function useCircuitSim(circuit: LabCircuit, opts: { enabled: boolean; result?: DCResult; transient?: TransientResult; time?: number }) {
  const { enabled, result, transient, time } = opts;
  const mapping = useMemo(() => toNetlist(circuit), [circuit]);
  const graph = useMemo(() => buildWireGraph(circuit), [circuit]);
  const own = useMemo(() => (enabled && !result ? safeSolve(mapping) : undefined), [enabled, result, mapping]);
  const dc = result ?? own;
  const frame = useMemo(() => {
    if (!enabled) return null;
    if (transient && transient.ok && time !== undefined) return frameFromTransient(transient, time, circuit, dc);
    if (transient && !transient.ok && !dc) return { ok: false, error: transient.error, warnings: [], nodeV: {}, el: {} };
    return dc ? frameFromDC(dc) : null;
  }, [enabled, transient, time, circuit, dc]);
  const currents = useMemo(() => {
    if (!frame?.ok) return null;
    const kindOf = new Map(circuit.components.map((c) => [c.id, c.kind]));
    return wireCurrents(graph, (pk) => {
      const sep = pk.lastIndexOf(':');
      const id = pk.slice(0, sep), pin = Number(pk.slice(sep + 1));
      const r = frame.el[id];
      const kind = kindOf.get(id);
      return r && kind ? pinInflow(kind, pin, r.i, r.extra) : 0;
    });
  }, [frame, graph, circuit]);
  return { mapping, graph, frame, currents };
}
