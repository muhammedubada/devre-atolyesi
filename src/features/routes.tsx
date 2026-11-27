/** Orkestratörün App.tsx ve Shell'e bağlayacağı rotalar, menü öğeleri ve global bileşenler */
import type { ReactElement } from 'react';
import { FormulasScreen } from './formulas/FormulasScreen';
import { ReviewScreen } from './review/ReviewScreen';
import { GalleryScreen } from './gallery/GalleryScreen';
import { FocusScreen } from './focus/FocusScreen';
import { FocusIndicator } from './focus/FocusIndicator';
import { CommandPalette } from './palette/CommandPalette';
import { DeepLinks } from './DeepLinks';
import { FEATURE_PATHS } from './screens';
import { IconFormula, IconReview, IconGallery, IconTimer } from './icons';

/** Shell'in <Route element={<Shell/>}> altına eklenecek rotalar. path başında "/" yok (göreli rota). */
export const featureRoutes: { path: string; element: ReactElement }[] = [
  { path: FEATURE_PATHS.formulas.slice(1), element: <FormulasScreen /> },
  { path: FEATURE_PATHS.review.slice(1), element: <ReviewScreen /> },
  { path: FEATURE_PATHS.gallery.slice(1), element: <GalleryScreen /> },
  { path: FEATURE_PATHS.focus.slice(1), element: <FocusScreen /> },
];

/** Kenar menüsüne eklenecek öğeler (to mutlak yol) */
export const featureNav: { to: string; label: string; icon: ReactElement }[] = [
  { to: FEATURE_PATHS.formulas, label: 'Formül defteri', icon: <IconFormula /> },
  { to: FEATURE_PATHS.review, label: 'Tekrar listesi', icon: <IconReview /> },
  { to: FEATURE_PATHS.gallery, label: 'Devre galerisi', icon: <IconGallery /> },
  { to: FEATURE_PATHS.focus, label: 'Odak zamanlayıcı', icon: <IconTimer /> },
];

/** Shell içinde (Router altında) bir kez konacak: komut paleti, odak hapı, derin bağlantılar */
export function FeatureGlobals() {
  return (
    <>
      <CommandPalette />
      <FocusIndicator />
      <DeepLinks />
    </>
  );
}
