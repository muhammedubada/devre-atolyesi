# İçerik kaynağı: Aşama 1 ders sunumu ve hedef listesi
Bu dosya 99 slaytlık ders sunumunun metin dökümüdür (slayt başlıkları, gövde metni, konuşmacı notları). Devre çizimleri ve animasyonlar metne dökülmemiştir; etiketleri görünür. Sorularda soru metninden hemen sonra gelen satır cevaptır.
Slayt 1 · `cover`
ELEKTRONİK TASARIM YOL HARİTASI Aşama 1: Temeller ve ilk kart Ohm kanunundan Gerber dosyasına: kendi çizdiğin ilk kartı çalıştırmak için gereken her konu, örnek hesaplarıyla. 1.–2. ay · günde 1–2 saat · 17 hedef
Not: Bu sunum hedef listesindeki Aşama 1 maddelerini sırayla işler. Her bölümün sonunda bir deney ya da ödev var.
Slayt 2 · `nasil`
NASIL ÇALIŞILIR Her ders aynı sırayla ilerler 1 Kavram Konu ne işe yarar, neden gerekir. Hareketli devrede akımın yolunu izle. 2 Formül ve örnek Çözümlü örnek adım adım açılır. Her adımdan önce sonucu kendin tahmin et. 3 Kendin çöz Üç soru. Kâğıtta çöz, sonra tıklayıp cevabı aç. 4 Deney Devreyi kur, ölç. Ölçüm hesapla uyuşunca hedef listesinde kutuyu işaretle. Sunumu sunum modunda aç: devre animasyonları ve tıklamayla açılan adımlar yalnızca orada çalışır.
Not: Altı ders var. Her ders 30–60 dakikalık bir oturumda biter; deneyleri ayrı bir oturuma bırakabilirsin.
Slayt 3 · `harita`
GENEL BAKIŞ Altı ders, ardından pratik, KiCad ve ilk kart 1 Ohm ve Kirchhoff Gerilim, akım, direnç, güç. LED direnci ve bölücü. 2 Kondansatör ve RC Şarj, zaman sabiti, alçak geçiren filtre. 3 Diyot ailesi Diyot, Schottky, Zener, TVS, koruma zinciri. 4 MOSFET Anahtar olarak kullanım, kayıp hesabı, sürme devresi. 5 Regülatör LDO, buck ve datasheet okuma. 6 Şema çizimi Semboller, çizim kuralları, adım adım örnek. Derslerden sonra dört pratik hedef, dört KiCad hedefi ve Kart 1 gelir. Hedef listesindeki 17 maddenin tamamı bu sunumda karşılığını bulur.
Not: Dersleri sırayla al: her ders bir öncekinin formüllerini kullanıyor.
Slayt 4 · `d1`
DERS 1 Ohm ve Kirchhoff: her hesabın başlangıcı. Bu dersin sonunda bir LED’in direncini ve bir gerilim bölücüyü, güçleriyle birlikte hesaplayabileceksin.
Not: Süre: yaklaşık 60 dakika. Gerekenler: kâğıt, kalem, hesap makinesi.
Slayt 5 · `d1-kavram`
DERS 1 · KAVRAM Üç büyüklük: iten, akan ve zorlaştıran Gerilim (V, volt) Elektronları iten kuvvettir. Su benzetmesinde basınç. Her zaman iki nokta arasında ölçülür; “24 V” demek, GND’ye göre 24 V demektir. Akım (I, amper) Bir noktadan saniyede geçen yük miktarıdır. Su benzetmesinde debi. Devre kapalı bir yol oluşturmazsa akım akmaz. Direnç (R, ohm) Akıma karşı zorluktur. Su benzetmesinde borunun darlığı. Aynı gerilimde direnç büyüdükçe akım azalır. Elektronikte çoğu zaman küçük birimlerle çalışılır: mA (binde bir amper), kΩ (bin ohm), mW (binde bir watt).
Not: Su benzetmesi yalnızca sezgi içindir; kondansatör ve bobinde sınırına ulaşır, ama bu derste yeterlidir.
Slayt 6 · `d1-devre`
DERS 1 · NASIL ÇALIŞIR Akım kapalı bir çevrede dolaşır 24 V R = 10 kΩ I = 2,4 mA Dönüş yolu (GND) Kaynak akımı artı ucundan iter, akım dirençten geçer ve eksi uca geri döner. Turuncu noktalar akımın yönünü gösteriyor. İki sonuç:

* Çevrenin herhangi bir yeri koparsa akım her yerde durur.
* Seri bağlı elemanların hepsinden aynı akım geçer: bu devrede kaynaktan çıkan 2,4 mA, dirençten geçen 2,4 mA’dir. PCB’de bunun anlamı: her sinyalin ve her beslemenin bir dönüş yolu vardır. GND bu yüzden en önemli hattır.

