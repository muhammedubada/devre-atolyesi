import { useState } from 'react';
import { Badge, Table } from '@/ui';
import { IPC2221, PCB_TABLE, traceResistance, traceWidth, type Layer } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, Segmented, Steps, ToolBody, UNITS, num, si, useQty, val } from '../kit';
import s from '../tools.module.css';

type Oz = '0.5' | '1' | '2';

/** Yolun kesiti: genişlik ve bakır kalınlığı ölçekli değil, yalnızca oran gösterir. */
function TraceSketch({ widthMm }: { widthMm: number }) {
  const pxPerMm = 60;
  const w = Math.min(280, Math.max(6, widthMm * pxPerMm));
  return (
    <figure className={s.trace} aria-label={`Yol genişliği ${num(widthMm, 2)} mm; 1 mm ölçek çizgisiyle karşılaştırma`}>
      <svg viewBox="0 0 300 54" aria-hidden>
        <rect x={10} y={10} width={w} height={14} rx={3} className={s.traceCu} />
        <line x1={10} x2={10 + pxPerMm} y1={42} y2={42} className={s.traceScale} />
        <line x1={10} x2={10} y1={38} y2={46} className={s.traceScale} />
        <line x1={10 + pxPerMm} x2={10 + pxPerMm} y1={38} y2={46} className={s.traceScale} />
        <text x={10 + pxPerMm + 6} y={46} className={s.chartTextStart}>1 mm</text>
      </svg>
    </figure>
  );
}

