import { describe, it, expect } from 'vitest';
import { lessons, tasks } from '@/content';
import { collectCircuits, filterCircuits, forLab, labName } from './collect';

const items = collectCircuits(lessons, tasks);

describe('devre galerisi', () => {
  it('yalnızca içerikteki devreleri toplar', () => {
    const anims = lessons.flatMap((l) => l.sections.filter((s) => s.type === 'animation'));
    expect(items.filter((i) => i.kind === 'animation').length).toBeGreaterThan(0);
    expect(items.filter((i) => i.kind === 'animation').length).toBeLessThanOrEqual(anims.length);
    const contentCircuits = new Set<unknown>([
      ...lessons.flatMap((l) => l.sections.flatMap((s) => ('circuit' in s && s.circuit ? [s.circuit] : []))),
      ...tasks.flatMap((t) => (t.type === 'pick' ? [] : [t.start, t.reference].filter(Boolean))),
    ]);
    for (const i of items) expect(contentCircuits.has(i.circuit)).toBe(true);
  });

  it('kimlikler benzersiz, boş devre yok', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const i of items) expect(i.partCount).toBeGreaterThanOrEqual(2);
  });

  it('hata bul görevlerinin hatalı devresi galeride', () => {
    const fix = tasks.find((t) => t.type === 'fix')!;
    expect(items.some((i) => i.id === `task:${fix.id}:start`)).toBe(true);
  });

  it('süzgeç: ders ve tür', () => {
    const lid = items[0].lessonId;
    expect(filterCircuits(items, { lessonId: lid }).every((i) => i.lessonId === lid)).toBe(true);
    expect(filterCircuits(items, { kind: 'task-reference' }).every((i) => i.kind === 'task-reference')).toBe(true);
    expect(filterCircuits(items, { query: 'qqzzxx' })).toHaveLength(0);
  });

  it('laboratuvar kopyası kilitsiz ve bağımsız', () => {
    const src = { version: 1 as const, components: [{ id: 'a', kind: 'resistor' as const, x: 0, y: 0, rot: 0 as const, params: { R: 1 }, locked: true }], wires: [{ id: 'w', points: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }] };
    const c = forLab(src);
    expect('locked' in c.components[0]).toBe(false);
    c.wires[0].points[0].x = 9;
    expect(src.wires[0].points[0].x).toBe(0);
  });

  it('kayıt adı 60 karakteri geçmez', () => {
    expect(labName({ title: 'x'.repeat(80) }).length).toBeLessThanOrEqual(60);
    expect(labName({ title: 'Kısa' })).toBe('Kısa');
  });
});
