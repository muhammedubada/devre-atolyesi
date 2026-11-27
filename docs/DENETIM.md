# Denetim raporu (Ajan 7, Faz 4)

Bağımsız denetim. Uygulama koduna ve içeriğe dokunulmadı; yalnızca `tests/**` ve bu dosya yazıldı. Her bulgu yeniden üretme adımıyla verilmiştir. Başarısız testler atlanmadı (`skip` yok); düzeltme yapılınca geçmeleri beklenir.

## Özet

| Takım | Eklenen | Geçen | Kalan | Dosyalar |
|---|---|---|---|---|
| Vitest (cevap anahtarı, görevler, renk karşıtlığı) | 142 | 137 | 5 | `tests/content/answers.test.ts`, `tests/content/tasks.test.ts`, `tests/content/contrast.test.ts` |
| Playwright (Ders 1 akışı, ekranlar, erişilebilirlik) | 55 | 50 | 5 | `tests/e2e/ders1.spec.ts`, `tests/e2e/ozellikler.spec.ts`, `tests/e2e/erisilebilirlik.spec.ts`, `tests/e2e/helpers.ts` |

- Toplam Vitest: **446 test, 441 geçiyor** (önceki 304 testin hepsi hâlâ geçiyor).
- Çalıştırma: `npx vitest run` ve `npx playwright test --trace off` (Playwright yaklaşık 1,6 dk).
- **Ders 1 uçtan uca akışı geçiyor:** 21 bölüm “Devam et” ile açılıyor; çözümlü örnekte yanlış tahmin “Tahminin tutmadı.”, doğru tahmin “Tahminin doğru.” veriyor ve adım metni tahminden önce görünmüyor; soruda yanlış cevap ipucu çıkarıyor, çözüm hemen gösterilmiyor, “Çözümü göster” düğmesi ancak üçüncü yanlıştan sonra çıkıyor; 9 sorunun hepsi (ek seçenek soruları dahil) doğru cevaplanıyor; hata bul görevi editörde (R1 seç, kılıf 1206) düzeltilip geçiyor, diğer 4 görev “JSON yükle” ile geçiyor; deneyde ölçüm girilince sapma % görünüyor, aralık dışı ölçüm işaretleniyor; ders “Ders bitti” oluyor ve sayfa yenilenince öyle kalıyor.
- Cevap anahtarında **hesap hatası yok**: 109 sayısal değerin (soru cevapları + tahmin adımları) 105’i formülle, 4’ü elle; 22 durum ayrıca motorla yeniden hesaplandı ve hepsi ±%3 içinde. Bulunan tek içerik sorunu bir ipucu değerinin doğru cevabın toleransına düşmesi (aşağıda).
- 31 devre görevinin hepsinde başlangıç devresi kalıyor; 12 kur görevinin hedef şeması ve 19 tasarla/hata bul görevi için yazdığım çözüm devresi geçiyor.
- 375 px genişlikte 13 ana rotanın ve tüm bölümleri açık beş dersin hiçbirinde yatay kaydırma yok.

## Kritik hatalar

Uygulamayı kullanılamaz yapan hata bulunmadı. En ağır iki bulgu şunlar:

1. **“İçeriğe geç” bağlantısı rotayı bozuyor.** `src/app/Shell.tsx:37` `href="#main"` kullanıyor; HashRouter bunu `/main` rotası sayıyor ve sayfa “bulunamadı” ekranına gidiyor. Klavye ve ekran okuyucu kullanıcısının ilk Tab durağı onu yanlış yere götürüyor.
   - Yeniden üretme: `/#/dersler` aç, Tab, Enter. Adres `http://localhost:4173/#main` oluyor. Test: `erisilebilirlik.spec.ts` › “İçeriğe geç Enter ile rotayı bozmadan…”.
   - Öneri: `href` yerine `onClick` ile `document.getElementById('main')?.focus()` kullan (`main`’e `tabIndex={-1}` ver).
2. **Cevap anahtarı: yaygın hata doğru sayılıyor.** `content/stages/asama-1/ders-1-ohm.json:2385` `a1-d1-s20-3` (3,3 V hattında toplam akım, cevap 141 mA): “üç LED’i tek LED gibi saymak” hatası için `whenValue: 137` ipucu var, ama 137, 141’in ±%3’ü içinde (alt sınır 136,77). Bu yüzden öğrenci 137 girince cevap **doğru** sayılıyor ve ipucu hiç çıkmıyor.
   - Yeniden üretme: Ders 1 → “Ek sorular 2” → S3’e `137` gir → “✓ doğru”. Testler: `answers.test.ts` › “whenValue ipucu hiçbir doğru cevaba denk gelmiyor”, `ders1.spec.ts` › “s20-3 sorusunda … 137 mA”.
   - Öneri (içerik kararı orkestratörün/kullanıcının): bu soruya `"tolerance": 0.01` ver (138,6–142,4 kabul edilir, 137 reddedilir). Kaynaktaki sayıyı değiştirmeye gerek yok.

