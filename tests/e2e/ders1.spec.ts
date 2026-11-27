/**
 * Ajan 7 — Ders 1'i baştan sona oynayan uçtan uca test.
 * Bölümleri “Devam et” ile açar, çözümlü örnekte tahmin girer, soruları yanlış/doğru cevaplar,
 * beş devre görevini (biri editörde, diğerleri “JSON yükle” ile) geçirir, deneyde ölçüm girer
 * ve dersin “bitti” olduğunu doğrular.
 */
import { test, expect, type Page, type Locator } from '@playwright/test';
import { readJSON, tr, open } from './helpers';

const lesson = readJSON('content/stages/asama-1/ders-1-ohm.json');
const tasks: any[] = readJSON('content/tasks/a1-d1.json');
const exp = readJSON('content/realworld/a1-d1-deney.json');
const task = (id: string) => tasks.find((t) => t.id === id);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/** Tasarla / hata bul çözümleri (görev açıklamasındaki değerlerle; tests/content/tasks.test.ts ile aynı) */
function solution(id: string) {
  const t = task(id);
  if (t.reference) return clone(t.reference);
  const c = clone(t.start);
  const w = (wid: string, ...pts: [number, number][]) => ({ id: wid, points: pts.map(([x, y]) => ({ x, y })) });
  if (id === 'a1-d1-tasarla-bolucu-30v') {
    c.components.push({ id: 'R1', kind: 'resistor', x: 6, y: 0, rot: 90, params: { R: 100000 }, label: 'R1', pkg: '0805' });
    c.wires.push(w('w1', [0, 4], [0, 0], [6, 0]), w('w2', [6, 4], [6, 8]));
  } else if (id === 'a1-d1-tasarla-gpio-led') {
    c.components.push({ id: 'R1', kind: 'resistor', x: 3, y: 0, rot: 0, params: { R: 680 }, label: 'R1', pkg: '0603' });
    c.wires.push(w('w1', [0, 2], [0, 0], [3, 0]), w('w2', [7, 0], [10, 0], [10, 2]));
  } else throw new Error(`çözüm yok: ${id}`);
  return c;
}

