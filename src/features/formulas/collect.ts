/** Formül defteri: derslerdeki formül bölümlerini toplar ve süzer (saf mantık). */
import type { Lesson, Section } from '@/schema/content';
import { matchesAll, tokens } from '../text';

export type FormulaSection = Extract<Section, { type: 'formula' }>;

export interface FormulaEntry {
  lesson: Lesson;
  /** Dersteki bölüm sırası (0 tabanlı) */
  sectionIndex: number;
  section: FormulaSection;
  /** Gösterilecek formüllerin dizinleri (süzgeçten sonra) */
  formulaIdx: number[];
  /** Tablo satırları (süzgeçten sonra) */
  rowIdx: number[];
}

export interface FormulaGroup { lesson: Lesson; entries: FormulaEntry[] }

export function collectFormulas(lessons: Lesson[]): FormulaGroup[] {
  return lessons
    .map((lesson) => ({
      lesson,
      entries: lesson.sections.flatMap((section, sectionIndex) =>
        section.type === 'formula'
          ? [{ lesson, sectionIndex, section, formulaIdx: section.formulas.map((_, i) => i), rowIdx: (section.table?.rows ?? []).map((_, i) => i) }]
          : [],
      ),
    }))
    .filter((g) => g.entries.length > 0);
}

/**
 * Sorguya göre süzer. Bölümün başlığı/açıklaması uyuyorsa bütün formülleri kalır;
 * uymuyorsa yalnızca uyan formüller ve tablo satırları kalır.
 */
export function filterFormulas(groups: FormulaGroup[], query: string): FormulaGroup[] {
  if (!tokens(query).length) return groups;
  const out: FormulaGroup[] = [];
  for (const g of groups) {
    const lessonHit = matchesAll(query, g.lesson.title);
    const entries: FormulaEntry[] = [];
    for (const e of g.entries) {
      const s = e.section;
      const head = lessonHit || matchesAll(query, s.title, s.shortcut, s.note, s.body, s.source, s.table?.caption, ...(s.table?.headers ?? []));
      if (head) { entries.push(e); continue; }
      const formulaIdx = s.formulas.flatMap((f, i) => (matchesAll(query, f.expr, f.label, f.desc) ? [i] : []));
      const rowIdx = (s.table?.rows ?? []).flatMap((r, i) => (matchesAll(query, ...r) ? [i] : []));
      if (formulaIdx.length || rowIdx.length) entries.push({ ...e, formulaIdx, rowIdx });
    }
    if (entries.length) out.push({ lesson: g.lesson, entries });
  }
  return out;
}

export const countFormulas = (groups: FormulaGroup[]) => groups.reduce((n, g) => n + g.entries.reduce((m, e) => m + e.formulaIdx.length, 0), 0);
