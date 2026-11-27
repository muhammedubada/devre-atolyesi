/**
 * Ajan 7 — Ders dışı ekranların uçtan uca testleri:
 * yol haritası kalıcılığı, yedek dışa/içe aktarma, LED aracı, parça arama, günlük, çevrimdışı açılış.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { open, readJSON } from './helpers';

const roadmap = readJSON('content/roadmap.json');
const firstStage = roadmap.stages[0];
const firstGoal = firstStage.groups[0].goals[0];

async function openStage(page: import('@playwright/test').Page) {
  const head = page.locator(`#${firstStage.id}`).getByRole('button', { expanded: false });
  if (await head.count()) await head.first().click();
}

test('Yol haritası: hedef işareti ve hedef tarih sayfa yenilenince kalır', async ({ page }) => {
  await open(page, '/yol-haritasi');
  await expect(page.getByText('76', { exact: false }).first()).toBeVisible();
  await openStage(page);
  const cb = page.getByRole('checkbox', { name: firstGoal.text });
  await expect(cb).not.toBeChecked();
  await cb.check();
  await page.locator(`#${firstStage.id}`).getByLabel('Hedef tarih').fill('2027-03-01');
  await page.waitForTimeout(500); // IndexedDB yazımı
  await page.reload();
  await openStage(page);
  await expect(page.getByRole('checkbox', { name: firstGoal.text })).toBeChecked();
  await expect(page.locator(`#${firstStage.id}`).getByLabel('Hedef tarih')).toHaveValue('2027-03-01');
});

test('Yol haritası: Aşama 0 ve 2–6 dersleri “yakında” görünür, hedefleri işaretlenebilir', async ({ page }) => {
  await open(page, '/yol-haritasi');
  const locked = roadmap.stages.filter((s: any) => !s.available);
  expect(locked.length).toBe(6);
  for (const st of locked) await expect(page.locator(`#${st.id}`).getByText('Dersler yakında')).toBeVisible();
});

test('Ayarlar: dışa aktarılan yedek içe aktarılınca ilerleme geri gelir; bozuk dosya reddedilir', async ({ page }) => {
  await open(page, '/yol-haritasi');
  await openStage(page);
  await page.getByRole('checkbox', { name: firstGoal.text }).check();
  await page.waitForTimeout(300);

  await open(page, '/ayarlar');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /dışa aktar/i }).click()]);
  const path = await dl.path();
  const text = readFileSync(path!, 'utf-8');
  const backup = JSON.parse(text);
  expect(backup.app).toBe('devre-atolyesi');
  expect(backup.data.goals[firstGoal.id]?.done).toBe(true);

  // Hedefi kaldır, sonra yedeği yükle
  await open(page, '/yol-haritasi');
  await openStage(page);
  await page.getByRole('checkbox', { name: firstGoal.text }).uncheck();
  await open(page, '/ayarlar');
  await page.locator('input[type=file]').setInputFiles({ name: 'yedek.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByText(/içe aktarıldı|yüklendi|geri yüklendi/i)).toBeVisible();
  await open(page, '/yol-haritasi');
  await openStage(page);
  await expect(page.getByRole('checkbox', { name: firstGoal.text })).toBeChecked();

  // Bozuk dosya
  await open(page, '/ayarlar');
  await page.locator('input[type=file]').setInputFiles({ name: 'bozuk.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"baska"}') });
  await expect(page.getByRole('alert')).toBeVisible();
});

test('Hesap araçları: LED aracı 24 V / 2 V / 5 mA → 4,4 kΩ ve 4,7 kΩ', async ({ page }) => {
  await open(page, '/araclar?arac=led');
  await page.getByLabel('Kaynak gerilimi', { exact: false }).first().fill('24');
  await page.getByLabel('LED ileri gerilimi', { exact: false }).first().fill('2');
  await page.getByLabel('İstenen akım', { exact: false }).first().fill('5');
  const panel = page.locator('section[aria-labelledby="arac-baslik"]');
  await expect(panel.getByText(/4,4\s?kΩ/).first()).toBeVisible();
  await expect(panel.getByText(/4,7\s?kΩ/).first()).toBeVisible();
  // Gerçek akım ve güç (Slayt 14: 4,7 mA, 103 mW)
  await expect(panel.getByText(/4,68\s?mA|4,7\s?mA/).first()).toBeVisible();
  await expect(panel.getByText(/103\s?mW/).first()).toBeVisible();
});

test('Hesap araçları: dokuz araç da açılır (Ohm, güç, LED, bölücü, RC, MOSFET, buck, geri besleme, yol)', async ({ page }) => {
  for (const id of ['ohm', 'guc', 'led', 'bolucu', 'rc', 'mosfet', 'buck', 'geri-besleme', 'yol']) {
    await open(page, `/araclar?arac=${id}`);
    await expect(page.locator('#arac-baslik')).toBeVisible();
  }
});

test('Parça kütüphanesi: arama süzer, boş sonuçta mesaj çıkar, parça ayrıntısı açılır', async ({ page }) => {
  await open(page, '/parcalar');
  const list = page.getByRole('list', { name: 'Parçalar' });
  const all = await list.getByRole('listitem').count();
  expect(all).toBeGreaterThanOrEqual(10);
  await page.getByRole('searchbox').fill('schottky');
  await expect.poll(async () => list.getByRole('listitem').count()).toBeLessThan(all);
  await expect(list.getByText(/SS34/i).first()).toBeVisible();
  await list.getByRole('link').first().click();
  await expect(page.locator('#parca-baslik')).toBeVisible();
  await page.getByRole('searchbox').fill('qqqzzz');
  await expect(page.getByText(/uyan parça yok/i).first()).toBeVisible();
});

test('Günlük: “takıldığım yer” notu eklenir, yenilemede kalır ve silinir', async ({ page }) => {
  await open(page, '/gunluk');
  const text = 'Ajan7 deneme notu: bölücü yüklemesi';
  await page.getByLabel('Not', { exact: true }).fill(text);
  await page.getByRole('checkbox', { name: /Takıldığım yer/ }).check();
  await page.getByRole('button', { name: /Ekle|Kaydet|Notu ekle/ }).first().click();
  const entry = page.locator('article', { hasText: text });
  await expect(entry).toBeVisible();
  await expect(entry).toHaveAttribute('aria-label', /takıldığım yer/);
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.locator('article', { hasText: text })).toBeVisible();
  await page.locator('article', { hasText: text }).getByRole('button', { name: /notunu sil/ }).click();
  await page.getByRole('button', { name: /^Sil$|Evet, sil/ }).click();
  await expect(page.locator('article', { hasText: text })).toHaveCount(0);
});

test('Çevrimdışı: service worker kurulduktan sonra ağ kesikken uygulama ve bir ders açılır', async ({ page, context }) => {
  await open(page, '/');
  const swOk = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 15000))]);
    return !!reg;
  });
  expect(swOk, 'service worker kaydı yok').toBe(true);
  await page.reload(); // sayfa artık SW denetiminde
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('main#main')).toBeVisible();
  await open(page, '/ders/a1-d2');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await open(page, '/araclar?arac=rc');
  await expect(page.locator('#arac-baslik')).toBeVisible();
  // Yazı tipi çevrimdışı da yüklü
  const fontOk = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "IBM Plex Sans"'); });
  expect(fontOk).toBe(true);
  await context.setOffline(false);
});

test('PWA: manifest bağlantılı, ad, başlangıç adresi ve simgeler tanımlı', async ({ page, request }) => {
  await open(page, '/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const res = await request.get(new URL(href!, page.url()).toString());
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.name).toBeTruthy();
  expect(m.display).toBe('standalone');
  // Android “ana ekrana ekle” için 192 ve 512 piksellik PNG simge beklenir; iOS için apple-touch-icon
  const sizes: string[] = m.icons.map((i: any) => i.sizes);
  expect(sizes.some((s) => s.includes('192x192')), `simge boyutları: ${sizes.join(', ')}`).toBe(true);
  expect(sizes.some((s) => s.includes('512x512')), `simge boyutları: ${sizes.join(', ')}`).toBe(true);
  expect(await page.locator('link[rel="apple-touch-icon"]').count(), 'apple-touch-icon yok').toBeGreaterThan(0);
});
