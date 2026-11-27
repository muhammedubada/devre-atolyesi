/**
 * Ölçüm karşılaştırması (saf mantık): beklenen değere göre sapma, aralık ve durum.
 * Değerler içerikte yazıldığı birimdedir (ör. 4,7 mA → 4.7, unit "mA"); birim çevrimi yapılmaz.
 */

export interface MeasurementSpec {
  id: string;
  label: string;
  unit: string;
  expected?: number;
  /** göreli (0,05 = ±%5) */
  tolerance?: number;
  range?: [number, number];
}

/**
 * İçerikte ne aralık ne tolerans verilmişse kullanılan kabul bandı.
 * SEÇİLDİ: kaynakta ölçüm başına değer yok; deneydeki %5 toleranslı dirençlere göre ±%5 alındı.
 */
export const DEFAULT_TOLERANCE = 0.05;

export type CompareStatus =
  /** değer girilmemiş */
  | 'empty'
  /** beklenen değer yok: yalnızca kaydedilir */
  | 'recorded'
  | 'ok'
  | 'low'
  | 'high';

export interface Comparison {
  status: CompareStatus;
  /** (ölçülen − beklenen) / beklenen; beklenen yoksa ya da 0 ise null */
  deviation: number | null;
  /** Kabul aralığı (gösterim için) */
  bounds: [number, number] | null;
  /** Aralık nereden geldi */
  basis: 'range' | 'tolerance' | 'default' | null;
}

export function acceptBounds(m: MeasurementSpec): { bounds: [number, number] | null; basis: Comparison['basis'] } {
  if (m.range) return { bounds: [Math.min(...m.range), Math.max(...m.range)], basis: 'range' };
  if (m.expected === undefined) return { bounds: null, basis: null };
  const tol = Math.abs(m.tolerance ?? DEFAULT_TOLERANCE);
  const d = Math.abs(m.expected) * tol;
  return { bounds: [m.expected - d, m.expected + d], basis: m.tolerance !== undefined ? 'tolerance' : 'default' };
}

export function compareMeasurement(m: MeasurementSpec, value: number | null | undefined): Comparison {
  const { bounds, basis } = acceptBounds(m);
  if (value === null || value === undefined || !Number.isFinite(value)) return { status: 'empty', deviation: null, bounds, basis };
  const deviation = m.expected !== undefined && m.expected !== 0 ? (value - m.expected) / Math.abs(m.expected) : null;
  if (!bounds) return { status: 'recorded', deviation, bounds, basis };
  const eps = 1e-9 * Math.max(1, Math.abs(bounds[1]));
  const status: CompareStatus = value < bounds[0] - eps ? 'low' : value > bounds[1] + eps ? 'high' : 'ok';
  return { status, deviation, bounds, basis };
}

/** İşaretli yüzde (bir ondalık): 0.0323 → "+%3,2", −0.1 → "−%10" */
export function fmtDeviation(dev: number): string {
  const r = Math.round(dev * 1000) / 10;
  const sign = r > 0 ? '+' : r < 0 ? '−' : '±';
  return `${sign}%${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(Math.abs(r))}`;
}

export const STATUS_TEXT: Record<CompareStatus, string> = {
  empty: 'Değer girilmedi',
  recorded: 'Kaydedildi (beklenen değer yok)',
  ok: 'Aralık içinde',
  low: 'Aralık dışında: düşük',
  high: 'Aralık dışında: yüksek',
};

export const isOut = (s: CompareStatus) => s === 'low' || s === 'high';

/** Bir kayıttaki bütün ölçümlerin özeti */
export function summarize(specs: MeasurementSpec[], values: Record<string, number | null | undefined>) {
  const items = specs.map((m) => ({ m, c: compareMeasurement(m, values[m.id]) }));
  const filled = items.filter((x) => x.c.status !== 'empty').length;
  const out = items.filter((x) => isOut(x.c.status)).length;
  return { items, filled, out, allOk: filled > 0 && out === 0 };
}