async function loadJSONInto(page: Page, circuit: unknown) {
  await page.locator('input[type=file][accept*="json"]').setInputFiles({ name: 'cozum.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(circuit)) });
}

const sec = (page: Page, idx: number) => page.locator(`#bolum-${idx + 1}`);
const questionLi = (page: Page, qid: string): Locator => {
  for (let i = 0; i < lesson.sections.length; i++) {
    const s = lesson.sections[i];
    if (s.type !== 'questions') continue;
    const n = s.questions.findIndex((q: any) => q.id === qid);
    if (n >= 0) return sec(page, i).locator('ol > li').nth(n);
  }
  throw new Error(qid);
};

async function answerCorrectly(page: Page, q: any) {
  const li = questionLi(page, q.id);
  for (const a of q.answers) await li.getByLabel(`${a.label ?? 'Cevap'} (${a.unit})`, { exact: true }).fill(tr(a.value));
  await li.getByRole('button', { name: 'Kontrol et' }).click();
  if (q.followUp) await li.getByRole('button', { name: new RegExp(escapeRe(q.followUp.options[q.followUp.correct].slice(0, 25))) }).click();
  await expect(li.getByText('✓ Doğru', { exact: true })).toBeVisible();
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('Ders 1: baştan sona oynanır ve “bitti” olur', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, '/ders/a1-d1');
  await expect(page.getByRole('heading', { level: 1, name: lesson.title })).toBeVisible();

  // 1) Bölümler arasında ilerle: her “Devam et” bir sonraki bölümü açar
  const total = lesson.sections.length;
  for (let i = 1; i < total; i++) {
    await page.getByRole('button', { name: 'Devam et' }).click();
    await expect(sec(page, i)).toBeVisible();
    await expect(sec(page, i).getByRole('heading', { level: 2 })).toHaveText(lesson.sections[i].title);
  }
  await expect(page.getByRole('button', { name: 'Devam et' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dersi bitirmek için' })).toBeVisible();

  // 2) Çözümlü örnek: tahmin adımları (24 V, 10 kΩ)
  const weIdx = lesson.sections.findIndex((s: any) => s.type === 'worked-example' && s.steps.some((st: any) => st.predict));
  const we = lesson.sections[weIdx];
  const weSec = sec(page, weIdx);
  // Önce tahminsiz adımlar varsa aç
  let wrongDone = false;
  for (let k = 0; k < we.steps.length; k++) {
    const st = we.steps[k];
    if (!st.predict && k === 0) continue; // ilk adım tahminsizse kendiliğinden açık
    if (!st.predict) { await weSec.getByRole('button', { name: /İlk adımı aç|Sonraki adım/ }).click(); continue; }
    const input = weSec.getByLabel(`${st.predict.label} (${st.predict.unit})`, { exact: true });
    // Adım metni tahminden önce görünmemeli
    await expect(weSec.getByText(st.text.slice(0, 30), { exact: false })).toHaveCount(0);
    if (!wrongDone) {
      await input.fill(tr(st.predict.value * 10));
      await weSec.getByRole('button', { name: 'Kontrol et' }).click();
      await expect(weSec.getByText('Tahminin tutmadı.')).toBeVisible();
      wrongDone = true;
    } else {
      await input.fill(tr(st.predict.value));
      await weSec.getByRole('button', { name: 'Kontrol et' }).click();
      await expect(weSec.getByText('Tahminin doğru.').last()).toBeVisible();
    }
    await expect(weSec.getByText(st.text.slice(0, 30), { exact: false }).first()).toBeVisible();
  }

  // 3) Sorular: yanlış cevapta ipucu çıkar, doğru cevap hemen gösterilmez
  const qs: any[] = lesson.sections.filter((s: any) => s.type === 'questions').flatMap((s: any) => s.questions);
  const q1 = qs[0];
  const li1 = questionLi(page, q1.id);
  const [a0, a1] = q1.answers;
  await li1.getByLabel(`${a0.label} (${a0.unit})`, { exact: true }).fill(tr(a0.value));
  await li1.getByLabel(`${a1.label} (${a1.unit})`, { exact: true }).fill('999');
  await li1.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(li1.getByText('İpucu', { exact: true })).toBeVisible();
  await expect(li1.getByText('✗ yanlış')).toBeVisible();
  await expect(li1.getByText('✓ doğru')).toBeVisible();
  await expect(li1.getByText(q1.solution.slice(0, 40), { exact: false })).toHaveCount(0);
  await expect(li1.getByRole('button', { name: 'Çözümü göster' })).toHaveCount(0);
  // Değere özel ipucu: gücü W olarak girmek (0,306)
  const wvHint = q1.hints.find((h: any) => h.whenValue !== undefined && Math.abs(h.whenValue - a1.value / 1000) < 1e-9);
  if (wvHint) {
    await li1.getByLabel(`${a1.label} (${a1.unit})`, { exact: true }).fill(tr(a1.value / 1000));
    await li1.getByRole('button', { name: 'Kontrol et' }).click();
    await expect(li1.getByText(wvHint.text.slice(0, 40), { exact: false })).toBeVisible();
  }
  // Üçüncü yanlıştan sonra “Çözümü göster” düğmesi çıkar ama çözüm kendiliğinden açılmaz
  await li1.getByLabel(`${a1.label} (${a1.unit})`, { exact: true }).fill('1');
  await li1.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(li1.getByRole('button', { name: 'Çözümü göster' })).toBeVisible();
  await expect(li1.getByText(q1.solution.slice(0, 40), { exact: false })).toHaveCount(0);
  // Bütün soruları doğru cevapla
  for (const q of qs) await answerCorrectly(page, q);
  await expect(page.getByText(`${qs.length}/${qs.length}`).first()).toBeVisible();

  // 4) Devre görevleri
  const taskIds: string[] = lesson.sections.find((s: any) => s.type === 'circuit-task').taskIds;
  // 4a) Hata bul görevi editörde düzeltilir: önce kalır, R1 seçilip kılıf 1206 yapılınca geçer
  const fixId = taskIds.find((id) => task(id).type === 'fix')!;
  await open(page, `/gorev/${fixId}`);
  await page.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(page.getByRole('heading', { name: 'Kontrol sonucu' })).toBeVisible();
  await expect(page.getByText('Görev tamam')).toHaveCount(0);
  await page.locator('[data-part="R1"]').first().click();
  await page.getByLabel('Kılıf (güç sınırı)').selectOption('1206');
  await page.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(page.getByRole('heading', { name: 'Görev tamam' })).toBeVisible();
  // 4b) Diğerleri: içerikteki çözüm “JSON yükle” ile verilir
  for (const id of taskIds.filter((x) => x !== fixId)) {
    await open(page, `/gorev/${id}`);
    await loadJSONInto(page, solution(id));
    await page.getByRole('button', { name: 'Kontrol et' }).click();
    await expect(page.getByRole('heading', { name: 'Görev tamam' }), id).toBeVisible();
  }

  // 5) Gerçek uygulama: ölçüm gir, sapma yüzdesini gör, kaydet
  await open(page, `/uygulama/${exp.id}`);
  const m0 = exp.measurements[0];
  await page.getByLabel(`${m0.label} (${m0.unit})`, { exact: true }).fill(tr(m0.expected * 1.02));
  const meas = page.locator('div', { has: page.getByLabel(`${m0.label} (${m0.unit})`, { exact: true }) }).filter({ hasText: 'Sapma' }).last();
  await expect(meas).toContainText(/%\s?\+?2|\+?2(,0)?\s?%/);
  const m1 = exp.measurements[1];
  await page.getByLabel(`${m1.label} (${m1.unit})`, { exact: true }).fill(tr(m1.expected * 1.5));
  await expect(page.getByText(/aralık dışında/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByText(/kayıt|Kaydedildi/i).first()).toBeVisible();

  // 6) Ders bitti
  await open(page, '/ders/a1-d1');
  await expect(page.getByRole('heading', { name: 'Ders bitti' })).toBeVisible();
  await expect(page.getByText('Tebrikler, bu ders tamamlandı.')).toBeVisible();
  // Yenileme sonrası da bitti kalır (IndexedDB)
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ders bitti' })).toBeVisible();
});

test('Ders 1: s20-3 sorusunda “üç LED’i tek saymak” (137 mA) yanlış sayılmalı ve ipucu çıkmalı', async ({ page }) => {
  await open(page, '/ders/a1-d1');
  const idx = lesson.sections.findIndex((s: any) => s.type === 'questions' && s.questions.some((q: any) => q.id === 'a1-d1-s20-3'));
  for (let i = 0; i < idx; i++) await page.getByRole('button', { name: 'Devam et' }).click();
  const q = lesson.sections[idx].questions.find((x: any) => x.id === 'a1-d1-s20-3');
  const li = questionLi(page, q.id);
  await li.getByLabel(`${q.answers[0].label} (${q.answers[0].unit})`, { exact: true }).fill('137');
  await li.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(li.getByText('✗ yanlış')).toBeVisible();
  await expect(li.getByText('Üç LED’i tek LED gibi saymışsın', { exact: false })).toBeVisible();
});

test('Görev: başlangıç devresi “Kontrol et” ile geçmez ve neden metinle yazılır', async ({ page }) => {
  await open(page, '/gorev/a1-d1-kur-cevre');
  await page.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(page.getByRole('heading', { name: 'Kontrol sonucu' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Görev tamam' })).toHaveCount(0);
});