Not: Akımın değeri bir sonraki slayttaki formülle bulunuyor: 24 V / 10 kΩ = 2,4 mA.
Slayt 7 · `d1-ohm`
DERS 1 · FORMÜL Ohm kanunu: ikisini bilirsen üçüncüyü bulursun V = I × R Gerilimi bul Dirençten geçen akım biliniyorsa, uçlarındaki gerilim. I = V / R Akımı bul En çok kullanılan biçim: bu gerilimde bu dirençten ne kadar akım geçer? R = V / I Direnci bul Tasarımda kullanılır: istediğim akım için hangi direnç gerekir? Birim kısayolu: direnci kΩ, akımı mA alırsan sonuç doğrudan volt çıkar. 10 kΩ × 2,4 mA = 24 V.
Not: Üç formül aynı eşitliğin farklı yazılışıdır; ezberlemek yerine V = I × R’den türet.
Slayt 8 · `d1-guc`
DERS 1 · FORMÜL Güç: parçanın ısıya çevirdiği enerji P = V × I Ohm kanunuyla birleştirince iki kullanışlı biçim daha çıkar: P = I² × R Akım biliniyorsa. MOSFET ve yol kayıplarında kullanılır. P = V² / R Gerilim biliniyorsa. Dirençlerde kullanılır. SMD direnç kılıfı | Güç sınırı | 0603 | 100 mW | 0805 | 125 mW | 1206 | 250 mW | Hesapladığın güç, kılıf sınırının en fazla yarısı olmalı. Sınırda çalışan direnç çok ısınır ve ömrü kısalır.
Not: Güç sınırları yaygın tipik değerlerdir; üreticiye göre biraz değişir.
Slayt 9 · `d1-ornek`
DERS 1 · ÇÖZÜMLÜ ÖRNEK 24 V hatta 10 kΩ direnç: akım ve güç
1. Verilenler: V = 24 V, R = 10 kΩ. İstenen: akım ve güç.
2. Akım: I = V / R = 24 / 10 = 2,4 mA (kΩ ile böldüğümüz için sonuç mA).
3. Güç: P = V × I = 24 V × 2,4 mA = 57,6 mW.
4. Sağlama: P = V² / R = 576 / 10 000 = 0,0576 W. Aynı sonuç.
5. Kılıf: 57,6 mW, 0805’in sınırının (125 mW) yarısından az. 0805 uygundur. Alışkanlık Her hesabı beş adımda yaz: verilenler, formül, sonuç, sağlama, karar. Kararı yazmadan hesap bitmiş sayılmaz.
Not: Her tıklama bir adımı açar. Adımı açmadan önce sonucu kendin söyle.
Slayt 10 · `d1-ornek2`
DERS 1 · ÇÖZÜMLÜ ÖRNEK 2 Paralel iki yük: toplam akım ve hangi direnç ısınır?
1. Verilenler: 24 V hatta paralel bağlı 1 kΩ ve 2,2 kΩ.
2. Kol akımları: paralelde gerilim aynıdır. I1 = 24 / 1 = 24 mA, I2 = 24 / 2,2 = 10,9 mA.
3. Toplam (akım kanunu): 24 + 10,9 = 34,9 mA.
4. Eşdeğer direnç: 24 V / 34,9 mA = 687 Ω. Sağlama: (1 × 2,2) / (1 + 2,2) = 0,687 kΩ.
5. Güçler: P1 = 24 V × 24 mA = 576 mW, P2 = 24 V × 10,9 mA = 262 mW.
6. Karar: 1 kΩ için en az 1 W’lık, 2,2 kΩ için 0,5 W’lık direnç gerekir. Çıkarım Paralel bağlamada küçük direnç daha çok akım çeker ve daha çok ısınır. Eşdeğer direnç her zaman en küçük dirençten de küçüktür.
Not: Seri bağlamada tersi olur: büyük direncin üzerinde daha çok gerilim kalır ve o daha çok ısınır.
Slayt 11 · `d1-ornek3`
DERS 1 · ÇÖZÜMLÜ ÖRNEK 3 Kabloda gerilim düşümü: yüke gerçekte kaç volt ulaşır?
1. Verilenler: 24 V kaynak, 2 A çeken yük, 5 m uzaklık, 0,5 mm² bakır kablo.
2. Kablo direnci: R = 0,0175 × uzunluk / kesit. Akım gidip döndüğü için uzunluk 10 m: 0,0175 × 10 / 0,5 = 0,35 Ω.
3. Düşüm: V = I × R = 2 A × 0,35 Ω = 0,7 V.
4. Yüke ulaşan gerilim: 24 − 0,7 = 23,3 V.
5. Kabloda harcanan güç: P = I² × R = 4 × 0,35 = 1,4 W.
6. Karar: %3’lük düşüm kabul edilebilir. Akım 5 A olsaydı düşüm 1,75 V olurdu; kesit büyütülmeliydi. PCB’de de aynı Bakır yollar da dirençtir. Mosfet kartında 9 A taşıyan ince bir yol hem gerilim düşürür hem ısınır; yol genişliği hesabı bu formüle dayanır.
Not: 0,0175 Ω·mm²/m bakırın özdirencidir. Formülü ezberlemek yerine ‘uzun ve ince kablo = büyük direnç’ mantığını tut.
Slayt 12 · `d1-kcl`
DERS 1 · KIRCHHOFF Akım kanunu: düğüme giren akım, çıkan akıma eşittir 3 A 1 A 2 A Düğüm I giren = I çıkan Akım bir düğümde birikmez ve kaybolmaz. Soldan gelen 3 A, iki kola 1 A ve 2 A olarak bölünür. Nerede işe yarar? Bir besleme hattından kaç parçanın beslendiğini toplarken: regülatörün vermesi gereken akım, bütün kolların akımlarının toplamıdır. Örnek: ESP32 80 mA, iki LED 5’er mA, sensör 10 mA çekiyorsa 3,3 V hattı 100 mA taşır.
Not: Paralel kollarda akım, direnci küçük olan koldan daha çok akar; ama toplam her zaman girene eşittir.
Slayt 13 · `d1-kvl`
DERS 1 · KIRCHHOFF Gerilim kanunu: kaynak gerilimi elemanlara paylaştırılır +24 V Direnç üzerinde 22 V LED üzerinde 2 V GND V kaynak = V1 + V2 + … Seri bağlı elemanların üzerindeki gerilimlerin toplamı kaynak gerilimine eşittir: 24 V = 22 V + 2 V. Nerede işe yarar? LED 2 V’ta çalışır; geriye kalan 22 V’u bir elemanın “yemesi” gerekir. O eleman dirençtir ve değeri bu 22 V’a göre hesaplanır. Özet kural: seri elemanlarda akım aynı, paralel elemanlarda gerilim aynı.
Not: Bir sonraki slaytta bu devrenin direncini hesaplıyoruz.
Slayt 14 · `d1-led`
DERS 1 · ÇÖZÜMLÜ ÖRNEK LED direnci: 24 V’ta akım kadar güce de bakılır +24 V R = ? LED: 2 V, 5 mA GND 1. Direncin üzerinde kalan gerilim: 24 − 2 = 22 V 2. Gereken direnç: R = 22 V / 5 mA = 4,4 kΩ. En yakın standart değer 4,7 kΩ 3. Gerçek akım: 22 / 4,7 = 4,7 mA 4. Dirençteki güç: 22 V × 4,7 mA = 103 mW 5. Karar: 0603 (100 mW) yetmez, 0805 (125 mW) sınırda. 1206 kullan ya da akımı 2 mA’e düşür (10 kΩ, 48 mW).
Not: 5 V’luk devrelerde hiç düşünülmeyen direnç gücü, 24 V’ta ilk yanan parça olur.
Slayt 15 · `d1-ornek4`
DERS 1 · ÇÖZÜMLÜ ÖRNEK 4 İşlemci pininden LED sürmek: 3,3 V’ta hesap
1. Verilenler: GPIO çıkışı 3,3 V, kırmızı LED 2,0 V, istenen akım 2 mA.
2. Direncin üzerindeki gerilim: 3,3 − 2,0 = 1,3 V.
3. Direnç: 1,3 V / 2 mA = 650 Ω. Standart değer 680 Ω.
4. Gerçek akım: 1,3 / 0,68 = 1,9 mA.
5. Güç: 1,3 V × 1,9 mA = 2,5 mW. Her kılıf yeter; 0603 kullanılabilir.
6. Karar: 680 Ω, 0603. Pin akımı işlemcinin sınırının çok altında. 24 V ile farkı Aynı LED 24 V’ta 103 mW harcayan bir direnç istiyordu; 3,3 V’ta 2,5 mW yetiyor. Gösterge LED’lerini mümkünse 3,3 V hattından besle.
Not: Mavi ve beyaz LED’lerin ileri gerilimi yaklaşık 3 V’tur; 3,3 V’tan sürmek için direnç çok küçülür ve parlaklık tutarsız olur.
Slayt 16 · `d1-bolucu`
DERS 1 · GERİLİM BÖLÜCÜ İki seri direnç, gerilimi oranlarına göre paylaşır Vin = 24 V R1 = 68 kΩ R2 = 10 kΩ Vout GND Vout = Vin × R2 / (R1 + R2) İki dirençten aynı akım geçer. Büyük direncin üzerinde büyük gerilim, küçüğün üzerinde küçük gerilim kalır. Çıkış, alttaki direncin payıdır. 1. Akım: I = 24 V / (68 + 10) kΩ = 0,308 mA 2. Çıkış: Vout = 0,308 mA × 10 kΩ = 3,08 V 3. Formülle sağlama: 24 × 10 / 78 = 3,08 V
Not: Kullanım: 24 V’luk bir hattı 3,3 V’luk ADC ile ölçmek. Çıkış 3,3 V’un altında kaldığı için pin güvende.
Slayt 17 · `d1-bolucu2`
DERS 1 · GERİLİM BÖLÜCÜ Bölücünün iki tuzağı: yükleme ve aşırı gerilim Tuzak 1: yükleme Çıkışa 10 kΩ’luk bir yük bağlanırsa R2 ile paralel olur ve alt kol 5 kΩ’a düşer. Vout = 24 × 5 / (68 + 5) = 1,64 V. Gerilim neredeyse yarıya indi.
Kural: bölücü yük beslemez. Yalnızca ADC gibi çok yüksek dirençli girişlere bağla. Tuzak 2: giriş yükselirse 24 V’luk pano beslemesi 30 V’a çıkabilir. O zaman: Vout = 30 × 10 / 78 = 3,85 V. 3,3 V’luk pinin sınırı aşıldı.
Çözüm: bölücüyü en yüksek girişe göre hesapla ya da çıkışa Zener ekle (Ders 3).
Not: İkinci tuzağa göre yeniden hesap: R1 = 100 kΩ, R2 = 10 kΩ ile 30 V’ta çıkış 2,73 V, 24 V’ta 2,18 V olur.
Slayt 18 · `d1-soru`
DERS 1 · KENDİN ÇÖZ Kendin çöz: önce kâğıtta, sonra tıklayıp cevaba bak 1 12 V hatta 470 Ω direnç var. Akım ve güç nedir? 0,25 W’lık direnç yeter mi? 25,5 mA ve 306 mW. Yetmez; en az 0,5 W gerekir. 2 5 V ile 2 V, 10 mA’lik bir LED yakılacak. Standart direnç değeri ne olmalı? R = 3 V / 10 mA = 300 Ω, standart değer 330 Ω (akım 9,1 mA). 3 12 V’u 3 V’a bölen bir bölücüde R2 = 10 kΩ ise R1 kaç olmalı? R1 = 30 kΩ. Sağlama: 12 × 10 / 40 = 3 V. Sunum modunda her tıklama bir cevabı açar. Üçünü de doğru çözdüysen bu dersin hesabı tamam.
Not: Yanlış çıkan soru varsa ilgili çözümlü örneğe geri dön ve adımları karşılaştır.
Slayt 19 · `d1-soru2`
DERS 1 · EK SORULAR 1 Ek sorular: kâğıtta çöz, sonra cevabı aç 1 24 V hatta üç adet 10 kΩ direnç paralel bağlı. Toplam akım nedir? Her kol 2,4 mA; toplam 7,2 mA. 2 Direnci 0,2 Ω olan bir yoldan 3 A geçiyor. Gerilim düşümü ve kayıp nedir? Düşüm 0,6 V, kayıp 3² × 0,2 = 1,8 W. 3 Giriş 30 V’a çıksa bile çıkışı 3 V’u geçmeyen bir bölücü tasarla (R2 = 10 kΩ). 24 V’ta çıkış ne olur? R1 en az 90 kΩ; standart 100 kΩ. 24 V’ta çıkış 2,18 V. Çözümünü bana yazarsan adımlarını kontrol ederim.
Not: Üçüncü soru Ders 1’in en önemli tasarım sorusudur: hesabı normal değere değil, en kötü duruma göre yap.
Slayt 20 · `d1-soru3`
DERS 1 · EK SORULAR 2 Ek sorular: kâğıtta çöz, sonra cevabı aç 1 12 V ile 3 V, 10 mA’lik mavi bir LED yakılacak. Direnç ve gücü nedir? R = 9 V / 10 mA = 900 Ω, standart 910 Ω. Güç yaklaşık 89 mW; 1206 seç. 2 0603 kılıflı (100 mW) 4,7 kΩ direnç en fazla kaç volta bağlanabilir? V = √(P × R) = √(0,1 × 4700) ≈ 21,7 V. 24 V’ta kullanılamaz. 3 3,3 V hattında ESP32 120 mA, sensör 15 mA ve üç LED 2’şer mA çekiyor. Regülatör kaç mA vermeli? Toplam 141 mA. Pay bırakarak en az 300 mA’lik regülatör seç. Çözümünü bana yazarsan adımlarını kontrol ederim.
Not: İkinci soruda P = V² / R formülü tersten kullanılıyor.
Slayt 21 · `d1-deney`
DERS 1 · DENEY Hesapladığın iki devreyi kur ve ölç 1 LED devresi 24 V, 4,7 kΩ (1/4 W bacaklı direnç) ve LED. Direncin uçlarındaki gerilimi ölç: 22 V civarı olmalı. Akımı I = V / R ile hesapla. 2 Bölücü 68 kΩ ve 10 kΩ ile bölücüyü kur. Çıkışı ölç: 3,08 V beklenir. Dirençler %5 toleranslıysa 2,9–3,3 V arası normaldir. 3 Yükleme Bölücü çıkışına 10 kΩ bağla ve yeniden ölç: 1,64 V civarına düşmeli. Tuzağı kendi gözünle gör. Güç kaynağının akım sınırını 50 mA’e ayarla. Üç ölçüm de hesapla uyuşuyorsa hedef listesinde “Ohm ve Kirchhoff ile hesap” kutusunu işaretle.
Not: Multimetrenin kendi iç direnci (genellikle 10 MΩ) 68 kΩ’luk bölücüde ölçümü %1’den az etkiler; ihmal edilebilir.
Slayt 22 · `d2`
DERS 2 Kondansatör ve RC: zamanı devreye sokmak. Bu dersin sonunda bir RC devresinin ne kadar sürede dolacağını ve hangi frekansları süzeceğini hesaplayabileceksin.
Not: Süre: yaklaşık 45 dakika. Deney için 100 kΩ direnç, 100 µF kondansatör ve kronometre gerekir.
Slayt 23 · `d2-kond`
DERS 2 · KAVRAM Kondansatör küçük bir yük deposudur Ne yapar? Üzerine gerilim uygulanınca yük depolar, gerilim düşünce geri verir. Su benzetmesinde depo: dolması ve boşalması zaman alır. Birimi Farad (F). Pratikte pF, nF ve µF kullanılır. 100 nF = 0,1 µF. Değer büyüdükçe depo büyür. Gerilim sınıfı Dayanabileceği en yüksek gerilim. 24 V hatta en az 50 V sınıfı seç. Elektrolitik tipin artı ve eksi bacağı vardır; ters bağlanmaz. Karttaki üç görevi: besleme dalgalanmasını süzmek (büyük değerler), entegrenin ani akım ihtiyacını karşılamak (her güç pinine 100 nF dekuplaj) ve zamanlama ya da filtre oluşturmak (RC).
Not: Seramik kondansatörlerde (MLCC) kutup yoktur. Üzerindeki gerilim arttıkça gerçek kapasitesi düşer; bu ayrıntı Aşama 3’te önem kazanacak.
Slayt 24 · `d2-sarj`
DERS 2 · NASIL ÇALIŞIR Kondansatör önce hızlı, sonra giderek yavaş dolar Kaynak gerilimi Depo 1τ 2τ 5τ Kondansatör gerilimi Direnç üzerinden dolan bir kondansatörde akımı belirleyen şey, kaynak ile kondansatör arasındaki gerilim farkıdır.

* Başta: kondansatör boş, fark büyük, akım büyük. Gerilim hızla yükselir.
* Doldukça: fark küçülür, akım azalır, yükselme yavaşlar.
* Sonda: fark sıfıra yaklaşır, akım durur. Soldaki sütun deponun doluluğunu, turuncu nokta aynı anı eğri üzerinde gösteriyor.