## Önemli sorunlar

3. **Birincil düğme metni AA karşıtlığını tutmuyor (açık tema).** `src/styles/tokens.css:22-23`: `--accent-ink #ffffff` / `--accent #c25e00` = **4,29:1** (gereken 4,5:1). “Devam et”, “Kontrol et”, “Kaydet” gibi bütün birincil düğmeler bu renkte. Aynı turuncu metin olarak da (`color: var(--accent)`, 29 yerde) zeminlerde 3,74–4,14:1. Öneri: açık temada `--accent` yaklaşık `#a84f00` (beyazla ≈5,3:1) yapılabilir. Test: `contrast.test.ts`.
4. **`--ink-3` açık temada ikincil metin için yetersiz:** `tokens.css:21` `#6f777d`, `--bg` üzerinde 3,97:1, `--surface-2` üzerinde 4,09:1, `--surface` üzerinde 4,40:1. `color: var(--ink-3)` 82 yerde kullanılıyor (kaynak etiketleri, yardımcı metinler). Öneri: `#5f666c` civarı (≈5:1). Ayrıca `--warn #9a6400` `--bg` ve `--warn-soft` üzerinde 4,26–4,49:1, `--ok` `--ok-soft` üzerinde 4,47:1 (sınırın hemen altında).
5. **Form alanı kenarlıkları görünmüyor (WCAG 1.4.11, iki tema):** `--border-strong` açıkta `#b5b9ae` (surface üzerinde 1,93:1), koyuda `#454c54` (1,94:1). Sayısal giriş kutuları (`src/ui/ui.module.css:20`) ve düğme kenarları bu renkte; alanın sınırını görmek için 3:1 gerekir. Öneri: açıkta `#8a8f85`, koyuda `#6b737c` civarı.
6. **“İçeriğe geç” odakta da görünmüyor:** `.visually-hidden` (`src/styles/global.css:17`) `:focus` durumunda kaldırılmıyor; ilk Tab durağı 1×1 px görünmez bir öğe. Yeniden üretme: herhangi bir sayfada Tab. Öneri: `.visually-hidden:focus-visible { position: static; width: auto; height: auto; clip: auto; }` benzeri bir “skip-link” sınıfı.
7. **Deney, ölçümsüz bir kayıtla da “tamamlandı” sayılıyor.** `src/realworld/RealworldScreen.tsx:162` yalnızca not yazılınca da kaydetmeye izin veriyor, `src/store/selectors.ts:26` herhangi bir kaydı yeterli sayıyor. Bu yüzden Ders 1, hiç ölçüm girmeden yalnızca bir notla “bitti” olabiliyor; aralık dışı ölçüm de yeterli. Şartname (§4) “gerçek uygulama tamamlanınca” diyor. Öneri: beklenen değeri olan deneylerde en az bir ölçüm girilmiş olmasını şart koş (aralık dışı olsa bile kayıt kabul edilebilir; bu bir karar).
8. **Arayüz metinleri ayrı dosyada değil (şartname §8).** `src/i18n/tr.json` yalnızca 31 satır; `t()` yalnızca `Shell.tsx` ve `SettingsScreen.tsx`’te (10 çağrı). Ders oynatıcı, görevler, deneyler, günlük, araçlar, editör metinlerinin tamamı TSX içinde sabit (“Devam et”, “Kontrol et”, “Tahminin doğru.” …). Ders içerikleri `content/` altında olduğu için madde kısmen karşılanıyor; Arapça eklemek için bu metinlerin taşınması gerekir. CSS’te fiziksel yön özelliği bulunmadı (mantıksal özellikler doğru kullanılmış).
9. **PWA telefona ekleme simgeleri eksik.** `vite.config.ts:29` yalnızca `icon.svg` (`sizes: 'any'`, `purpose: 'any maskable'` birleşik). iOS Safari SVG simgeyi kabul etmiyor ve `index.html`’de `apple-touch-icon` yok; Android için 192/512 px PNG önerilir, `any` ile `maskable` aynı dosyada olmamalı. Çevrimdışı çalışma sorunsuz (test geçti). Test: `ozellikler.spec.ts` › “PWA: manifest…”. Not: Chrome’un SVG ile kurulumu kabul edip etmediğini bu ortamda doğrulayamadım; iOS eksikliği kesin.

