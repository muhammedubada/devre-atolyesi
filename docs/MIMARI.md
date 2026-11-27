# Mimari ve çalışma kuralları (ajanlar için)

Görev tanımı: `docs/gorev-tanimi.md`. İçeriğin tek doğru kaynağı: `content/kaynak/icerik-asama1.md`. Plan: `docs/PLAN.md`.

## Sözleşmeler (yalnızca orkestratör değiştirir)
- `src/engine/types.ts`: motor API'si (Netlist, DCResult, TransientResult). Birimler SI.
- `src/lab/types.ts`: devre belgesi `LabCircuit`, `CircuitViewProps`, `CircuitEditorProps`.
- `src/lab/geometry.ts`: pin konumları ve döndürme kuralı. İçerikteki teller pinlere bu tabloyla oturur.
- `src/lab/netlist.ts`: `toNetlist(LabCircuit)` → motor netlisti (+ pin→düğüm eşlemesi).
- `src/schema/content.ts`: içerik şeması (Zod). `src/content/index.ts`: içerik yükleyici.
- `src/store/progress.ts`, `src/store/selectors.ts`: ilerleme durumu ve "ders bitti" kuralı.
- `src/ui/index.tsx`: ortak bileşenler (Button, Card, ProgressBar, NumberInput, Slider, Callout, Badge, Table, RichText).
- `src/i18n`: `t()`, `fmtSI()`, `fmtNum()`, `parseNum()`, `unitScale()`.

Sözleşmede değişiklik gerekiyorsa kendi klasörünüzde geçici çözüm yazmayın; raporunuzda "Sözleşme değişikliği önerisi" başlığıyla yazın.

## Klasör sahipliği
| Ajan | Yazabileceği yer |
|---|---|
| 2 Motor | `src/engine/**` |
| 3 Editör | `src/lab/**` (sözleşme dosyaları hariç) |
| 4 İçerik | `content/**` (kaynak klasörü hariç) |
| 5 Ders oynatıcı | `src/lesson/**` |
| 6 Görevler ve gerçek uygulamalar | `src/tasks/**`, `src/realworld/**` |
| 7 Test | `tests/**` |

Başka klasöre yazmayın. Paralel çalışan ajanlar olduğu için `tsc` ya da test çalıştırınca başka klasörlerden gelen hataları yok sayın; yalnızca kendi klasörünüzün temiz olduğundan emin olun. `git` komutu çalıştırmayın (commit'i orkestratör yapar). `npm install` gerekiyorsa çalıştırmayın, raporunuza yazın.

## Ortak kurallar
- Arayüz dili Türkçe. Ondalık ayırıcı virgül (`fmtNum`, `fmtSI`). Kullanıcıya görünen metinler Türkçe.
- Stil: CSS Modules + `src/styles/tokens.css` değişkenleri. Sabit renk yazmayın; açık/koyu tema yalnızca değişkenlerle çalışır.
- Sağdan sola için mantıksal CSS özellikleri (`margin-inline-start`, `inset-inline`) kullanın.
- Renk tek başına anlam taşımaz: arıza/uyarı durumları metinle de yazılır.
- Animasyon `prefers-reduced-motion` ve `:root[data-reduced-motion='true']` ayarına uyar (JS animasyonlarında `useReducedMotion` mantığı: ikisinden biri açıksa hareket yok).
- Kaynakta olmayan sayısal değer uydurmayın. Tahmin ettiğiniz ya da doğrulayamadığınız şeyi raporda açıkça işaretleyin.
- Yorumlar ve test adları Türkçe olabilir; tanımlayıcılar İngilizce.