Not: Boşalma da aynı eğrinin tersidir: önce hızlı, sonra yavaş.
Slayt 25 · `d2-tau`
DERS 2 · FORMÜL Zaman sabiti: dolma hızını tek sayıyla söyler τ = R × C τ (tau), kondansatörün kaynak geriliminin %63’üne ulaşması için geçen süredir. Direnç ya da kapasite büyürse dolma yavaşlar.
Birim kısayolu: kΩ × µF = ms. 10 kΩ × 1 µF = 10 ms.
Pratik kural: 5τ sonunda kondansatör dolmuş kabul edilir. Geçen süre | Doluluk | 1τ | %63 | 2τ | %86 | 3τ | %95 | 5τ | %99 |
Not: Doluluk oranı 1 − e^(−t/τ) formülünden gelir; tabloyu ezberlemek pratikte yeterlidir.
Slayt 26 · `d2-ornek`
DERS 2 · ÇÖZÜMLÜ ÖRNEK ESP32’nin EN pinindeki RC neden var, ne kadar geciktirir?
1. Devre: EN pini 10 kΩ ile 3,3 V’a, 1 µF ile GND’ye bağlı.
2. Zaman sabiti: τ = 10 kΩ × 1 µF = 10 ms.
3. Anlamı: besleme geldiğinde EN pini hemen yükselmez; 10 ms sonra 3,3 V’un %63’üne (2,1 V) ulaşır.
4. Sonuç: işlemci, besleme gerilimi oturduktan sonra başlar. RC burada bir açılış gecikmesi sağlar. Aynı formül, başka işler Buton titreşimini bastırma (10 kΩ, 100 nF: 1 ms), ADC girişinde gürültü süzme, röleyi gecikmeli çekme. Hepsinde hesap τ = R × C.
Not: Kart 1’de bu RC’yi ESP32’nin EN pinine koyacaksın.
Slayt 27 · `d2-ornek2`
DERS 2 · ÇÖZÜMLÜ ÖRNEK 2 Buton titreşimini RC ile bastırmak
1. Sorun: mekanik buton basılırken birkaç milisaniye boyunca açılıp kapanır; işlemci bunu birden çok basış sanar.
2. Devre: pin 10 kΩ ile 3,3 V’a bağlı, buton pini GND’ye çekiyor, pinden GND’ye 100 nF.
3. Zaman sabiti: τ = 10 kΩ × 100 nF = 1 ms.
4. Etki: buton bırakıldığında pin gerilimi 5τ = 5 ms içinde yeniden yükselir; daha kısa titreşimler pine yansımaz.
5. Karar: titreşim 5 ms’den uzun sürüyorsa kondansatörü 1 µF yap (τ = 10 ms) ya da yazılımda da bekleme ekle. Bedeli Filtre büyüdükçe tepki yavaşlar. τ = 10 ms insan için fark edilmez; ama hızlı bir sensör girişinde sinyali kaçırırsın.
Not: Basış anında kondansatör doğrudan buton üzerinden boşalır; butonla seri 100 Ω eklemek kontakları korur.
Slayt 28 · `d2-ornek3`
DERS 2 · ÇÖZÜMLÜ ÖRNEK 3 Besleme kondansatörü kartı ne kadar süre ayakta tutar?
1. Formül: sabit akımla boşalan kondansatörde ΔV = I × t / C.
2. Verilenler: 470 µF kondansatör, kart 100 mA çekiyor, gerilimin 2 V düşmesine izin var.
3. Süre: t = C × ΔV / I = 0,00047 × 2 / 0,1 = 9,4 ms.
4. Anlamı: besleme 9 ms’den kısa kesilirse kart bunu hissetmez.
5. Karar: 20 ms’lik kesintiye dayanmak isteniyorsa en az 1000 µF gerekir. Nerede işe yarar? Panoda kontaktör çekerken besleme anlık çöker. Giriş kondansatörünün değeri bu hesapla seçilir; “büyük olsun” demek yerine süreyi hesapla.
Not: Buck regülatörün önündeki kondansatörde izin verilen düşüm daha büyüktür (24 V’tan 10 V’a kadar), bu yüzden süre daha da uzar.
Slayt 29 · `d2-filtre`
DERS 2 · FİLTRE Aynı RC devresi hızlı değişimleri süzer Giriş: sinyal + gürültü Çıkış: süzülmüş sinyal Kondansatör hızlı dolup boşalamaz. Bu yüzden yavaş değişimler çıkışa geçer, hızlı değişimler (gürültü) zayıflar. Buna alçak geçiren filtre denir. fc = 1 / (2π × R × C) fc kesim frekansıdır: bunun üstündeki frekanslar giderek daha çok zayıflar. Örnek: 10 kΩ ve 100 nF için fc = 1 / (6,28 × 10 000 × 0,0000001) ≈ 159 Hz. Yavaş değişen bir sensör sinyali için uygundur.
Not: Kesim frekansını sinyalin en hızlı değişiminin 5–10 katı seç; daha düşüğü sinyalin kendisini de yavaşlatır.
Slayt 30 · `d2-ornek4`
DERS 2 · ÇÖZÜMLÜ ÖRNEK 4 ADC girişi için filtre tasarlamak
1. İstek: yavaş değişen bir sensör sinyali ölçülecek; 100 Hz’in üstündeki gürültü süzülsün.
2. Direnci seç: R = 10 kΩ (yaygın ve sinyal kaynağını yormaz).
3. Kapasiteyi hesapla: C = 1 / (2π × R × fc) = 1 / (6,28 × 10 000 × 100) = 159 nF.
4. Standart değer: 150 nF. Gerçek kesim frekansı: 1 / (6,28 × 10 000 × 0,00000015) = 106 Hz.
5. Yerleşim: kondansatör ADC pininin hemen yanına, direnç ondan önce. Tasarım sırası Önce istenen frekansı belirle, bir elemanı (genellikle direnci) seç, diğerini hesapla, standart değere yuvarla ve sonucu yeniden hesapla.
Not: Gerilim bölücünün çıkışına kondansatör eklersen bölücünün dirençleri filtrenin direnci olur: R1 ve R2’nin paraleli.
Slayt 31 · `d2-soru`
DERS 2 · KENDİN ÇÖZ Kendin çöz: önce kâğıtta, sonra tıklayıp cevaba bak 1 47 kΩ ve 10 µF’lık RC’nin zaman sabiti nedir? τ = 47 × 10 = 470 ms. 2 100 kΩ ve 100 µF ile kondansatör ne kadar sürede dolmuş sayılır? τ = 10 s, dolma süresi 5τ = 50 s. 3 1 kΩ ve 1 µF’lık filtrenin kesim frekansı nedir? fc = 1 / (6,28 × 0,001) ≈ 159 Hz. Sunum modunda her tıklama bir cevabı açar. Üçünü de doğru çözdüysen bu dersin hesabı tamam.
Not: Üçüncü soruda τ = 1 ms; fc = 1 / (2π × τ) kısayolunu kullanabilirsin.
Slayt 32 · `d2-soru2`
DERS 2 · EK SORULAR Ek sorular: kâğıtta çöz, sonra cevabı aç 1 22 kΩ ve 470 nF’lık RC’nin zaman sabiti nedir? τ = 22 × 0,47 = 10,3 ms. 2 100 nF kondansatörle 1 kHz kesim frekansı için direnç kaç olmalı? R = 1 / (6,28 × 1000 × 0,0000001) ≈ 1,59 kΩ; standart 1,6 kΩ. 3 1000 µF kondansatör, 500 mA yük. Gerilim 1 V düşene kadar ne kadar süre geçer? t = 0,001 × 1 / 0,5 = 2 ms. Çözümünü bana yazarsan adımlarını kontrol ederim.
Not: Birim kontrolü: µF’ı farada çevirmeyi unutma (1000 µF = 0,001 F).
Slayt 33 · `d2-deney`
DERS 2 · DENEY Zaman sabitini kronometreyle ölç 1 Kur 5 V kaynak, 100 kΩ direnç ve 100 µF kondansatör seri. Multimetre kondansatörün uçlarında, gerilim kademesinde. 2 Hesapla τ = 100 kΩ × 100 µF = 10 s. Hedef gerilim: 5 V × 0,63 = 3,16 V. 3 Ölç Kaynağı aç, 3,16 V’a ulaşma süresini ölç. 8–12 s arası normaldir. Elektrolitik kondansatörün toleransı ±%20’dir; sonucun tam 10 s çıkmaması bundandır. Eksi bacağını GND’ye bağla. Tekrarlamadan önce kondansatörü bir dirençle boşalt. Sonuç uyuşuyorsa “RC filtre” kutusunu işaretle.
Not: İkinci tur: direnci 47 kΩ yap, sürenin yarıya indiğini gör.
Slayt 34 · `d3`
DERS 3 Diyot ailesi: akımı yönlendiren ve kartı koruyan parçalar. Bu dersin sonunda diyot, Schottky, Zener ve TVS’nin farkını anlatabilecek ve 24 V giriş için koruma devresi kurabileceksin.
Not: Süre: yaklaşık 60 dakika.
Slayt 35 · `d3-diyot`
DERS 3 · NASIL ÇALIŞIR Diyot tek yönlü bir vanadır +V Doğru yön +V Ters yön Akım geçer Akım geçmez Diyot sembolündeki ok, akımın geçebildiği yönü gösterir. Okun ucundaki çizgi katot, diğer uç anottur.

* Doğru yön: anot artıdayken akım geçer; diyot üzerinde yaklaşık 0,7 V kalır.
* Ters yön: katot artıdayken akım geçmez; diyot, ters gerilime dayanır. Parça üzerinde katot bir çizgiyle işaretlidir. PCB’de bu çizgiyi serigrafiye de koy.

Not: Ters polarite koruması tam olarak budur: besleme ters bağlanırsa diyot ters yönde kalır ve akım geçmez.
Slayt 36 · `d3-param`
DERS 3 · FORMÜL Diyot seçerken üç değere bakılır İleri gerilim (VF) Akım geçerken diyot üzerinde kalan gerilim. Silikonda yaklaşık 0,7 V, Schottky’de 0,3–0,5 V. Kayıp: P = VF × I. Ters gerilim (VRRM) Dayanabileceği en yüksek ters gerilim. 24 V’luk sistemde en az 40–60 V sınıfı seç. İleri akım (IF) Sürekli taşıyabileceği akım. Çalışma akımının en az iki katını seç. Örnek: 1 A geçen silikon diyotta kayıp 0,7 V × 1 A = 0,7 W; aynı akımda 0,45 V’luk Schottky’de 0,45 W. Düşük gerilimli ve yüksek akımlı yerlerde Schottky bu yüzden tercih edilir.
Not: Deney: diyotu multimetrenin diyot kademesinde iki yönde ölç. Bir yönde 0,5–0,7 V, diğer yönde ‘OL’ görmelisin.
Slayt 37 · `d3-ornek1`
DERS 3 · ÇÖZÜMLÜ ÖRNEK 1 Kart 1 için ters polarite diyodu seçmek
1. Verilenler: giriş 24 V (en çok 29 V), kartın çektiği akım en çok 0,3 A.
2. Ters gerilim: ters bağlantıda diyot 29 V görür. Pay ile 40 V sınıfı yeterli.
3. Akım: 0,3 A’in en az iki katı. 1–3 A’lik bir Schottky rahat karşılar.
4. Kayıp: SS34’te 0,3 A’de VF ≈ 0,4 V. P = 0,4 × 0,3 = 0,12 W.
5. Karta ulaşan gerilim: 24 − 0,4 = 23,6 V. Regülatör için fark etmez.
6. Karar: SS34 (40 V, 3 A) uygundur. Akım büyürse 9 A’lik mosfet kartında aynı diyot 0,5 V × 9 A = 4,5 W harcardı. Büyük akımlarda diyot yerine MOSFET’li ters polarite koruması kullanılır.
Not: VF değeri akıma ve sıcaklığa göre değişir; datasheet’teki VF–IF eğrisinden kendi akımın için oku.
Slayt 38 · `d3-serbest`
DERS 3 · NASIL ÇALIŞIR Serbest geçiş diyodu: bobinin akımına yol verir +24 V Bobin Diyot Anahtar açıldı GND Röle, valf ve motor gibi yüklerin içinde bobin vardır. Bobin, içinden geçen akımın aniden kesilmesine izin vermez.

* Diyot yoksa: anahtar açıldığı anda bobin akımı sürdürmek için gerilimi yüzlerce volta çıkarır. MOSFET delinir.
* Diyot varsa: akım diyot üzerinden bobine geri döner ve sönerek biter. Turuncu noktalar bu dolaşımı gösteriyor.
Bağlantı: diyot bobine paralel, katodu artı hatta bakar. Normal çalışmada ters yönde kalır ve akım geçirmez.

