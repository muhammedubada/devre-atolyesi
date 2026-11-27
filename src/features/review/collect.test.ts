import { describe, it, expect } from 'vitest';
import { lessons } from '@/content';
import { classify, collectReview, splitReview, countByReason, reviewKey } from './collect';

const lesson = lessons.find((l) => l.sections.some((s) => s.type === 'questions'))!;
const qs = lesson.sections.flatMap((s) => (s.type === 'questions' ? s.questions : []));

describe('tekrar sınıflandırması', () => {
  it('kaydı olmayan ya da ilk denemede doğru olan soru listeye girmez', () => {
    expect(classify(undefined)).toBeNull();
    expect(classify({ correct: true, attempts: 1 })).toBeNull();
    expect(classify({ correct: false, attempts: 0 })).toBeNull();
  });
  it('nedenler', () => {
    expect(classify({ correct: false, attempts: 2 })).toEqual({ reason: 'unsolved', wrong: 2 });
    expect(classify({ correct: true, attempts: 3 })).toEqual({ reason: 'struggled', wrong: 2 });
    expect(classify({ correct: false, attempts: 3, revealed: true })).toEqual({ reason: 'revealed', wrong: 3 });
    expect(classify({ correct: true, attempts: 4, revealed: true })).toEqual({ reason: 'revealed', wrong: 3 });
  });
});

describe('tekrar listesi', () => {
  const progress = {
    [lesson.id]: {
      questions: {
        [qs[0].id]: { correct: true, attempts: 2 },
        [qs[1].id]: { correct: false, attempts: 1 },
        [qs[2].id]: { correct: true, attempts: 1 },
      },
    },
  };

  it('yalnızca tekrar gerekenleri toplar, çözülmemişler önce gelir', () => {
    const items = collectReview(lessons, progress, {});
    expect(items.map((i) => i.question.id)).toEqual([qs[1].id, qs[0].id]);
    expect(items[0].reason).toBe('unsolved');
    expect(items[0].lesson.id).toBe(lesson.id);
    expect(lesson.sections[items[0].sectionIndex].type).toBe('questions');
    expect(countByReason(items)).toEqual({ unsolved: 1, revealed: 0, struggled: 1 });
  });

  it('tekrar listesinde doğru çözülen ayrılır', () => {
    const items = collectReview(lessons, progress, { [reviewKey(lesson.id, qs[0].id)]: { tries: 1, okAt: '2026-11-01T10:00:00Z' } });
    const { due, done } = splitReview(items);
    expect(due.map((i) => i.question.id)).toEqual([qs[1].id]);
    expect(done.map((i) => i.question.id)).toEqual([qs[0].id]);
  });

  it('içerikte olmayan soru kaydı yok sayılır', () => {
    expect(collectReview(lessons, { [lesson.id]: { questions: { 'olmayan-soru': { correct: false, attempts: 5 } } } }, {})).toHaveLength(0);
  });
});
