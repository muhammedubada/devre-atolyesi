/** Editörün yan paneli: seçili parçanın değerleri ve canlı ölçümleri */
import { useEffect, useId, useState } from 'react';
import type { LabCircuit, PlacedComponent, NetlistMapping } from './types';
import { PARTS, RESISTOR_PACKAGES, LED_COLORS, type ParamField } from './parts/catalog';
import { formatSIInput, parseSI } from './units';
import type { SimFrame } from './sim';
import { PACKAGE_PMAX } from './netlist';
import { fmtSI, fmtNum } from '@/i18n';
import s from './editor.module.css';

/** Negatif olabilen parametreler; diğerleri > 0 olmalı */
const SIGNED = new Set(['V', 'V0', 'I0', 'Tamb', 'Vth', 'I', 'Vlow', 'Vhigh']);
/** Sıfır olabilen parametreler */
const ZERO_OK = new Set(['delay']);

/** Ölçüm satırı adları (türe göre akım/gerilim tanımı) */
const I_LABEL: Partial<Record<PlacedComponent['kind'], string>> = {
  nmos: 'I (D→S)', pmos: 'I (S→D)', npn: 'Kollektör akımı IC', pnp: 'Kollektör akımı IC', potentiometer: 'Akım (1. uç)', relay: 'Bobin akımı',
};
const V_LABEL: Partial<Record<PlacedComponent['kind'], string>> = {
  nmos: 'VDS', pmos: 'VSD', npn: 'VCE', pnp: 'VEC', potentiometer: 'Gerilim (1–3)', relay: 'Bobin gerilimi',
};
const REGION = ['kesimde', 'doğrusal (aktif) bölgede', 'doyumda'];

/** Potansiyometre konumu: kaydırıcı ve adım düğmeleri (%5) */
function SliderInput({ field, value, disabled, onCommit }: { field: ParamField; value: number | undefined; disabled?: boolean; onCommit: (v: number) => void }) {
  const id = useId();
  const v = Math.max(0, Math.min(1, value ?? 0.5));
  const pct = Math.round(v * 100);
  const step = (d: number) => onCommit(Math.max(0, Math.min(1, Math.round((v + d) * 100) / 100)));
  return (
    <div className={s.field}>
      <label htmlFor={id}>{field.label}: %{pct}</label>
      <div className={s.sliderRow}>
        <button type="button" className={s.stepBtn} disabled={disabled || v <= 0} onClick={() => step(-0.05)} aria-label={`${field.label}: %5 azalt`}>−</button>
        <input id={id} type="range" min={0} max={100} step={1} value={pct} disabled={disabled} className={s.range}
          aria-valuetext={`yüzde ${pct}`} onChange={(e) => onCommit(Number(e.target.value) / 100)} />
        <button type="button" className={s.stepBtn} disabled={disabled || v >= 1} onClick={() => step(0.05)} aria-label={`${field.label}: %5 artır`}>+</button>
      </div>
    </div>
  );
}