Not: Hızlı bir Schottky ya da genel amaçlı hızlı diyot kullan. Diyotun akım değeri, yükün çalışma akımı kadar olmalı.
Slayt 39 · `d3-zener`
DERS 3 · ZENER Zener, gerilimi belirli bir değerde tutar Çıkış gerilimi Giriş gerilimi 3,3 V Zener olmasaydı Zener ile Zener ters yönde bağlanır. Üzerindeki gerilim Zener değerine ulaşana kadar akım geçirmez; ulaşınca iletime geçer ve gerilimi orada sabitler.
Şart: önünde akımı sınırlayan bir seri direnç olmalı; yoksa Zener fazla akımı kendi üzerine alır ve yanar.
Örnek, ADC pini koruması: gerilim bölücünün çıkışına 3,3 V’luk Zener (BZX84-C3V3) paralel bağlanır. Giriş 30 V’a çıksa bile pin 3,3 V civarında kalır.
Not: Zener değeri akıma göre biraz değişir ve küçük akımlarda tam 3,3 V’ta kırpmaz; hassas referans olarak kullanılmaz, koruma için yeterlidir.
Slayt 40 · `d3-ornek2`
DERS 3 · ÇÖZÜMLÜ ÖRNEK 2 24 V’luk sinyali Zener ile 3,3 V’luk girişe indirmek
1. Devre: 24 V sinyal, seri direnç, ardından GND’ye paralel 3,3 V Zener; işlemci pini Zener’in üstüne bağlı.
2. Zener akımını seç: düzgün kırpması için yaklaşık 2 mA.
3. Seri direnç: R = (24 − 3,3) / 2 mA = 10,35 kΩ. Standart 10 kΩ; akım 2,07 mA.
4. Güçler (24 V’ta): dirençte 20,7 V × 2,07 mA = 43 mW, Zener’de 3,3 V × 2,07 mA = 7 mW.
5. En kötü durum (30 V): akım 2,67 mA, dirençte 71 mW.
6. Karar: 10 kΩ 1206 direnç ve BZX84-C3V3. 0805’te 71 mW sınırın yarısını aşar. PLC girişi mantığı 24 V’luk bir sensör çıkışını işlemciye bağlamanın en basit yolu budur. Gürültülü ortamda Zener yerine optokuplör tercih edilir.
Not: Zener küçük akımlarda nominal değerinin biraz altında kırpar; pin için bu bir sorun değil, 3,3 V sınırı aşılmaz.
Slayt 41 · `d3-tvs`
DERS 3 · TVS TVS, besleme hattındaki ani darbeleri kırpar Darbe: 100 V ve üstü Kırpma seviyesi TVS ile hat gerilimi 24 V Zaman Panoda kontaktör ve valfler kapanırken besleme hattına kısa ama yüksek darbeler basar. TVS, hat ile GND arasına paralel bağlanır ve darbeyi kendi üzerinden GND’ye akıtır. Değer | Anlamı (SMBJ33A için) | VRWM | Normalde iletmediği gerilim: 33 V | VBR | İletime başladığı gerilim: yaklaşık 37 V | VC | Darbe sırasında hattın çıktığı en yüksek gerilim: yaklaşık 53 V |
Not: Sonuç: TVS’den sonraki parçalar (regülatör, kondansatör) en az VC değerine dayanmalı ya da kısa süreli bu gerilimi kaldırabilmeli. SMBJ33A değerlerini datasheet’ten doğrula.
Slayt 42 · `zener-tvs`
TEORİ · 3 Diyot, Zener ve TVS birbirinin yerine kullanılmaz Eleman | Ne yapar | Nerede kullanılır | Örnek parça | Schottky diyot | Akımı tek yönde geçirir | Ters polarite koruması, serbest geçiş | SS34 (40 V, 3 A) | Zener diyot | Ters yönde gerilimi sabit bir değerde tutar | Küçük akımlı sinyal sınırlama, ADC pini koruması | BZX84-C3V3 (3,3 V) | TVS diyot | Ani darbeyi çok hızlı kırpar, yüksek darbe gücü emer | Besleme ve konnektör girişleri | SMBJ33A (24 V hat için) | Zener sürekli ve küçük güçler için, TVS kısa süreli ve büyük darbeler için tasarlanır. TVS seçerken çalışma gerilimi (33 V) hattın en yüksek normal geriliminin üstünde olmalıdır.
Not: Hedef listesindeki madde: bu üçünün farkını ve nerede kullanıldığını kendi cümlelerinle anlatabilmek.
Slayt 43 · `koruma`
TEORİ · 3 24 V girişte koruma zinciri bu sırayla kurulur Sigorta Kısa devrede hattı keser. Çalışma akımının 1,5–2 katı seçilir. Ters polarite diyodu Kablo ters bağlanırsa akım geçmez. Seri Schottky. TVS Hat ile GND arasına paralel. Darbeleri kırpar. Kondansatör Dalgalanmayı süzer. 24 V hatta 50 V sınıfı kullan. Sıra önemlidir: sigorta en başta olmalı ki TVS kısa devre olursa hattı o kessin. Kart 1’de bu dört parçanın hepsi yer alacak.
Not: Panoda aynı kaynaktan kontaktör ve valfler de beslenir; onların kapanma darbeleri senin kartına gelir. TVS bu yüzden zorunludur.
Slayt 44 · `d3-ornek3`
DERS 3 · ÇÖZÜMLÜ ÖRNEK 3 Kart için sigorta değeri seçmek
1. Çalışma akımı: kartın normalde çektiği en yüksek akım 0,4 A.
2. Kural: sigorta değeri çalışma akımının 1,5–2 katı: 0,6–0,8 A.
3. Standart değer: bir üst standart değer 1 A.
4. Tip: girişte büyük kondansatör varsa açılış anında kısa süreli yüksek akım çekilir. Gecikmeli (T tipi) sigorta bu darbede atmaz.
5. Gerilim sınıfı: sigortanın anma gerilimi hat geriliminden yüksek olmalı (en az 32 V DC).
6. Karar: 1 A, gecikmeli, 63 V sınıfı SMD sigorta. Sigorta neyi korur? Sigorta kartı değil, kablolamayı ve kaynağı korur: kart içinde kısa devre olursa yangını önler. Hassas parçaları TVS ve akım sınırlı sürücüler korur.
Not: Kendini resetleyen sigortalar (PTC) da kullanılabilir, ama tepkileri yavaştır ve sıcak ortamda erken devreye girer.
Slayt 45 · `d3-soru`
DERS 3 · KENDİN ÇÖZ Kendin çöz: önce kâğıtta, sonra tıklayıp cevaba bak 1 2 A geçen, VF = 0,45 V olan Schottky diyotta ne kadar güç harcanır? P = 0,45 × 2 = 0,9 W. Küçük kılıf için fazla; büyük kılıf ve bakır alan gerekir. 2 24 V’luk pano hattına TVS seçiyorsun. VRWM 24 V mu olmalı, 33 V mu? 33 V. Hat normalde 28–29 V’a çıkabilir; 24 V’luk TVS sürekli iletime girip ısınır. 3 Röle bobinine paralel bağlanan diyotun katodu hangi uca bakar? Artı hatta. Normal çalışmada ters yönde kalmalı. Sunum modunda her tıklama bir cevabı açar. Üçünü de doğru çözdüysen bu dersin hesabı tamam.
Not: Bu üç soruyu açıklayarak cevaplayabiliyorsan hedef listesindeki “Diyot, Zener ve TVS’nin farkı” maddesi tamamdır.
Slayt 46 · `d3-soru2`
DERS 3 · EK SORULAR Ek sorular: kâğıtta çöz, sonra cevabı aç 1 12 V’tan 5,1 V’luk Zener ile 5 mA’lik bir kırpma devresi kuruyorsun. Seri direnç kaç olmalı? R = (12 − 5,1) / 5 mA = 1,38 kΩ; standart 1,5 kΩ (akım 4,6 mA). 2 24 V, 50 mA’lik bir röle bobinine serbest geçiş diyodu seçiyorsun. En az hangi akım ve ters gerilim? IF en az 50 mA (pay ile 100 mA ve üstü), VRRM en az 40 V. 3 3 A geçen, VF = 0,5 V olan bir Schottky’de kayıp nedir? Ne anlama gelir? 1,5 W. Küçük kılıf yetmez; büyük kılıf ve geniş bakır alan gerekir. Çözümünü bana yazarsan adımlarını kontrol ederim.
Not: Bu sorularda tek doğru parça yok; önemli olan sınır değerleri doğru belirlemek.
Slayt 47 · `d4`
DERS 4 MOSFET: işlemcinin 3,3 V’u ile 24 V’luk yükü sürmek. Bu dersin sonunda bir MOSFET’i datasheet’ten seçebilecek, kaybını hesaplayabilecek ve sürme devresini kurabileceksin.
Not: Süre: yaklaşık 60 dakika. Bu ders, EtherCAT mosfet kartının da temelidir.
Slayt 48 · `d4-nedir`
DERS 4 · KAVRAM MOSFET, gerilimle açılıp kapanan bir vanadır Gate (G) Vananın kolu. Gerilime bakar; sürekli akım çekmez. Bu yüzden işlemci pini doğrudan sürebilir. Drain (D) Akımın girdiği uç. N-kanal MOSFET’te yük buraya bağlanır. Source (S) Akımın çıktığı uç. N-kanalda GND’ye bağlanır. Gate gerilimi her zaman source’a göre ölçülür (VGS). Transistörden (BJT) farkı: BJT’yi açık tutmak için sürekli akım vermek gerekir; MOSFET’i açık tutmak için yalnızca gerilim yeter. Ayrıca açıkken üzerinde çok az gerilim kalır, bu yüzden büyük akımlarda daha az ısınır.
Not: Bu sunumda yalnızca N-kanal, kanal oluşturmalı (enhancement) MOSFET’i işliyoruz; güç anahtarlamada kullanılan tip budur.
Slayt 49 · `d4-acik`
DERS 4 · NASIL ÇALIŞIR Gate’te gerilim yoksa kapalı, varsa açık +24 V +24 V VGS = 0 V VGS = 3,3 V Kapalı: lamba sönük Açık: lamba yanıyor

* VGS = 0 V: drain ile source arası açık devre gibidir. Akım geçmez, yük çalışmaz.
* VGS yeterince yüksek: drain ile source arası küçük bir direnç (RDS(on)) gibi davranır. Akım yükten ve MOSFET’ten geçip GND’ye iner. Yük artı hatta, MOSFET eksi tarafta durur. Buna low-side anahtarlama denir ve N-kanal MOSFET ile en kolay bağlantı budur.

Not: MOSFET tam açık ya da tam kapalı kullanılır. Yarı açık bölgede hem akım hem gerilim taşır ve çok ısınır.
Slayt 50 · `mosfet`
TEORİ · 4 MOSFET, gerilimle kontrol edilen bir anahtardır

* Gate (G): kontrol ucu. Sürekli akım çekmez, gerilime bakar.
* Drain (D): yükün bağlandığı uç.
* Source (S): N-kanalda GND’ye giden uç. Gate ile source arasına yeterli gerilim verilince drain–source arası küçük bir direnç gibi davranır ve yük çalışır. Değer | Datasheet’te neye bakılır | VDS | Dayanacağı en yüksek gerilim. 24 V için en az 40 V | ID | Sürekli taşıyacağı akım | RDS(on) | Açıkken direnci. Hangi VGS için verildiğine bak | VGS(th) | İletimin başladığı eşik. Anahtarlama gerilimi değildir |

Not: N-kanal MOSFET yükün eksi tarafını anahtarlar (low-side). Artı tarafı anahtarlamak için P-kanal ya da hazır high-side anahtar gerekir; o konu Aşama 3’te.
Slayt 51 · `mosfet-hesap`
TEORİ · 4 3,3 V ile sürülen MOSFET’te eşik gerilimine değil RDS(on) satırına bakılır Tuzak VGS(th) = 1–2 V yazması, MOSFET’in 3,3 V’ta tam açıldığı anlamına gelmez. O değer yalnızca 250 µA gibi çok küçük bir akımın başladığı noktadır. Doğru kontrol Datasheet’te RDS(on) değeri VGS = 2,5 V ya da 4,5 V için verilmiş mi? Verilmişse parça ‘logic-level’dir ve 3,3 V ile sürülebilir. P = I² × RDS(on) Kayıp hesabı 2 A ve 50 mΩ için: 2² × 0,05 = 0,2 W. 3 A’de 0,45 W olur. Küçük SOT-23 kılıf kabaca 0,3 W’a kadar güvenle çalışır. 3 A’lik yük için daha büyük kılıf ya da daha düşük RDS(on) gerekir.
Not: Ödev: seçtiğin bir MOSFET’in datasheet’ini aç, RDS(on) satırını bul, 1 A ve 2 A için kaybı hesapla.
Slayt 52 · `d4-kayip`
DERS 4 · ÇÖZÜMLÜ ÖRNEK 2 A’lik yük: MOSFET ne kadar ısınır?
1. Verilenler: yük akımı 2 A, RDS(on) = 50 mΩ (VGS = 4,5 V’ta), kılıf SOT-23.
2. Kayıp: P = I² × RDS(on) = 2² × 0,05 = 0,2 W.
3. Sıcaklık artışı: ΔT = P × RθJA. SOT-23 için tipik RθJA ≈ 250 °C/W: 0,2 × 250 = 50 °C.
4. Çip sıcaklığı: pano içi 45 °C ise 45 + 50 = 95 °C. Sınırın (150 °C) altında ama sıcak.
5. Karar: çalışır. 3 A’de kayıp 0,45 W, artış 112 °C olur: daha büyük kılıf gerekir. RθJA nedir? Çipten ortama ısıl direnç. Watt başına kaç derece ısındığını söyler. Datasheet’in “Thermal” bölümündedir; PCB’deki bakır alan büyüdükçe düşer.
Not: RDS(on) sıcaklıkla artar (150 °C’de yaklaşık 1,5 katı). Sınıra yakın tasarımda hesabı sıcak değerle tekrarla.
Slayt 53 · `d4-ornek2`
DERS 4 · ÇÖZÜMLÜ ÖRNEK 2 24 V, 1 A’lik valf için MOSFET seçmek
1. Gerilim: hat 29 V’a çıkabilir, darbeler var. VDS en az 40 V, tercihen 60 V.
2. Akım: yük 1 A. ID en az 2 A olan bir parça.
3. Sürme: gate 3,3 V ile sürülecek. RDS(on) değeri VGS = 2,5 V ya da 4,5 V için verilmiş olmalı.
4. Kayıp hedefi: RDS(on) ≤ 100 mΩ seçilirse P = 1² × 0,1 = 0,1 W.
5. Sıcaklık: SOT-23’te 0,1 W × 250 °C/W = 25 °C artış. Rahat.
6. Karar: 60 V, logic-level, RDS(on) ≤ 100 mΩ, SOT-23 kılıflı bir N-kanal MOSFET. Yanına serbest geçiş diyodu. Arama filtresi Distribütör sitesinde bu dört değeri filtre olarak gir: VDS ≥ 60 V, ID ≥ 2 A, RDS(on) @ 4,5 V ≤ 100 mΩ, kılıf SOT-23. Çıkanlardan stokta olan ve ucuz olanı seç.
Not: Seçtiğin parçanın datasheet’inde RDS(on) satırını kendi gözünle doğrula; filtre sonuçları bazen 10 V değerini gösterir.
Slayt 54 · `d4-ornek3`
DERS 4 · ÇÖZÜMLÜ ÖRNEK 3 Tersten hesap: bu MOSFET en fazla kaç amper taşır?
1. Verilenler: RDS(on) = 50 mΩ, SOT-23 (250 °C/W), pano içi 45 °C, çip sıcaklığı 105 °C’yi geçmesin.
2. İzin verilen artış: 105 − 45 = 60 °C.
3. İzin verilen kayıp: P = ΔT / RθJA = 60 / 250 = 0,24 W.
4. En yüksek akım: I = √(P / RDS(on)) = √(0,24 / 0,05) = √4,8 ≈ 2,2 A.
5. Karar: datasheet’te ID = 5 A yazsa bile bu kılıfta ve bu ortamda sürekli 2,2 A’den fazlasını taşıtma. Datasheet’teki ID yanıltır ID değeri ideal soğutma koşulunda verilir. Gerçek sınırı her zaman ısı hesabı belirler. Mosfet kartında 9 A için büyük kılıf seçilmesinin nedeni budur.
Not: RDS(on) sıcakken arttığı için gerçek sınır biraz daha düşüktür; %20–30 pay bırak.
Slayt 55 · `d4-devre`
DERS 4 · DEVRE Low-side anahtar devresinde her parçanın bir görevi var +24 V YÜK D1 MOSFET GPIO R1 100 Ω R2 10 kΩ GND

