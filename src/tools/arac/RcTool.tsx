import { useState } from 'react';
import { Table } from '@/ui';
import { capForCutoff, rc, rcCutoff, rcVoltage, resForCutoff, standardValue, type Series } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, SERIES_OPTIONS, Segmented, StdChip, Steps, ToolBody, UNITS, num, pct, si, useQty, val } from '../kit';
import s from '../tools.module.css';

type Mode = 'rc' | 'fc';

/** Şarj eğrisi: 0–5τ, τ çizgileri, %63 düzeyi ve isteğe bağlı t anı */
function ChargeCurve({ tau, vs, t }: { tau: number; vs: number | null; t: number | null }) {
  const W = 320, H = 150, L = 34, Rr = 10, T = 10, Bt = 26;
  const pw = W - L - Rr, ph = H - T - Bt;
  const x = (n: number) => L + (n / 5) * pw;
  const y = (f: number) => T + (1 - f) * ph;
  const pts = Array.from({ length: 101 }, (_, k) => { const n = (k / 100) * 5; return `${x(n).toFixed(1)},${y(1 - Math.exp(-n)).toFixed(1)}`; }).join(' ');
  const tn = t !== null ? Math.min(5, t / tau) : null;
  const desc = `Kondansatör dolma eğrisi. 1τ = ${si(tau, 's')} sonunda %63, 5τ = ${si(5 * tau, 's')} sonunda %99.`;
  return (
    <figure className={s.chart}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc}>
        <rect x={L} y={T} width={pw} height={ph} className={s.chartFrame} />
        {[1, 2, 3, 4].map((n) => <line key={n} x1={x(n)} x2={x(n)} y1={T} y2={T + ph} className={s.chartGrid} />)}
        <line x1={L} x2={L + pw} y1={y(0.632)} y2={y(0.632)} className={s.chartRef} />
        <text x={L - 4} y={y(0.632) + 3} className={s.chartTextEnd}>%63</text>
        <text x={L - 4} y={y(1) + 3} className={s.chartTextEnd}>{vs ? si(vs, 'V', 2) : '%100'}</text>
        <text x={L - 4} y={y(0) + 3} className={s.chartTextEnd}>0</text>
        <polyline points={pts} className={s.chartCurve} />
        <circle cx={x(1)} cy={y(0.632)} r={4} className={s.chartDot} />
        {[0, 1, 2, 3, 4, 5].map((n) => <text key={n} x={x(n)} y={H - 10} className={s.chartTextMid}>{n === 0 ? '0' : `${n}τ`}</text>)}
        {tn !== null && <>
          <line x1={x(tn)} x2={x(tn)} y1={T} y2={T + ph} className={s.chartT} />
          <circle cx={x(tn)} cy={y(1 - Math.exp(-tn))} r={4} className={s.chartTDot} />
        </>}
      </svg>
      <figcaption className={s.small}>Kondansatör önce hızlı, sonra giderek yavaş dolar (Slayt 24). Nokta 1τ anını{tn !== null ? ', dikey çizgi girdiğin t anını' : ''} gösterir.</figcaption>
    </figure>
  );
}

