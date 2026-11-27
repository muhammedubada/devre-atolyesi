/**
 * Birim önekli değer girişi: "4,7k" → 4700, "100n" → 1e-7, "4k7" → 4700, "10 kΩ" → 10000.
 * Saf işlevler (React yok); testleri units.test.ts.
 */

const PREFIX: Record<string, number> = {
  p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9,
};

/** Sonda yazılmış olabilecek birimler (uzundan kısaya; harf duyarlı) */
const UNITS = ['ohm', 'Ohm', 'OHM', '°C', 'Ω', 'F', 'H', 'V', 'A', 'W', 's'];

/**
 * Kullanıcı girişini SI değerine çevirir. Ondalık ayırıcı virgül ya da nokta olabilir.
 * Önekler: p n u/µ m k/K M G (m = mili, M = mega). RKM yazımı: 4k7 = 4700, 4R7 = 4,7.
 * Geçersizse null.
 */
export function parseSI(input: string): number | null {
  let s = input.trim().replace(/\s+/g, '');
  if (!s) return null;
  for (const u of UNITS) {
    if (s.length > u.length && s.endsWith(u)) { s = s.slice(0, -u.length); break; }
    if (s === u) return null;
  }
  // 1.000,5 → 1000.5 ; 4,7 → 4.7
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');

  // RKM: 4k7, 2M2, 4R7, 100n0
  const rkm = /^(\d+)([pnuµμmkKMGR])(\d+)$/.exec(s);
  if (rkm) {
    const mul = rkm[2] === 'R' ? 1 : PREFIX[rkm[2]];
    return Number(`${rkm[1]}.${rkm[3]}`) * mul;
  }
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([pnuµμmkKMG]?)$/i.exec(s);
  if (!m) return null;
  // 'e' üssü ile karışmasın diye önek harf duyarlı yeniden okunur
  const numPart = m[1];
  const pre = s.slice(numPart.length);
  if (pre && PREFIX[pre] === undefined) return null;
  const v = Number(numPart) * (pre ? PREFIX[pre] : 1);
  return Number.isFinite(v) ? v : null;
}

const OUT: [number, string][] = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];

/** Düzenleme alanı için kısa yazım: 4700 → "4,7k", 1e-7 → "100n" (birimsiz, en çok 4 anlamlı basamak) */
export function formatSIInput(v: number): string {
  if (!Number.isFinite(v)) return '';
  if (v === 0) return '0';
  const a = Math.abs(v);
  const [mul, p] = OUT.find(([m]) => a >= m * 0.9995) ?? OUT[OUT.length - 1];
  const n = Number((v / mul).toPrecision(4));
  return `${String(n).replace('.', ',')}${p}`;
}