function ParamInput({ field, value, disabled, onCommit }: { field: ParamField; value: number | undefined; disabled?: boolean; onCommit: (v: number | undefined) => void }) {
  const id = useId();
  const pct = field.kind === 'percent';
  const show = (x: number | undefined) => (x === undefined ? '' : pct ? fmtNum(x * 100, 4) : formatSIInput(x));
  const [text, setText] = useState(show(value));
  const [bad, setBad] = useState<string | null>(null);
  useEffect(() => { setText(show(value)); setBad(null); }, [value]);
  const commit = () => {
    const t = text.trim();
    if (!t) {
      if (field.optional) { setBad(null); if (value !== undefined) onCommit(undefined); return; }
      setBad('Bu değer gerekli.'); return;
    }
    const raw = parseSI(t.replace(/^%|%$/g, ''));
    if (raw === null) { setBad('Sayı okunamadı. Örnek: 4,7k · 100n · 2,2M'); return; }
    const v = pct ? raw / 100 : raw;
    if (pct && (v <= 0 || v > 1)) { setBad('Yüzde 0 ile 100 arasında olmalı.'); return; }
    if (ZERO_OK.has(field.key) ? v < 0 : !SIGNED.has(field.key) && v <= 0) { setBad(ZERO_OK.has(field.key) ? 'Değer negatif olamaz.' : 'Değer sıfırdan büyük olmalı.'); return; }
    setBad(null);
    if (v !== value) onCommit(v);
    else setText(show(v));
  };
  return (
    <div className={s.field}>
      <label htmlFor={id}>{field.label}{field.optional ? ' (isteğe bağlı)' : ''}</label>
      <div className={`${s.inputRow} ${bad ? s.bad : ''}`}>
        <input id={id} inputMode="decimal" autoComplete="off" spellCheck={false} value={text} disabled={disabled}
          aria-invalid={!!bad} aria-describedby={bad ? `${id}-e` : undefined}
          placeholder={field.optional ? 'yok' : undefined}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') { setText(show(value)); setBad(null); } }} />
        {field.unit && <span className={s.unitBox} aria-hidden>{field.unit}</span>}
      </div>
      {bad && <span id={`${id}-e`} className={s.err}>{bad}</span>}
    </div>
  );
}

function LabelInput({ value, disabled, onCommit }: { value: string; disabled?: boolean; onCommit: (v: string) => void }) {
  const id = useId();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className={s.field}>
      <label htmlFor={id}>Etiket</label>
      <div className={s.inputRow}>
        <input id={id} value={text} disabled={disabled} maxLength={24} onChange={(e) => setText(e.target.value)}
          onBlur={() => { if (text.trim() !== value) onCommit(text.trim()); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }} />
      </div>
    </div>
  );
}

export interface InspectorProps {
  circuit: LabCircuit;
  selected: PlacedComponent | null;
  selectedWire: string | null;
  frame: SimFrame | null;
  mapping: NetlistMapping;
  readOnly?: boolean;
  live?: boolean;
  onParams: (id: string, patch: { params?: Record<string, number | undefined>; label?: string; pkg?: string }) => void;
  onDeleteWire: (id: string) => void;
  actions: JSX.Element | null;
}

