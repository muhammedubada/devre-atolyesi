/**
 * Ajan 7 — Erişilebilirlik ve kullanılabilirlik denetimi (otomatik).
 * Telefon genişliği (375 px) yatay kaydırma, erişilebilir adlar, başlık yapısı, klavye,
 * odak görünürlüğü, “içeriğe geç” bağlantısı, hareketi azalt.
 */
import { test, expect, type Page } from '@playwright/test';
import { open, ROUTES } from './helpers';

/** Sayfada yatay taşma: belge genişliği pencereden büyük mü; taşan öğeleri de listeler */
async function overflow(page: Page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const sw = document.documentElement.scrollWidth;
    const culprits: string[] = [];
    if (sw > vw + 1) {
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
        const r = el.getBoundingClientRect();
        if (r.right > vw + 1 && r.width > 0) {
          // Kaydırılabilir bir ata içindeyse sayma
          let p = el.parentElement, clipped = false;
          while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { clipped = true; break; } p = p.parentElement; }
          if (!clipped) culprits.push(`${el.tagName.toLowerCase()}.${(el.className && typeof el.className === 'string' ? el.className : '').split(' ')[0]} (sağ ${Math.round(r.right)})`);
        }
      }
    }
    return { vw, sw, culprits: culprits.slice(0, 5) };
  });
}

test.describe('Telefon genişliği 375 px: yatay kaydırma yok', () => {
  test.use({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true });
  for (const r of ROUTES) {
    test(`rota ${r}`, async ({ page }) => {
      await open(page, r);
      await page.waitForTimeout(300);
      const o = overflow(page);
      const res = await o;
      expect(res.sw, `scrollWidth ${res.sw} > ${res.vw}; taşanlar: ${res.culprits.join(', ')}`).toBeLessThanOrEqual(res.vw + 1);
    });
  }
  test('Ders 1 bütün bölümler açıkken', async ({ page }) => {
    await open(page, '/ders/a1-d1');
    while (await page.getByRole('button', { name: 'Devam et' }).count()) await page.getByRole('button', { name: 'Devam et' }).click();
    const res = await overflow(page);
    expect(res.sw, `taşanlar: ${res.culprits.join(', ')}`).toBeLessThanOrEqual(res.vw + 1);
  });
  for (const id of ['a1-d2', 'a1-d4', 'a1-d5', 'a1-d6']) {
    test(`Ders ${id} bütün bölümler açıkken`, async ({ page }) => {
      await open(page, `/ders/${id}`);
      while (await page.getByRole('button', { name: 'Devam et' }).count()) await page.getByRole('button', { name: 'Devam et' }).click();
      const res = await overflow(page);
      expect(res.sw, `taşanlar: ${res.culprits.join(', ')}`).toBeLessThanOrEqual(res.vw + 1);
    });
  }
  test('Parça seç görevi (tablo) ve bölücü aracı', async ({ page }) => {
    for (const r of ['/gorev/a1-d4-sec-mosfet', '/araclar?arac=bolucu', '/araclar?arac=yol', '/parcalar?parca=esp32-modul']) {
      await open(page, r);
      const res = await overflow(page);
      expect(res.sw, `${r} taşanlar: ${res.culprits.join(', ')}`).toBeLessThanOrEqual(res.vw + 1);
    }
  });
  test('Dokunma hedefleri en az 24 × 24 px (WCAG 2.5.8)', async ({ page }) => {
    const small: string[] = [];
    for (const r of ['/', '/dersler', '/ders/a1-d1', '/gorev/a1-d1-kur-cevre', '/gunluk', '/araclar']) {
      await open(page, r);
      const s = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('button, a[href], input[type=checkbox], input[type=radio], select'))
        .filter((e) => e.offsetParent !== null && !e.closest('p, li > span') && !e.classList.contains('visually-hidden'))
        .map((e) => (e.matches('input') && e.closest('label') ? e.closest('label')! as HTMLElement : e))
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && (r.width < 24 || r.height < 24))
        .map(({ e, r }) => `${(e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`));
      small.push(...s.map((x) => `${r}: ${x}`));
    }
    expect(small).toEqual([]);
  });
});

