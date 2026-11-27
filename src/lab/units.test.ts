import { describe, it, expect } from 'vitest';
import { parseSI, formatSIInput } from './units';

describe('parseSI', () => {
  it('birim önekli Türkçe girişi okur', () => {
    expect(parseSI('4,7k')).toBeCloseTo(4700);
    expect(parseSI('4.7k')).toBeCloseTo(4700);
    expect(parseSI('100n')).toBeCloseTo(1e-7);
    expect(parseSI('100 nF')).toBeCloseTo(1e-7);
    expect(parseSI('10 kΩ')).toBeCloseTo(10000);
    expect(parseSI('2,2M')).toBeCloseTo(2.2e6);
    expect(parseSI('1µ')).toBeCloseTo(1e-6);
    expect(parseSI('1u')).toBeCloseTo(1e-6);
    expect(parseSI('20m')).toBeCloseTo(0.02);
    expect(parseSI('20 mA')).toBeCloseTo(0.02);
    expect(parseSI('24')).toBe(24);
    expect(parseSI('-5')).toBe(-5);
    expect(parseSI('1e-3')).toBeCloseTo(1e-3);
    expect(parseSI('25 °C')).toBe(25);
  });
  it('RKM yazımını okur (4k7, 4R7)', () => {
    expect(parseSI('4k7')).toBeCloseTo(4700);
    expect(parseSI('4R7')).toBeCloseTo(4.7);
    expect(parseSI('2M2')).toBeCloseTo(2.2e6);
  });
  it('geçersiz girişte null döner', () => {
    expect(parseSI('')).toBeNull();
    expect(parseSI('abc')).toBeNull();
    expect(parseSI('4,7x')).toBeNull();
    expect(parseSI('k')).toBeNull();
    expect(parseSI('Ω')).toBeNull();
  });
  it('düzenleme biçimi geri okunabilir', () => {
    expect(formatSIInput(4700)).toBe('4,7k');
    expect(formatSIInput(1e-7)).toBe('100n');
    expect(formatSIInput(24)).toBe('24');
    for (const v of [4700, 1e-7, 0.02, 2.2e6, 0.7, 250]) expect(parseSI(formatSIInput(v))).toBeCloseTo(v);
  });
});
