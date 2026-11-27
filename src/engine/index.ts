/**
 * Simülasyon motoru (saf TypeScript; React/DOM yok). Sözleşme: ./types.ts
 * - solveDC: MNA + parça parça doğrusal durum yinelemesi
 * - solveTransient: geri Euler zaman analizi
 */
import type { EngineApi } from './types';
import { solveDC } from './dc';
import { solveTransient } from './transient';

export * from './types';
export { solveDC } from './dc';
export { solveTransient } from './transient';
export { DEFAULTS as ENGINE_DEFAULTS } from './models';

export const engine: EngineApi = { solveDC, solveTransient };
