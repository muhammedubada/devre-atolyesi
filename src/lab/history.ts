/** Geri al / yinele: saf indirgeyici. Belge (LabCircuit) dışarıda tutulur; burada yalnızca geçmiş yığınları vardır. */
import type { LabCircuit } from './types';

export interface History {
  past: LabCircuit[];
  future: LabCircuit[];
}

export const HISTORY_LIMIT = 100;
export const emptyHistory = (): History => ({ past: [], future: [] });

export type HistoryAction =
  | { type: 'commit'; prev: LabCircuit }
  | { type: 'undo'; current: LabCircuit }
  | { type: 'redo'; current: LabCircuit }
  | { type: 'reset' };

export interface HistoryStep {
  history: History;
  /** undo/redo sonrası gösterilecek belge (commit/reset için null) */
  circuit: LabCircuit | null;
}

export function historyReducer(h: History, a: HistoryAction): HistoryStep {
  switch (a.type) {
    case 'commit':
      return { history: { past: [...h.past, a.prev].slice(-HISTORY_LIMIT), future: [] }, circuit: null };
    case 'undo': {
      if (!h.past.length) return { history: h, circuit: null };
      const prev = h.past[h.past.length - 1];
      return { history: { past: h.past.slice(0, -1), future: [a.current, ...h.future].slice(0, HISTORY_LIMIT) }, circuit: prev };
    }
    case 'redo': {
      if (!h.future.length) return { history: h, circuit: null };
      const next = h.future[0];
      return { history: { past: [...h.past, a.current].slice(-HISTORY_LIMIT), future: h.future.slice(1) }, circuit: next };
    }
    case 'reset':
      return { history: emptyHistory(), circuit: null };
  }
}