## Küçük sorunlar ve cilalar

10. **Görevde “JSON yükle” kilitleri ve paleti atlıyor.** `src/lab/CircuitEditor.tsx:470` dosyadaki devreyi doğrudan kabul ediyor: kilitli parçalar silinmiş, kaynak gerilimi değiştirilmiş ya da paletteki türler dışında parça içeren bir devre yüklenip “Kontrol et” ile geçirilebilir (`locked` bayrağı da dosyadan geliyor, `editOps.ts:265`). Tek kullanıcılı uygulamada kopya riski düşük; ama yanlışlıkla başka bir devre yüklenince kilitli parçalar kaybolabilir. Öneri: görev ekranında yüklerken kilitli parçaları başlangıç devresinden geri koy.
11. **`a1-d6-tasarla-role-surucu` doğrulaması `label: "D1"` arıyor** (`content/tasks/a1-d6.json:514, 531`). Kullanıcı iki diyot ekleyip ilkini silerse kalan diyot `D2` olur ve doğru devre “D1 bulunamadı” ile kalır. Öneri: `kind` seçicisi (`schottky`/`diode`, `match: any`) kullan.
12. **Ayarlar → İçe aktar onay sormadan bütün ilerlemeyi değiştiriyor** (`src/app/screens/SettingsScreen.tsx:38-41`). Öneri: “Mevcut ilerlemen silinecek” onayı.
13. **Dokunma hedefleri:** görev sayfasındaki konum (breadcrumb) bağlantıları 20 px yüksek (`src/tasks/TasksScreen.tsx:187`; “Görevler”, “Ders 1: …”). WCAG 2.5.8 (24 px) altında. Test: `erisilebilirlik.spec.ts` › “Dokunma hedefleri…”.
14. **Paket boyutu:** tek JS dosyası 880 kB (sıkıştırmasız; bütün içerik JSON’u gömülü), Vite 500 kB uyarısı veriyor. Service worker 63 dosyayı önbelleğe alıyor; IBM Plex’in kiril/yunan/vietnam alt kümeleri ve `.woff` kopyaları da dahil. Öneri: yalnızca `latin` + `latin-ext` `woff2` alt kümelerini içe aktar, ders içeriklerini rota bazında böl.
15. **Ana sayfadaki “N gün üst üste” sayacı** (`src/app/screens/HomeScreen.tsx:22, 51`) bir seri/oyunlaştırma öğesine yakın. Puan değil, kapsam ihlali saymadım; kullanıcıya sorulabilir.

## Şartname uygunluk tablosu

