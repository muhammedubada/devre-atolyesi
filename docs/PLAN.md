# Devre Atölyesi — Plan (Faz 0)

Durum: taslak, Muhammed'in onayını bekliyor. Kod henüz yazılmadı.

## 1. Kaynaklar

- `docs/gorev-tanimi.md`: görev tanımı (ilk mesajdan).
- `content/kaynak/icerik-asama1.md`: 99 slaytlık Aşama 1 dökümü ve 7 aşamalık hedef listesi. Derslerin, örneklerin, soruların ve hedeflerin tek doğru kaynağı.
- Hedef listesi kontrolü: 7 aşama, toplam **76 hedef** (Aşama 0: 8, Aşama 1: 17, Aşama 2: 10, Aşama 3: 11, Aşama 4: 10, Aşama 5: 8, Aşama 6: 12). Görev tanımındaki 76 ve sunumdaki 17 ile uyuşuyor.

## 2. İçerikteki sayıların ön kontrolü

Slaytlardaki çözümlü örnekleri ve soru cevaplarını elle yeniden hesapladım (LED, bölücü, yükleme, paralel, kablo düşümü, RC, fc, kondansatör tutma süresi, Zener, MOSFET kayıp ve sıcaklık, LDO, buck giriş akımı, FB dirençleri). Belirgin bir tutarsızlık bulmadım; farklar yuvarlamadan (ör. 4,7 mA ↔ 4,68 mA). Asıl doğrulamayı Faz 4'te motorla Ajan 7 yapacak.

## 3. Teknoloji kararları

| Konu | Seçim | Gerekçe |
|---|---|---|
| Çatı | React 18 + TypeScript (strict) + Vite | Görev tanımı |
| Durum | Zustand | Görev tanımı; az kod, seçici abonelik |
| Stil | Düz CSS + CSS değişkenleriyle tasarım belirteçleri (`tokens.css`), bileşen başına CSS Modules | Kütüphane bağımlılığı yok, açık/koyu tema yalnızca değişken değişimi, mantıksal özellikler (`margin-inline-start`) ile ileride sağdan sola kolay |
| Yönlendirme | React Router (hash tabanlı) | Sunucusuz, çevrimdışı ve statik barındırmada sorunsuz |
| Saklama | IndexedDB (`idb` küçük sarmalayıcı) + JSON dışa/içe aktarma | Görev tanımı; fotoğraflar Blob olarak |
| Yazı tipi | IBM Plex Sans + IBM Plex Mono (yerel paket, `@fontsource`) | Türkçe karakter tam, mühendislik yazılımı hissi, çevrimdışı |
| PWA | `vite-plugin-pwa` | Çevrimdışı önbellek, telefona ekleme |
| Metinler | `src/i18n/tr.json` + küçük `t()` fonksiyonu | Arayüz metinleri koddan ayrı; ders metinleri zaten `content/` içinde |
| Test | Vitest (motor, doğrulayıcılar, içerik şeması), Playwright (Ders 1 uçtan uca) | Görev tanımı |
| İçerik biçimi | Ders başına bir JSON dosyası + Zod şeması | Ders eklemek = dosya eklemek; derleme sırasında şema doğrulaması |

## 4. Klasör yapısı

```
ElektronikOgrenmeUygulamasi/
  content/
    kaynak/icerik-asama1.md        kaynak döküm (değiştirilmez)
    roadmap.json                    7 aşama, 76 hedef
    stages/asama-1/
      ders-1-ohm.json … ders-6-sema.json
      pratik.json, kicad.json, kart-1.json
    tasks/                          görev tanımları (devre + doğrulayıcı verisi)
    realworld/                      masadaki deneyler
    parts/                          parça kütüphanesi verisi
  src/
    app/          yönlendirme, kabuk, ekranlar (Ajan 1)
    ui/           düğme, kart, ilerleme çubuğu, sayısal giriş, sürgü (Ajan 1)
    styles/       tokens.css, tema (Ajan 1)
    store/        Zustand + IndexedDB + dışa/içe aktarma (Ajan 1)
    schema/       içerik ve motor arayüz tipleri, Zod şemaları (Ajan 1 / orkestratör)
    engine/       saf TS simülasyon motoru, arayüzden bağımsız (Ajan 2)
    lab/          SVG tuval, parça çizimleri, tel, animasyon (Ajan 3)
    lesson/       ders oynatıcı, adım açma, deneme, soru kontrolü (Ajan 5)
    tasks/        dört görev türü ve doğrulayıcılar (Ajan 6)
    realworld/    ölçüm girişi, sapma, günlük bağlantısı (Ajan 6)
    tools/        hesap araçları (Faz 3)
    i18n/
  tests/
    e2e/          Playwright
    content/      cevap anahtarı ↔ motor karşılaştırması (Ajan 7)
  docs/PLAN.md, docs/RAPOR.md
```

