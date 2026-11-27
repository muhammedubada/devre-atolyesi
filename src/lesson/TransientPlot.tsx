/** Küçük zaman eğrisi (ör. kondansatör gerilimi–zaman). Sadece tasarım belirteçleriyle renklenir. */
import { fmtSI } from '@/i18n';
import s from './lesson.module.css';

const W = 320, H = 150, L = 44, R = 10, T = 12, B = 28;

function interp(t: number[], y: number[], at: number): number {
  if (!t.length) return NaN;
  if (at <= t[0]) return y[0];
  if (at >= t[t.length - 1]) return y[y.length - 1];
  let lo = 0, hi = t.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m] <= at) lo = m; else hi = m; }
  const f = (at - t[lo]) / (t[hi] - t[lo] || 1);
  return y[lo] + f * (y[hi] - y[lo]);
}

export function TransientPlot({ t, y, time, label, unit }: { t: number[]; y: number[]; time: number; label: string; unit: string }) {
  const tEnd = t[t.length - 1] || 1;
  const yMax = Math.max(0, ...y);
  const yMin = Math.min(0, ...y);
  const span = yMax - yMin || 1;
  const px = (tv: number) => L + ((W - L - R) * tv) / tEnd;
  const py = (v: number) => T + (H - T - B) * (1 - (v - yMin) / span);
  const step = Math.max(1, Math.floor(t.length / 300));
  let d = '';
  for (let i = 0; i < t.length; i += step) d += `${i ? 'L' : 'M'}${px(t[i]).toFixed(1)},${py(y[i]).toFixed(1)}`;
  d += `L${px(t[t.length - 1]).toFixed(1)},${py(y[y.length - 1]).toFixed(1)}`;
  const cur = interp(t, y, time);
  const cx = px(Math.min(time, tEnd));
  return (
    <figure className={s.plot}>
      <figcaption className={s.plotHead}>
        <span>{label}</span>
        <span className="num">{fmtSI(cur, unit)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${fmtSI(y[0], unit)} değerinden ${fmtSI(tEnd, 's')} sonunda ${fmtSI(y[y.length - 1], unit)} değerine. Şu an ${fmtSI(time, 's')}: ${fmtSI(cur, unit)}.`}>
        <line x1={L} y1={py(yMin)} x2={W - R} y2={py(yMin)} className={s.plotAxis} />
        <line x1={L} y1={T} x2={L} y2={H - B} className={s.plotAxis} />
        <line x1={L} y1={py(yMax)} x2={W - R} y2={py(yMax)} className={s.plotGrid} />
        <text x={L - 6} y={py(yMax) + 4} textAnchor="end" className={s.plotText}>{fmtSI(yMax, unit, 2)}</text>
        <text x={L - 6} y={py(yMin) + 4} textAnchor="end" className={s.plotText}>{fmtSI(yMin, unit, 2)}</text>
        <text x={L} y={H - 8} textAnchor="start" className={s.plotText}>0</text>
        <text x={W - R} y={H - 8} textAnchor="end" className={s.plotText}>{fmtSI(tEnd, 's', 2)}</text>
        <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" className={s.plotText}>zaman</text>
        <path d={d} className={s.plotLine} />
        <line x1={cx} y1={T} x2={cx} y2={H - B} className={s.plotCursor} />
        {Number.isFinite(cur) && <circle cx={cx} cy={py(cur)} r={4} className={s.plotDot} />}
      </svg>
    </figure>
  );
}