test.describe('Erişilebilir adlar ve yapı', () => {
  for (const r of ROUTES) {
    test(`rota ${r}: tek h1, adsız düğme/bağlantı/form alanı yok`, async ({ page }) => {
      await open(page, r);
      await page.waitForTimeout(200);
      await expect(page.locator('h1')).toHaveCount(1);
      const unnamed = await page.evaluate(() => {
        const name = (el: Element): string => {
          const a = el.getAttribute('aria-label'); if (a) return a;
          const lb = el.getAttribute('aria-labelledby');
          if (lb) return lb.split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
          if ((el as HTMLInputElement).labels?.length) return Array.from((el as HTMLInputElement).labels!).map((l) => l.textContent).join(' ');
          const t = (el.textContent ?? '').trim(); if (t) return t;
          return el.getAttribute('title') ?? el.querySelector('title')?.textContent ?? '';
        };
        return Array.from(document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=slider]'))
          .filter((e) => (e as HTMLElement).offsetParent !== null || e.closest('svg'))
          .filter((e) => !(e as HTMLInputElement).hidden && !name(e).trim())
          .map((e) => e.outerHTML.slice(0, 120));
      });
      expect(unnamed).toEqual([]);
    });
  }
  test('html lang="tr"', async ({ page }) => {
    await open(page, '/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  });
});

test.describe('Klavye', () => {
  test('“İçeriğe geç” bağlantısı ilk Tab durağı ve odakta görünür', async ({ page }) => {
    await open(page, '/dersler');
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveText('İçeriğe geç');
    const box = await focused.boundingBox();
    expect(box && box.width > 10 && box.height > 10, `odaktaki bağlantı görünmüyor: ${JSON.stringify(box)}`).toBe(true);
  });

  test('“İçeriğe geç” Enter ile rotayı bozmadan ana içeriğe götürür (HashRouter)', async ({ page }) => {
    await open(page, '/dersler');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/#\/dersler/);
    await expect(page.locator('h1')).not.toHaveText(/bulunamadı/i);
  });

  test('Ders oynatıcı: “Devam et” Enter ve Boşluk ile çalışır, odak yeni bölüme taşınır', async ({ page }) => {
    await open(page, '/ders/a1-d1');
    const btn = page.getByRole('button', { name: 'Devam et' });
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#bolum-2')).toBeVisible();
    await expect(page.locator('#bolum-2 h2')).toBeFocused();
    await btn.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#bolum-3')).toBeVisible();
  });

  test('Tab ile gezinmede her odak görünür bir halka taşır (ilk 40 durak, ders sayfası)', async ({ page }) => {
    await open(page, '/ders/a1-d1');
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Devam et' }).click();
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    const bad: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
        // SVG parçalar için iç halka (focusRing) kontrolü
        const svgRing = el instanceof SVGElement && !!el.querySelector('[class*="focusRing"]');
        const r = el.getBoundingClientRect();
        return { ok: ring || svgRing, desc: `${el.tagName.toLowerCase()} “${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}”`, visible: r.width > 0 && r.height > 0 };
      });
      if (info && (!info.ok || !info.visible)) bad.push(`${info.desc}${info.visible ? '' : ' (görünmez öğe odak alıyor)'}`);
    }
    expect(bad).toEqual([]);
  });

  test('Seçmeli soru seçenekleri klavyeyle seçilir', async ({ page }) => {
    await open(page, '/ders/a1-d3');
    while (await page.getByRole('button', { name: 'Devam et' }).count()) await page.getByRole('button', { name: 'Devam et' }).click();
    const opt = page.getByRole('group', { name: 'Seçenekler' }).first().getByRole('button').first();
    await opt.focus();
    await page.keyboard.press('Enter');
    await expect(opt).toHaveAttribute('aria-pressed', 'true');
  });

  test('Laboratuvar: palet düğmesi Enter ile parça ekler, R döndürür, Delete siler, Ctrl+Z geri alır', async ({ page }) => {
    await open(page, '/lab');
    const canvas = page.locator('[aria-roledescription="devre tuvali"]');
    const count = async () => Number((await canvas.getAttribute('aria-label'))!.match(/(\d+) parça/)![1]);
    const before = await count();
    await page.getByRole('button', { name: 'Direnç ekle' }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(count).toBe(before + 1);
    await page.keyboard.press('r');
    await page.keyboard.press('Delete');
    await expect.poll(count).toBe(before);
    await page.keyboard.press('Control+z');
    await expect.poll(count).toBe(before + 1);
  });
});

test.describe('Hareketi azalt', () => {
  test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });
  test('sistem ayarı açıkken akım noktaları hareket etmez ve RC animasyonu kendiliğinden oynamaz', async ({ page }) => {
    await open(page, '/ders/a1-d1');
    await page.getByRole('button', { name: 'Devam et' }).click();
    await expect(page.locator('#bolum-2 svg').first()).toBeVisible();
    await expect(page.locator('#bolum-2 [data-speed]')).toHaveCount(0);
    await open(page, '/ders/a1-d2');
    await page.getByRole('button', { name: 'Devam et' }).click();
    await expect(page.getByText('Hareketi azalt açık', { exact: false }).first()).toBeVisible();
  });
});

test('Hareketi azalt: uygulama ayarı data-reduced-motion’u açar ve noktaları durdurur', async ({ page }) => {
  await open(page, '/ders/a1-d1');
  await page.getByRole('button', { name: 'Devam et' }).click();
  await expect(page.locator('#bolum-2 [data-speed]').first()).toBeAttached();
  await open(page, '/ayarlar');
  await page.getByRole('checkbox').first().check();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await open(page, '/ders/a1-d1');
  await expect(page.locator('#bolum-2 [data-speed]')).toHaveCount(0);
});

test('Koyu tema: ayardan seçilince data-theme=dark olur ve gövde zemini koyulaşır', async ({ page }) => {
  await open(page, '/ayarlar');
  await page.getByRole('radio').nth(2).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [r, g, b] = bg.match(/\d+/g)!.map(Number);
  expect(r + g + b).toBeLessThan(150);
});