## 5. Arayüz sözleşmeleri (özet)

**Motor (`src/engine`)**

```ts
type Circuit = { components: Component[]; wires: Wire[] }      // editörün JSON'u da bu
type Component = { id; kind: 'vsource'|'ground'|'resistor'|'capacitor'|'switch'|'button'|
  'diode'|'schottky'|'zener'|'led'|'nmos'|'load'|'inductor'|'voltmeter'|'ammeter';
  pins: PinId[]; params: Record<string, number>; package?: string }
solveDC(c: Circuit): SolveResult        // { ok:true, nodes, elements:{ I, V, P, state, warnings } } | { ok:false, error }
solveTransient(c, { dt, tEnd }): TransientResult   // geri Euler, zaman serileri
```

Hata türleri: `NO_GROUND`, `SHORT_CIRCUIT`, `FLOATING_NODE`, `NO_CONVERGENCE`; Türkçe açıklama arayüzde.
Doğrusal olmayanlar (diyot ailesi, LED, MOSFET anahtar modeli) parça parça doğrusal, durum yinelemesiyle.
Aşırı yük: direnç kılıf gücü, LED en yüksek akımı, MOSFET Tj = ortam + P × RθJA.

**İçerik (`content/`)**: `Lesson { id, stage, title, sections: [concept | animation | formula | worked-example | playground | questions | circuit-task | realworld] }`; `Question { prompt, answer: { value, unit, tolerance=0.03, accept?: number[] }, hints: { stepRef, text }[] }`; `Task { type: 'build'|'design'|'fix'|'pick', circuit?, requirements, validator: Check[] }` (doğrulayıcı veriyle tanımlı: “düğüm X gerilimi a–b arası”, “eleman Y akımı ≤ …” gibi).

## 6. Ajan sırası

| Sıra | Ajanlar | Ne çıkar |
|---|---|---|
| Faz 0 | Orkestratör → Ajan 1 | Plan (bu dosya), tipler ve şemalar, iskelet, boş ekranlar, saklama, tasarım belirteçleri |
| Faz 1a | **Ajan 2, 4, 5 paralel** | Motor (kaynak, direnç, LED, GND, ölçüm probları) + testler; Ders 1 içeriği; ders oynatıcı |
| Faz 1b | **Ajan 3, 6 paralel** | Editörün temel hali; Ders 1'in iki görevi ve bir gerçek uygulaması |
| Faz 1 sonu | Orkestratör | Derleme + testler + **sana demo, onay** |
| Faz 2 | 2, 4 paralel → 3, 5, 6 paralel | Ders 2–6, kalan parçalar, zaman analizi, kalan görev türleri |
| Faz 3 | 1, 4, 6 paralel | Yol haritası, parça kütüphanesi, hesap araçları, günlük, PWA |
| Faz 4 | Ajan 7 → düzeltmeler | Bağımsız denetim, cevap anahtarı ↔ motor, erişilebilirlik, telefon, çevrimdışı; `docs/RAPOR.md` |

Çakışma önleme: her ajan yalnızca kendi klasörüne yazar; ortak tipler (`src/schema`) yalnızca orkestratör tarafından değiştirilir.

## 7. Varsayımlar (itiraz edilmezse böyle ilerlenir)

1. Sorularda hem hesaplanan değer hem slayttaki standart değer kabul edilir (ör. 300 Ω ve 330 Ω), ikisi de ±%3 ile.
2. Kaynakta devre görevi yazılı değil. “Kur / Tasarla / Hata bul” görevleri yalnızca slaytlardaki devrelerden ve sayılardan türetilir (ör. Kur: slayt 14 LED devresi; Tasarla: slayt 19 soru 3, 30 V'ta ≤ 3 V; Hata bul: slayt 55'te R2 eksik). Kaynakta olmayan sayı gerekirse işaretlenip sana sorulur.
3. Animasyonlar slaytlardaki etiketlerden yeniden çizilir; döküm çizimleri içermediği için yerleşimi ben belirlerim.
4. Ders 6 (şema çizimi) görevleri laboratuvarda “şemayı kurallara göre kur” biçiminde olur; elle çizimi kontrol edecek bir şey yok, o kısım gerçek uygulama (fotoğraf + öz değerlendirme listesi) olur.
5. Pratik, KiCad ve Kart 1 bölümleri ders değil, “gerçek uygulama” ve kontrol listesi olarak çalışır.
