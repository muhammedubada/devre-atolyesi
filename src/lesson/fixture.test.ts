import { describe, it, expect } from 'vitest';
import { Lesson } from '@/schema/content';
import raw from './__fixtures__/ders-ornek.json';

describe('örnek ders (fixture)', () => {
  it('içerik şemasına uyar ve her bölüm türünü içerir', () => {
    const l = Lesson.parse(raw);
    const types = new Set(l.sections.map((s) => s.type));
    for (const t of ['concept', 'animation', 'formula', 'worked-example', 'playground', 'questions', 'circuit-task', 'realworld']) expect(types.has(t as never)).toBe(true);
  });
});
