/** Ders bölümlerinin devre yardımcıları: parametre değiştirme, çözme, okuma. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toNetlist, type LabCircuit, type NetlistMapping } from '@/lab';
import { solveDC, type DCResult } from '@/engine';
import { unitScale } from '@/i18n';
import { useProgress } from '@/store/progress';

export type ParamOverrides = Record<string, Record<string, number>>;

/** Devrenin kopyasına parametre değişikliklerini uygular (özgün içerik değişmez). */
export function applyOverrides(circuit: LabCircuit, ov: ParamOverrides): LabCircuit {
  if (!Object.keys(ov).length) return circuit;
  return {
    ...circuit,
    components: circuit.components.map((c) => (ov[c.id] ? { ...c, params: { ...c.params, ...ov[c.id] } } : c)),
  };
}

export interface Solved {
  mapping: NetlistMapping;
  result: DCResult;
}

/** Motoru güvenle çağırır: istisna fırlarsa Türkçe hata sonucuna çevirir. */
export function solveCircuit(circuit: LabCircuit): Solved {
  const mapping = toNetlist(circuit);
  let result: DCResult;
  try {
    result = solveDC(mapping.netlist);
  } catch (e) {
    result = { ok: false, error: { code: 'SINGULAR', message: `Devre çözülemedi (${e instanceof Error ? e.message : 'bilinmeyen hata'}).` } };
  }
  return { mapping, result };
}

/**
 * Devre değiştikçe yeniden çözer; çözümü requestAnimationFrame ile kare başına en fazla bir kez yapar
 * (sürgü sürüklenirken ~16 ms'de bir).
 */
export function useThrottledSolve(circuit: LabCircuit): Solved {
  const [solved, setSolved] = useState<Solved>(() => solveCircuit(circuit));
  const latest = useRef(circuit);
  const pending = useRef<number | null>(null);
  const first = useRef(true);
  latest.current = circuit;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (pending.current !== null) return;
    pending.current = requestAnimationFrame(() => {
      pending.current = null;
      setSolved(solveCircuit(latest.current));
    });
  }, [circuit]);
  useEffect(() => () => { if (pending.current !== null) cancelAnimationFrame(pending.current); }, []);
  return solved;
}

/** "mA" → "A", "kΩ" → "Ω", "V" → "V" (fmtSI ile biçimlemek için temel birim) */
export function baseUnit(unit: string): string {
  return unitScale(unit) !== 1 ? unit.slice(1) : unit;
}

export type ReadoutSource =
  | { type: 'node'; component: string; pin: number }
  | { type: 'element'; component: string; field: 'i' | 'v' | 'p' };

/** Okuma değeri (SI). Çözüm yoksa ya da düğüm bulunamazsa null. */
export function readValue(src: ReadoutSource, s: Solved): number | null {
  if (!s.result.ok) return null;
  if (src.type === 'node') {
    const node = s.mapping.pinNode[`${src.component}:${src.pin}`];
    if (node === undefined) return null;
    if (node === '0') return 0;
    const v = s.result.nodeVoltages[node];
    return v === undefined ? null : v;
  }
  const el = s.result.elements[src.component];
  return el ? el[src.field] : null;
}

const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const subscribe = (cb: () => void) => { mq?.addEventListener('change', cb); return () => mq?.removeEventListener('change', cb); };

/** Hareketi azalt: uygulama ayarı ya da sistem ayarı açıksa true. */
export function useReducedMotion(): boolean {
  const app = useProgress((s) => s.settings.reducedMotion);
  const sys = useSyncExternalStore(subscribe, () => !!mq?.matches, () => false);
  return app || sys;
}
