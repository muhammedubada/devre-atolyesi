# Devre Atölyesi: son rapor

Tarih: 27 Kasım 2026. Bu rapor görev tanımının istediği son rapordur: nasıl çalıştırılır, ne test edildi, ne eksik, hangi varsayımlar yapıldı ve kaynakta hangi tutarsızlıklar bulundu.

## 1. Nasıl çalıştırılır

Windows'ta, VS Code terminalinde (Node.js 20+ gerekli; yoksa `winget install OpenJS.NodeJS.LTS`):

```
npm install
npm run dev        # http://localhost:5173
```

| Komut | Ne yapar |
|---|---|
| `npm test` | Birim ve içerik testleri (Vitest) |
| `npm run build` ve `npm run preview` | Çevrimdışı çalışan PWA derlemesi |
| `npm run e2e` | Uçtan uca testler. İlk seferde: `npx playwright install chromium` |

Git geçmişi klasördeki `devre-atolyesi.bundle` dosyasındadır. Klasörde henüz git deposu yoksa, proje klasöründe: `git init -b main`, `git fetch devre-atolyesi.bundle main`, `git reset FETCH_HEAD`. Dosyalara dokunmaz, yalnızca geçmişi bağlar.

## 2. Neler hazır

| Ekran | Durum |
|---|---|
| Ana sayfa | Kaldığın yerden devam, toplam ilerleme, 28 günlük çalışma ızgarası, aşama kartları |
| Yol haritası | 7 aşama, 76 hedef; zaman çizelgesi, aşama halkaları, hedef/bitiş tarihi, hedeften ilgili derse ve deneye bağlantı |
| Ders oynatıcı | Kavram → hareketli devre → formül → çözümlü örnek (tahmin adımlı) → deneme → sorular → devre görevi → masadaki deney |
| Laboratuvar | Devre editörü (sürükle, tel çek, döndür, ayna, geri al), canlı MNA simülasyonu, yanma/uyarı, JSON indir/yükle |
| Görevler | Kur, tasarla, hatayı bul, parça seç; senaryolarla otomatik kontrol |
| Gerçek uygulamalar | Malzeme, güvenlik, adımlar, ölçüm girişi, sapma %, olası nedenler, fotoğraf, günlüğe otomatik kayıt |
| Parça kütüphanesi | 18 parça; sembol, gerçek görünüş, yön işareti, kullanım, tipik değerler, kaynak slayt |
| Hesap araçları | Ohm, güç ve kılıf, LED direnci, bölücü, RC, MOSFET kayıp/sıcaklık, buck giriş akımı, geri besleme, PCB yol genişliği |
| Günlük | Tarihli notlar, “takıldığım yer”, etiketler, ders/görev/deney bağlantısı, ölçüm kayıtları ve fotoğraflar |
| Ayarlar | Tema, hareketi azalt, JSON yedek dışa/içe aktarma |

İçerik (Aşama 1, Slayt 1–99): 6 ders ve 3 pratik bölüm (Pratik, KiCad, Kart 1), 124 bölüm, 49 soru, 35 görev (12 kur, 12 tasarla, 7 hata bul, 4 parça seç), 18 deney. Her derste en az 2 kur, 2 tasarla ve 1 hata bul görevi var. Aşama 0 ve 2–6'nın hedefleri işaretlenebilir; dersleri “yakında”.

## 3. Ne test edildi

- **Vitest: 446 test, hepsi geçiyor.** Motor (27), editör/netlist, görev doğrulayıcı (30), deney karşılaştırma, hesap araçları (78), parça/günlük mantığı (36), içerik şeması ve çapraz başvurular, renk karşıtlığı, cevap anahtarları.
- **Cevap anahtarı denetimi:** 109 sayısal cevabın 105'i formülle, 4'ü elle yeniden hesaplandı; 22'si ayrıca motorla çözüldü. Hesap hatası çıkmadı.
- **Görevler:** 31 devre görevinin başlangıç devresi kontrolden geçmiyor (olması gerektiği gibi); doğru çözümler geçiyor, denenen yanlış çözümler reddediliyor. 41 animasyon/deneme devresi hatasız çözülüyor.
- **Playwright: 55 uçtan uca test, hepsi geçiyor.** Ders 1 baştan sona (tahminler, ipuçları, görevler, deney, “Ders bitti”, yenileme sonrası kalıcılık), yol haritası kalıcılığı, yedek dışa/içe aktarma, hesap araçları, parça arama, günlük, çevrimdışı açılış, 375 px'te yatay kaydırma olmaması, klavye, dokunma hedefleri, hareketi azalt, koyu tema.
- Bağımsız denetimin bulguları ve düzeltmeleri: `docs/DENETIM.md`.

## 4. Eksikler ve bilinen sınırlar

