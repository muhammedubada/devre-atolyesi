/** Ajan 7 — e2e yardımcıları: içerik dosyalarını okur, Türkçe sayı biçimi üretir. */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const readJSON = <T = any>(rel: string): T => JSON.parse(readFileSync(join(root, rel), 'utf-8'));

/** 2.4 → "2,4" */
export const tr = (n: number) => String(n).replace('.', ',');

/** Uygulama hidrasyonunu (IndexedDB'den yükleme) bekler */
export async function open(page: Page, hash: string) {
  await page.goto(`/#${hash}`);
  await page.waitForLoadState('domcontentloaded');
  await page.locator('main#main').waitFor();
}

export const ROUTES = ['/', '/yol-haritasi', '/dersler', '/ders/a1-d1', '/lab', '/gorevler', '/gorev/a1-d1-kur-cevre', '/uygulamalar', '/uygulama/a1-d1-deney', '/parcalar', '/araclar', '/gunluk', '/ayarlar'];
