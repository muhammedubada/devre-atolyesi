/** Ortak arayüz bileşenleri. Bütün modüller bunları kullanır; yeni temel bileşen gerekirse orkestratöre bildirin. */
import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import s from './ui.module.css';
import { parseNum, fmtNum } from '@/i18n';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function Button({ variant = 'default', size, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary' | 'ghost' | 'danger'; size?: 'sm' }) {
  return <button type="button" {...rest} className={cx(s.btn, variant !== 'default' && s[variant], size === 'sm' && s.sm, className)} />;
}

/** Bağlantı görünümlü düğme yerine düğme görünümlü bağlantı (Link içinde Button kullanmayın) */
export function LinkButton({ variant = 'default', size, className, ...rest }: LinkProps & { variant?: 'default' | 'primary' | 'ghost' | 'danger'; size?: 'sm' }) {
  return <Link {...rest} className={cx(s.btn, variant !== 'default' && s[variant], size === 'sm' && s.sm, className)} />;
}

export function Card({ title, eyebrow, actions, children, className, as: As = 'section' }: { title?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string; as?: 'section' | 'div' | 'article' }) {
  return (
    <As className={cx(s.card, className)}>
      {(title || eyebrow || actions) && (
        <div className={s.cardTitle}>
          <div>
            {eyebrow && <div className={s.eyebrow}>{eyebrow}</div>}
            {title && <h3 style={{ margin: 0 }}>{title}</h3>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </As>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className={s.eyebrow}>{children}</div>;
}

export function ProgressBar({ value, max = 1, label, showValue = true, hideLabel }: { value: number; max?: number; label?: string; showValue?: boolean; hideLabel?: boolean }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div>
      {!hideLabel && (label || showValue) && (
        <div className={s.progressLabel}>
          <span>{label}</span>
          {showValue && <span className="num">{max === 1 ? `%${Math.round(pct)}` : `${value} / ${max}`}</span>}
        </div>
      )}
      <div className={s.progress} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className={s.progressBar} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Sayısal giriş: Türkçe ondalık virgülü kabul eder, birimi sağda gösterir. */
export function NumberInput({ value, onChange, unit, label, state, id, onEnter, disabled, describedBy }: { value: string; onChange: (v: string, parsed: number | null) => void; unit?: string; label: string; state?: 'ok' | 'bad'; id?: string; onEnter?: () => void; disabled?: boolean; describedBy?: string }) {
  const autoId = useId();
  const iid = id ?? autoId;
  return (
    <span className={cx(s.field, state === 'ok' && s.fieldOk, state === 'bad' && s.fieldBad)}>
      <label htmlFor={iid} className="visually-hidden">{label}</label>
      <input id={iid} inputMode="decimal" autoComplete="off" value={value} disabled={disabled} aria-describedby={describedBy} aria-invalid={state === 'bad' || undefined}
        onChange={(e) => onChange(e.target.value, parseNum(e.target.value))}
        onKeyDown={(e) => { if (e.key === 'Enter') onEnter?.(); }} />
      {unit && <span className={s.unit} aria-hidden>{unit}</span>}
    </span>
  );
}

export function Badge({ tone = 'muted', children }: { tone?: 'ok' | 'warn' | 'danger' | 'muted'; children: ReactNode }) {
  const cls = { ok: s.badgeOk, warn: s.badgeWarn, danger: s.badgeDanger, muted: s.badgeMuted }[tone];
  return <span className={cx(s.badge, cls)}>{children}</span>;
}

export function Callout({ tone = 'accent', title, children }: { tone?: 'accent' | 'warn' | 'danger' | 'ok'; title?: ReactNode; children: ReactNode }) {
  const cls = { accent: '', warn: s.calloutWarn, danger: s.calloutDanger, ok: s.calloutOk }[tone];
  return (
    <div className={cx(s.callout, cls)} role={tone === 'danger' ? 'alert' : undefined}>
      {title && <div className={s.calloutTitle}>{title}</div>}
      {children}
    </div>
  );
}

/** Sürgü. Değer gösterim biriminde tutulur. log=true ise logaritmik ölçek. snap verilirse yalnızca o değerler seçilir (ok tuşlarıyla bir sonraki değere geçer). */
export function Slider({ label, value, min, max, step, unit, log, snap, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit: string; log?: boolean; snap?: number[]; onChange: (v: number) => void }) {
  const id = useId();
  const valueText = `${fmtNum(value, 3)} ${unit}`;
  if (snap?.length) {
    const sorted = [...snap].sort((a, b) => a - b);
    const idx = sorted.reduce((best, v, i) => (Math.abs(v - value) < Math.abs(sorted[best] - value) ? i : best), 0);
    return (
      <div className={s.slider}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{valueText}</output>
        <input id={id} type="range" min={0} max={sorted.length - 1} step={1} value={idx} aria-valuetext={valueText} onChange={(e) => onChange(sorted[Number(e.target.value)])} />
      </div>
    );
  }
  const toPos = (v: number) => (log ? (Math.log(v) - Math.log(min)) / (Math.log(max) - Math.log(min)) : (v - min) / (max - min));
  const fromPos = (p: number) => {
    let v = log ? Math.exp(Math.log(min) + p * (Math.log(max) - Math.log(min))) : min + p * (max - min);
    if (step) v = Math.round(v / step) * step;
    return v;
  };
  return (
    <div className={s.slider}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{valueText}</output>
      <input id={id} type="range" min={0} max={1000} step={1} value={Math.round(toPos(value) * 1000)} aria-valuetext={valueText} onChange={(e) => onChange(fromPos(Number(e.target.value) / 1000))} />
    </div>
  );
}

export function Table({ headers, rows, caption }: { headers: ReactNode[]; rows: ReactNode[][]; caption?: string }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead><tr>{headers.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Hafif metin biçimi: **kalın**, `kod`, "- " ile başlayan satırlar liste, boş satır paragraf. */
export function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*[-•*] /.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-•*] /, ''))}</li>)}</ul>;
        if (lines.every((l) => /^\s*\d+[.)] /.test(l))) return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*\d+[.)] /, ''))}</li>)}</ol>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}</p>;
      })}
    </>
  );
}
function inline(t: string): ReactNode[] {
  const parts = t.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p));
}

export function useToggle(initial = false) {
  const [v, setV] = useState(initial);
  return [v, () => setV((x) => !x), setV] as const;
}

export { cx };