* R1, 100 Ω: gate’e seri. Çınlamayı ve işlemci pininden çekilen ani akımı sınırlar.
* R2, 10 kΩ: gate’i GND’ye çeker. İşlemci resetteyken yük kapalı kalır.
* D1: endüktif yüklerde kapanma darbesini söndürür (Ders 3). Katodu artı hatta bakar.
* Yük: artı hat ile drain arasında. R1 ile R2 bir gerilim bölücü oluşturur: gate’e 3,3 × 10 / 10,1 = 3,27 V ulaşır. Kayıp önemsizdir.

Not: R2 unutulursa işlemci açılırken gate havada kalır ve yük kendiliğinden çalışabilir. Makinede bu bir valfin istem dışı açılması demektir.
Slayt 56 · `d4-gate`
DERS 4 · AYRINTI Gate bir kondansatör gibi davranır Neden? Gate, kanaldan ince bir yalıtkanla ayrılmıştır; bu yapı küçük bir kondansatördür. MOSFET’i açmak, bu kondansatörü doldurmak demektir. Sonucu R1 ile gate kapasitesi bir RC oluşturur (Ders 2). 100 Ω ve 1 nF için τ = 0,1 µs. Aç/kapa işlerinde bu gecikme önemsizdir. Ne zaman önemli? Hızlı PWM’de. Geçiş sırasında MOSFET yarı açık kalır ve ısınır. Yüksek frekansta gate sürücü entegresi gerekir; bu konu Aşama 3’te. Datasheet’te bu kapasite “Qg” (gate yükü) ya da “Ciss” olarak verilir. Kart 1’deki aç/kapa çıkışı için bakmana gerek yok; var olduğunu bilmen yeterli.
Not: Statik elektriğe duyarlılığın nedeni de bu ince yalıtkandır: MOSFET’e çıplak elle dokunmadan önce topraklı bir yüzeye dokun.
Slayt 57 · `d4-soru`
DERS 4 · KENDİN ÇÖZ Kendin çöz: önce kâğıtta, sonra tıklayıp cevaba bak 1 1,5 A’lik yük, RDS(on) = 80 mΩ. Kayıp nedir? P = 1,5² × 0,08 = 0,18 W. 2 Datasheet’te VGS(th) = 2 V, RDS(on) yalnızca VGS = 10 V için verilmiş. 3,3 V ile sürülür mü? Hayır. 3,3 V’ta tam açılacağının garantisi yok; logic-level bir parça seç. 3 Gate’teki 10 kΩ pull-down direnci unutulursa ne olur? İşlemci açılırken gate havada kalır; yük kendiliğinden çalışabilir. Sunum modunda her tıklama bir cevabı açar. Üçünü de doğru çözdüysen bu dersin hesabı tamam.
Not: Ödev: bir logic-level MOSFET’in datasheet’ini aç, VDS, ID ve RDS(on) (VGS = 4,5 V) değerlerini bulup not et.
Slayt 58 · `d4-soru2`
DERS 4 · EK SORULAR Ek sorular: kâğıtta çöz, sonra cevabı aç 1 24 V, 60 W’lık bir LED şeridi sürülecek. Akım nedir? RDS(on) = 30 mΩ ise kayıp? I = 60 / 24 = 2,5 A. Kayıp 2,5² × 0,03 ≈ 0,19 W. 2 Kayıp 0,5 W, RθJA = 100 °C/W, ortam 50 °C. Çip sıcaklığı? 50 + 0,5 × 100 = 100 °C. 3 İzin verilen kayıp 0,3 W, RDS(on) = 100 mΩ. En yüksek akım? I = √(0,3 / 0,1) ≈ 1,73 A. Çözümünü bana yazarsan adımlarını kontrol ederim.
Not: Üç soruyu da çözdüysen kendi yükün için MOSFET seçmeye hazırsın.
Slayt 59 · `d5`
DERS 5 Regülatör ve datasheet: 24 V’tan temiz 3,3 V elde etmek. Bu dersin sonunda LDO ile buck arasında seçim yapabilecek ve bir regülatör datasheet’inden kendi devreni çıkarabileceksin.
Not: Süre: yaklaşık 60 dakika, artı bir datasheet’i baştan sona okumak için 1–2 saat.
Slayt 60 · `d5-neden`
DERS 5 · KAVRAM Regülatör, değişken girişten sabit çıkış üretir Sorun Panodaki “24 V” aslında 19–29 V arasında gezer ve üzerinde darbeler vardır. İşlemci ise 3,3 V ister ve yaklaşık ±%10’dan fazla sapmaya dayanmaz. Çözüm Regülatör çıkışını sürekli ölçer ve giriş ya da yük değişse bile çıkışı sabit tutar. Buna geri besleme denir. İki tür Doğrusal (LDO): fazlayı ısıya çevirir. Anahtarlamalı (buck): gerilimi verimli biçimde dönüştürür. Seçimi belirleyen şey güç kaybıdır; o yüzden önce LDO’nun kaybını hesaplayacağız.
Not: 24 V’luk endüstriyel beslemelerde tolerans genellikle −%15 / +%20 olarak tanımlanır: 20,4–28,8 V.
Slayt 61 · `d5-ldo`
DERS 5 · ÇÖZÜMLÜ ÖRNEK LDO ile 24 V’tan 3,3 V: neden olmaz? 1. LDO nasıl çalışır? Giriş ile çıkış arasında ayarlı bir direnç gibi davranır; fazla gerilimi kendi üzerinde düşürür.
2. Üzerindeki gerilim: 24 − 3,3 = 20,7 V.
3. Kayıp: P = (Vin − Vout) × I = 20,7 V × 0,1 A = 2,07 W.
4. Yüke giden güç: 3,3 V × 0,1 A = 0,33 W. Verim: 0,33 / 2,4 = %14.
5. Karar: 2 W’ı küçük bir kılıf atamaz (SOT-223 bile yaklaşık 1 W ile sınırlıdır). LDO uygun değil. LDO ne zaman iyi? Fark küçükken: 5 V’tan 3,3 V’a 100 mA’de kayıp yalnızca 0,17 W. Gürültüsü düşük olduğu için analog devreleri beslemede tercih edilir.
Not: Verim kısayolu: LDO’da verim yaklaşık Vout / Vin’dir. 3,3 / 24 = %14.
Slayt 62 · `d5-buck`
DERS 5 · NASIL ÇALIŞIR Buck regülatör gerilimi kıyarak düşürür 1 Anahtar Girişi saniyede yüz binlerce kez açıp kapatır. Açık kalma oranı (doluluk) çıkış gerilimini belirler. 2 Bobin Kıyılmış gerilimi yumuşatır: anahtar açıkken enerji depolar, kapalıyken yüke verir. 3 Kondansatör Kalan dalgalanmayı süzer. Çıkışta düzgün 3,3 V kalır. 4 Geri besleme İki dirençli bir bölücü çıkışı ölçer; entegre doluluğu buna göre ayarlar. Doluluk oranı: D ≈ Vout / Vin = 3,3 / 24 ≈ %14. Anahtar zamanın yalnızca %14’ünde açıktır; ısıya çevrilen enerji çok azdır ve verim %85–90’a çıkar.
Not: Anahtar ve diyot genellikle entegrenin içindedir; dışarıda bobin, giriş ve çıkış kondansatörleri ve geri besleme dirençleri kalır.
Slayt 63 · `d5-ornek2`
DERS 5 · ÇÖZÜMLÜ ÖRNEK 2 Buck regülatör 24 V’tan ne kadar akım çeker?
1. Verilenler: çıkış 3,3 V ve 0,3 A, verim %88, giriş 24 V.
2. Çıkış gücü: 3,3 × 0,3 = 0,99 W.
3. Giriş gücü: çıkış gücü / verim = 0,99 / 0,88 = 1,13 W.
4. Giriş akımı: 1,13 W / 24 V = 47 mA.
5. Kayıp: 1,13 − 0,99 = 0,14 W. Aynı işi LDO 6,2 W kayıpla yapardı.
6. Sonuç: 3,3 V tarafında 300 mA çeken kart, 24 V tarafında yalnızca 47 mA çeker. Devreye almada kullan Kart 1’i ilk çalıştırırken akım sınırını 50 mA’e ayarlamanın nedeni bu hesap. Kaynak 100 mA gösteriyorsa bir yerde sorun vardır.
Not: Buck’ta güç korunur: gerilim düşerken akım artar. Giriş akımı, çıkış akımından küçüktür.
Slayt 64 · `regulator`
TEORİ · 5 24 V’tan 3,3 V’a doğrusal regülatörle inilmez LDO (doğrusal) P = (Vin − Vout) × I Fazla gerilimi ısıya çevirir. 24 V’tan 3,3 V’a, 100 mA’de: 20,7 V × 0,1 A = 2,07 W ısı. Küçük bir kılıf bunu atamaz. Buck (anahtarlamalı) Verim ≈ %85–90 Gerilimi anahtarlayarak dönüştürür. Aynı yükte kayıp yaklaşık 0,05 W. Bedeli: bobin, daha çok parça ve yerleşime duyarlılık. Kural: giriş ile çıkış arasındaki fark büyükse buck kullan. Fark küçükse ve gürültü önemliyse (örneğin 5 V’tan 3,3 V’a analog besleme) LDO yeterlidir.
Not: Kart 1’de 36 V girişe dayanan bir buck entegresi kullanılacak. 24 V’luk panoda gerilim 28 V’a çıkabildiği için 28 V sınırlı entegreler yeterli pay bırakmaz.
Slayt 65 · `datasheet`
TEORİ · 5 Bir datasheet altı bölümde okunur 1 · İlk sayfa Parça ne işe yarar, temel sınırları nedir. Aradığın parça mı, buradan anlaşılır. 2 · Absolute Maximum Aşılırsa parça bozulur. Tasarım değeri değildir; bu sınırlara yaklaşma. 3 · Recommended Operating Parçanın çalışması gereken aralık. Tasarımı buna göre yap. 4 · Electrical Characteristics Her değerin yanındaki test koşuluna bak: hangi akımda, hangi sıcaklıkta ölçülmüş? 5 · Typical Application Örnek devre. İlk tasarımında parça değerleriyle birlikte aynen al. 6 · Layout ve paket Önerilen yerleşim ve footprint ölçüleri. PCB çizerken açık dursun.
Not: Hedef: bir regülatör datasheet’ini baştan sona okumak. Takıldığın bölümü bana gönder, Türkçe açıklayayım.
Slayt 66 · `d5-okuma`
DERS 5 · ÇÖZÜMLÜ ÖRNEK Bir buck datasheet’inden devreyi çıkarmak
1. Giriş aralığı: “Recommended” tablosunda VIN en az 30 V’u kapsıyor mu? 36 V sınıfı bir parça seç.
2. Çıkış akımı: ihtiyacın 0,3–0,5 A; 1–2 A’lik bir parça rahat karşılar.
3. Geri besleme gerilimi (VFB): örneğin 0,6 V. Çıkış formülü: Vout = VFB × (1 + R1 / R2).
4. Dirençler: R1 = 100 kΩ, R2 = 22,1 kΩ için 0,6 × (1 + 4,52) = 3,31 V.
5. Bobin ve kondansatörler: “Typical Application” tablosundaki 3,3 V satırını aynen al.
6. Yerleşim: “Layout” bölümündeki örnek çizimi PCB’de taklit et. Hedef listesi maddesi Seçtiğin regülatörün datasheet’ini baştan sona oku ve bu altı değeri bir kâğıda yaz. Anlamadığın bölümü bana gönder.
Not: VFB değeri entegreye göre değişir (0,6 V, 0,765 V, 0,8 V, 1,0 V yaygındır); kendi parçanın değerini kullan.
Slayt 67 · `d5-ornek3`
DERS 5 · ÇÖZÜMLÜ ÖRNEK 3 Geri besleme dirençlerini 5 V çıkış için hesaplamak
1. Formül: Vout = VFB × (1 + R1 / R2). Tersten: R1 = R2 × (Vout / VFB − 1).
2. Verilenler: VFB = 0,6 V, R2 = 22,1 kΩ, istenen çıkış 5 V.
3. R1: 22,1 × (5 / 0,6 − 1) = 22,1 × 7,33 = 162 kΩ.
4. Standart değer: 162 kΩ %1’lik seride vardır.
5. Sağlama: 0,6 × (1 + 162 / 22,1) = 0,6 × 8,33 = 5,0 V.
6. Tolerans: %1’lik dirençlerle çıkış yaklaşık ±%2 oynar. Geri beslemede %5’lik direnç kullanma. Tanıdık geldi mi? Geri besleme ağı, Ders 1’deki gerilim bölücünün ta kendisidir: çıkışı VFB seviyesine böler. Entegre, bölücünün çıkışını 0,6 V’ta tutacak şekilde çalışır.
Not: R2’yi datasheet’in önerdiği aralıkta seç (genellikle 10–100 kΩ); çok büyük değerler gürültüye duyarlı olur.
Slayt 68 · `d5-soru`
DERS 5 · KENDİN ÇÖZ Kendin çöz: önce kâğıtta, sonra tıklayıp cevaba bak 1 LDO ile 5 V’tan 3,3 V’a, 200 mA’de kayıp nedir? P = 1,7 × 0,2 = 0,34 W. Uygun bir kılıfla sorun olmaz. 2 12 V’tan 3,3 V’a inen buck’ın doluluk oranı yaklaşık kaçtır? D ≈ 3,3 / 12 = %27,5. 3 En yüksek giriş gerilimi 28 V olan bir entegre, 24 V’luk panoda kullanılır mı? Önerilmez. Hat 28,8 V’a çıkabilir ve darbeler vardır; 36 V ve üstü seç. Sunum modunda her tıklama bir cevabı açar. Üçünü de doğru çözdüysen bu dersin hesabı tamam.
Not: Beş dersin de sorularını çözdüysen teori bloğu bitti. Sırada pratik var.
Slayt 69 · `d5-soru2`
DERS 5 · EK SORULAR Ek sorular: kâğıtta çöz, sonra cevabı aç 1 Buck çıkışı 3,3 V ve 0,5 A, verim %90, giriş 12 V. Giriş akımı nedir? Çıkış 1,65 W, giriş 1,83 W; akım ≈ 153 mA. 2 VFB = 0,8 V, R2 = 10 kΩ. 3,3 V çıkış için R1 kaç olmalı? R1 = 10 × (3,3 / 0,8 − 1) = 31,25 kΩ; %1 serisinde 31,6 kΩ (çıkış 3,33 V). 3 LDO ile 12 V’tan 5 V’a, 300 mA’de kayıp nedir? Uygun mu? 7 V × 0,3 A = 2,1 W. Küçük kılıf için fazla; buck kullan. Çözümünü bana yazarsan adımlarını kontrol ederim.
Not: Beş dersin ek sorularını da çözdüysen teori bloğu sağlam biçimde bitti.
Slayt 70 · `d6`
DERS 6 Şema çizimi: devreyi başkasının okuyabileceği biçimde anlatmak. Bu dersin sonunda temel sembolleri tanıyacak, bir devreyi kurallarına göre kâğıda çizebilecek ve hazır bir şemayı okuyabileceksin.
Not: Süre: yaklaşık 45 dakika. Kâğıt ve kalemle çiz; KiCad’e geçmeden önce elle çizmek kuralları oturtur.
Slayt 71 · `d6-semboller`
DERS 6 · SEMBOLLER Dokuz sembol, bu aşamadaki bütün devreleri çizmeye yeter Direnç (R) Kondansatör (C) Diyot (D) LED Zener MOSFET (Q) GND Besleme Bağlantı
Referans harfleri: her parçaya bir harf ve numara verilir: R1, C3, D2, Q1, U1 (entegre), J1 (konnektör). Yanına değeri yazılır: “R1 10 kΩ”.
Yön önemli olan semboller: diyot, LED ve Zener’de çizgili uç katottur; MOSFET’te gate soldaki ayrı uçtur. Direnç ve seramik kondansatörde yön yoktur.
Not: Bu sunumdaki direnç sembolü dikdörtgendir (Avrupa/IEC gösterimi). Zikzak çizgi (ABD gösterimi) ile aynı anlama gelir; KiCad’de ikisi de bulunur.
Slayt 72 · `d6-gercek1`
DERS 6 · GERÇEK GÖRÜNÜŞ Pasif elemanlar kart üzerinde böyle görünür Delikli direnç Bej gövde, renk bantları değeri verir. Breadboard’da bunu kullanırsın. SMD direnç Siyah yüz, gümüş uçlar. Üstünde kod yazar: 103 = 10 kΩ. Seramik kondansatör Kahverengi ya da bej, üstü yazısız. Yönü yoktur. Elektrolitik kondansatör Silindir. Şeritli taraf ve kısa bacak eksidir. Güç bobini Koyu kare blok. Buck regülatörün yanında durur. SMD kodu: ilk iki rakam değer, üçüncü rakam sıfır sayısıdır. 103 = 10 ve üç sıfır = 10 000 Ω. 472 = 4,7 kΩ. Seramik kondansatörlerde yazı olmadığı için şeritten çıkarınca karıştırma.
Not: Çizimler ölçekli değildir: 0805 direnç 2 × 1,25 mm, elektrolitik kondansatör ise 5–10 mm çapındadır.
Slayt 73 · `d6-gercek2`
DERS 6 · GERÇEK GÖRÜNÜŞ Yarı iletkenlerde yön işaretini bulmak gerekir Diyot (SMA) Siyah gövde. Açık renkli çizgi katodu gösterir. TVS (SMB) Diyota benzer, daha iridir. Çizgili uç yine katottur. LED Uzun bacak anot (artı), kısa bacak ve düz kenar katottur. MOSFET (SOT-23) Üç bacaklı küçük kılıf. Bacak sırası datasheet’ten okunur. Entegre (SOIC-8) Nokta ya da çentik 1 numaralı bacağı gösterir. Kural: şemadaki sembolün katot çizgisi, parçanın üzerindeki çizgiye ve PCB serigrafisindeki işarete karşılık gelir. Üçü aynı yöne bakmıyorsa parça ters takılmıştır.
Not: SMD LED’lerde katot genellikle alt yüzdeki yeşil işaret ya da köşedeki kesikle gösterilir; üreticiye göre değişir, datasheet’e bak.
Slayt 74 · `d6-gercek3`
DERS 6 · GERÇEK GÖRÜNÜŞ Kart 1’deki büyük parçalar Vidalı klemens Kablo alttan girer, vida üstten sıkılır. 5,08 mm aralık. SMD sigorta Beyaz seramik gövde, gümüş uçlar. Yönü yoktur. ESP32 modülü Metal kapak altında işlemci, üstte anten izi, kenarlarda lehim pedleri. Pin başlık 2,54 mm aralıklı pinler. Programlayıcı ve ölçüm için. Kılıf boyutları: 0603 = 1,6 × 0,8 mm, 0805 = 2,0 × 1,25 mm, 1206 = 3,2 × 1,6 mm. İlk kartında elle lehim için 0805 ve üstünü seç.
Not: Parçaları sipariş ettiğinde her birini bu slaytlarla karşılaştır ve yön işaretini bul; lehimden önce yapılacak en ucuz kontrol budur.
Slayt 75 · `d6-kul-r`
DERS 6 · KULLANIM ALANLARI Direnç tek parça, altı farklı görev Görev | Ne yapar | Tipik değer | Karttaki örnek | Akım sınırlama | LED ya da girişten geçen akımı belirler | 330 Ω – 10 kΩ | Gösterge LED’i | Pull-up / pull-down | Boşta kalan hattı belirli bir seviyede tutar | 10 kΩ | EN pini, MOSFET gate’i | Gerilim bölücü | Gerilimi ölçülebilir seviyeye indirir | 10 – 100 kΩ | 24 V’u ADC ile ölçme | Seri sönümleme | Hızlı sinyalde çınlamayı azaltır | 22 – 100 Ω | Gate direnci, SPI saat hattı | Akım ölçme (şönt) | Üzerindeki küçük gerilimden akım hesaplanır | 10 – 100 mΩ | Yük akımı ölçümü | Geri besleme | Regülatörün çıkış gerilimini ayarlar | 10 – 200 kΩ, %1 | Buck’ın FB bölücüsü | Şemada bir direnç gördüğünde önce görevini sor. Değeri görevini ele verir: 10 kΩ çoğunlukla pull-up, 100 Ω’un altı sönümleme, miliohm’lar akım ölçümüdür.
Not: Şönt ve geri besleme dirençlerinde tolerans önemlidir (%1); LED ve pull-up dirençlerinde %5 yeter.
Slayt 76 · `d6-kul-c`
DERS 6 · KULLANIM ALANLARI Kondansatörün türü, kullanılacağı yeri belirler Tür | Tipik değer | Nerede kullanılır | Dikkat | Seramik, küçük | 100 nF | Dekuplaj: her entegrenin her güç pininin hemen yanında | Pine ne kadar yakınsa o kadar etkili | Seramik, büyük | 1 – 22 µF | Regülatör giriş ve çıkışı, modül beslemesi | Gerilim arttıkça gerçek kapasitesi düşer | Seramik, hassas (C0G) | 10 – 33 pF | Kristal yük kondansatörü, zamanlama | Değeri sıcaklıkla değişmez | Elektrolitik | 47 – 1000 µF | Besleme girişinde enerji deposu, kısa kesintileri köprüleme | Kutupludur; sıcakta ömrü kısalır | Polimer / tantal | 10 – 220 µF | Az yerde büyük kapasite, regülatör çıkışı | Ters ve aşırı gerilime dayanıksız | Film | 1 nF – 1 µF | Şebeke gerilimi, hassas zamanlama, ses | Büyük ve pahalı | Özet: seramik hızlıdır ve entegrelerin ani akımını karşılar; elektrolitik yavaştır ama çok enerji depolar. Besleme girişinde ikisi yan yana durur.
Not: Kart 1’de dört tür görevin hepsi var: 100 nF dekuplaj, 10–22 µF regülatör çıkışı, 47 µF giriş deposu ve EN pinindeki 1 µF zamanlama.
Slayt 77 · `d6-kul-d`
DERS 6 · KULLANIM ALANLARI Diyotlar, MOSFET ve bobin nerede kullanılır Parça | Nerede kullanılır | Karttaki örnek | Schottky diyot | Ters polarite koruması, serbest geçiş, buck regülatör | Girişteki SS34 | Sinyal diyodu | Küçük akımlı kırpma, küçük röle bobini | 1N4148 | Zener | Giriş pinini sınırlama, basit gerilim referansı | ADC girişinde 3,3 V Zener | TVS | Besleme ve haberleşme hatlarında darbe koruması | 24 V girişte SMBJ33A | LED | Durum göstergesi, optokuplörün içinde ışık kaynağı | PWR ve ERR LED’leri | N-kanal MOSFET | Yük anahtarlama, kayıpsız ters polarite koruması | Çıkış anahtarı | Güç bobini | Buck regülatörde enerji depolama | L1, 10 µH | Ferrit boncuk | Yüksek frekanslı gürültüyü besleme hattından süzme | Analog besleme girişi |
Not: Ferrit boncuk şemada bobin gibi çizilir ama görevi farklıdır: enerji depolamaz, gürültüyü ısıya çevirir.
Slayt 78 · `d6-kul-k1`
DERS 6 · KULLANIM ALANLARI Kart 1’de aynı tür parça farklı işler yapar Parça | Değer | Görevi | Giriş kondansatörü | 47 µF elektrolitik | Enerji deposu: darbeleri ve kısa kesintileri yumuşatır | Buck çıkış kondansatörü | 22 µF seramik | Anahtarlama dalgalanmasını süzer | ESP32 yanındaki kondansatör | 100 nF + 10 µF | Dekuplaj: WiFi anındaki ani akımı karşılar | EN pini kondansatörü | 1 µF seramik | Zamanlama: açılışı geciktirir | EN pini direnci | 10 kΩ | Pull-up: pini 3,3 V’ta tutar | Gate dirençleri | 100 Ω ve 10 kΩ | Sönümleme ve pull-down | LED dirençleri | 1 kΩ | Akım sınırlama | FB dirençleri | 100 kΩ ve 22,1 kΩ | Geri besleme: çıkışı 3,3 V’a ayarlar |
Not: Kart 1’in şemasını çizerken her parçanın yanına görevini de yazabiliyorsan bu dersin amacına ulaştın.
Slayt 79 · `d6-kul-soru`
DERS 6 · KENDİN ÇÖZ Bu parça burada ne iş yapıyor? 1 Bir entegrenin güç pininin hemen yanında 100 nF seramik kondansatör var. Görevi nedir? Dekuplaj: entegrenin ani akım ihtiyacını karşılar, besleme gürültüsünü azaltır. 2 24 V girişinde TVS’den sonra 470 µF elektrolitik kondansatör var. Neden seramik değil? Enerji deposu gerekir; bu kapasite seramikte çok yer tutar ve pahalıdır. Yanına 100 nF seramik de konur. 3 Buton pininden 3,3 V’a 10 kΩ, GND’ye 100 nF bağlı. İkisinin görevi nedir? Direnç pull-up, kondansatör titreşim filtresi (τ = 1 ms). Bir şemadaki her parça için bu soruyu cevaplayabiliyorsan şemayı okuyabiliyorsun demektir.
Not: Ödev: bir geliştirme kartının şemasında on parça seç ve her birinin görevini bir kelimeyle yaz.
Slayt 80 · `d6-kurallar`
DERS 6 · KURALLAR Altı kural şemayı okunur kılar 1 · Güç yukarıda, GND aşağıda Besleme sembolleri yukarıya, GND sembolleri aşağıya bakar. Akım sayfada yukarıdan aşağıya akar. 2 · Sinyal soldan sağa Girişler solda, çıkışlar sağda. Okuyan kişi devreyi yazı gibi soldan sağa izler. 3 · Nokta varsa bağlı İki tel bir noktayla birleşiyorsa bağlıdır; noktasız kesişen teller bağlı değildir. Dörtlü kesişim çizme, T biçiminde bağla. 4 · Referans ve değer Her parçanın yanında adı ve değeri yazar: R1 10 kΩ, C2 100 nF. Değersiz parça bırakma. 5 · Uzun tel yerine etiket Besleme ve GND için sembol, uzak bağlantılar için hat adı kullan. Sayfayı boydan boya geçen tel çizme. 6 · Blok blok çiz Besleme, işlemci, çıkış ayrı gruplar olsun ve her grubun üstünde başlığı yazsın.
Not: Bu kurallar zorunluluk değil, alışkanlıktır; ama herkes bunlara uyduğu için uymayan şema zor okunur.
Slayt 81 · `d6-adim1`
DERS 6 · ADIM ADIM Low-side anahtar devresini çizmek: önce anahtar, sonra yük Q1 MOSFET GND G D S
Adım 1: devrenin merkezindeki parçayı sayfanın ortasına koy. Source’u aşağıya, GND’ye bağla. +24 V YÜK Q1 MOSFET GND
Adım 2: ana akım yolunu çiz: besleme yukarıda, yük drain ile besleme arasında. Yol yukarıdan aşağıya düz insin.
Not: Her zaman önce ana akım yolunu (büyük akımın geçtiği yolu) çiz; kontrol tarafı ondan sonra gelir.
Slayt 82 · `d6-adim2`
DERS 6 · ADIM ADIM Sonra kontrol tarafı, en son koruma ve etiketler +24 V YÜK Q1 GPIO R1 100 Ω R2 10 kΩ GND
Adım 3: kontrol sinyali soldan gelir. Gate’e seri R1, gate’ten GND’ye R2. Bağlantı noktasına nokta koy. +24 V YÜK D1 SS34 Q1 OUT1 R1 100 Ω R2 10 kΩ GND
Adım 4: koruma diyodunu yüke paralel ekle, katot yukarıda. Her parçaya referans ve değer yaz, sinyale anlamlı bir ad ver (OUT1).
Not: Bitince kontrol et: her parçanın referansı ve değeri var mı, her bağlantı noktasında nokta var mı, havada kalan uç var mı?
Slayt 83 · `d6-okuma`
DERS 6 · ŞEMA OKUMA Hazır bir şemayı dört soruyla oku 1 Besleme nereden giriyor? Giriş konnektörünü ve besleme sembollerini bul. Kaç farklı gerilim var: 24 V, 5 V, 3,3 V? 2 GND’ler nerede? Her bloğun GND’ye nasıl döndüğünü izle. Birden fazla GND sembolü varsa (güç, analog) nedenini sor. 3 Sinyal hangi yoldan gidiyor? Bir girişten başla, hat adlarını takip ederek çıkışa kadar git. 4 Bu parça ne işe yarıyor? Her direnç ve kondansatör için sor: akım mı sınırlıyor, pull-up mı, filtre mi, dekuplaj mı? Alıştırma: bir ESP32 geliştirme kartının şemasını indir ve bu dört soruyu sor. Görevini açıklayamadığın her parçayı işaretle ve bana sor.
Not: İyi şemalar okuyarak çizmeyi öğrenmenin en hızlı yoludur. Üreticilerin geliştirme kartı şemaları ücretsiz ve güvenilir örneklerdir.
Slayt 84 · `d6-odev`
DERS 6 · KENDİN ÇİZ Üç devreyi kâğıda çiz 1 LED göstergesi 3,3 V’tan beslenen, işlemci pininin sürdüğü bir LED. Direnç değerini hesapla ve yanına yaz. 2 24 V ölçüm girişi 24 V’u ADC’ye indiren bölücü, çıkışında 3,3 V Zener ve 100 nF filtre kondansatörü. 3 Röle sürücü 24 V’luk röleyi süren low-side MOSFET devresi: gate dirençleri, serbest geçiş diyodu ve hat adlarıyla. Altı kuralı uygula: güç yukarıda, sinyal soldan sağa, noktalar, referans ve değerler. Çizimlerinin fotoğrafını bana gönder; kurallara göre tek tek gözden geçireyim.
Not: Bu üç devre Kart 1’in ve mosfet kartının yapı taşlarıdır; KiCad’de aynılarını çizeceksin.
Slayt 85 · `b-pratik`
BÖLÜM 2 · PRATİK Devre masada çalışınca öğrenilmiş olur. Dört hedef: MOSFET ile yük sürmek, multimetreyle ölçmek, delikli plakete ve SMD parçaya lehim yapmak.
Not: Bu bölümdeki işler için haftada bir 2–3 saatlik tek oturum ayır; masayı kurup toplamak zaman alır.
Slayt 86 · `breadboard`
PRATİK · DENEY Breadboard’da MOSFET ile 24 V’luk yük sür