/** PCB yol genişliği (Slayt 92 tablosu + IPC-2221 standart formülü). */
export function TraceTool() {
  const i = useQty('2', UNITS.A, 'A');
  const dT = useQty('10', UNITS.dK, '°C', { noPrefix: true });
  const len = useQty('', UNITS.len, 'mm', { noPrefix: true });
  const [oz, setOz] = useState<Oz>('1');
  const [layer, setLayer] = useState<Layer>('dis');

  const presets = (
    <Presets items={PCB_TABLE.filter((r) => r.current !== null).map((r) => ({
      ref: 'Slayt 92', label: `${r.label}, 1 oz, dış katman`, apply: () => { i.set(String(r.current), 'A'); dT.set('10'); setOz('1'); setLayer('dis'); },
    }))} />
  );
  const inputs = (
    <>
      <QtyField q={i} label="Yoldan geçen akım" sym="I" />
      <QtyField q={dT} label="İzin verilen ısınma" sym="ΔT" hint="Slayt 92 tablosu yaklaşık 10 °C ısınma içindir." />
      <Segmented label="Bakır kalınlığı" value={oz} onChange={setOz} options={[{ value: '0.5', label: '0,5 oz' }, { value: '1', label: '1 oz (35 µm)' }, { value: '2', label: '2 oz' }]} />
      <Segmented label="Katman" value={layer} onChange={setLayer} options={[{ value: 'dis', label: 'Dış katman' }, { value: 'ic', label: 'İç katman' }]} />
      <QtyField q={len} label="Yol uzunluğu" sym="L" optional hint="Verilirse yolun direnci, gerilim düşümü ve kaybı da hesaplanır." />
    </>
  );

  const I = val(i), DT = val(dT), L = len.empty ? null : val(len);
  if (I === null || DT === null) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Akımı ve izin verilen ısınmayı gir.</NoResult>} />;
  const OZ = Number(oz);
  const w = traceWidth(I, DT, OZ, layer);
  const R = L !== null ? traceResistance(w.widthMm, L, OZ) : null;
  const tableMatch = OZ === 1 && layer === 'dis' && Math.abs(DT - 10) < 1e-9 ? PCB_TABLE.find((r) => r.current === I) : undefined;

  const result = (
    <Hero label="En az yol genişliği" value={`${num(w.widthMm, 3)} mm`}
      std={tableMatch ? <>Slayt 92 tablosu: <strong>{num(tableMatch.widthMm)} mm</strong></> : <>{num(w.widthMil, 3)} mil · yer varsa daha geniş çiz (Slayt 92)</>}
      stats={[
        { label: 'Genişlik (mil)', value: `${num(w.widthMil, 3)} mil` },
        { label: 'Bakır kesiti', value: `${num(w.areaMm2, 3)} mm²`, hint: `${num(w.areaMil2, 3)} mil²` },
        ...(R !== null ? [
          { label: 'Yol direnci', value: si(R, 'Ω') },
          { label: 'Gerilim düşümü', value: si(I * R, 'V') },
          { label: 'Yoldaki kayıp', value: si(I * I * R, 'W') },
        ] : []),
      ]}>
      <TraceSketch widthMm={w.widthMm} />
    </Hero>
  );
  const items = [
    { title: 'Gereken kesit (IPC-2221, standart formül)', formula: 'A = (I / (k × ΔT^0,44))^(1 / 0,725)', subst: <>({si(I, 'A')} / ({num(w.k)} × {num(DT)}^0,44))^(1/0,725) = <B>{num(w.areaMil2, 3)} mil²</B></> },
    { title: 'Bakır kalınlığı', formula: 't = oz × 1,378 mil', subst: <>{num(OZ)} × 1,378 = {num(w.thickMil, 3)} mil ({num(OZ * IPC2221.umPerOz)} µm)</> },
    { title: 'Genişlik', formula: 'w = A / t', subst: <>{num(w.areaMil2, 3)} / {num(w.thickMil, 3)} = {num(w.widthMil, 3)} mil = <B>{num(w.widthMm, 3)} mm</B></> },
    ...(R !== null ? [
      { title: 'Yol direnci (Slayt 11 özdirenci)', formula: 'R = 0,0175 Ω·mm²/m × L / (w × t)', subst: <>0,0175 × {num(L! / 1000)} m / ({num(w.widthMm, 3)} mm × {num(OZ * 0.035)} mm) = <B>{si(R, 'Ω')}</B></> },
      { title: 'Düşüm ve kayıp', formula: 'V = I × R, P = I² × R', subst: <><B>{si(I * R!, 'V')}</B>, <B>{si(I * I * R!, 'W')}</B></> },
    ] : []),
  ];
  const extra = (
    <div className={s.pkg}>
      <div className={s.pkgHead}><span className={s.blockTitle}>Kaynaktaki tablo</span><span className={s.refTag}>Slayt 92</span></div>
      <Table caption="Slayt 92 yol genişliği tablosu" headers={['Akım', 'Yol genişliği', 'Formülle', '']}
        rows={PCB_TABLE.map((r) => [
          r.label,
          <span key="w" className="num">{num(r.widthMm)} mm</span>,
          <span key="f" className="num">{r.current !== null ? `${num(traceWidth(r.current, 10, 1, 'dis').widthMm, 2)} mm` : '—'}</span>,
          tableMatch === r ? <Badge key="b" tone="ok">Senin girişin</Badge> : '',
        ])} />
      <p className={s.small}>1 oz bakır, dış katman, yaklaşık 10 °C ısınma için. Tablo değerleri IPC-2221 hesabına dayanan yaklaşık değerlerdir.</p>
    </div>
  );
  const notes = (
    <Notes>
      <Note tone="warn" title="Varsayım: standart formül, kaynakta katsayı yok">
        Hesap IPC-2221 bağıntısıyla yapılır: I = k × ΔT^0,44 × A^0,725 (A mil² cinsinden), dış katmanda k = 0,048, iç katmanda k = 0,024; 1 oz bakır = 35 µm. Bu katsayılar kaynakta yazmıyor. Kaynak, tablonun IPC-2221’e dayandığını söyler ve KiCad’in Calculator Tools hesaplayıcısıyla kendi akımın için doğrulamayı önerir (Slayt 92).
      </Note>
      {I >= 3 && <Note title="Büyük akımda (Slayt 11)">Bakır yollar da dirençtir: ince bir yol hem gerilim düşürür hem ısınır. Uzunluğu girip düşümü kontrol et.</Note>}
    </Notes>
  );
  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} extra={extra} steps={<Steps items={items} />} />;
}
