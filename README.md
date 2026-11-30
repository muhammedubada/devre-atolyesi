# Devre Atölyesi

Elektronik tasarımı sıfırdan “kendi kartını tasarlayıp çalıştırabilen” seviyeye taşıyan, Türkçe, tek kullanıcılık etkileşimli eğitim uygulaması. Veriler yalnızca bu cihazda (tarayıcının IndexedDB deposunda) durur; sunucu yok.

**Kurulumsuz kullanmak için:** https://muhammedubada.github.io/devre-atolyesi/ (her `main` güncellemesinde GitHub Pages'e otomatik yayınlanır; ilerlemen kendi tarayıcında kalır).

## Çalıştırma (Windows)

1. Node.js 20 veya üstü kurulu olmalı: VS Code terminalinde `node -v`. Yoksa: `winget install OpenJS.NodeJS.LTS`, sonra VS Code'u kapatıp aç.
2. Bu klasörü VS Code ile aç, terminalde (Ctrl+ö):
   ```
   npm install
   npm run dev
   ```
3. Terminalde çıkan adresi (genellikle http://localhost:5173) tarayıcıda aç.

Telefondan denemek için: `npm run dev -- --host`, ardından telefonda bilgisayarın yerel IP adresi ile aç.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Birim testleri (motor, doğrulayıcılar, içerik şeması) |
| `npm run build` | Üretim derlemesi (`dist/`, çevrimdışı çalışan PWA) |
| `npm run preview` | Derlenmiş sürümü yerelde aç |
| `npm run e2e` | Uçtan uca testler (Playwright). İlk seferde bir kez: `npx playwright install chromium` |

## Klasörler

- `content/`: dersler, sorular, görevler, deneyler, yol haritası (JSON). Ders eklemek = dosya eklemek. Kaynak döküm: `content/kaynak/icerik-asama1.md`.
- `src/engine/`: simülasyon motoru (MNA, saf TypeScript, testli).
- `src/lab/`: devre editörü ve çizimi. `src/lesson/`: ders oynatıcı. `src/tasks/`, `src/realworld/`: görevler ve masadaki deneyler.
- `docs/`: görev tanımı, plan, mimari kuralları.

## Durum

Aşama 1 tamamen hazır (6 ders + Pratik, KiCad, Kart 1). Diğer aşamalar yol haritasında işaretlenebilir, dersleri “yakında”. Ayrıntılı durum, test sonuçları, varsayımlar ve kaynak tutarsızlıkları: `docs/RAPOR.md`. Denetim bulguları: `docs/DENETIM.md`.