| Madde (gorev-tanimi.md) | Durum | Not |
|---|---|---|
| §2 Aşama 1 tam: 6 ders, pratik, KiCad, Kart 1 | Uygun | 9 içerik dosyası; hepsi şemaya uyuyor. |
| §2 Aşama 0 ve 2–6 iskelet, hedefler işaretlenebilir, dersler “yakında” | Uygun | e2e: 6 aşamada “Dersler yakında”. |
| §2 Ders eklemek = içerik dosyası eklemek | Uygun | `import.meta.glob('/content/stages/**')`. |
| §3.1 Ana sayfa: ilerleme, bugünkü öneri, aşama kartları, son çalışma günleri | Uygun | |
| §3.2 Yol haritası: 7 aşama, 76 hedef, işaretlenebilir, aşama başına bitiş tarihi | Uygun | e2e: işaret ve tarih yenilemede kalıyor. |
| §3.3 Ders oynatıcı | Uygun | Ders 1 e2e geçiyor. |
| §3.4 Devre laboratuvarı | Uygun | Klavyeyle ekle/döndür/sil/geri al e2e ile denendi. |
| §3.5 Görevler, otomatik kontrol | Uygun | 31 görev doğrulandı. |
| §3.6 Gerçek uygulamalar, ölçüm kaydı | Uygun | Sapma % ve aralık dışı uyarısı e2e ile görüldü. |
| §3.7 Parça kütüphanesi | Uygun | 18 parça; arama e2e geçti. |
| §3.8 Hesap araçları (9 araç) | Uygun | Dokuzu da açılıyor; LED aracı 4,4 kΩ / 4,7 kΩ / 103 mW doğru. |
| §3.9 Günlük, “takıldığım yer” | Uygun | Ekle, yenile, sil e2e geçti; ölçüm kayıtları günlükte görünüyor. |
| §4 Ders akışı içerik sırasını izler | Uygun | |
| §4.2 Animasyon simülasyona bağlı | Uygun | Nokta hızı `dotSpeed(i)`, LED parlaklığı motor `brightness`. Görsel doğruluk elle denetlenmedi. |
| §4.4 Çözümlü örnekte adım öncesi tahmin | Uygun | Tahminli adımlarda; her adımda değil (içerik seçimi). |
| §4.6 Sorular ±%3, yanlışta ipucu, cevap hemen gösterilmez | Uygun, bir istisna | s20-3 ipucu toleransa düşüyor (Kritik 2). |
| §4 Ders “bitti” kuralı | Kısmen | Ölçümsüz kayıt da deneyi tamamlıyor (Önemli 7). |
| §5 Editör: sürükle bırak, döndür, tel, değer, sil, geri al/yinele, yakınlaştır, dokunmatik | Uygun | Dokunmatik sürükleme gerçek cihazda denenmedi. |
| §5 Parça listesi (15 tür) | Uygun | Katalogda 15 tür. |
| §5 MNA, PWL yineleme, geri Euler, akım/gerilim/güç | Uygun | |
| §5 Doğrulama değerleri | Uygun | Motorla yeniden hesaplandı (answers.test.ts). |
| §5 Yanma: direnç kılıfı, LED akımı, MOSFET Tj | Uygun | |
| §6 Her derste ≥2 kur, ≥2 tasarla, ≥1 hata bul | Uygun | Altı dersin hepsinde 2/2/1 ya da fazlası (tasks.test.ts). Pratik/KiCad/Kart 1 ders değil, görev yok (PLAN varsayım 5). |
| §6 Görevler içerikte, doğrulayıcı veriyle | Uygun | |
| §6 Tasarla: birden çok doğru çözüm | Uygun | Aralıklı kontroller (ör. hata-led-direnci: 1206 ya da 10 kΩ). |
| §6 Parça seç görevi | Uygun | Ders 3, 4, 5’te. |
| §7 Malzeme, adım, güvenlik, beklenen, sapma %, olası nedenler, fotoğraf, günlükte görünme | Uygun | |
| §8 React+TS+Vite, Zustand, CSS belirteçleri | Uygun | |
| §8 Motor saf TS (`src/engine`) | Uygun | |
| §8 Yalnızca IndexedDB, JSON dışa/içe aktarma, sunucu yok | Uygun | e2e: yedek geri yükleniyor, bozuk dosya reddediliyor. |
| §8 PWA: çevrimdışı | Uygun | e2e: SW sonrası `setOffline(true)` ile ders ve araç açılıyor, yazı tipi yüklü. |
| §8 PWA: telefona eklenebilir | Kısmen | PNG/apple-touch-icon yok (Önemli 9). |
| §8 Test: Vitest + Playwright | Uygun | |
| §8 Metinler ayrı dosyada, sağdan sola hazırlığı | Kısmen | İçerik ayrı; arayüz metinleri TSX’te (Önemli 8). CSS mantıksal özellikler doğru. |
| §9 Açık ve koyu tema | Uygun | Koyu tema e2e ile açıldı. |
| §9 Türkçe yazı tipi | Uygun | IBM Plex, latin-ext dahil, çevrimdışı. |
| §9 Hareketi azalt | Uygun | Sistem ayarı ve uygulama ayarı noktaları durduruyor, RC kendiliğinden oynamıyor (e2e). |
| §9 Renk tek başına anlam taşımaz | Uygun | Yanma/sınır durumları “YANDI/SINIRDA” metniyle. |
| §9 Renk karşıtlığı (AA) | Uygun değil | Önemli 3–5. |
| §12 Kapsam dışı: hesap, sunucu, YZ sohbeti, puan | Uygun | Bulunmadı; yalnızca “gün üst üste” sayacı (Küçük 15). |
| §12 İçerik sayıları motorla tutarlı | Uygun | Fark yok. |

## Cevap anahtarı farkları

Yöntem: `tests/content/answers.test.ts` bütün `numeric` soruları ve çözümlü örneklerdeki `predict` değerlerini toplar (109 değer). Her biri için kaynaktaki verilerle bağımsız formül yazıldı; içerikteki değer ya da `accept` listesinden biri hesaba ±%3 yakın olmalı ve doğru hesap öğrencinin toleransında kabul edilmeli. 22 durum ayrıca motorla (`solveDC`, `solveTransient`) çözüldü.

