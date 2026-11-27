# Görev: “Devre Atölyesi” — etkileşimli elektronik eğitim uygulaması

> Çalışma adı “Devre Atölyesi”dir; istersen değiştir. Bu dosyayla birlikte `icerik-asama1.md` dosyası da verilmiştir. O dosya derslerin, çözümlü örneklerin, soruların ve hedef listesinin **tek doğru kaynağıdır**.

## 1. Amaç

Tek bir kullanıcı (ben) için, elektronik tasarımı sıfırdan “kendi kartını tasarlayıp çalıştırabilen” seviyeye taşıyan bir web uygulaması yap. Uygulama yalnızca okutmayacak; bana **devre kurduracak, devre tasarlatacak ve gerçek masada yaptığım deneyleri kaydettirecek**.

Kullanıcı profili: mekatronik mühendisi, otomasyon sektöründe çalışıyor (PLC, 24 V DC sistemler), elektronikte başlangıç seviyesinde. Günde 1–2 saat çalışacak. Arayüz dili Türkçe. Hedef cihazlar: 24 V girişli ESP32 kartı ve EtherCAT haberleşmeli 4 kanal MOSFET çıkış kartı.

## 2. Kapsam

> (Buraya ilk mesajda içerik kaynağı yapıştırılmıştı; ayrı dosyaya taşındı: content/kaynak/icerik-asama1.md)

**Bu sürümde tam yapılacak:** Aşama 1 (altı ders, pratik, KiCad, Kart 1).
**Yalnızca iskelet olarak görünecek:** Aşama 0 ve Aşama 2–6 (hedef listeleri işaretlenebilir, dersleri “yakında” olarak kilitli).

İçerik mimarisi yeni aşamalar eklemeye uygun olmalı: bir ders eklemek kod değil, içerik dosyası eklemek olmalı.

## 3. Ekranlar

1. **Ana sayfa:** genel ilerleme, bugünkü öneri (“kaldığın yerden devam et”), aşama kartları, son çalışma günleri.
2. **Yol haritası:** 7 aşama ve 76 hedef, işaretlenebilir, aşama başına bitiş tarihi.
3. **Ders oynatıcı:** aşağıdaki ders akışını adım adım yürütür.
4. **Devre laboratuvarı:** serbest devre kurma ve simülasyon.
5. **Görevler:** devre kurma ve tasarım görevleri, otomatik kontrol edilir.
6. **Gerçek uygulamalar:** masada yapılan deneylerin adımları ve ölçüm kaydı.
7. **Parça kütüphanesi:** sembol, gerçek görünüş, yön işareti, kullanım alanları, tipik değerler.
8. **Hesap araçları:** Ohm, güç, LED direnci, gerilim bölücü, RC (τ ve fc), MOSFET kayıp ve sıcaklık, buck giriş akımı, geri besleme dirençleri, yol genişliği.
9. **Günlük:** tarihli notlar, “takıldığım yer” etiketi.

## 4. Bir dersin akışı

Her ders şu bölümlerden oluşur ve içerik dosyasındaki sırayı izler:

1. **Kavram:** kısa metin ve benzetme.
2. **Hareketli devre:** akımın yolu, kondansatörün dolması, MOSFET’in açılıp kapanması gibi animasyonlar. Animasyonlar gerçek simülasyon sonucuna bağlı olmalı (akım büyüdükçe noktalar hızlanır, LED parlaklığı akıma bağlıdır).
3. **Formül:** formül ve birim kısayolu.
4. **Çözümlü örnek:** adımlar tek tek açılır; her adımdan önce kullanıcı sonucu kendisi girebilir.
5. **Etkileşimli deneme:** sürgülerle değer değiştir, sonucu canlı gör (örnek: bölücüde R1 ve R2’yi değiştir, Vout ve yüklenme etkisini izle).
6. **Sorular:** sayısal cevap girilir, toleransla kontrol edilir (varsayılan ±%3). Yanlışta hangi adımda hata olabileceğine dair ipucu verilir, cevap hemen gösterilmez.
7. **Devre görevi:** laboratuvarda bir devre kur ya da tasarla.
8. **Gerçek uygulama:** masadaki deneyin adımları ve ölçüm girişi.

Ders ancak sorular, devre görevi ve (varsa) gerçek uygulama tamamlanınca “bitti” sayılır.

## 5. Devre laboratuvarı ve simülasyon motoru

**Editör:** ızgaraya oturan SVG tuval; parçayı sürükle bırak, döndür, tel çek, değer düzenle, sil, geri al/yinele, yakınlaştır. Dokunmatik ekranda da kullanılabilmeli.

**Parçalar (bu sürüm):** DC gerilim kaynağı, GND, direnç, kondansatör, anahtar, buton, diyot, Schottky, Zener, LED, N-kanal MOSFET (anahtar modeli: VGS eşiği ve RDS(on)), lamba/genel yük, bobin (serbest geçiş gösterimi için), voltmetre ve ampermetre probu.

