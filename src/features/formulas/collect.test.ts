import { describe, it, expect } from 'vitest';
import { lessons } from '@/content';
import { collectFormulas, filterFormulas, countFormulas } from './collect';

const groups = collectFormulas(lessons);

describe('formül defteri', () => {
  it('içerikteki bütün formül bölümlerini toplar, ekleme yapmaz', () => {
    const expected = lessons.flatMap((l) => l.sections.filter((s) => s.type === 'formula'));
    expect(groups.flatMap((g) => g.entries)).toHaveLength(expected.length);
    expect(countFormulas(groups)).toBe(expected.reduce((n, s) => n + (s.type === 'formula' ? s.formulas.length : 0), 0));
    // Ders sırası korunur, formül bölümü olmayan ders listede yok
    for (const g of groups) expect(g.entries.length).toBeGreaterThan(0);
  });

  it('bölüm dizini dersteki gerçek sıradır', () => {
    for (const g of groups) for (const e of g.entries) expect(g.lesson.sections[e.sectionIndex]).toBe(e.section);
  });

  it('formül ifadesine göre süzer (Türkçe duyarsız)', () => {
    const r = filterFormulas(groups, 'I × R');
    expect(countFormulas(r)).toBeGreaterThan(0);
    for (const g of r) for (const e of g.entries) expect(e.formulaIdx.length + e.rowIdx.length).toBeGreaterThan(0);
  });

  it('bölüm başlığı uyunca bütün formüller kalır', () => {
    const first = groups[0].entries[0];
    const r = filterFormulas(groups, first.section.title);
    const hit = r.flatMap((g) => g.entries).find((e) => e.section === first.section);
    expect(hit?.formulaIdx).toHaveLength(first.section.formulas.length);
  });

  it('uymayan sorguda boş', () => {
    expect(filterFormulas(groups, 'qqzzxx')).toHaveLength(0);
  });

  it('boş sorgu her şeyi döndürür', () => {
    expect(filterFormulas(groups, '')).toBe(groups);
  });
});
