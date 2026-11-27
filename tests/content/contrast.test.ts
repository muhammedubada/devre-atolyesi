/**
 * Ajan 7 — Renk karşıtlığı denetimi (WCAG 2.1 AA).
 * src/styles/tokens.css içindeki açık ve koyu tema değerlerini okur, arayüzde kullanılan
 * metin/zemin çiftleri için 4,5:1 (normal metin), arayüz öğeleri için 3:1 (WCAG 1.4.11) arar.
 * Çiftler CSS modüllerinde gerçekten kullanılan birleşimlerden seçildi (grep ile).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(join(fileURLToPath(new URL('.', import.meta.url)), '../../src/styles/tokens.css'), 'utf-8');

function block(selectorRe: RegExp): Record<string, string> {
  const m = selectorRe.exec(css);
  if (!m) throw new Error(`blok yok: ${selectorRe}`);
  const start = css.indexOf('{', m.index) + 1;
  let depth = 1, i = start;
  while (depth > 0 && i < css.length) { if (css[i] === '{') depth++; if (css[i] === '}') depth--; i++; }
  const body = css.slice(start, i - 1);
  const out: Record<string, string> = {};
  for (const d of body.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})/g)) out[d[1]] = d[2];
  return out;
}

const light = block(/:root\s*\{/);
const darkAttr = { ...light, ...block(/:root\[data-theme='dark'\]\s*\{/) };
const darkMedia = { ...light, ...block(/:root:not\(\[data-theme='light'\]\):not\(\[data-theme='dark'\]\)\s*\{/) };

function lum(hex: string): number {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const BG = ['bg', 'surface', 'surface-2'];
const TEXT_PAIRS: [string, string][] = [
  ...['ink', 'ink-2', 'ink-3', 'accent', 'danger', 'ok', 'warn', 'volt'].flatMap((fg) => BG.map((bg) => [fg, bg] as [string, string])),
  ['accent-ink', 'accent'],
  ['accent', 'accent-soft'], ['ok', 'ok-soft'], ['warn', 'warn-soft'], ['danger', 'danger-soft'],
  ['ink', 'accent-soft'], ['ink', 'ok-soft'], ['ink', 'warn-soft'], ['ink', 'danger-soft'],
  ['surface', 'ok'], ['surface', 'warn'], ['surface', 'danger'], ['surface', 'accent'], ['surface', 'ink'],
];
const UI_PAIRS: [string, string][] = [
  ...BG.map((bg) => ['focus', bg] as [string, string]),
  ['border-strong', 'surface'], ['border-strong', 'surface-2'],
  ['wire', 'surface'], ['wire-live', 'surface'], ['accent', 'surface'],
];

for (const [name, theme] of [['açık', light], ['koyu (data-theme)', darkAttr], ['koyu (sistem)', darkMedia]] as const) {
  describe(`Renk karşıtlığı: ${name} tema`, () => {
    it('metin çiftleri ≥ 4,5:1', () => {
      const bad = TEXT_PAIRS.filter(([f, b]) => ratio(theme[f], theme[b]) < 4.5).map(([f, b]) => `--${f} (${theme[f]}) / --${b} (${theme[b]}): ${ratio(theme[f], theme[b]).toFixed(2)}:1`);
      expect(bad).toEqual([]);
    });
    it('arayüz öğeleri (odak halkası, kenarlık, tel) ≥ 3:1', () => {
      const bad = UI_PAIRS.filter(([f, b]) => ratio(theme[f], theme[b]) < 3).map(([f, b]) => `--${f} (${theme[f]}) / --${b} (${theme[b]}): ${ratio(theme[f], theme[b]).toFixed(2)}:1`);
      expect(bad).toEqual([]);
    });
  });
}

it('koyu tema: sistem ayarı bloğu ile data-theme=dark bloğu aynı değerleri kullanır', () => {
  const diff = Object.keys(darkAttr).filter((k) => darkAttr[k] !== darkMedia[k]).map((k) => `--${k}: ${darkAttr[k]} ≠ ${darkMedia[k]}`);
  expect(diff).toEqual([]);
});
