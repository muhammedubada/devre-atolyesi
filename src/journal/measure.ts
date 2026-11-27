/**
 * Günlükte ölçüm kaydının satırları (saf). Karşılaştırma kuralı deney sayfasıyla aynıdır (@/realworld/compare).
 */
import type { Experiment } from '@/schema/content';
import type { MeasurementRecord } from '@/store/progress';
import { compareMeasurement, isOut, type Comparison } from '@/realworld/compare';

export interface MeasureRow {
  id: string;
  label: string;
  unit: string;
  value: number;
  expected?: number;
  comparison: Comparison;
}

export interface RecordSummary {
  rows: MeasureRow[];
  /** aralık dışındaki ölçüm sayısı */
  out: number;
  /** öz değerlendirme: işaretli / toplam (yoksa null) */
  checklist: { done: number; total: number } | null;
}

/**
 * Deneyin ölçüm tanımlarına göre kaydın dolu değerlerini satırlara çevirir.
 * Deney içerikten kaldırılmışsa (exp yok) değerler etiketsiz, beklenensiz gösterilir.
 */
export function summarizeRecord(exp: Experiment | undefined, rec: MeasurementRecord): RecordSummary {
  const rows: MeasureRow[] = [];
  if (exp) {
    for (const m of exp.measurements) {
      const v = rec.values[m.id];
      if (v === null || v === undefined || !Number.isFinite(v)) continue;
      rows.push({ id: m.id, label: m.label, unit: m.unit, value: v, expected: m.expected, comparison: compareMeasurement(m, v) });
    }
  } else {
    for (const [id, v] of Object.entries(rec.values)) {
      if (v === null || v === undefined || !Number.isFinite(v)) continue;
      rows.push({ id, label: id, unit: '', value: v, comparison: compareMeasurement({ id, label: id, unit: '' }, v) });
    }
  }
  const out = rows.filter((r) => isOut(r.comparison.status)).length;
  const cl = rec.checklist ? Object.values(rec.checklist) : null;
  return { rows, out, checklist: cl ? { done: cl.filter(Boolean).length, total: cl.length } : null };
}
