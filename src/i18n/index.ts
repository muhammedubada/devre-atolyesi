/** Arayüz metinleri. Ders metinleri content/ içindedir. İleride ar.json eklenip dir="rtl" yapılabilir. */
import tr from './tr.json';

type Key = keyof typeof tr;
const dict: Record<string, string> = tr;

export function t(key: Key | string, vars?: Record<string, string | number>): string {
  let s = dict[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Türkçe sayı biçimi: ondalık virgül */
export function fmtNum(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('tr-TR', { maximumSignificantDigits: digits }).format(n);
}

const PREFIX: [number, string][] = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];

/** SI değeri uygun önekle biçimlendirir: fmtSI(0.0024, 'A') → "2,4 mA" */
export function fmtSI(value: number, unit: string, digits = 3): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return `0 ${unit}`;
  const a = Math.abs(value);
  const [mul, p] = PREFIX.find(([m]) => a >= m * 0.9995) ?? PREFIX[PREFIX.length - 1];
  return `${fmtNum(value / mul, digits)} ${p}${unit}`;
}

/** Birim öneki çarpanı: "mA" → 1e-3, "kΩ" → 1e3, "°C" → 1 */
export function unitScale(unit: string): number {
  const map: Record<string, number> = { M: 1e6, k: 1e3, m: 1e-3, 'µ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 };
  if (unit.length > 1 && map[unit[0]] !== undefined && !['mm', 'min'].includes(unit)) return map[unit[0]];
  return 1;
}

/** Kullanıcı girişini sayıya çevirir: "2,4" → 2.4, "1.000,5" → 1000.5 */
export function parseNum(s: string): number | null {
  const clean = s.trim().replace(/\s/g, '');
  if (!clean) return null;
  let norm = clean;
  if (clean.includes(',') && clean.includes('.')) norm = clean.replace(/\./g, '').replace(',', '.');
  else norm = clean.replace(',', '.');
  const n = Number(norm);
  return Number.isFinite(n) ? n : null;
}
