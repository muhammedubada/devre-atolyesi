/**
 * Günlük: saf yardımcılar (zaman çizelgesi kurma, ölçüm kaydını notla eşleme, filtreleme, güne göre gruplama,
 * etiket ayrıştırma, tarih biçimi). React ve store'a bağlı değildir; testleri timeline.test.ts.
 *
 * Ölçüm eşleme: deney sayfası her kayıtta `addJournal({ text: "<deney>: ölçüm kaydı", link: experiment, tags: ['ölçüm'] })`
 * çağırır ama günlük girdisi ölçüm kaydının id'sini tutmaz. Bu yüzden aynı deneye bağlı, "ölçüm" etiketli ve
 * zamanı en fazla PAIR_WINDOW_MS uzaktaki girdi ile kayıt eşlenir. Eşi olmayan ölçüm kaydı (ör. notu silinmiş)
 * çizelgede tek başına görünür.
 */
import type { JournalEntry, MeasurementRecord } from '@/store/progress';
import { fold, queryTokens, matchesTokens } from '@/parts/filter';

export const MEASUREMENT_TAG = 'ölçüm';
export const PAIR_WINDOW_MS = 2 * 60 * 1000;

export type LinkType = NonNullable<JournalEntry['link']>['type'];

export interface NoteItem {
  kind: 'note';
  id: string;
  date: string;
  entry: JournalEntry;
  measurement?: MeasurementRecord;
}
export interface MeasurementItem {
  kind: 'measurement';
  id: string;
  date: string;
  rec: MeasurementRecord;
}
export type TimelineItem = NoteItem | MeasurementItem;

const time = (iso: string) => {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/** Notları ve ölçüm kayıtlarını tek çizelgede birleştirir (yeniden eskiye). */
export function buildTimeline(journal: readonly JournalEntry[], measurements: readonly MeasurementRecord[]): TimelineItem[] {
  const used = new Set<string>();
  const items: TimelineItem[] = journal.map((entry) => {
    const item: NoteItem = { kind: 'note', id: entry.id, date: entry.date, entry };
    if (entry.link?.type === 'experiment' && entry.tags.includes(MEASUREMENT_TAG)) {
      const t = time(entry.date);
      let best: MeasurementRecord | undefined;
      let bestD = Infinity;
      for (const m of measurements) {
        if (used.has(m.id) || m.experimentId !== entry.link.id) continue;
        const d = Math.abs(time(m.date) - t);
        if (d <= PAIR_WINDOW_MS && d < bestD) {
          best = m;
          bestD = d;
        }
      }
      if (best) {
        used.add(best.id);
        item.measurement = best;
      }
    }
    return item;
  });
  for (const rec of measurements) {
    if (!used.has(rec.id)) items.push({ kind: 'measurement', id: `m-${rec.id}`, date: rec.date, rec });
  }
  return items.sort((a, b) => time(b.date) - time(a.date) || b.id.localeCompare(a.id));
}

export const itemTags = (it: TimelineItem): string[] => (it.kind === 'note' ? it.entry.tags : [MEASUREMENT_TAG]);
export const itemStuck = (it: TimelineItem): boolean => it.kind === 'note' && it.entry.stuck;
export const itemRecord = (it: TimelineItem): MeasurementRecord | undefined => (it.kind === 'note' ? it.measurement : it.rec);

export type ShowFilter = 'all' | 'notes' | 'measurements';

export interface JournalFilter {
  query?: string;
  stuckOnly?: boolean;
  tag?: string | null;
  show?: ShowFilter;
}

/**
 * Filtre. `describe` öğenin aramada kullanılacak ek metnini verir (bağlantı adı, deney adı gibi içerikten gelen metin).
 */
export function filterTimeline(items: readonly TimelineItem[], f: JournalFilter, describe?: (it: TimelineItem) => string): TimelineItem[] {
  const tokens = queryTokens(f.query ?? '');
  const tag = f.tag ? normalizeTag(f.tag) : null;
  return items.filter((it) => {
    if (f.stuckOnly && !itemStuck(it)) return false;
    if (tag && !itemTags(it).includes(tag)) return false;
    if (f.show === 'notes' && it.kind !== 'note') return false;
    if (f.show === 'measurements' && !itemRecord(it)) return false;
    if (tokens.length) {
      const rec = itemRecord(it);
      const hay = fold([it.kind === 'note' ? it.entry.text : '', itemTags(it).join(' '), rec?.note ?? '', describe?.(it) ?? ''].join(' \n '));
      if (!matchesTokens(hay, tokens)) return false;
    }
    return true;
  });
}

/* ---------- Tarih ---------- */

const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel saate göre gün anahtarı: YYYY-MM-DD */
export function dayKey(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '0000-00-00';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface DayGroup<T> {
  key: string;
  items: T[];
}

/** Güne göre gruplar; gruplar yeniden eskiye, grup içi sıra korunur (girdi zaten sıralıysa). */
export function groupByDay<T extends { date: string }>(items: readonly T[]): DayGroup<T>[] {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = dayKey(it.date);
    const arr = map.get(k);
    if (arr) arr.push(it);
    else map.set(k, [it]);
  }
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([key, list]) => ({ key, items: list }));
}

const keyToDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
};

/** "Bugün", "Dün" ya da null */
export function relativeDay(key: string, now: Date = new Date()): string | null {
  if (key === dayKey(now)) return 'Bugün';
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
  if (key === dayKey(y)) return 'Dün';
  return null;
}

const longFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
const timeFmt = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

/** Gün başlığı: { title: "Bugün" | "27 Kasım 2026", sub: "Cuma" ya da tam tarih } */
export function dayHeading(key: string, now: Date = new Date()): { title: string; sub: string; full: string } {
  const d = keyToDate(key);
  const full = longFmt.format(d);
  const rel = relativeDay(key, now);
  const weekday = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(d);
  const dateOnly = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  return rel ? { title: rel, sub: `${dateOnly}, ${weekday}`, full } : { title: dateOnly, sub: weekday, full };
}

export const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : timeFmt.format(d);
};

/**
 * Formdaki gün (YYYY-MM-DD) → saklanacak ISO tarih.
 * - Gün değişmediyse önceki tarih aynen korunur.
 * - Bugünse şimdiki an.
 * - Başka bir günse o günün yerel öğlesi (saat bilinmediği için).
 */
export function toEntryDate(day: string, now: Date = new Date(), original?: string): string {
  if (original && dayKey(original) === day) return original;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day === dayKey(now)) return now.toISOString();
  return keyToDate(day).toISOString();
}

/* ---------- Etiketler ---------- */

/** Etiketi sadeleştirir: baştaki #, boşluklar, Türkçe küçük harf */
export function normalizeTag(t: string): string {
  return t.trim().replace(/^#+/, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
}

/** "pull-up, #Ders 1 ; ölçüm" → ["pull-up", "ders 1", "ölçüm"] (tekrarsız, sıra korunur) */
export function parseTags(input: string): string[] {
  const out: string[] = [];
  for (const raw of input.split(/[,;\n]/)) {
    const t = normalizeTag(raw);
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

/** Etiketler ve kullanım sayıları (çoktan aza, eşitse alfabetik) */
export function tagCounts(journal: readonly JournalEntry[]): { tag: string; count: number }[] {
  const m = new Map<string, number>();
  for (const e of journal) for (const t of e.tags) m.set(t, (m.get(t) ?? 0) + 1);
  return [...m.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'tr'));
}

/* ---------- Bağlantılar ---------- */

export function linkPath(link: { type: LinkType; id: string }): string {
  switch (link.type) {
    case 'lesson':
      return `/ders/${link.id}`;
    case 'task':
      return `/gorev/${link.id}`;
    case 'experiment':
      return `/uygulama/${link.id}`;
  }
}

export const LINK_TYPE_LABEL: Record<LinkType, string> = { lesson: 'Ders', task: 'Görev', experiment: 'Deney' };

/** <select> değeri ↔ bağlantı */
export function encodeLink(link?: { type: LinkType; id: string }): string {
  return link ? `${link.type}:${link.id}` : '';
}
export function decodeLink(v: string): { type: LinkType; id: string } | undefined {
  const i = v.indexOf(':');
  if (i < 0) return undefined;
  const type = v.slice(0, i);
  const id = v.slice(i + 1);
  if ((type === 'lesson' || type === 'task' || type === 'experiment') && id) return { type, id };
  return undefined;
}