- **Arayüz metinleri** büyük ölçüde bileşen dosyalarının içinde; yalnızca menü ve birkaç metin `src/i18n/tr.json`'da. Ders içerikleri ayrı dosyalarda. Arapça eklemek için arayüz metinlerinin `tr.json`'a taşınması gerekir. CSS zaten sağdan sola uyumlu (mantıksal özellikler).
- **Zaman analizi denemelerde yok.** Animasyonlar kondansatör dolmasını gösteriyor, ama sürgülü denemeler ve görev doğrulayıcı yalnızca DC çözüyor. Bu yüzden Ders 2'de τ sürgüyle canlı gösterilemiyor; RC görevleri değer ve bağlantıyla kontrol ediliyor.
- **Havada kalan gate modellenmiyor.** “Pull-down unutulursa yük kendiliğinden çalışabilir” (Slayt 55) simülasyonda gösterilemiyor; pull-down görevleri gerilim ve parça varlığıyla kontrol ediliyor.
- **Zener'in güç sınırı yok,** simülasyonda Zener yanmıyor. **Kutuplu kondansatör sembolü yok,** elektrolitik kutupsuz sembolle çiziliyor.
- **“JSON yükle”** görevdeki kilitli parçaları ve palet sınırını atlatabiliyor. Yedek içe aktarma onay sormadan mevcut ilerlemenin yerine geçiyor.
- **Röle sürücü görevi** diyodu `D1` etiketiyle arıyor; kullanıcı diyodu silip yeniden eklerse etiket `D2` olur ve doğru devre kalabilir.
- **Kapsam dışı bırakılanlar** (görev tanımı gereği): hesap, sunucu, yapay zekâ sohbeti, oyunlaştırma.
- **GitHub deposu** açılmadı; GitHub hesabı bağlanınca açılabilir.
- **Gerçek cihazda denenmeyenler:** dokunmatik sürükleme, ekran okuyucu (yalnızca DOM/ARIA denetlendi), iOS'ta ana ekrana ekleme.

## 5. Varsayımlar (kaynakta olmayan, bilerek seçilen değerler)

**Motor varsayılanları:** kapalı anahtar 0,1 mΩ, açık anahtar/kapalı MOSFET 1 GΩ, diyot Vf 0,7 V, Schottky 0,4 V, LED 2 V, Zener 5,1 V, LED Imax 20 mA, MOSFET Vth 2 V, RDS(on) 0,1 Ω (derslerde 50 mΩ), RθJA 250 °C/W, TjMax 150 °C.

**Uyarı ve yanma kuralı:** direnç gücü anma değerinin yarısını aşınca “sınırda”, anma değerini aşınca “yandı” (Slayt 8). Kılıf sınırları: 0603 0,1 W, 0805 0,125 W, 1206 0,25 W.

**Toleranslar:** sorularda ±%3 (görev tanımı). Bir soruda istisna: Slayt 20'deki 141 mA toplam akım sorusunda ±%1. Sebep: yaygın hata olan 137 mA (üç LED'i tek saymak) ±%3 içinde kaldığı için doğru sayılıyordu. Deney ölçümlerinde varsayılan ±%5; kaynakta aralık olanlarda kaynaktaki aralık.

