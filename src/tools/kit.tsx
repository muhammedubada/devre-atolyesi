/** Hesap araçlarının ortak parçaları: önekli giriş, sonuç paneli, adım adım satırları, kılıf tablosu. */
import { useId, useState, type ReactNode } from 'react';
import { Badge, Callout, Card, Table, cx } from '@/ui';
import { fmtNum, fmtSI, parseNum } from '@/i18n';
import { packageChecks, parseQty, standardValue, toInputText, type PackageStatus, type Series } from './calc';
import s from './tools.module.css';

/* ───────── Birimler ───────── */
export type Unit = { label: string; mul: number };
export const UNITS = {
  V: [{ label: 'mV', mul: 1e-3 }, { label: 'V', mul: 1 }],
  A: [{ label: 'µA', mul: 1e-6 }, { label: 'mA', mul: 1e-3 }, { label: 'A', mul: 1 }],
  Ohm: [{ label: 'mΩ', mul: 1e-3 }, { label: 'Ω', mul: 1 }, { label: 'kΩ', mul: 1e3 }, { label: 'MΩ', mul: 1e6 }],
  F: [{ label: 'pF', mul: 1e-12 }, { label: 'nF', mul: 1e-9 }, { label: 'µF', mul: 1e-6 }],
  s: [{ label: 'µs', mul: 1e-6 }, { label: 'ms', mul: 1e-3 }, { label: 's', mul: 1 }],
  Hz: [{ label: 'Hz', mul: 1 }, { label: 'kHz', mul: 1e3 }, { label: 'MHz', mul: 1e6 }],
  W: [{ label: 'mW', mul: 1e-3 }, { label: 'W', mul: 1 }],
  degC: [{ label: '°C', mul: 1 }],
  dK: [{ label: '°C', mul: 1 }],
  CperW: [{ label: '°C/W', mul: 1 }],
  pct: [{ label: '%', mul: 0.01 }],
  len: [{ label: 'mm', mul: 1 }, { label: 'cm', mul: 10 }, { label: 'm', mul: 1000 }],
} satisfies Record<string, Unit[]>;

/* ───────── Biçimlendirme ───────── */
export const si = (v: number, unit: string, digits = 3) => fmtSI(v, unit, digits);
export const pct = (x: number, digits = 3) => `%${fmtNum(x * 100, digits)}`;
export const degC = (x: number, digits = 3) => `${fmtNum(x, digits)} °C`;
export const num = (x: number, digits = 3) => fmtNum(x, digits);

/* ───────── Giriş durumu ───────── */
export interface Qty {
  text: string;
  unit: string;
  units: Unit[];
  value: number | null;
  empty: boolean;
  invalid: boolean;
  setText: (t: string) => void;
  setUnit: (u: string) => void;
  set: (t: string, u?: string) => void;
  /** Sayıyı seçili birimde metne çevirip yazar */
  setValue: (v: number) => void;
}

export function useQty(initText: string, units: Unit[], initUnit?: string, opts?: { noPrefix?: boolean }): Qty {
  const [text, setText] = useState(initText);
  const [unit, setUnit] = useState(initUnit ?? units[0].label);
  const mul = (units.find((u) => u.label === unit) ?? units[0]).mul;
  const empty = text.trim() === '';
  let parsed: { value: number; prefix?: number } | null;
  if (opts?.noPrefix) {
    const n = parseNum(text);
    parsed = n === null ? null : { value: n };
  } else parsed = parseQty(text);
  const value = parsed ? parsed.value * (parsed.prefix ?? mul) : null;
  return {
    text, unit, units, value, empty, invalid: !empty && parsed === null, setText, setUnit,
    set: (t, u) => { setText(t); if (u) setUnit(u); },
    setValue: (v) => setText(toInputText(v / mul)),
  };
}

/** Geçerli ve (istenirse) pozitif değer; değilse null */
export function val(q: Qty, rule: 'positive' | 'nonneg' | 'any' = 'positive'): number | null {
  if (q.value === null) return null;
  if (rule === 'positive' && !(q.value > 0)) return null;
  if (rule === 'nonneg' && !(q.value >= 0)) return null;
  return q.value;
}