**Analiz:**
- DC çalışma noktası: değiştirilmiş düğüm analizi (MNA). Doğrusal olmayan elemanlar için parça parça doğrusal model ve yineleme.
- Zaman analizi: kondansatör ve bobin için geri Euler; RC şarj eğrisi çizilebilmeli.
- Her eleman için akım, gerilim ve güç hesaplanır.

**Geri bildirim:** telde akım yönü ve büyüklüğüne göre hareket eden noktalar, düğüm gerilimi etiketleri, güç sınırını aşan parçada uyarı ve “yandı” durumu (direnç kılıf gücü, LED en yüksek akımı, MOSFET sıcaklığı = ortam + P × RθJA).

**Doğrulama testleri (motor bu değerleri vermeli):**
- 24 V, 10 kΩ → 2,4 mA, 57,6 mW
- 24 V, 4,7 kΩ + LED (2 V) → 4,68 mA, dirençte 103 mW
- Bölücü 24 V, 68 kΩ / 10 kΩ → 3,08 V; çıkışa 10 kΩ yük → 1,64 V
- RC 100 kΩ, 100 µF, 5 V → 10 s’de 3,16 V
- Paralel 1 kΩ ve 2,2 kΩ, 24 V → toplam 34,9 mA
- MOSFET 2 A, RDS(on) 50 mΩ → 0,2 W; RθJA 250 °C/W, ortam 45 °C → 95 °C

## 6. Görev türleri

- **Kur:** verilen şemayı laboratuvarda kur; motor bağlantıları ve değerleri kontrol eder.
- **Tasarla:** yalnızca gereksinim verilir (örnek: “30 V girişte bile çıkışı 3,3 V’u geçmeyen bir ölçüm girişi tasarla; Zener akımı 1–5 mA olsun”). Kontrol simülasyonla yapılır; birden çok doğru çözüm kabul edilir.
- **Hata bul:** hatalı bir devre verilir (pull-down yok, diyot ters, direnç gücü yetersiz); kullanıcı düzeltir.
- **Parça seç:** verilen küçük bir parça tablosundan gereksinime uyan MOSFET, diyot ya da regülatörü seç ve gerekçesini işaretle.

Her dersin en az iki “kur”, iki “tasarla” ve bir “hata bul” görevi olsun. Görev tanımları içerik dosyalarında durmalı, doğrulayıcıları veriyle tanımlanmalı.

## 7. Gerçek uygulamalar

Masada yapılacak deneyler için: malzeme listesi, adım adım yönerge, güvenlik notu (akım sınırı ayarı), beklenen değer ve ölçüm giriş alanları. Kullanıcı ölçtüğü değeri girer; uygulama beklenenle karşılaştırır, sapmayı yüzde olarak gösterir ve olası nedenleri sıralar (direnç toleransı, multimetre yüklemesi, kondansatör toleransı). İsteğe bağlı fotoğraf eklenebilir. Kayıtlar günlükte görünür.

## 8. Teknoloji

- React + TypeScript + Vite; durum için hafif bir kütüphane (Zustand); stil için tasarım belirteçlerine dayalı CSS (kütüphane seçimi sana ait, gerekçesini yaz).
- Simülasyon motoru arayüzden bağımsız, saf TypeScript paketi olsun (`src/engine`), birim testleriyle.
- Veri yalnızca cihazda saklanır (IndexedDB); dışa ve içe aktarma (JSON) düğmesi olsun. Sunucu yok.
- PWA: çevrimdışı çalışsın, telefona eklenebilsin.
- Test: Vitest (motor ve doğrulayıcılar), Playwright (uçtan uca bir ders akışı).
- Metinler ayrı dosyalarda dursun; ileride Arapça (sağdan sola) eklenebilsin.

## 9. Tasarım dili

Profesyonel bir ölçü aleti ya da mühendislik yazılımı hissi: sakin, yoğun ama okunur. Açık ve koyu tema. Şema çizimleri IEC sembolleriyle (dikdörtgen direnç). Türkçe karakterleri tam destekleyen yazı tipleri seç. Animasyonlar bilgi taşımalı; süs için hareket ekleme ve “hareketi azalt” ayarına uy. Renk tek başına anlam taşımasın (arıza durumu metinle de yazsın).

## 10. Ajan planı

Bir ana oturum (orkestratör) ve **yedi alt ajan** kullan. Alt ajanları mümkün olan yerde paralel çalıştır; dosya çakışmasını önlemek için her ajanın sahip olduğu klasör bellidir.