export function Inspector({ circuit, selected: c, selectedWire, frame, mapping, readOnly, live, onParams, onDeleteWire, actions }: InspectorProps) {
  const pkgId = useId();
  const colId = useId();
  if (!c && selectedWire) {
    const node = mapping.wireNode[selectedWire];
    const v = node === '0' ? 0 : frame?.ok ? frame.nodeV[node] : undefined;
    return (
      <div className={s.insp} aria-label="Seçili tel">
        <div className={s.inspHead}><strong>Tel {selectedWire}</strong><span className={s.kind}>tel</span></div>
        {live && v !== undefined && (
          <dl className={s.meas}><dt>Düğüm gerilimi (GND'ye göre)</dt><dd>{fmtSI(v, 'V')}</dd></dl>
        )}
        {!readOnly && <div className={s.actions}><button type="button" className={s.toggle} onClick={() => onDeleteWire(selectedWire)}>Teli sil</button></div>}
      </div>
    );
  }
  if (!c) {
    return (
      <div className={s.insp}>
        <strong>Nasıl kullanılır?</strong>
        <ul className={s.helpList}>
          {!readOnly && <li>Paletten bir parçayı tuvale sürükle ya da dokunarak ekle.</li>}
          {!readOnly && <li>Tel çekmek için bir pine bas ve başka bir pine ya da tele sürükle; ya da “Tel” aracıyla tıklayarak köşe koy.</li>}
          <li>Parçayı seçince değerleri ve canlı ölçümler burada görünür.</li>
          {!readOnly && <li>Kısayollar: R döndür, M aynala, Delete sil, Ctrl+Z geri al, Ctrl+Y yinele, Esc iptal, oklar taşı; Boşluk anahtarı açar/kapar, potansiyometre sürgüsünü %10 ilerletir.</li>}
          <li>Tuvali kaydırmak için boş alanı sürükle; tekerlek ya da iki parmakla yakınlaştır.</li>
        </ul>
        <p className={s.help}>Parça sayısı: {circuit.components.length} · Tel sayısı: {circuit.wires.length}</p>
      </div>
    );
  }
  const info = PARTS[c.kind];
  const r = live && frame?.ok ? frame.el[c.id] : undefined;
  const ro = readOnly;
  return (
    <div className={s.insp} aria-label={`Seçili parça: ${c.label ?? c.id}`}>
      <div className={s.inspHead}>
        <strong>{c.label ?? c.id}</strong>
        <span className={s.kind}>{info.name}</span>
      </div>
      {c.locked && <span className={s.lockNote}>Kilitli parça: taşınamaz, döndürülemez, silinemez.</span>}
      {c.kind !== 'ground' && <LabelInput key={c.id} value={c.label ?? ''} disabled={ro} onCommit={(v) => onParams(c.id, { label: v })} />}
      {info.fields.map((f) => f.kind === 'toggle' ? (
        <div className={s.field} key={`${c.id}:${f.key}`}>
          <span className={s.fieldLabel}>{f.label}</span>
          <button type="button" className={s.toggle} aria-pressed={!!c.params[f.key]} disabled={ro}
            onClick={() => onParams(c.id, { params: { [f.key]: c.params[f.key] ? 0 : 1 } })}>
            {c.params[f.key] ? f.states![1] : f.states![0]} <span className={s.help}>(değiştir: Boşluk)</span>
          </button>
        </div>
      ) : f.kind === 'slider' ? (
        <SliderInput key={`${c.id}:${f.key}`} field={f} value={c.params[f.key]} disabled={ro} onCommit={(v) => onParams(c.id, { params: { [f.key]: v } })} />
      ) : (
        <ParamInput key={`${c.id}:${f.key}`} field={f} value={c.params[f.key]} disabled={ro} onCommit={(v) => onParams(c.id, { params: { [f.key]: v } })} />
      ))}
      {c.kind === 'resistor' && (
        <div className={s.field}>
          <label htmlFor={pkgId}>Kılıf (güç sınırı)</label>
          <select id={pkgId} className={s.select} value={c.pkg ?? ''} disabled={ro} onChange={(e) => onParams(c.id, { pkg: e.target.value })}>
            <option value="">Belirtilmedi (sınır yok)</option>
            {[...new Set([...RESISTOR_PACKAGES, ...(c.pkg && !RESISTOR_PACKAGES.includes(c.pkg) ? [c.pkg] : [])])].map((p) => (
              <option key={p} value={p}>{p}{PACKAGE_PMAX[p] !== undefined ? ` · ${fmtSI(PACKAGE_PMAX[p], 'W')}` : ''}</option>
            ))}
          </select>
        </div>
      )}
      {c.kind === 'led' && (
        <div className={s.field}>
          <label htmlFor={colId}>Renk</label>
          <select id={colId} className={s.select} value={c.params.color ?? 0} disabled={ro} onChange={(e) => onParams(c.id, { params: { color: Number(e.target.value) } })}>
            {LED_COLORS.map((x) => <option key={x.value} value={x.value}>{x.name}</option>)}
          </select>
        </div>
      )}
      {live && (r ? (
        <>
          <dl className={s.meas} aria-label="Canlı ölçüm">
            {c.kind !== 'voltmeter' && c.kind !== 'ground' && <><dt>{I_LABEL[c.kind] ?? 'Akım I'}</dt><dd>{fmtSI(r.i, 'A')}</dd></>}
            {c.kind !== 'ammeter' && c.kind !== 'ground' && <><dt>{V_LABEL[c.kind] ?? 'Gerilim V'}</dt><dd>{fmtSI(r.v, 'V')}</dd></>}
            {!['voltmeter', 'ammeter', 'ground'].includes(c.kind) && <><dt>{['vsource', 'pulse', 'isource'].includes(c.kind) ? 'Verdiği güç' : c.kind === 'relay' ? 'Bobin gücü' : 'Güç P'}</dt><dd>{fmtSI(r.p, 'W')}</dd></>}
            {(c.kind === 'npn' || c.kind === 'pnp') && r.extra && <><dt>Baz akımı IB</dt><dd>{fmtSI(r.extra.ib ?? 0, 'A')}</dd><dt>{c.kind === 'npn' ? 'VBE' : 'VEB'}</dt><dd>{fmtSI(r.extra.vbe ?? 0, 'V')}</dd><dt>Bölge</dt><dd>{REGION[r.extra.region ?? 0]}</dd></>}
            {c.kind === 'pmos' && r.extra && <><dt>VSG</dt><dd>{fmtSI(r.extra.vsg ?? 0, 'V')}</dd><dt>Çip sıcaklığı</dt><dd>{fmtNum(r.extra.tj ?? 0, 3)} °C</dd><dt>Kanal</dt><dd>{r.extra.on ? 'iletimde' : 'kesimde'}</dd></>}
            {c.kind === 'potentiometer' && r.extra && <><dt>Sürgü gerilimi (3. uca göre)</dt><dd>{fmtSI(r.extra.vw ?? 0, 'V')}</dd><dt>Sürgü akımı</dt><dd>{fmtSI(Math.abs(r.extra.iw ?? 0) < 1e-9 ? 0 : r.extra.iw!, 'A')}</dd></>}
            {c.kind === 'fuse' && r.extra && <><dt>Durum</dt><dd>{r.extra.blown ? 'attı (açık devre)' : 'sağlam'}</dd></>}
            {c.kind === 'relay' && r.extra && <><dt>Kontak</dt><dd>{r.extra.closed ? 'kapalı (çekti)' : 'açık'}</dd><dt>Kontak akımı</dt><dd>{fmtSI(r.extra.ic ?? 0, 'A')}</dd></>}
            {c.kind === 'buzzer' && r.extra && <><dt>Ses</dt><dd>{(r.extra.level ?? 0) > 0.05 ? `çalıyor (%${Math.round(Math.min(1, r.extra.level ?? 0) * 100)})` : 'sessiz'}</dd></>}
            {c.kind === 'motor' && r.extra && <><dt>Dönüş</dt><dd>{(r.extra.speed ?? 0) > 0.05 ? `dönüyor (%${Math.round(Math.min(1, r.extra.speed ?? 0) * 100)}, ${r.extra.dir! < 0 ? 'ters yön' : 'ileri yön'})` : 'duruyor'}</dd></>}
            {c.kind === 'nmos' && r.extra && <><dt>VGS</dt><dd>{fmtSI(r.extra.vgs ?? 0, 'V')}</dd><dt>Çip sıcaklığı</dt><dd>{fmtNum(r.extra.tj ?? 0, 3)} °C</dd><dt>Kanal</dt><dd>{r.extra.on ? 'iletimde' : 'kesimde'}</dd></>}
            {(c.kind === 'led' || c.kind === 'load') && r.extra?.brightness !== undefined && <><dt>Parlaklık</dt><dd>%{Math.round(Math.min(1, r.extra.brightness) * 100)}</dd></>}
            {['diode', 'schottky', 'zener'].includes(c.kind) && r.extra && <><dt>İletim</dt><dd>{r.extra.conducting ? 'iletimde' : 'tıkamada'}</dd></>}
          </dl>
          {r.status === 'ok' && r.messages.length > 0 && <div className={`${s.msg} ${s.msgWarn}`}>{r.messages.join(' ')}</div>}
          {r.status === 'warning' && <div className={`${s.msg} ${s.msgWarn}`} role="status"><span className={s.msgTag}>SINIRDA</span>{r.messages.join(' ')}</div>}
          {r.status === 'burnt' && <div className={`${s.msg} ${s.msgBurnt}`} role="status"><span className={s.msgTag}>{c.kind === 'fuse' ? 'ATTI' : 'YANDI'}</span>{r.messages.join(' ')}</div>}
        </>
      ) : frame && !frame.ok ? <p className={s.help}>Ölçüm yok: devre çözülemedi.</p> : null)}
      {actions}
    </div>
  );
}
