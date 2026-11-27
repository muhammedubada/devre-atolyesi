/**
 * Türkçe karakter duyarsız metin karşılaştırma ve bulanık arama (saf mantık).
 * "çıkış" ↔ "cikis", "İŞLEMCİ" ↔ "islemci", "Ω" ↔ "ohm" eşleşir.
 */

const MAP: Record<string, string> = {
  ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u',
  'Ω': 'ohm', 'ω': 'ohm', 'µ': 'u', 'μ': 'u', '’': "'", '‘': "'", '–': '-', '—': '-', '×': 'x', '²': '2', '·': ' ',
};

/** Küçük harfe çevirir, Türkçe harfleri ve aksanları sadeleştirir. */
export function normalize(s: string): string {
  const lower = s.toLocaleLowerCase('tr-TR');
  let out = '';
  for (const ch of lower) out += MAP[ch] ?? ch;
  // Kalan birleşik aksanları at (ör. "i̇" → "i")
  return out.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Arama sorgusunu sözcüklere böler (normalize edilmiş). */
export function tokens(q: string): string[] {
  return normalize(q).split(/[\s,;/]+/).filter(Boolean);
}

const isBoundary = (s: string, i: number) => i === 0 || /[\s\-_(/.:'·,]/.test(s[i - 1]);

/**
 * Tek sözcüğün bir metne uyma puanı (0 = uymuyor). Yüksek daha iyi.
 * Sıra: tam sözcük başı > alt dizi > harf sırası (subsequence; boşluk cezası).
 */
export function scoreToken(token: string, text: string): number {
  if (!token) return 1;
  const idx = text.indexOf(token);
  if (idx >= 0) {
    // sözcük başında geçen eşleşmeleri ara
    let at = idx;
    while (at >= 0) {
      if (isBoundary(text, at)) return 100 - Math.min(at, 40) * 0.2 + (at === 0 ? 20 : 0);
      at = text.indexOf(token, at + 1);
    }
    return 60 - Math.min(idx, 40) * 0.2;
  }
  // harf sırası eşleşmesi: kısa sorgularda yanlış pozitif çok olur, 3 harften kısa ise yok say
  if (token.length < 3) return 0;
  let ti = 0;
  let gaps = 0;
  let last = -1;
  let starts = 0;
  for (let i = 0; i < text.length && ti < token.length; i++) {
    if (text[i] === token[ti]) {
      if (last >= 0 && i - last > 1) gaps += i - last - 1;
      if (isBoundary(text, i)) starts++;
      last = i;
      ti++;
    }
  }
  if (ti < token.length) return 0;
  const spread = gaps / token.length;
  if (spread > 4) return 0;
  return Math.max(1, 30 - spread * 6 + starts * 2);
}

/**
 * Sorgunun bir kayda uyma puanı. Her sözcük başlıkta ya da ek alanlarda bulunmalı.
 * Başlıktaki eşleşme ek alanlardakinden ağırlıklıdır.
 */
export function fuzzyScore(query: string | string[], title: string, extra = ''): number {
  const qs = Array.isArray(query) ? query : tokens(query);
  if (!qs.length) return 0;
  const t = normalize(title);
  const e = normalize(extra);
  let total = 0;
  for (const q of qs) {
    const a = scoreToken(q, t) * 1.5;
    const b = e ? scoreToken(q, e) : 0;
    const best = Math.max(a, b);
    if (best <= 0) return 0;
    total += best;
  }
  // Başlığın tamamı sorguyla aynıysa en üste
  if (normalize(qs.join(' ')) === t) total += 100;
  return total;
}

/** Basit içerir kontrolü (Türkçe duyarsız, bütün sözcükler bir yerde geçmeli) */
export function matchesAll(query: string, ...fields: (string | undefined)[]): boolean {
  const qs = tokens(query);
  if (!qs.length) return true;
  const hay = normalize(fields.filter(Boolean).join(' \n '));
  return qs.every((q) => hay.includes(q));
}
