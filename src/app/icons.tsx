/** Basit çizgi simgeler (24×24, currentColor) */
const P = (d: string) => (props: { title?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden={!props.title} role={props.title ? 'img' : undefined}>
    {props.title && <title>{props.title}</title>}
    <path d={d} />
  </svg>
);
export const IconHome = P('M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z');
export const IconMap = P('M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14');
export const IconBook = P('M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h7');
export const IconLab = P('M2 12h4l2-5 4 10 2-5h8');
export const IconTask = P('M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11');
export const IconBench = P('M4 20V10M20 20V10M2 10h20M7 10V6h4v4M14 10V4h4v6');
export const IconParts = P('M3 12h4M17 12h4M7 9h10v6H7z');
export const IconCalc = P('M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2');
export const IconJournal = P('M6 3h11a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-3 2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6');
export const IconSettings = P('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10.3 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z');
export const IconMenu = P('M4 6h16M4 12h16M4 18h16');
export const IconLock = P('M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3');
export const IconCheck = P('M5 12l5 5 9-10');
export const Logo = () => (
  <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden>
    <rect x="1" y="1" width="62" height="62" rx="16" style={{ fill: 'var(--logo-bg)', stroke: 'var(--logo-edge)' }} strokeWidth="2" />
    <path d="M12 16h40M12 48h40M16 12v40M48 12v40" style={{ stroke: 'var(--volt)', opacity: 0.16 }} strokeWidth="1.5" fill="none" />
    <path d="M9 34h10l4-10 7 20 7-24 6 14h12" fill="none" style={{ stroke: 'var(--accent)' }} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9" cy="34" r="3.5" style={{ fill: 'var(--logo-bg)', stroke: 'var(--volt)' }} strokeWidth="2.5" />
    <circle cx="55" cy="34" r="3.5" style={{ fill: 'var(--logo-bg)', stroke: 'var(--volt)' }} strokeWidth="2.5" />
  </svg>
);
