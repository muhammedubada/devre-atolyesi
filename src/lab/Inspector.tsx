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
const SIGNED = new Set(['V', 'V0', 'I0', 'Tamb', 'Vth']);

function ParamInput({ field, value, disabled, onCommit }: { field: ParamField; value: number | undefined; disabled?: boolean; onCommit: (v: number | undefined) => void }) {
  const id = useId();
  const [text, setText] = useState(value === undefined ? '' : formatSIInput(value));
  const [bad, setBad] = useState<string | null>(null);
  useEffect(() => { setText(value === undefined ? '' : formatSIInput(value)); setBad(null); }, [value]);
  const commit = () => {
    const t = text.trim();
    if (!t) {
      if (field.optional) { setBad(null); if (value !== undefined) onCommit(undefined); return; }
      setBad('Bu değer gerekli.'); return;
    }
    const v = parseSI(t);
    if (v === null) { setBad('Sayı okunamadı. Örnek: 4,7k · 100n · 2,2M'); return; }
    if (!SIGNED.has(field.key) && v <= 0) { setBad('Değer sıfırdan büyük olmalı.'); return; }
    setBad(null);
    if (v !== value) onCommit(v);
    else setText(formatSIInput(v));
  };
  return (
    <div className={s.field}>
      <label htmlFor={id}>{field.label}{field.optional ? ' (isteğe bağlı)' : ''}</label>
      <div className={`${s.inputRow} ${bad ? s.bad : ''}`}>
        <input id={id} inputMode="decimal" autoComplete="off" spellCheck={false} value={text} disabled={disabled}
          aria-invalid={!!bad} aria-describedby={bad ? `${id}-e` : undefined}
          placeholder={field.optional ? 'yok' : undefined}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') { setText(value === undefined ? '' : formatSIInput(value)); setBad(null); } }} />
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
          {!readOnly && <li>Kısayollar: R döndür, M aynala, Delete sil, Ctrl+Z geri al, Ctrl+Y yinele, Esc iptal, oklar taşı.</li>}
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
            {c.kind !== 'voltmeter' && c.kind !== 'ground' && <><dt>{c.kind === 'nmos' ? 'I (D→S)' : 'Akım I'}</dt><dd>{fmtSI(r.i, 'A')}</dd></>}
            {c.kind !== 'ammeter' && c.kind !== 'ground' && <><dt>{c.kind === 'nmos' ? 'VDS' : 'Gerilim V'}</dt><dd>{fmtSI(r.v, 'V')}</dd></>}
            {!['voltmeter', 'ammeter', 'ground'].includes(c.kind) && <><dt>{c.kind === 'vsource' ? 'Verdiği güç' : 'Güç P'}</dt><dd>{fmtSI(r.p, 'W')}</dd></>}
            {c.kind === 'nmos' && r.extra && <><dt>VGS</dt><dd>{fmtSI(r.extra.vgs ?? 0, 'V')}</dd><dt>Çip sıcaklığı</dt><dd>{fmtNum(r.extra.tj ?? 0, 3)} °C</dd><dt>Kanal</dt><dd>{r.extra.on ? 'iletimde' : 'kesimde'}</dd></>}
            {(c.kind === 'led' || c.kind === 'load') && r.extra?.brightness !== undefined && <><dt>Parlaklık</dt><dd>%{Math.round(Math.min(1, r.extra.brightness) * 100)}</dd></>}
            {['diode', 'schottky', 'zener'].includes(c.kind) && r.extra && <><dt>İletim</dt><dd>{r.extra.conducting ? 'iletimde' : 'tıkamada'}</dd></>}
          </dl>
          {r.status === 'ok' && r.messages.length > 0 && <div className={`${s.msg} ${s.msgWarn}`}>{r.messages.join(' ')}</div>}
          {r.status === 'warning' && <div className={`${s.msg} ${s.msgWarn}`} role="status"><span className={s.msgTag}>SINIRDA</span>{r.messages.join(' ')}</div>}
          {r.status === 'burnt' && <div className={`${s.msg} ${s.msgBurnt}`} role="status"><span className={s.msgTag}>YANDI</span>{r.messages.join(' ')}</div>}
        </>
      ) : frame && !frame.ok ? <p className={s.help}>Ölçüm yok: devre çözülemedi.</p> : null)}
      {actions}
    </div>
  );
}