/* ───────── Giriş alanı ───────── */
export function QtyField({ q, label, sym, hint, rule = 'positive', placeholder, optional }: {
  q: Qty; label: string; sym?: ReactNode; hint?: ReactNode; rule?: 'positive' | 'nonneg' | 'any'; placeholder?: string; optional?: boolean;
}) {
  const id = useId();
  const msgId = `${id}-m`;
  const range = q.value !== null && val(q, rule) === null;
  const bad = q.invalid || range;
  const msg = q.invalid ? 'Hata: sayı okunamadı (ör. 4,7 ya da 4k7).' : range ? (rule === 'positive' ? 'Hata: sıfırdan büyük olmalı.' : 'Hata: negatif olamaz.') : null;
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.fieldLabel}>
        <span>{label}{optional && <span className={s.optional}> (isteğe bağlı)</span>}</span>
        {sym && <span className={s.sym}>{sym}</span>}
        {q.units.length === 1 && <span className="visually-hidden"> ({q.units[0].label})</span>}
      </label>
      <div className={cx(s.control, bad && s.bad)}>
        <input id={id} inputMode="decimal" autoComplete="off" spellCheck={false} value={q.text} placeholder={placeholder}
          aria-invalid={bad || undefined} aria-describedby={msg || hint ? msgId : undefined}
          onChange={(e) => q.setText(e.target.value)} />
        {q.units.length > 1 ? (
          <select aria-label={`${label}: birim`} value={q.unit} onChange={(e) => q.setUnit(e.target.value)}>
            {q.units.map((u) => <option key={u.label} value={u.label}>{u.label}</option>)}
          </select>
        ) : (
          <span className={s.unitStatic} aria-hidden>{q.units[0].label}</span>
        )}
      </div>
      {msg ? <div id={msgId} className={s.errText}>{msg}</div> : hint ? <div id={msgId} className={s.hint}>{hint}</div> : null}
    </div>
  );
}

