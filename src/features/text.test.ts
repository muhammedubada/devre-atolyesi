import { describe, it, expect } from 'vitest';
import { normalize, fuzzyScore, matchesAll, scoreToken } from './text';

describe('normalize', () => {
  it('Türkçe harfleri sadeleştirir', () => {
    expect(normalize('ÇIKIŞ İşlemci Güç Öğün')).toBe('cikis islemci guc ogun');
    expect(normalize('10 kΩ')).toBe('10 kohm');
    expect(normalize('Kondansatör’ün')).toBe("kondansator'un");
  });
});

describe('fuzzyScore', () => {
  it('Türkçe karakter duyarsız eşleşir', () => {
    expect(fuzzyScore('cikis', 'Çıkış bloğu')).toBeGreaterThan(0);
    expect(fuzzyScore('ÇIKIŞ', 'cikis blogu')).toBeGreaterThan(0);
  });
  it('sözcük başı eşleşmesi ortadakinden yüksek puan alır', () => {
    expect(fuzzyScore('direnc', 'Direnç seçimi')).toBeGreaterThan(fuzzyScore('direnc', 'Ön direnç'));
    expect(fuzzyScore('renc', 'Direnç')).toBeGreaterThan(0);
  });
  it('harf sırası (kısaltma) eşleşmesi çalışır ama alt diziden düşük kalır', () => {
    const sub = fuzzyScore('mosfet', 'MOSFET kaybı');
    const seq = fuzzyScore('msft', 'MOSFET kaybı');
    expect(seq).toBeGreaterThan(0);
    expect(sub).toBeGreaterThan(seq);
  });
  it('bütün sözcükler bulunmalı', () => {
    expect(fuzzyScore('ohm zener', 'Ohm kanunu')).toBe(0);
    expect(fuzzyScore('ohm kanun', 'Ohm kanunu')).toBeGreaterThan(0);
  });
  it('ek alanlarda da arar', () => {
    expect(fuzzyScore('slayt 7', 'Ohm kanunu', 'Slayt 7')).toBeGreaterThan(0);
  });
  it('çok kısa sorguda harf sırası eşleşmesi yapmaz', () => {
    expect(scoreToken('xz', 'x y z')).toBe(0);
  });
  it('ilgisiz metne puan vermez', () => {
    expect(fuzzyScore('kicad', 'Kondansatör ve RC')).toBe(0);
  });
});

describe('matchesAll', () => {
  it('boş sorgu her şeye uyar', () => expect(matchesAll('  ', 'x')).toBe(true));
  it('sözcükler farklı alanlarda olabilir', () => expect(matchesAll('güç smd', 'Güç sınırı', 'SMD kılıf')).toBe(true));
  it('eksik sözcükte uymaz', () => expect(matchesAll('güç tvs', 'Güç sınırı')).toBe(false));
});
