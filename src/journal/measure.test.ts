import { describe, expect, it } from 'vitest';
import type { Experiment } from '@/schema/content';
import { summarizeRecord } from './measure';

const exp = {
  id: 'e1',
  stageId: 'asama-1',
  title: 'Deney',
  summary: '',
  goalIds: [],
  materials: ['x'],
  safety: ['y'],
  steps: [{ text: 'z' }],
  measurements: [
    { id: 'i', label: 'Akım', unit: 'mA', expected: 2.4, tolerance: 0.05 },
    { id: 'v', label: 'Gerilim', unit: 'V', expected: 3.08 },
    { id: 'r', label: 'Gözlem', unit: 's' },
  ],
  causes: ['c'],
  source: 'Slayt 1',
} as Experiment;

describe('summarizeRecord', () => {
  it('yalnızca dolu değerleri, deney sırasıyla, karşılaştırmasıyla verir', () => {
    const sum = summarizeRecord(exp, { id: 'm', experimentId: 'e1', date: '', values: { v: 3.5, i: 2.45, r: null } });
    expect(sum.rows.map((r) => r.id)).toEqual(['i', 'v']);
    expect(sum.rows[0].comparison.status).toBe('ok');
    expect(sum.rows[0].comparison.deviation).toBeCloseTo(0.05 / 2.4, 6);
    expect(sum.rows[1].comparison.status).toBe('high');
    expect(sum.out).toBe(1);
    expect(sum.checklist).toBeNull();
  });
  it('beklenen değeri olmayan ölçüm yalnızca kayıttır', () => {
    const sum = summarizeRecord(exp, { id: 'm', experimentId: 'e1', date: '', values: { r: 1.2 } });
    expect(sum.rows[0].comparison.status).toBe('recorded');
    expect(sum.out).toBe(0);
  });
  it('öz değerlendirme sayısı', () => {
    const sum = summarizeRecord(exp, { id: 'm', experimentId: 'e1', date: '', values: {}, checklist: { a: true, b: false, c: true } });
    expect(sum.checklist).toEqual({ done: 2, total: 3 });
  });
  it('deney içerikten kalkmışsa değerler ham kimlikle gösterilir', () => {
    const sum = summarizeRecord(undefined, { id: 'm', experimentId: 'yok', date: '', values: { a: 1, b: null } });
    expect(sum.rows.map((r) => [r.label, r.value])).toEqual([['a', 1]]);
  });
});
