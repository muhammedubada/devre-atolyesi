import { describe, it, expect } from 'vitest';
import { compareMeasurement, fmtDeviation, summarize, acceptBounds, DEFAULT_TOLERANCE } from './compare';
import { experimentById } from '@/content';

const vout = { id: 'div-vout', label: 'Vout', unit: 'V', expected: 3.08, range: [2.9, 3.3] as [number, number] };

describe('compareMeasurement', () => {
  it('aralık verilmişse ona göre karar verir', () => {
    expect(compareMeasurement(vout, 3.2).status).toBe('ok');
    expect(compareMeasurement(vout, 3.3).status).toBe('ok');
    expect(compareMeasurement(vout, 3.31).status).toBe('high');
    expect(compareMeasurement(vout, 2.5).status).toBe('low');
  });
  it('sapma işaretli ve beklenene göre', () => {
    expect(compareMeasurement(vout, 3.08).deviation).toBeCloseTo(0);
    expect(compareMeasurement(vout, 3.388).deviation).toBeCloseTo(0.1);
    expect(compareMeasurement(vout, 2.772).deviation).toBeCloseTo(-0.1);
  });
  it('tolerans verilmişse ona göre', () => {
    const m = { id: 'a', label: 'a', unit: 'V', expected: 10, tolerance: 0.1 };
    expect(compareMeasurement(m, 10.9).status).toBe('ok');
    expect(compareMeasurement(m, 11.1).status).toBe('high');
    expect(acceptBounds(m).basis).toBe('tolerance');
  });
  it('hiçbiri yoksa varsayılan tolerans', () => {
    const m = { id: 'a', label: 'a', unit: 'V', expected: 22 };
    expect(acceptBounds(m)).toEqual({ bounds: [22 * (1 - DEFAULT_TOLERANCE), 22 * (1 + DEFAULT_TOLERANCE)], basis: 'default' });
    expect(compareMeasurement(m, 21.5).status).toBe('ok');
    expect(compareMeasurement(m, 18).status).toBe('low');
  });
  it('beklenen yoksa yalnızca kaydedilir; boşsa empty', () => {
    expect(compareMeasurement({ id: 'a', label: 'a', unit: 'V' }, 5)).toMatchObject({ status: 'recorded', deviation: null });
    expect(compareMeasurement(vout, null).status).toBe('empty');
    expect(compareMeasurement(vout, NaN).status).toBe('empty');
  });
  it('negatif beklenen değerde sapma yönü doğru', () => {
    const m = { id: 'a', label: 'a', unit: 'V', expected: -5, tolerance: 0.1 };
    expect(compareMeasurement(m, -5.5).deviation).toBeCloseTo(-0.1);
    expect(compareMeasurement(m, -5.4).status).toBe('ok');
  });
});

describe('fmtDeviation', () => {
  it('Türkçe ve işaretli', () => {
    expect(fmtDeviation(0.0323)).toBe('+%3,2');
    expect(fmtDeviation(-0.1)).toBe('−%10');
    expect(fmtDeviation(0)).toBe('±%0');
    expect(fmtDeviation(-0.1234)).toBe('−%12,3');
  });
});

describe('Ders 1 deneyi', () => {
  const e = experimentById('a1-d1-deney')!;
  it('hesaplanan değerler aralık içinde, yük bağlanmamış bölücü değeri yüklüde aralık dışı', () => {
    const s = summarize(e.measurements, { 'led-vr': 22, 'led-i': 4.68, 'div-vout': 3.08, 'div-loaded': 1.64 });
    expect(s.allOk).toBe(true);
    const bad = summarize(e.measurements, { 'div-loaded': 3.08 });
    expect(bad.out).toBe(1);
    expect(bad.filled).toBe(1);
  });
  it('her adım ölçümü tanımlı bir ölçüme işaret ediyor', () => {
    const ids = new Set(e.measurements.map((m) => m.id));
    for (const st of e.steps) if (st.measurementId) expect(ids.has(st.measurementId)).toBe(true);
  });
});
