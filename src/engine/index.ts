/** GEÇİCİ: Ajan 2 (simülasyon motoru) gerçek çözücüyü yazacak. Sözleşme: ./types.ts */
import type { Netlist, DCResult, TransientOptions, TransientResult } from './types';
export * from './types';
export function solveDC(_n: Netlist): DCResult { return { ok: false, error: { code: 'EMPTY', message: 'Motor henüz hazır değil.' } }; }
export function solveTransient(_n: Netlist, _o: TransientOptions): TransientResult { return { ok: false, error: { code: 'EMPTY', message: 'Motor henüz hazır değil.' } }; }