/* ───────── Seçim düğmeleri (radyo grubu) ───────── */
export function Segmented<T extends string>({ label, value, options, onChange, hideLegend }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; hideLegend?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={s.segWrap}>
      <legend className={hideLegend ? 'visually-hidden' : s.segLegend}>{label}</legend>
      <div className={s.seg}>
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const SERIES_OPTIONS: { value: Series; label: string }[] = [
  { value: 'E12', label: 'E12 (%10)' },
  { value: 'E24', label: 'E24 (%5)' },
  { value: 'E96', label: 'E96 (%1)' },
];

/* ───────── Kaynaktaki örnekler ───────── */
export type Preset = { label: string; ref: string; apply: () => void };
export function Presets({ items }: { items: Preset[] }) {
  return (
    <div className={s.presets} role="group" aria-label="Kaynaktaki örnekler">
      <span className={s.presetsLabel}>Kaynaktaki örnekler</span>
      <div className={s.presetRow}>
        {items.map((p) => (
          <button key={p.ref + p.label} type="button" className={s.preset} onClick={p.apply}>
            <span className={s.presetRef}>{p.ref}</span>
            <span>{p.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────── Sonuç paneli ───────── */
export type StatItem = { label: ReactNode; value: ReactNode; hint?: ReactNode };
export function Hero({ label, value, std, stats, children, tone }: {
  label: ReactNode; value: ReactNode; std?: ReactNode; stats?: StatItem[]; children?: ReactNode; tone?: 'ok' | 'warn' | 'danger';
}) {
  return (
    <section className={cx(s.hero, tone && s[`hero_${tone}`])} aria-label="Sonuç">
      <div className={s.heroLabel}>{label}</div>
      <div className={s.heroValue} aria-live="polite">{value}</div>
      {std && <div className={s.heroStd}>{std}</div>}
      {stats && stats.length > 0 && (
        <dl className={s.stats}>
          {stats.map((st, i) => (
            <div key={i} className={s.stat}>
              <dt>{st.label}</dt>
              <dd>{st.value}</dd>
              {st.hint && <dd className={s.statHint}>{st.hint}</dd>}
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

/** Boş/hatalı girişte sonuç paneli yerine gösterilir */
export function NoResult({ children }: { children: ReactNode }) {
  return (
    <section className={cx(s.hero, s.heroEmpty)} aria-label="Sonuç">
      <div className={s.heroLabel}>Sonuç</div>
      <div className={s.emptyText} role="status">{children}</div>
    </section>
  );
}

/** "Hesaplanan + en yakın standart değer" çipi */
export function StdChip({ series, value, unit, note }: { series: string; value: number; unit: string; note?: ReactNode }) {
  return (
    <span className={s.stdChip}>
      <span className={s.stdSeries}>Standart {series}</span>
      <strong>{si(value, unit)}</strong>
      {note && <span className={s.stdNote}>{note}</span>}
    </span>
  );
}

/** Bir direnç için E12/E24/E96 en yakın değerler satırı */
export function SeriesLine({ value, unit = 'Ω' }: { value: number; unit?: string }) {
  return (
    <span className={s.seriesLine}>
      {(['E12', 'E24', 'E96'] as Series[]).map((sr) => (
        <span key={sr}><span className={s.stdSeries}>{sr}</span> {si(standardValue(value, sr), unit)}</span>
      ))}
    </span>
  );
}

/* ───────── Adım adım ───────── */
export type Step = { title: ReactNode; formula?: ReactNode; subst?: ReactNode };
export function Steps({ items, title = 'Adım adım' }: { items: Step[]; title?: string }) {
  return (
    <Card title={title} eyebrow="Formül ve yerine konmuş değerler" className={s.stepsCard}>
      <ol className={s.steps}>
        {items.map((st, i) => (
          <li key={i} className={s.step}>
            <span className={s.stepNum} aria-hidden>{i + 1}</span>
            <div className={s.stepBody}>
              <div className={s.stepTitle}>{st.title}</div>
              {st.formula && <div className={s.formula}>{st.formula}</div>}
              {st.subst && <div className={s.subst}>{st.subst}</div>}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/* ───────── Uyarılar ───────── */
export function Note({ tone = 'accent', title, children }: { tone?: 'accent' | 'warn' | 'danger' | 'ok'; title: ReactNode; children?: ReactNode }) {
  return <Callout tone={tone} title={title}>{children}</Callout>;
}
export function Notes({ children }: { children: ReactNode }) {
  return <div className={s.notes}>{children}</div>;
}

/* ───────── Kılıf tablosu (Slayt 8) ───────── */
const PKG_TEXT: Record<PackageStatus, { tone: 'ok' | 'warn' | 'danger'; text: string }> = {
  uygun: { tone: 'ok', text: 'Uygun' },
  sinirda: { tone: 'warn', text: 'Sınırda: yarı kuralını aşıyor' },
  yetmez: { tone: 'danger', text: 'Yetmez: sınır aşıldı' },
};
export function PackageTable({ p, r }: { p: number; r?: number }) {
  const rows = packageChecks(p).map((c) => [
    <strong key="k" className="num">{c.id}</strong>,
    <span key="l" className="num">{si(c.limit, 'W')}</span>,
    <span key="h" className="num">{si(c.half, 'W')}</span>,
    ...(r ? [<span key="v" className="num">{si(Math.sqrt(c.limit * r), 'V')}</span>] : []),
    <Badge key="b" tone={PKG_TEXT[c.status].tone}>{PKG_TEXT[c.status].text}</Badge>,
  ]);
  return (
    <div className={s.pkg}>
      <div className={s.pkgHead}>
        <span className={s.blockTitle}>SMD kılıf kontrolü</span>
        <span className={s.refTag}>Slayt 8</span>
      </div>
      <Table caption="SMD direnç kılıfı güç kontrolü" headers={['Kılıf', 'Sınır', 'Yarısı', ...(r ? ['Sınırdaki V'] : []), 'Durum']} rows={rows} />
      <p className={s.small}>Kural: hesaplanan güç ({si(p, 'W')}) kılıf sınırının en fazla yarısı olmalı. Sınırlar yaygın tipik değerlerdir; üreticiye göre biraz değişir.{r ? ' "Sınırdaki V": bu dirence kılıf sınırında uygulanabilecek gerilim, V = √(P × R) (Slayt 20).' : ''}</p>
    </div>
  );
}

/* ───────── Yatay oran çubuğu ───────── */
export function SplitBar({ parts, label }: { parts: { value: number; label: string; tone: 'accent' | 'volt' | 'warn' | 'muted' }[]; label: string }) {
  const total = parts.reduce((a, p) => a + Math.max(0, p.value), 0) || 1;
  return (
    <figure className={s.split} aria-label={label}>
      <div className={s.splitBar} aria-hidden>
        {parts.map((p, i) => <span key={i} className={s[`seg_${p.tone}`]} style={{ width: `${(Math.max(0, p.value) / total) * 100}%` }} />)}
      </div>
      <figcaption className={s.splitLegend}>
        {parts.map((p, i) => (
          <span key={i}><span className={cx(s.swatch, s[`seg_${p.tone}`])} aria-hidden />{p.label}</span>
        ))}
      </figcaption>
    </figure>
  );
}

/* ───────── Gövde düzeni ───────── */
export function ToolBody({ presets, inputs, result, notes, steps, extra }: {
  presets?: ReactNode; inputs: ReactNode; result: ReactNode; notes?: ReactNode; steps?: ReactNode; extra?: ReactNode;
}) {
  return (
    <>
      {presets}
      <div className={s.body}>
        <Card title="Girişler" eyebrow="Değerler" className={s.inputsCard}>
          <div className={s.inputs}>{inputs}</div>
        </Card>
        <div className={s.resultCol}>
          {result}
          {notes}
        </div>
      </div>
      {extra}
      {steps}
    </>
  );
}

/** Sonuç vurgusu: adım satırlarında sonucu belirginleştirir */
export const B = ({ children }: { children: ReactNode }) => <b className={s.hl}>{children}</b>;