* Güç kaynağını 24 V’a, akım sınırını 200 mA’e ayarla. Çıkışı kapalı tut.
* Yükü (220 Ω, 5 W direnç ya da 24 V’luk küçük lamba) artı hat ile drain arasına bağla.
* Source’u GND’ye, gate’i 10 kΩ ile GND’ye bağla.
* Kaynağı aç. Gate’e 100 Ω üzerinden 3,3 V ver: yük çalışmalı.
* Yük çalışırken drain–source gerilimini ölç ve I × RDS(on) hesabınla karşılaştır. Dikkat Breadboard kontakları 1 A’in üstünü taşımaz. Yük akımını 0,5 A’in altında tut. 220 Ω ile akım 109 mA, dirençteki güç 2,6 W olur; direnç ısınır, dokunma.

Not: Akım sınırı bu deneyin sigortasıdır: yanlış bağlantıda kaynak akımı keser ve parça yanmaz.
Slayt 87 · `olcum`
PRATİK Multimetreyle üç ölçüm, üç farklı bağlantı Gerilim Problar ölçülecek iki noktaya paralel bağlanır. Devre enerjilidir. Akım Multimetre devreye seri girer, kırmızı prob A girişine takılır. Ölçüm bitince probu V girişine geri al; yoksa bir sonraki gerilim ölçümünde kısa devre yaparsın. Süreklilik ve direnç Devre enerjisizken ölçülür. Kart üzerindeki paralel yollar direnç sonucunu yanıltabilir; şüphedeysen parçanın bir bacağını kaldır. Akım ölçmenin daha güvenli yolu: hatta seri küçük bir direnç koyup üzerindeki gerilimi ölçmek ve I = V / R ile hesaplamak.
Not: Ölçüme başlamadan önce kademeyi ve prob girişini kontrol etmeyi alışkanlık yap.
Slayt 88 · `lehim`
PRATİK Lehimde sıra: ısıt, lehimi ver, çek Delikli parça Havya 330–350 °C. Ucu pad ile bacağa aynı anda değdir, 1–2 saniye sonra teli ver, önce teli sonra havyayı çek. İyi lehim parlak ve koni biçimlidir. SMD 0805 Önce tek pad’e az lehim koy. Parçayı cımbızla tutup o pad’i ısıtarak oturt, sonra diğer ucunu lehimle. SOIC entegre Pin 1 yönünü kontrol et. Köşedeki bir bacağı sabitle, flux sür, kalan bacakları sırayla geç. Köprü olursa flux ve temiz uçla geri çek. Her lehimden sonra iki kontrol: gözle (büyüteçle) bak ve komşu bacaklar arasında kısa devre olup olmadığını multimetreyle ölç.
Not: Pratik için ucuz bir SMD lehim alıştırma kiti al; ilk denemeyi gerçek kartında yapma.
Slayt 89 · `b-kicad`
BÖLÜM 3 · KICAD Şematik doğruysa PCB’nin yarısı bitmiştir. Dört hedef: şematik ve ERC, footprint ve iki katmanlı PCB, hatasız DRC, üretim dosyaları.
Not: KiCad’in menülerini Phil’s Lab videosundan izle; bu bölüm neyin neden yapıldığını anlatıyor.
Slayt 90 · `kicad-akis`
KICAD Karttan önce altı adım var ve sırası değişmez 1 Şematik Semboller ve bağlantılar 2 ERC Elektriksel kural kontrolü 3 Footprint Her sembole kılıf atama 4 PCB Yerleşim ve yol çizimi 5 DRC Tasarım kuralı kontrolü 6 Gerber Üretim dosyaları PCB’de bir bağlantıyı değiştirmek gerekirse önce şematikte değiştir, sonra PCB’yi güncelle. Şematik ile PCB’nin birbirinden kopması en zor bulunan hatadır.
Not: ERC ve DRC’yi atlamak zaman kazandırmaz: gözden kaçan tek bir bağlantı, iki haftalık bir kart revizyonuna mal olur.
Slayt 91 · `sematik`
KICAD · ŞEMATİK Şematikte beş alışkanlık hataların çoğunu önler

