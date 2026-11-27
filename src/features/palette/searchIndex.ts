/**
 * Komut paleti için arama dizini (saf mantık). İçerikten kayıtlar üretir ve sorguya göre sıralar.
 */
import type { Experiment, Lesson, Part, Roadmap, Task } from '@/schema/content';
import { fuzzyScore, tokens } from '../text';
import { SECTION_LABEL, TASK_TYPE_LABEL, lessonLabel, lessonShort, sectionHref } from '../labels';

export type PaletteKind = 'screen' | 'lesson' | 'section' | 'task' | 'experiment' | 'part' | 'tool' | 'goal';

export interface PaletteItem {
  /** Kalıcı kimlik (son açılanlar listesi için): "lesson:a1-d1" */
  id: string;
  kind: PaletteKind;
  title: string;
  subtitle?: string;
  /** Uygulama içi yol (HashRouter): "/ders/a1-d1" */
  to: string;
  /** Aramaya katılan ama gösterilmeyen metin */
  keywords?: string;
}

export const KIND_LABEL: Record<PaletteKind, string> = {
  screen: 'Ekran',
  lesson: 'Ders',
  section: 'Ders bölümü',
  task: 'Görev',
  experiment: 'Deney',
  part: 'Parça',
  tool: 'Hesap aracı',
  goal: 'Hedef',
};

/** Gruplama sırası (boş sorguda ve sonuç başlıklarında) */
export const KIND_ORDER: PaletteKind[] = ['screen', 'lesson', 'tool', 'task', 'experiment', 'part', 'section', 'goal'];

/** Eşit puanda bu türler öne çıkar */
const KIND_WEIGHT: Record<PaletteKind, number> = { screen: 8, lesson: 7, tool: 6, task: 4, experiment: 4, part: 4, section: 0, goal: 1 };

export interface ToolLike { id: string; name: string; formula: string; lesson: string; desc?: string }
export interface ScreenLike { to: string; label: string; keywords?: string }

export interface IndexInput {
  screens: ScreenLike[];
  lessons: Lesson[];
  tasks: Task[];
  experiments: Experiment[];
  parts: Part[];
  tools: ToolLike[];
  roadmap: Roadmap;
}

function sectionKeywords(lesson: Lesson, idx: number): string {
  const s = lesson.sections[idx];
  const out: string[] = [SECTION_LABEL[s.type]];
  if (s.type === 'formula') out.push(...s.formulas.flatMap((f) => [f.expr, f.label]));
  if ('source' in s && s.source) out.push(s.source);
  return out.join(' ');
}

export function buildIndex(d: IndexInput): PaletteItem[] {
  const items: PaletteItem[] = [];
  const lessonOf = new Map(d.lessons.map((l) => [l.id, l]));

  for (const sc of d.screens) items.push({ id: `screen:${sc.to}`, kind: 'screen', title: sc.label, to: sc.to, keywords: sc.keywords });

  for (const l of d.lessons) {
    items.push({ id: `lesson:${l.id}`, kind: 'lesson', title: l.title, subtitle: `${lessonShort(l)} · ${l.subtitle}`, to: `/ders/${l.id}`, keywords: `${lessonShort(l)} ${l.goal}` });
    l.sections.forEach((s, i) => {
      items.push({
        id: `section:${l.id}:${i}`,
        kind: 'section',
        title: s.title,
        subtitle: `${lessonLabel(l)} · ${SECTION_LABEL[s.type]}`,
        to: sectionHref(l.id, i),
        keywords: sectionKeywords(l, i),
      });
    });
  }

  for (const t of d.tasks) {
    const l = lessonOf.get(t.lessonId);
    items.push({ id: `task:${t.id}`, kind: 'task', title: t.title, subtitle: `${TASK_TYPE_LABEL[t.type]}${l ? ` · ${lessonShort(l)}` : ''}`, to: `/gorev/${t.id}`, keywords: t.brief });
  }

  for (const e of d.experiments) {
    const l = e.lessonId ? lessonOf.get(e.lessonId) : undefined;
    items.push({ id: `experiment:${e.id}`, kind: 'experiment', title: e.title, subtitle: l ? `Gerçek uygulama · ${lessonShort(l)}` : 'Gerçek uygulama', to: `/uygulama/${e.id}`, keywords: e.summary });
  }

  for (const p of d.parts) {
    items.push({ id: `part:${p.id}`, kind: 'part', title: p.name, subtitle: p.symbolNote, to: `/parcalar?parca=${encodeURIComponent(p.id)}`, keywords: [p.kind, ...p.uses.map((u) => u.task)].filter(Boolean).join(' ') });
  }

  for (const t of d.tools) {
    items.push({ id: `tool:${t.id}`, kind: 'tool', title: t.name, subtitle: `${t.formula} · ${t.lesson}`, to: `/araclar?arac=${encodeURIComponent(t.id)}`, keywords: `hesap ${t.desc ?? ''}` });
  }

  for (const st of d.roadmap.stages) {
    for (const g of st.groups) {
      for (const goal of g.goals) {
        items.push({ id: `goal:${goal.id}`, kind: 'goal', title: goal.text, subtitle: `Aşama ${st.order} · ${st.title} · ${g.title}`, to: `/yol-haritasi?hedef=${encodeURIComponent(goal.id)}`, keywords: 'yol haritası hedef' });
      }
    }
  }
  return items;
}

export interface SearchOptions { limit?: number; recent?: string[] }

/**
 * Sorguya göre sıralı sonuçlar. Boş sorguda: önce son açılanlar, sonra ekranlar.
 */
export function search(items: PaletteItem[], query: string, opts: SearchOptions = {}): PaletteItem[] {
  const limit = opts.limit ?? 60;
  const qs = tokens(query);
  if (!qs.length) {
    const byId = new Map(items.map((i) => [i.id, i]));
    const recent = (opts.recent ?? []).map((id) => byId.get(id)).filter((x): x is PaletteItem => !!x);
    const seen = new Set(recent.map((r) => r.id));
    return [...recent, ...items.filter((i) => i.kind === 'screen' && !seen.has(i.id))].slice(0, limit);
  }
  const scored: { item: PaletteItem; score: number }[] = [];
  for (const item of items) {
    const sc = fuzzyScore(qs, item.title, `${item.subtitle ?? ''} ${item.keywords ?? ''} ${KIND_LABEL[item.kind]}`);
    if (sc > 0) scored.push({ item, score: sc + KIND_WEIGHT[item.kind] });
  }
  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'tr'));
  return scored.slice(0, limit).map((s) => s.item);
}