**Türetilmiş değerler (seçilen örnekler):**
- Ders 2: sensör gerilimi 3,3 V; görev kabul aralıkları kaynak değerinin ±%3'ü (ör. ADC filtresi C 145,5–163,8 nF).
- Ders 3: röle bobini L = 0,1 H (tamamen varsayım), 480 Ω ve 50 mA (Slayt 46'dan türetildi); kart yükü 80 Ω (Slayt 37'den).
- Ders 4: Slayt 49 lambası 220 Ω / 2,6 W (Slayt 86'dan), valf 24 Ω (Slayt 53'ten); deneme uyarı eşikleri 0,24 W (105 °C) ve 0,42 W (150 °C).
- Ders 5: LDO “ayarlı direnç” modeli 207 Ω; yükler 33 / 16,5 / 11 Ω (100–300 mA); FB kabul ±%2 (Slayt 67).
- Ders 6 ve Kart 1: LED gösterge akımı 1–2 mA (Slayt 15 ve 78'den), ölçüm girişi Zener kaçağı ≤ 10 µA, Kart 1 akım sınırları 50 mA ve 200 mA.
- Parça seç tablolarındaki aday parçalar (Aday A–E) kurgusaldır; ekranda da öyle yazar.
- Hesap araçları: PCB yol genişliği IPC-2221 formülüyle (k = 0,048 dış, 0,024 iç; 1 oz = 35 µm), Slayt 92 tablosunu ±0,05 mm içinde veriyor. Sıcak RDS(on) çarpanı 1,5 (Slayt 52 notu). E12/E24/E96 serileri IEC 60063'ten.

Ajanların bütün varsayım listeleri git geçmişindeki raporlarda ve içerik dosyalarındaki açıklamalarda durur.

## 6. Kaynakta bulunan tutarsızlıklar (içerik değiştirilmedi)

1. **Watt önerileri “yarısı” kuralını aşıyor.** Slayt 8: direnç anma gücünün en fazla yarısıyla çalışmalı. Ama:
   - Slayt 10, adım 6: 576 mW için “1 W” öneriliyor; kurala göre en az 1,15 W gerekir.
   - Slayt 18: 306 mW için “en az 0,5 W” deniyor; kurala göre 0,61 W gerekir.
   - Slayt 86: 220 Ω / 5 W dirençte 2,6 W harcanıyor; motor bu direnci “sınırda” gösteriyor. Bu görevde durum kontrolü yok, yalnızca “yanmasın” isteniyor.
2. **Slayt 14 kararı:** “2 mA'e düşür (10 kΩ, 48 mW)”. 22 V / 2 mA = 11 kΩ; 10 kΩ ile akım 2,2 mA olur.
3. **24 V hattının üst sınırı farklı yazılmış:** Slayt 60 gövdesi “19–29 V”, notu “20,4–28,8 V”; Slayt 53 “29 V”, Slayt 64 notu “28 V”, Slayt 68 “28,8 V”.
4. **%63 hesabında yuvarlama:** Slayt 33'te 5 V × 0,63 = 3,15 V, slayt 3,16 V yazıyor (1 − e⁻¹ = 0,632 ile 3,16 doğru). Slayt 26'da 3,3 × 0,63 = 2,08 V, slayt 2,1 V yazıyor. İkisi de ±%3 içinde.
5. **Standart seri belirtilmiyor:** bazı cevaplar E12 (330 Ω, 150 nF), bazıları E24 (910 Ω, 1,6 kΩ) ile uyuşuyor.
6. **Hedef eşlemesi:** Slayt 86'daki breadboard deneyi hem “MOSFET'i anahtar olarak kullanma” (a1-h4) hem “Breadboard'da MOSFET ile 24 V'luk yükü sürdüm” (a1-h6) hedefine bağlandı.

Slayt 37'deki VF farkı (0,3 A'de 0,4 V, 9 A'de 0,5 V) akıma bağlı bir fark olduğu için tutarsızlık sayılmadı.

## 7. Sonraki adımlar için öneriler

- Arayüz metinlerini `tr.json`'a taşımak (Arapça için ön koşul).
- Denemelere ve görev doğrulayıcıya zaman analizi eklemek (τ'yu canlı göstermek, RC görevlerini zamanla kontrol etmek).
- Yüksek empedanslı GPIO modeli ve “havada pin” uyarı kontrolü.
- Görev kontrolüne yönsüz “iki düğüm arasında” bağlantı kontrolü ve tür listesi (`kind: ['diode', 'schottky']`).
- Yedek içe aktarmada onay adımı; “JSON yükle”de kilitli parçaların korunması.
- Aşama 2'nin içeriği hazır olunca aynı şemayla ders dosyaları eklemek (kod değişikliği gerekmez).

## 8. Güncelleme (28 Kasım 2026): tasarım, özellikler, yeni elemanlar

- **Tasarım:** açık temada "tezgâh kâğıdı", koyu temada "osiloskop ekranı" kimliği; yeni ana sayfa, kenar çubuğu, mobil alt çubuk. Karşıtlık testleri geçiyor.
- **Yeni özellikler** (`src/features`): komut paleti (Ctrl+K), formül defteri (`/formuller`, yazdırılabilir), tekrar listesi (`/tekrar`), devre galerisi (`/galeri`, içerikteki 59 devre), odak zamanlayıcı (`/odak`, isteğe bağlı günlük notu). Tekrar ve odak ayarları JSON yedeğine girer.
- **Yeni devre elemanları:** NPN ve PNP transistör, P-MOSFET, potansiyometre, akım kaynağı, kare dalga kaynağı, sigorta, röle, elektrolitik kondansatör, buzzer, DC motor. Laboratuvarda 4 kanallı osiloskop (zaman analizi) ve `#/lab?devre=<id>` ile devre açma.
- **Yeni varsayımlar** (kaynakta yok): β = 100, VBE = 0,7 V, VCE(sat) = 0,2 V, BJT Pmax 0,5 W; PMOS |Vth| 2 V, RDS(on) 0,1 Ω; potansiyometre 10 kΩ; akım kaynağı 10 mA; kare dalga 0/5 V 1 kHz %50; sigorta 1 A; röle bobini 100 Ω, çekme 30 mA, bırakma 15 mA; elektrolitik 100 µF 25 V; buzzer 200 Ω 0,125 W; motor 10 Ω 2,5 W.
- **Sınırlar:** BJT'de ters çalışma ve Early etkisi yok; röle bobininde endüktans ve NC kontak yok; sigortada I²t yok; motorda zıt EMK yok; op-amp yok.
- **Testler:** 527 birim testi ve 55 uçtan uca testin hepsi geçiyor.
