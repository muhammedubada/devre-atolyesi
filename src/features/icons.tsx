/** Özellik simgeleri (24×24, currentColor; uygulamadaki simgelerle aynı çizgi dili) */
const P = (d: string) =>
  function Icon() {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d={d} />
      </svg>
    );
  };

export const IconSearch = P('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4');
/** Formül defteri: f(x) */
export const IconFormula = P('M5 4h14v16H5zM9 9c0-1.5.8-2 2-2M9 9v8M7.5 11.5h3.5M13 12l4 4M17 12l-4 4');
/** Tekrar: dönen ok */
export const IconReview = P('M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4');
/** Galeri: ızgara üzerinde devre */
export const IconGallery = P('M3 5h8v6H3zM13 5h8v6h-8zM3 13h8v6H3zM13 13h8v6h-8z');
/** Odak: kronometre */
export const IconTimer = P('M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2h4M19 5l1.5-1.5');
export const IconArrowRight = P('M5 12h14M13 6l6 6-6 6');
export const IconClose = P('M6 6l12 12M18 6L6 18');
