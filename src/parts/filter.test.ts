import { describe, expect, it } from 'vitest';
import type { Part } from '@/schema/content';
import { categoryCounts, filterParts, fold, isCategory, partHaystack, presentCategories, queryTokens } from './filter';

const mk = (id: string, name: string, category: Part['category'], extra: Partial<Part> = {}): Part => ({
  id,
  name,
  category,
  symbolNote: '',
  realLook: '',
  uses: [],
  typicalValues: [],
  notes: [],
  source: 'Slayt 1',
  ...extra,
});

const sample: Part[] = [
  mk('direnc', 'Direnç (SMD)', 'pasif', { uses: [{ task: 'Pull-up / pull-down', detail: 'Boşta kalan hattı tutar', typical: '10 kΩ' }], typicalValues: ['0805: 2,0 × 1,25 mm'] }),
  mk('kond', 'Kondansatör (seramik)', 'pasif', { notes: ['Dekuplaj için pine yakın koy'] }),
  mk('led', 'LED', 'yariiletken', { orientation: 'Uzun bacak anot' }),
  mk('schottky', 'Schottky diyot (SS34)', 'yariiletken', { uses: [{ task: 'Ters polarite koruması', detail: 'Girişte seri' }] }),
  mk('klemens', 'Vidalı klemens', 'baglanti'),
  mk('esp', 'ESP32 modülü', 'modul'),
];

describe('fold', () => {
  it('Türkçe karakterleri ve büyük İ/I harfini katlar', () => {
    expect(fold('DİRENÇ')).toBe('direnc');
    expect(fold('IŞIK  Göstergesi')).toBe('isik gostergesi');
    expect(fold('Modülü')).toBe('modulu');
  });
  it('kesme işaretlerini atar, boşlukları sadeleştirir', () => {
    expect(fold('  LED’in   bacağı ')).toBe('ledin bacagi');
  });
  it('boş sorgu terim üretmez', () => {
    expect(queryTokens('   ')).toEqual([]);
    expect(queryTokens('ters  Polarite')).toEqual(['ters', 'polarite']);
  });
});

describe('filterParts', () => {
  it('filtre yoksa kategori sırası, sonra Türkçe alfabetik ad', () => {
    expect(filterParts(sample, {}).map((p) => p.id)).toEqual(['direnc', 'kond', 'led', 'schottky', 'klemens', 'esp']);
  });
  it('kategoriye göre süzer', () => {
    expect(filterParts(sample, { category: 'yariiletken' }).map((p) => p.id)).toEqual(['led', 'schottky']);
  });
  it('aksansız arama aksanlı metni bulur', () => {
    expect(filterParts(sample, { query: 'direnc' }).map((p) => p.id)).toEqual(['direnc']);
    expect(filterParts(sample, { query: 'modulu' }).map((p) => p.id)).toEqual(['esp']);
  });
  it('kullanım alanı, tipik değer, not ve yön metninde arar', () => {
    expect(filterParts(sample, { query: 'pull-up' }).map((p) => p.id)).toEqual(['direnc']);
    expect(filterParts(sample, { query: '0805' }).map((p) => p.id)).toEqual(['direnc']);
    expect(filterParts(sample, { query: 'dekuplaj' }).map((p) => p.id)).toEqual(['kond']);
    expect(filterParts(sample, { query: 'anot' }).map((p) => p.id)).toEqual(['led']);
  });
  it('bütün terimler geçmeli (VE)', () => {
    expect(filterParts(sample, { query: 'ters polarite' }).map((p) => p.id)).toEqual(['schottky']);
    expect(filterParts(sample, { query: 'ters klemens' })).toEqual([]);
  });
  it('adında geçenler öne gelir', () => {
    const list = [mk('a', 'Pasif A', 'pasif', { notes: ['LED için'] }), mk('b', 'LED', 'yariiletken')];
    expect(filterParts(list, { query: 'led' }).map((p) => p.id)).toEqual(['b', 'a']);
  });
  it('kategori ve arama birlikte', () => {
    expect(filterParts(sample, { category: 'pasif', query: 'led' })).toEqual([]);
  });
  it('girdiyi değiştirmez', () => {
    const copy = [...sample].reverse();
    const ids = copy.map((p) => p.id);
    filterParts(copy, {});
    expect(copy.map((p) => p.id)).toEqual(ids);
  });
});

describe('categoryCounts ve yardımcılar', () => {
  it('aramaya göre kategori sayıları', () => {
    expect(categoryCounts(sample)).toEqual({ all: 6, pasif: 2, yariiletken: 2, baglanti: 1, modul: 1, olcum: 0 });
    expect(categoryCounts(sample, 'diyot')).toMatchObject({ all: 1, yariiletken: 1, pasif: 0 });
  });
  it('yalnızca dolu kategoriler, sabit sırada', () => {
    expect(presentCategories(sample)).toEqual(['pasif', 'yariiletken', 'baglanti', 'modul']);
  });
  it('kategori doğrulama', () => {
    expect(isCategory('pasif')).toBe(true);
    expect(isCategory('yok')).toBe(false);
    expect(isCategory(null)).toBe(false);
  });
  it('aranabilir metin kategori adını içerir', () => {
    expect(partHaystack(sample[4])).toContain('baglanti');
  });
});
