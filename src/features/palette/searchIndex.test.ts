import { describe, it, expect } from 'vitest';
import { lessons, tasks, experiments, parts, roadmap, allGoals } from '@/content';
import { buildIndex, search } from './searchIndex';
import { SCREENS } from '../screens';

const tools = [
  { id: 'ohm', name: 'Ohm kanunu', formula: 'V = I × R', lesson: 'Ders 1' },
  { id: 'led', name: 'LED seri direnci', formula: 'R = (Vs − Vf) / I', lesson: 'Ders 1' },
];
const items = buildIndex({ screens: SCREENS, lessons, tasks, experiments, parts, tools, roadmap });

describe('komut paleti dizini', () => {
  it('her içerik türünden kayıt üretir', () => {
    const kinds = new Set(items.map((i) => i.kind));
    for (const k of ['screen', 'lesson', 'section', 'task', 'experiment', 'part', 'tool', 'goal']) expect(kinds.has(k as never)).toBe(true);
    expect(items.filter((i) => i.kind === 'lesson')).toHaveLength(lessons.length);
    expect(items.filter((i) => i.kind === 'task')).toHaveLength(tasks.length);
    expect(items.filter((i) => i.kind === 'goal')).toHaveLength(allGoals().length);
  });

  it('kimlikler benzersiz', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  it('ders bölümü bağlantısı 1 tabanlı ?bolum= taşır', () => {
    const sec = items.find((i) => i.id === `section:${lessons[0].id}:0`);
    expect(sec?.to).toBe(`/ders/${lessons[0].id}?bolum=1`);
  });

  it('hesap aracı ?arac= bağlantısı', () => {
    expect(items.find((i) => i.id === 'tool:led')?.to).toBe('/araclar?arac=led');
  });

  it('Türkçe karakter olmadan arar', () => {
    const r = search(items, 'kondansator');
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].title.toLocaleLowerCase('tr')).toContain('kondansatör');
  });

  it('ekran adı tam yazılınca ilk sırada', () => {
    expect(search(items, 'gunluk')[0].to).toBe('/gunluk');
    expect(search(items, 'formül defteri')[0].to).toBe('/formuller');
  });

  it('boş sorguda önce son açılanlar, sonra ekranlar', () => {
    const r = search(items, '', { recent: ['tool:ohm', 'yok:olmayan'] });
    expect(r[0].id).toBe('tool:ohm');
    expect(r.slice(1).every((i) => i.kind === 'screen')).toBe(true);
  });

  it('sonuç sayısı sınırlanır', () => {
    expect(search(items, 'e', { limit: 5 }).length).toBeLessThanOrEqual(5);
  });
});