/** RC: τ, %63 süresi, 5τ ve alçak geçiren kesim frekansı (Slayt 25–30). */
export function RcTool() {
  const [mode, setMode] = useState<Mode>('rc');
  const r = useQty('10', UNITS.Ohm, 'kΩ');
  const c = useQty('1', UNITS.F, 'µF');
  const vs = useQty('3,3', UNITS.V, 'V');
  const t = useQty('', UNITS.s, 'ms');
  // fc modu
  const fc = useQty('100', UNITS.Hz, 'Hz');
  const kr = useQty('10', UNITS.Ohm, 'kΩ');
  const kc = useQty('100', UNITS.F, 'nF');
  const [knownName, setKnownName] = useState<'R' | 'C'>('R');
  const [series, setSeries] = useState<Series>('E12');

  const pr = (a: string, au: string, b: string, bu: string, v = '', tt = '', tu = 'ms') => { setMode('rc'); r.set(a, au); c.set(b, bu); vs.set(v, 'V'); t.set(tt, tu); };
  const presets = (
    <Presets items={[
      { ref: 'Slayt 26', label: 'ESP32 EN: 10 kΩ, 1 µF, 3,3 V', apply: () => pr('10', 'kΩ', '1', 'µF', '3,3') },
      { ref: 'Slayt 27', label: 'Buton: 10 kΩ, 100 nF', apply: () => pr('10', 'kΩ', '100', 'nF') },
      { ref: 'Slayt 29', label: 'Filtre: 10 kΩ, 100 nF', apply: () => pr('10', 'kΩ', '100', 'nF') },
      { ref: 'Slayt 33', label: 'Deney: 100 kΩ, 100 µF, 5 V, 10 s', apply: () => pr('100', 'kΩ', '100', 'µF', '5', '10', 's') },
      { ref: 'Slayt 30', label: '100 Hz için C (R = 10 kΩ)', apply: () => { setMode('fc'); fc.set('100', 'Hz'); setKnownName('R'); kr.set('10', 'kΩ'); setSeries('E12'); } },
      { ref: 'Slayt 32', label: '1 kHz için R (C = 100 nF)', apply: () => { setMode('fc'); fc.set('1', 'kHz'); setKnownName('C'); kc.set('100', 'nF'); setSeries('E24'); } },
    ]} />
  );
  const modeSel = <Segmented label="Ne hesaplansın?" value={mode} onChange={setMode} options={[{ value: 'rc', label: 'R ve C’den τ ve fc' }, { value: 'fc', label: 'Hedef fc’den eleman' }]} />;

  if (mode === 'rc') {
    const R = val(r), C = val(c), Vs = vs.empty ? null : val(vs), Tt = t.empty ? null : val(t, 'nonneg');
    const inputs = (
      <>
        {modeSel}
        <QtyField q={r} label="Direnç" sym="R" />
        <QtyField q={c} label="Kapasite" sym="C" />
        <QtyField q={vs} label="Kaynak gerilimi" sym="Vkaynak" optional hint="Verilirse %63 gerilimi ve t anındaki gerilim de hesaplanır." />
        <QtyField q={t} label="Zaman" sym="t" optional rule="nonneg" hint="Bu andaki doluluk ve kondansatör gerilimi." />
      </>
    );
    if (R === null || C === null) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>R ve C’yi gir.</NoResult>} />;
    const x = rc(R, C);
    const frac = Tt !== null ? 1 - Math.exp(-Tt / x.tau) : null;
    const result = (
      <Hero label="Zaman sabiti τ = R × C" value={si(x.tau, 's')}
        std={<>%63’e ulaşma süresi <strong>{si(x.t63, 's')}</strong> · dolmuş kabul (5τ) <strong>{si(x.t5, 's')}</strong></>}
        stats={[
          { label: 'Kesim frekansı fc', value: si(x.fc, 'Hz') },
          { label: '5τ (dolmuş kabul)', value: si(x.t5, 's') },
          ...(Vs !== null ? [{ label: '1τ anında gerilim (%63)', value: si(rcVoltage(Vs, x.tau, x.tau), 'V') }] : []),
          ...(frac !== null ? [{ label: `t = ${si(Tt!, 's')} anında`, value: Vs !== null ? si(Vs * frac, 'V') : pct(frac), hint: Vs !== null ? `doluluk ${pct(frac)}` : undefined }] : []),
        ]}>
        <ChargeCurve tau={x.tau} vs={Vs} t={Tt} />
      </Hero>
    );
    const items = [
      { title: 'Zaman sabiti', formula: 'τ = R × C', subst: <>{si(R, 'Ω')} × {si(C, 'F')} = <B>{si(x.tau, 's')}</B></> },
      { title: 'Dolmuş kabul süresi', formula: '5τ', subst: <>5 × {si(x.tau, 's')} = <B>{si(x.t5, 's')}</B></> },
      ...(Vs !== null ? [{ title: '%63 gerilimi', formula: 'V(τ) = Vkaynak × (1 − e⁻¹)', subst: <>{si(Vs, 'V')} × 0,632 = <B>{si(rcVoltage(Vs, x.tau, x.tau), 'V')}</B></> }] : []),
      ...(frac !== null ? [{ title: 't anındaki doluluk', formula: 'V(t) = Vkaynak × (1 − e^(−t/τ))', subst: <>1 − e^(−{num(Tt! / x.tau)}) = <B>{pct(frac)}</B>{Vs !== null && <> → <B>{si(Vs * frac, 'V')}</B></>}</> }] : []),
      { title: 'Alçak geçiren kesim frekansı', formula: 'fc = 1 / (2π × R × C)', subst: <>1 / (2π × {si(R, 'Ω')} × {si(C, 'F')}) = <B>{si(x.fc, 'Hz')}</B></> },
    ];
    const extra = (
      <div className={s.pkg}>
        <div className={s.pkgHead}><span className={s.blockTitle}>Doluluk tablosu</span><span className={s.refTag}>Slayt 25</span></div>
        <Table caption="RC doluluk tablosu" headers={['Geçen süre', 'Süre', 'Doluluk', ...(Vs !== null ? ['Gerilim'] : [])]}
          rows={x.table.map((row) => [`${row.n}τ`, <span key="t" className="num">{si(row.n * x.tau, 's')}</span>, <span key="f" className="num">{pct(row.fraction, 3)}</span>, ...(Vs !== null ? [<span key="v" className="num">{si(Vs * row.fraction, 'V')}</span>] : [])])} />
      </div>
    );
    const notes = (
      <Notes>
        <Note title="Birim kısayolu (Slayt 25)">kΩ × µF = ms. 10 kΩ × 1 µF = 10 ms.</Note>
        <Note title="Kesim frekansını seçmek (Slayt 29)">Kesim frekansını sinyalin en hızlı değişiminin 5–10 katı seç; daha düşüğü sinyalin kendisini de yavaşlatır.</Note>
      </Notes>
    );
    return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} extra={extra} steps={<Steps items={items} />} />;
  }

  // ── hedef fc'den eleman ──
  const Fc = val(fc), KR = val(kr), KC = val(kc);
  const inputs = (
    <>
      {modeSel}
      <QtyField q={fc} label="Hedef kesim frekansı" sym="fc" />
      <Segmented label="Bilinen eleman" value={knownName} onChange={setKnownName} options={[{ value: 'R', label: 'R seçildi → C' }, { value: 'C', label: 'C seçildi → R' }]} />
      {knownName === 'R' ? <QtyField q={kr} label="Direnç" sym="R" hint="Genellikle önce direnç seçilir (Slayt 30)." /> : <QtyField q={kc} label="Kapasite" sym="C" />}
      <Segmented label="Standart seri" value={series} onChange={setSeries} options={SERIES_OPTIONS.slice(0, 2)} />
    </>
  );
  const known = knownName === 'R' ? KR : KC;
  if (Fc === null || known === null) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Hedef frekansı ve bilinen elemanı gir.</NoResult>} />;
  const calc = knownName === 'R' ? capForCutoff(known, Fc) : resForCutoff(known, Fc);
  const std = standardValue(calc, series);
  const unit = knownName === 'R' ? 'F' : 'Ω';
  const fReal = knownName === 'R' ? rcCutoff(known, std) : rcCutoff(std, known);
  const result = (
    <Hero label={knownName === 'R' ? 'Gereken kapasite' : 'Gereken direnç'} value={si(calc, unit)}
      std={<StdChip series={series} value={std} unit={unit} note={`gerçek fc ${si(fReal, 'Hz')}`} />}
      stats={[{ label: 'Standart değerle fc', value: si(fReal, 'Hz') }, { label: 'Zaman sabiti τ', value: si(knownName === 'R' ? known * std : std * known, 's') }]} />
  );
  const items = [
    knownName === 'R'
      ? { title: 'Kapasiteyi hesapla', formula: 'C = 1 / (2π × R × fc)', subst: <>1 / (2π × {si(known, 'Ω')} × {si(Fc, 'Hz')}) = <B>{si(calc, 'F')}</B></> }
      : { title: 'Direnci hesapla', formula: 'R = 1 / (2π × C × fc)', subst: <>1 / (2π × {si(known, 'F')} × {si(Fc, 'Hz')}) = <B>{si(calc, 'Ω')}</B></> },
    { title: `Standart değere yuvarla (${series})`, subst: <>{si(calc, unit)} → <B>{si(std, unit)}</B></> },
    { title: 'Sonucu yeniden hesapla', formula: 'fc = 1 / (2π × R × C)', subst: <>gerçek kesim frekansı <B>{si(fReal, 'Hz')}</B></> },
  ];
  const notes = (
    <Notes>
      <Note title="Tasarım sırası (Slayt 30)">Önce istenen frekansı belirle, bir elemanı (genellikle direnci) seç, diğerini hesapla, standart değere yuvarla ve sonucu yeniden hesapla.</Note>
    </Notes>
  );
  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={<Steps items={items} />} />;
}