* Güç için sembol kullan: +24V, +3V3 ve GND sembolleri. Besleme hatlarını uzun tellerle dolaştırma.
* Uzak bağlantıda net etiketi kullan: adı anlamlı olsun (OUT1, LED_PWR gibi).
* Her besleme pinine 100 nF: entegrenin her güç pinine birer dekuplaj kondansatörü.
* Değer ve footprint’i şematikteyken ata: PCB aşamasına eksik parça bırakma.
* ERC’yi sıfır hataya indir: “güç girişi sürülmüyor” uyarısı için ilgili hatta PWR_FLAG ekle.

Not: Şematiği blok blok çiz: besleme, işlemci, çıkış. Her bloğun üstüne ne olduğunu yaz; üç ay sonra kendi şemanı okuyabilmelisin.
Slayt 92 · `pcb`
KICAD · PCB İki katmanlı kartta yerleşim, yol çizmekten önce gelir

* Önce konnektörleri ve büyük parçaları yerleştir, sonra sinyal akışına göre diğerlerini.
* Dekuplaj kondansatörü, beslediği pinin hemen yanında dursun.
* Alt katmanı kesintisiz GND dökme alanı yap, yolları üst katmanda çiz.
* Buck regülatörün bobin ve kondansatörlerini datasheet’teki yerleşime göre diz. Akım | Yol genişliği | Sinyal | 0,25 mm | 1 A | 0,3 mm | 2 A | 0,8 mm | 3 A | 1,4 mm | 1 oz bakır, dış katman, yaklaşık 10 °C ısınma için. Yer varsa daha geniş çiz.

