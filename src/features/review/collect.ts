/**
 * Tekrar listesi: ilerleme kayıtlarından "neyi tekrar etmeliyim" listesini çıkarır (saf mantık).
 */
import type { Lesson, Question } from '@/schema/content';
import type { QuestionState } from '@/store/progress';
import type { ReviewMark } from '../store';

/**
 * unsolved: denendi ama henüz doğru cevaplanmadı
 * revealed: çözümü açıldı
 * struggled: doğru cevaplandı ama önce yanlış denemeler oldu (ipucu görüldü)
 */
export type ReviewReason = 'unsolved' | 'revealed' | 'struggled';

export const REASON_LABEL: Record<ReviewReason, string> = {
  unsolved: 'Henüz çözülmedi',
  revealed: 'Çözümüne bakıldı',
  struggled: 'İpucuyla çözüldü',
};

const REASON_RANK: Record<ReviewReason, number> = { unsolved: 0, revealed: 1, struggled: 2 };

export interface ReviewItem {
  /** "a1-d1/q-ohm-1" */
  key: string;
  lesson: Lesson;
  sectionIndex: number;
  sectionTitle: string;
  question: Question;
  reason: ReviewReason;
  /** Derste yapılan yanlış deneme sayısı */
  wrongAttempts: number;
  /** Tekrar listesinde doğru çözüldüyse */
  reviewedAt?: string;
}

export const reviewKey = (lessonId: string, qid: string) => `${lessonId}/${qid}`;

export function classify(st: QuestionState | undefined): { reason: ReviewReason; wrong: number } | null {
  if (!st) return null;
  const attempts = st.attempts ?? 0;
  if (st.revealed) return { reason: 'revealed', wrong: st.correct ? Math.max(0, attempts - 1) : attempts };
  if (!st.correct) return attempts > 0 ? { reason: 'unsolved', wrong: attempts } : null;
  if (attempts > 1) return { reason: 'struggled', wrong: attempts - 1 };
  return null;
}

export function collectReview(
  lessons: Lesson[],
  progress: Record<string, { questions: Record<string, QuestionState> } | undefined>,
  marks: Record<string, ReviewMark>,
): ReviewItem[] {
  const items: ReviewItem[] = [];
  lessons.forEach((lesson) => {
    const qs = progress[lesson.id]?.questions ?? {};
    lesson.sections.forEach((sec, sectionIndex) => {
      if (sec.type !== 'questions') return;
      for (const q of sec.questions) {
        const c = classify(qs[q.id]);
        if (!c) continue;
        const key = reviewKey(lesson.id, q.id);
        items.push({ key, lesson, sectionIndex, sectionTitle: sec.title, question: q, reason: c.reason, wrongAttempts: c.wrong, reviewedAt: marks[key]?.okAt });
      }
    });
  });
  const lessonPos = new Map(lessons.map((l, i) => [l.id, i]));
  return items.sort(
    (a, b) =>
      REASON_RANK[a.reason] - REASON_RANK[b.reason] ||
      b.wrongAttempts - a.wrongAttempts ||
      (lessonPos.get(a.lesson.id) ?? 0) - (lessonPos.get(b.lesson.id) ?? 0) ||
      a.sectionIndex - b.sectionIndex,
  );
}

/** Tekrar bekleyenler ve tekrar edilmişler */
export function splitReview(items: ReviewItem[]) {
  // Çözülmemiş soru, tekrar listesinde doğru çözülse bile derste kaydı değişir; burada yalnızca işaretlere bakılır.
  return { due: items.filter((i) => !i.reviewedAt), done: items.filter((i) => !!i.reviewedAt) };
}

export function countByReason(items: ReviewItem[]): Record<ReviewReason, number> {
  const out: Record<ReviewReason, number> = { unsolved: 0, revealed: 0, struggled: 0 };
  for (const i of items) out[i.reason]++;
  return out;
}
