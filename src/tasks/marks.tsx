/** Geçti / kaldı / atlandı simgeleri (24×24, currentColor). Her zaman metinle birlikte kullanılır. */
const svg = (d: string, extra?: JSX.Element) => (props: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={props.className}>
    {extra}
    <path d={d} />
  </svg>
);

export const MarkPass = svg('M7.5 12.5l3 3 6-7', <circle cx="12" cy="12" r="9.5" />);
export const MarkFail = svg('M8.5 8.5l7 7M15.5 8.5l-7 7', <circle cx="12" cy="12" r="9.5" />);
export const MarkSkip = svg('M8 12h8', <circle cx="12" cy="12" r="9.5" strokeDasharray="3 3" />);
export const MarkTried = svg('M12 7v5l3 2', <circle cx="12" cy="12" r="9.5" />);
export const MarkNew = svg('', <circle cx="12" cy="12" r="9.5" />);
export const MarkCheck = svg('M5 12.5l4.5 4.5L19 7.5');
export const MarkWarn = svg('M12 4l9 16H3zM12 10v4M12 17.2v.1');