- **Sayısal fark: yok.** En büyük göreli farklar yuvarlamadan: 4,7 mA ↔ 4,68 mA (%0,4), 2,1 V ↔ 2,086 V (%0,7), 89 mW ↔ 89,0 mW, 2,6 W ↔ 2,618 W (%0,7), 0,19 W ↔ 0,1875 W (`accept` ile).
- **Formülle doğrulanamayan 4 değer** (kural/seçim): `a1-d3-s46-2` IF ≥ 50 mA (100 mA kabul) ve VRRM 40 V; Ders 3 örneğinde “ters gerilim 29 V” (kaynakta verilmiş); standart sigorta 1 A. Kaynakla elle karşılaştırıldı, uyumlu.
- **İpucu çakışması:** `a1-d1-s20-3` `whenValue 137` doğru cevabın (141) toleransında (Kritik 2). Başka çakışma yok; her sorunun en az bir genel ipucu var.
- **Deney beklenen değerleri** (`content/realworld`): 22 V, 4,7 mA, 3,08 V, 1,64 V, τ = 10 s / 4,7 s, 3,27 V, 109 mA, 23,6 V elle kontrol edildi; uyumlu.
- **Görevler** (`tests/content/tasks.test.ts`): 31 başlangıç devresinin hepsi kalıyor; 12 hedef şemanın hepsi geçiyor; 19 tasarla/hata bul görevi açıklamadaki değerlerle kurduğum devreyle geçiyor (ör. bölücü 100 kΩ, GPIO LED 680 Ω/0603, ADC 150 nF, buton 1 µF, Zener 10 kΩ/1206 ve 1,5 kΩ, valf RDS(on) 0,1 Ω + diyot, en büyük yük 11 Ω, FB 162 kΩ ve 31,6 kΩ). Başlangıç ve hedef şemalarda boşta kalan tel ucu yok; parça seç tablolarında satır/gerekçe kimlikleri tutarlı.
- **Animasyon, deneme ve örnek devreleri:** 41 devrenin hepsi hatasız çözülüyor; zaman analizli animasyonlar çözülüyor; deneme sürgülerinin uç değerlerinde de çözüm var; okuma ve etkileşimli parça kimlikleri devrede mevcut.

## Erişilebilirlik bulguları

| Konu | Sonuç | Ayrıntı |
|---|---|---|
| 375 px yatay kaydırma | Geçti | 13 rota + Ders 1, 2, 4, 5, 6 (bütün bölümler açık) + parça seç tablosu, bölücü ve yol araçları, parça ayrıntısı. `document.documentElement.scrollWidth ≤ innerWidth`. |
| Erişilebilir ad | Geçti | 13 rotada adsız düğme, bağlantı, form alanı ya da `role=button` yok. |
| Başlık yapısı, dil | Geçti | Her rotada tek `h1`; `html lang="tr"`. |
| Odak görünürlüğü | Geçti | Ders sayfasında 40 Tab durağının hepsinde görünür halka (`:focus-visible`, `--focus`). Tek istisna “İçeriğe geç” (görünmez). |
| Klavye | Geçti | “Devam et” Enter ve Boşluk ile çalışıyor, odak yeni bölümün başlığına gidiyor; seçmeli soru seçeneği Enter ile seçiliyor; laboratuvarda palet Enter ile parça ekliyor, R/Delete/Ctrl+Z çalışıyor. |
| İçeriğe geç bağlantısı | Kaldı | Görünmez ve HashRouter’da yanlış rotaya gidiyor (Kritik 1, Önemli 6). |
| Renk karşıtlığı | Kaldı | Açık tema: birincil düğme 4,29:1; `--ink-3`, `--accent`, `--warn` metinleri 3,7–4,5:1. İki tema: form kenarlığı ≈1,9:1. Koyu temada metin çiftlerinin hepsi geçiyor. Sistem koyu teması ile `data-theme=dark` değerleri aynı. |
| Hareketi azalt | Geçti | `prefers-reduced-motion: reduce` ve uygulama ayarı akım noktalarını durduruyor (`data-speed` yok); RC animasyonu kendiliğinden başlamıyor, “Hareketi azalt açık” notu ve zaman sürgüsü var. |
| Dokunma hedefi (24 px) | Kaldı | Görev sayfası konum bağlantıları 20 px (Küçük 13). |
| Ekran okuyucu ile elle deneme | Yapılmadı | Bu ortamda ekran okuyucu yok; yalnızca DOM/ARIA denetlendi. |
