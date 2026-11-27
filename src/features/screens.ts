/** Komut paletinde görünen ekranlar (uygulamanın rotaları + bu klasörün rotaları). */
import type { ScreenLike } from './palette/searchIndex';

export const FEATURE_PATHS = {
  formulas: '/formuller',
  review: '/tekrar',
  gallery: '/galeri',
  focus: '/odak',
} as const;

export const SCREENS: ScreenLike[] = [
  { to: '/', label: 'Ana sayfa', keywords: 'başlangıç özet devam et' },
  { to: '/yol-haritasi', label: 'Yol haritası', keywords: 'aşama hedef plan' },
  { to: '/dersler', label: 'Dersler', keywords: 'ders listesi' },
  { to: '/lab', label: 'Laboratuvar', keywords: 'devre kur simülasyon editör' },
  { to: '/gorevler', label: 'Görevler', keywords: 'kur tasarla hata bul' },
  { to: '/uygulamalar', label: 'Gerçek uygulamalar', keywords: 'deney ölçüm masa' },
  { to: '/parcalar', label: 'Parça kütüphanesi', keywords: 'parça sembol' },
  { to: '/araclar', label: 'Hesap araçları', keywords: 'hesap makinesi formül' },
  { to: '/gunluk', label: 'Günlük', keywords: 'not takıldığım yer' },
  { to: '/ayarlar', label: 'Ayarlar', keywords: 'tema yedek dışa aktar içe aktar' },
  { to: FEATURE_PATHS.formulas, label: 'Formül defteri', keywords: 'formüller kopya kâğıdı birim kısayolu' },
  { to: FEATURE_PATHS.review, label: 'Tekrar listesi', keywords: 'yanlış sorular ipucu tekrar et' },
  { to: FEATURE_PATHS.gallery, label: 'Devre galerisi', keywords: 'örnek devreler şema laboratuvarda aç' },
  { to: FEATURE_PATHS.focus, label: 'Odak zamanlayıcı', keywords: 'pomodoro süre sayaç çalışma oturumu mola' },
];
