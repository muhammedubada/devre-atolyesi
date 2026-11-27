/**
 * Parça kütüphanesi: saf yardımcılar (arama, kategori filtresi, sıralama).
 * Arama Türkçe karakterleri katlar: "direnc" "Direnç"i, "sigorta" "SİGORTA"yı bulur.
 */
import type { Part } from '@/schema/content';

export type PartCategory = Part['category'];

export const CATEGORY_ORDER: PartCategory[] = ['pasif', 'yariiletken', 'baglanti', 'modul', 'olcum'];

export const CATEGORY_LABEL: Record<PartCategory, string> = {
  pasif: 'Pasif',
  yariiletken: 'Yarı iletken',
  baglanti: 'Bağlantı',
  modul: 'Modül',
  olcum: 'Ölçüm',
};

const TR_FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Aramada karşılaştırma için metni katlar: küçük harf (Türkçe kurallı), aksansız, tek boşluk. */
export function fold(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (m) => TR_FOLD[m] ?? m)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Arama terimleri (boşlukla ayrılmış, katlanmış) */
export function queryTokens(query: string): string[] {
  const f = fold(query);
  return f ? f.split(' ') : [];
}

/** Bir parçanın aranabilir bütün metni (katlanmış) */
export function partHaystack(p: Part): string {
  return fold(
    [
      p.name,
      p.symbolNote,
      p.realLook,
      p.orientation ?? '',
      ...p.uses.flatMap((u) => [u.task, u.detail, u.typical ?? '', u.example ?? '']),
      ...p.typicalValues,
      ...p.notes,
      CATEGORY_LABEL[p.category],
    ].join(' \n '),
  );
}

/** Bütün terimler metinde geçiyor mu */
export function matchesTokens(haystack: string, tokens: string[]): boolean {
  return tokens.every((t) => haystack.includes(t));
}

export interface PartFilter {
  category?: PartCategory | null;
  query?: string;
}

const byCategoryThenName = (a: Part, b: Part) =>
  CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'tr');

/**
 * Filtreler ve sıralar. Arama varken adında bütün terimler geçen parçalar öne gelir;
 * yoksa kategori sırası, sonra Türkçe alfabetik ad.
 */
export function filterParts(parts: readonly Part[], f: PartFilter): Part[] {
  const tokens = queryTokens(f.query ?? '');
  const list = parts.filter((p) => (!f.category || p.category === f.category) && (tokens.length === 0 || matchesTokens(partHaystack(p), tokens)));
  if (tokens.length === 0) return list.sort(byCategoryThenName);
  const nameHit = (p: Part) => (matchesTokens(fold(p.name), tokens) ? 0 : 1);
  return list.sort((a, b) => nameHit(a) - nameHit(b) || byCategoryThenName(a, b));
}

/** Arama terimine göre her kategoride kaç parça var (kategori düğmelerindeki sayılar için) */
export function categoryCounts(parts: readonly Part[], query = ''): Record<PartCategory | 'all', number> {
  const tokens = queryTokens(query);
  const out = { all: 0, pasif: 0, yariiletken: 0, baglanti: 0, modul: 0, olcum: 0 } as Record<PartCategory | 'all', number>;
  for (const p of parts) {
    if (tokens.length && !matchesTokens(partHaystack(p), tokens)) continue;
    out[p.category] += 1;
    out.all += 1;
  }
  return out;
}

/** Yalnızca içinde parça bulunan kategoriler, sabit sırada */
export function presentCategories(parts: readonly Part[]): PartCategory[] {
  const set = new Set(parts.map((p) => p.category));
  return CATEGORY_ORDER.filter((c) => set.has(c));
}

export function isCategory(v: string | null | undefined): v is PartCategory {
  return !!v && (CATEGORY_ORDER as string[]).includes(v);
}