Not: Yol genişliği değerleri IPC-2221 hesabına dayanan yaklaşık değerlerdir. KiCad’in içindeki hesaplayıcıdan (Calculator Tools) kendi akımın için doğrula.
Slayt 93 · `uretim`
KICAD · ÜRETİM Siparişten önce üç kontrol Üretici kuralları Tipik sınırlar: en dar yol ve boşluk 0,15 mm, en küçük delik 0,3 mm. Kendi üreticinin sayfasından doğrula ve KiCad’de tasarım kurallarına gir. DRC Sıfır hata ve bağlanmamış net kalmamalı. Kart kenarı (Edge.Cuts katmanı) kapalı bir şekil olmalı. Çıktılar Gerber ve delik dosyalarını üret. Göndermeden önce bir Gerber görüntüleyicide katman katman bak. Serigrafi kontrolü: konnektörlerde artı ve eksi, entegrelerde pin 1 işareti, kart üzerinde revizyon numarası ve tarih okunuyor mu?
Not: İlk siparişte en ucuz seçenek yeterli: 2 katman, 1,6 mm, 1 oz bakır, 5 adet. Dizgiyi ilk kartta kendin yap, öğrenmenin parçası.
Slayt 94 · `b-kart`
BÖLÜM 4 · KART 1 24 V girer, ESP32 çalışır, bir çıkış yük sürer. İlk üç bölümde öğrenilen her şey bu kartta bir araya geliyor. Kart sonraki aşamada geliştirme kartın olacak.
Not: Kart 1’i küçük tut. Amaç özellik eklemek değil, baştan sona bir kartı çalıştırmak.
Slayt 95 · `kart-blok`
KART 1 Beş blok, soldan sağa güç ve sinyal akışı 24 V giriş İki kutuplu vidalı klemens Koruma Sigorta, Schottky, TVS, kondansatör Buck 24 V’tan 3,3 V’a ESP32 modülü İşlemci, anten ve kristal hazır Çıkışlar Durum LED’i ve bir MOSFET çıkışı Programlama: altı pinli başlık (3V3, GND, TX, RX, EN, IO0) ve harici bir USB–seri dönüştürücü. USB devresini karta koymak ikinci karta kalsın. PCB’de de aynı sırayı koru: giriş klemensi bir kenarda, çıkış klemensi karşı kenarda, anten kartın dışına bakacak şekilde.
Not: Blok diyagramı şematikten önce kâğıda çiz. Her bloğun girişini ve çıkışını yazabiliyorsan şematiğe hazırsın.
Slayt 96 · `kart-parca`
KART 1 Parça listesi: her satır bir önceki bölümden geliyor Blok | Parça | Neden | Giriş | 2’li vidalı klemens, 5,08 mm | Pano kablosu doğrudan girer | Koruma | 1 A sigorta, SS34, SMBJ33A, 47 µF / 50 V | Koruma zinciri | Regülatör | 36 V girişli buck entegresi, 10 µH bobin | 24 V’ta LDO ısınır | İşlemci | ESP32-WROOM-32E modülü, 100 nF + 10 µF | Lehimi kolay, anten hazır | Çıkış | Logic-level N-kanal MOSFET (VDS ≥ 40 V), SS34, 2’li klemens | Low-side anahtar | Gösterge | 2 LED ve 1 kΩ dirençler | Besleme ve çıkış durumu | Buck entegresinin çevre elemanlarını (bobin, kondansatörler, geri besleme dirençleri) kendi datasheet’indeki örnek devreden al.
Not: Parça seçerken stok ve kılıfa bak: ilk kartta 0805 pasifler ve bacaklı kılıflar (SOT-23, SOIC) seç, QFN’den kaçın.
Slayt 97 · `kart-devreye`
KART 1 · DEVREYE ALMA İlk enerjiyi akım sınırıyla ver

* Gözle kontrol: lehim köprüsü, ters parça, eksik lehim.
* Enerjisizken +24 V–GND ve +3V3–GND arasında kısa devre ölç.
* Kaynağı 24 V’a, akım sınırını 50 mA’e ayarla ve enerji ver.
* 3,3 V hattını ölç: 3,2–3,4 V arasında olmalı.
* Programlayıcıyı bağla, LED yakıp söndüren kodu yükle.
* Çıkışa yük bağla, akım sınırını yükselt ve MOSFET çıkışını dene. Sınıra takılırsa Kaynak akım sınırına giriyorsa enerjiyi hemen kes. Önce ısınan parçayı, sonra regülatör çevresini ve diyot yönlerini kontrol et. WiFi açıldığında akım artar; o aşamada sınırı 200 mA’e çıkar.

Not: Sırayı atlama: 3,3 V doğrulanmadan programlayıcı bağlanmaz. Yanlış gerilim hem modülü hem dönüştürücüyü bozabilir.
Slayt 98 · `hatalar`
KART 1 İlk kartta en sık yapılan altı hata Yanlış footprint Paket adını ve pin sırasını datasheet ile karşılaştır. PCB’yi 1:1 yazdırıp parçayı üstüne koy. EN ve IO0 unutulur EN pinine 10 kΩ pull-up ve 1 µF, IO0’a başlık pini. Yoksa modül programlanamaz. Açılış pinleri IO0, IO2 ve IO12 açılışta okunur. IO12 yüksekte kalırsa modül başlamaz; bu pinlere yük bağlama. Dekuplaj eksik Modülün 3V3 pinine 100 nF ve 10 µF, pinin hemen yanına. Test noktası yok 3V3, GND, TX ve RX için prob takılabilecek noktalar bırak. Anten altında bakır ESP32 anteninin altında bakır ve parça olmasın; anten kart kenarından dışarı baksın.
Not: Siparişten önce bu altı maddeyi tek tek kontrol et. Açılış pinlerinin güncel listesini modülün datasheet’inden doğrula.
Slayt 99 · `bitis`
AŞAMA 1 SONU Bu aşama bittiğinde elinde dört şey olur 5 Elle yapılmış hesap LED direnci, bölücü, RC, MOSFET kaybı, regülatör kaybı. 4 Doğrulanmış deney Hesabı ölçümle karşılaştırılmış devreler. 1 KiCad projesi ERC ve DRC’si temiz, üretime gönderilmiş. 1 Çalışan kart Kendi çizdiğin, lehimlediğin ve programladığın. Sırada Aşama 2 var: gömülü yazılım. Kart 1 orada geliştirme kartın olacak; GPIO, kesme, ADC ve SPI çalışmalarını onun üzerinde yapacaksın.
Not: Hedef listesinde Aşama 1’in bitiş tarihini doldur. Takıldığın konuyu bana sor; şemanı ve PCB’ni sipariş öncesi birlikte gözden geçirelim.
Hedef listesi (7 aşama)
Aşama 0 · Hazırlık (1–2 hafta)
Hedef: Çalışma ortamı hazır; ilk deneyi yapabilecek durumdasın.
Ekipman

* [ ] Sıcaklık ayarlı havya, lehim teli, flux, cımbız, lehim pompası/fitili
* [ ] Multimetre
* [ ] Akım sınırlı ayarlı güç kaynağı (0–30 V)
* [ ] Breadboard, jumper kablo, temel direnç/kondansatör/LED seti
* [ ] Lojik analizör (8 kanal, USB) ve ST-Link programlayıcı

Yazılım

* [ ] KiCad kuruldu, örnek bir proje açılıp incelendi
* [ ] ESP32 için geliştirme ortamı kuruldu, karta 'LED yak-söndür' yüklendi
* [ ] STM32CubeIDE kuruldu, Nucleo karta 'LED yak-söndür' yüklendi

Aşama 1 · Temeller ve ilk kart (1.–2. ay)
Hedef: Kendi çizip lehimlediğin ilk kart çalışıyor.
Teori (hesabı elle yap)

* [ ] Ohm ve Kirchhoff ile LED direnci ve gerilim bölücü hesabı
* [ ] RC filtre: zaman sabitini hesapla, sonra ölçerek doğrula
* [ ] Diyot, Zener ve TVS'nin farkını ve nerede kullanıldığını açıklayabiliyorum
* [ ] MOSFET'i anahtar olarak kullanma: Vgs(th), Rds(on), gate direnci
* [ ] Bir regülatör datasheet'ini baştan sona okudum, örnek devresini anladım

Pratik

* [ ] Breadboard'da MOSFET ile 24 V'luk bir yükü sürdüm
* [ ] Multimetreyle gerilim, akım ve süreklilik ölçümü yaptım
* [ ] Delikli plakete basit bir devre lehimledim
* [ ] SMD lehim pratiği: 0805 direnç ve SOIC entegre

KiCad

* [ ] Şematik çizimi ve elektriksel kural kontrolü (ERC)
* [ ] Footprint atama ve 2 katmanlı PCB çizimi
* [ ] Tasarım kural kontrolü (DRC) hatasız
* [ ] Gerber ve delik dosyalarını çıkarıp üreticiye yükledim

Kart 1: 24 V giriş + 3,3 V regülatör + ESP32 modülü + LED + 1 MOSFET çıkışı

* [ ] Şematik tamamlandı ve gözden geçirildi
* [ ] PCB çizildi ve sipariş verildi
* [ ] Kart lehimlendi, besleme gerilimleri ölçüldü
* [ ] Yazılım yüklendi, MOSFET çıkışı yük sürüyor

Aşama 2 · Gömülü yazılım (3.–4. ay)
Hedef: Bir sensörü okuyup bir çıkışı süren kodu kendin yazabiliyorsun.
Çevre birimleri (ESP32 ve STM32'de)

* [ ] GPIO giriş/çıkış ve harici kesme
* [ ] UART ile bilgisayara hata ayıklama mesajı gönderme
* [ ] Zamanlayıcı ve PWM çıkışı
* [ ] ADC ile gerilim okuma ve gerçek değere çevirme
* [ ] I²C ile bir sensör veya EEPROM okuma/yazma
* [ ] SPI ile bir cihazla haberleşme

Hata ayıklama

* [ ] Lojik analizörle SPI/I²C hattını izleyip veriyi çözdüm
* [ ] STM32'de SWD ile breakpoint koyup değişken izledim
* [ ] Basit bir durum makinesi (state machine) yazdım
* [ ] Watchdog zamanlayıcısını kurdum ve test ettim

Aşama 3 · Güç ve koruma (5.–6. ay)
Hedef: Güç tarafı kanıtlanmış, korumalı bir çıkış kartın var.
Teori (hesabı elle yap)

* [ ] MOSFET iletim kaybı ve sıcaklık artışı hesabı
* [ ] Buck regülatör tasarımı: bobin ve kondansatör seçimi
* [ ] Ters polarite koruması, TVS ve sigorta seçimi
* [ ] Akıma göre PCB yol genişliği hesabı
* [ ] Termal via ve bakır alanla soğutma mantığı

Pratik

* [ ] Osiloskop kullanımı: tetikleme, prob ayarı, ölçüm
* [ ] Endüktif yükte kapanma darbesini osiloskopla gördüm (diyotlu ve diyotsuz)

Kart 2: 4 kanal korumalı high-side çıkış kartı (haberleşmesiz)

* [ ] Şematik ve PCB tamamlandı, sipariş verildi
* [ ] Kart çalıştırıldı, dört kanal da yük sürüyor
* [ ] Tam yükte 1 saatlik ısıl test yapıldı, sıcaklıklar kaydedildi
* [ ] Kısa devre ve aşırı yük testi yapıldı, kart zarar görmedi

Aşama 4 · Haberleşme (7.–9. ay)
Hedef: Ethernet ve EtherCAT'i geliştirme kitlerinde çalıştırdın.
Seri ve Ethernet

* [ ] RS485 üzerinden Modbus RTU ile bir cihaz okudum
* [ ] W5500 ile Ethernet bağlantısı kurup TCP veri alışverişi yaptım
* [ ] Cihazdan sunucuya veri gönderdim (MQTT veya HTTP)

EtherCAT

* [ ] LAN9252 kitinde SPI ile test register'ını okudum
* [ ] SOES yığınını derleyip çalıştırdım
* [ ] ESI dosyasını Lenze PLC'ye yükledim, slave OP durumuna geçti
* [ ] PLC'den PDO ile bir çıkışı sürdüm, arıza bilgisini geri okudum
* [ ] Haberleşme kopunca çıkışların kapandığını doğruladım

PCB

* [ ] 4 katmanlı kart katman yapısını (stackup) planladım
* [ ] 100 Ω diferansiyel çift yönlendirmesini öğrendim ve uyguladım

Aşama 5 · Projeler (9.–12. ay)
Hedef: HubBox ve EtherCAT mosfet kartı prototip olarak çalışıyor.
HubBox

* [ ] Rev A PCB tasarlandı ve sipariş verildi
* [ ] Rev A çalıştırıldı, hatalar listelendi
* [ ] Rev B üretildi, PLC'ye uzaktan erişim çalışıyor
* [ ] Arkon makinesinde saha denemesi başladı

EtherCAT mosfet kartı

* [ ] Rev A PCB tasarlandı ve sipariş verildi
* [ ] Rev A çalıştırıldı, hatalar listelendi
* [ ] Lenze PLC ile 24 saat kesintisiz test geçti
* [ ] Rev B üretildi

Aşama 6 · Bağımsızlık (12.–24. ay)
Hedef: Yeni bir cihazı boş sayfadan kendin tasarlayabiliyorsun.
Üçüncü kart (konusunu sen seç)

* [ ] Gereksinimleri ve blok diyagramı kendim yazdım
* [ ] Bütün parçaları datasheet'lerden kendim seçtim
* [ ] Şematik ve PCB'yi yardımsız tamamladım
* [ ] Kart ilk revizyonda büyük ölçüde çalıştı

Olgunlaşma

* [ ] Kendi tasarım kontrol listemi oluşturdum ve her kartta kullanıyorum
* [ ] EMC temelleri: filtreleme, topraklama, ön uyumluluk ölçümü
* [ ] Bir kart için tam dokümantasyon hazırladım (şema, BOM, test raporu)
* [ ] Dördüncü kartı tasarladım

Seviyeye geldiğinin göstergeleri

* [ ] Yeni bir entegrenin datasheet'inden çevre devresini kendim çıkarabiliyorum
* [ ] Bir parçanın ne kadar ısınacağını üretmeden önce hesaplayabiliyorum
* [ ] Çalışmayan kartta yarım günde sorunun donanımda mı yazılımda mı olduğunu ayırabiliyorum
* [ ] Önerilen bir devredeki hatayı gerekçesiyle gösterebiliyorum