| # | Ajan | Sahip olduğu yer | Bağımlılık |
|---|---|---|---|
| 0 | Orkestratör (ana oturum) | Plan, arayüz sözleşmeleri, birleştirme, son kontrol | — |
| 1 | Mimari ve iskelet | Proje kurulumu, yönlendirme, durum, saklama, tasarım belirteçleri, ortak bileşenler | Önce bu biter |
| 2 | Simülasyon motoru | `src/engine` ve testleri | 1’in tip sözleşmesi |
| 3 | Devre editörü | `src/lab` (tuval, parçalar, tel, animasyonlu geri bildirim) | 2’nin API’si |
| 4 | İçerik | `content/` (dersler, sorular, görevler, parça kütüphanesi verisi) | 1’in içerik şeması |
| 5 | Ders oynatıcı ve animasyon | `src/lesson` (adım açma, etkileşimli deneme, soru kontrolü) | 1, 4 |
| 6 | Görevler ve gerçek uygulamalar | `src/tasks`, `src/realworld`, doğrulayıcılar, ölçüm kaydı | 2, 3, 4 |
| 7 | Test ve doğrulama | `tests/`, uçtan uca senaryolar, erişilebilirlik ve performans denetimi | Hepsi |

**Ajan görevleri:**

1. **Mimari ve iskelet:** depoyu kur; klasör yapısını, yönlendirmeyi ve boş ekranları oluştur; içerik şemasını (ders, adım, soru, görev, deney tipleri) ve motor arayüz tiplerini TypeScript ile tanımla; saklama katmanını ve dışa/içe aktarmayı yaz; tasarım belirteçlerini ve temel bileşenleri (düğme, kart, ilerleme çubuğu, sayısal giriş) hazırla.
2. **Simülasyon motoru:** MNA çözücüyü, eleman modellerini ve zaman analizini yaz; bölüm 5’teki doğrulama değerlerinin hepsini birim testi yap; çözülemeyen devrelerde (açık devre, kısa devre, GND yok) anlaşılır hata döndür.
3. **Devre editörü:** tuvali ve etkileşimleri yaz; motoru bağla; akım animasyonunu, gerilim etiketlerini ve aşırı yük durumlarını göster; devreyi JSON olarak kaydedip yükle.
4. **İçerik:** `icerik-asama1.md` dosyasını şemaya uygun yapılandırılmış dosyalara dönüştür; her soruya sayısal cevap, birim, tolerans ve yanlış cevap ipuçları ekle; görevleri ve gerçek uygulama yönergelerini yaz; parça kütüphanesi verisini hazırla. **Kaynak dosyada olmayan sayısal değer uydurma;** eksik bir şey gerekiyorsa orkestratöre bildir.
5. **Ders oynatıcı ve animasyon:** ders akışını yürüten bileşeni, adım adım çözümlü örneği, sürgülü etkileşimli denemeleri ve soru kontrolünü yaz; hareketli devrelerde editörün çizim bileşenlerini ve motoru kullan (ayrı bir çizim sistemi yazma).
6. **Görevler ve gerçek uygulamalar:** dört görev türünün arayüzünü ve veriyle tanımlanan doğrulayıcıları yaz; ölçüm giriş ve karşılaştırma ekranını, günlüğü ve yol haritasıyla bağlantıyı kur.
7. **Test ve doğrulama:** işi üretmemiş bağımsız bir göz olarak çalış; Ders 1’i baştan sona yürüten uçtan uca testi yaz; bütün soruların cevap anahtarını motorla yeniden hesaplayıp içerikle karşılaştır; erişilebilirlik, klavye kullanımı, telefon genişliği ve çevrimdışı çalışmayı denetle; bulguları orkestratöre raporla.

## 11. Çalışma sırası

1. **Faz 0:** orkestratör bu dosyayı ve içerik dosyasını okur, planı ve arayüz sözleşmelerini çıkarır, belirsiz noktaları bana sorar. Ajan 1 iskeleti kurar.
2. **Faz 1 (dikey dilim):** yalnızca **Ders 1** uçtan uca çalışır hale gelir: motor (kaynak, direnç, LED, GND), editörün temel hali, ders oynatıcı, iki görev, bir gerçek uygulama. Ajan 2, 4 ve 5 paralel; ardından 3 ve 6. Faz sonunda bana çalışan bir demo göster ve onay al.
3. **Faz 2:** Ders 2–6, kalan parçalar (kondansatör, diyot ailesi, MOSFET, bobin), zaman analizi, kalan görev türleri.
4. **Faz 3:** yol haritası, parça kütüphanesi, hesap araçları, günlük, PWA.
5. **Faz 4:** Ajan 7’nin tam denetimi ve düzeltmeler.

## 12. Kurallar

- Her faz sonunda uygulama derlenmeli, testler geçmeli ve çalışır durumda olmalı.
- İçerikteki sayılar motorla tutarlı olmalı; tutarsızlık bulursan içeriği sessizce değiştirme, bana bildir.
- Tahmin ettiğin ya da doğrulayamadığın her şeyi açıkça işaretle.
- Kapsamı kendiliğinden genişletme (hesap, sunucu, yapay zekâ sohbeti, oyunlaştırma puanları ekleme).
- Bitirdiğinde: nasıl çalıştırılacağını, neyin test edildiğini ve neyin eksik kaldığını kısa bir raporla yaz.

## 13. İlk yanıtında

Kod yazmadan önce: (1) planını ve klasör yapısını özetle, (2) ajanları hangi sırayla ve hangilerini paralel çalıştıracağını yaz, (3) benden öğrenmen gereken en fazla beş soruyu sor.