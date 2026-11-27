import { mosfetThermal } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, Steps, ToolBody, UNITS, degC, num, si, useQty, val } from '../kit';
import s from '../tools.module.css';

/** Ortamdan TjMax'a kadar sıcaklık göstergesi; konumlar metinle de yazılır. */
function TempGauge({ tamb, tj, target, tjMax }: { tamb: number; tj: number; target: number; tjMax: number }) {
  const top = Math.max(tjMax, tj) * 1.05;
  const span = top - tamb || 1;
  const pos = (t: number) => `${Math.min(100, Math.max(0, ((t - tamb) / span) * 100))}%`;
  return (
    <figure className={s.gauge} aria-label={`Çip sıcaklığı ${degC(tj)}; tasarım hedefi ${degC(target)}, sınır ${degC(tjMax)}, ortam ${degC(tamb)}`}>
      <div className={s.gaugeTrack} aria-hidden>
        <span className={s.gaugeFill} style={{ width: pos(tj) }} />
        <span className={s.gaugeMark} style={{ insetInlineStart: pos(target) }} />
        <span className={s.gaugeMarkMax} style={{ insetInlineStart: pos(tjMax) }} />
      </div>
      <figcaption className={s.gaugeLegend}>
        <span>Ortam {degC(tamb)}</span>
        <span>┆ Hedef {degC(target)}</span>
        <span>┃ Sınır {degC(tjMax)}</span>
      </figcaption>
    </figure>
  );
}

const STATUS = {
  uygun: { tone: 'ok', title: 'Uygun: tasarım hedefinin altında' },
  sicak: { tone: 'warn', title: 'Uyarı: sınırın altında ama tasarım hedefinin üstünde' },
  asildi: { tone: 'danger', title: 'Tehlike: TjMax aşıldı' },
} as const;

/** MOSFET iletim kaybı ve çip sıcaklığı (Slayt 51–54). */
export function MosfetTool() {
  const i = useQty('2', UNITS.A, 'A');
  const rds = useQty('50', UNITS.Ohm, 'mΩ');
  const rth = useQty('250', UNITS.CperW, '°C/W', { noPrefix: true });
  const tamb = useQty('45', UNITS.degC, '°C', { noPrefix: true });
  const tjMax = useQty('150', UNITS.degC, '°C', { noPrefix: true });
  const tjT = useQty('105', UNITS.degC, '°C', { noPrefix: true });

  const set = (a: string, b: string, c = '250', d = '45') => { i.set(a, 'A'); rds.set(b, 'mΩ'); rth.set(c); tamb.set(d); };
  const presets = (
    <Presets items={[
      { ref: 'Slayt 52', label: '2 A, 50 mΩ, SOT-23, 45 °C', apply: () => set('2', '50') },
      { ref: 'Slayt 52', label: 'Aynı parça 3 A’de', apply: () => set('3', '50') },
      { ref: 'Slayt 53', label: 'Valf: 1 A, 100 mΩ', apply: () => set('1', '100') },
      { ref: 'Slayt 57', label: '1,5 A, 80 mΩ', apply: () => set('1,5', '80') },
      { ref: 'Slayt 58', label: 'LED şerit 2,5 A, 30 mΩ', apply: () => set('2,5', '30') },
    ]} />
  );
  const inputs = (
    <>
      <QtyField q={i} label="Yük akımı" sym="I" />
      <QtyField q={rds} label="Açık direnç (sürdüğün VGS’de)" sym="RDS(on)" hint="Datasheet’te VGS = 2,5 V ya da 4,5 V satırına bak (Slayt 51)." />
      <QtyField q={rth} label="Isıl direnç, çipten ortama" sym="RθJA" hint="SOT-23 için tipik ≈ 250 °C/W (Slayt 52)." />
      <QtyField q={tamb} label="Ortam (pano içi)" sym="Tortam" rule="any" />
      <QtyField q={tjMax} label="Çip sıcaklığı sınırı" sym="TjMax" rule="any" hint="Slayt 52: 150 °C." />
      <QtyField q={tjT} label="Tasarım hedefi" sym="Tj hedef" rule="any" hint="Slayt 54: 105 °C’yi geçmesin." />
    </>
  );

  const I = val(i), R = val(rds), Rth = val(rth), Ta = val(tamb, 'any'), Tm = val(tjMax, 'any'), Tt = val(tjT, 'any');
  if (I === null || R === null || Rth === null || Ta === null || Tm === null || Tt === null) {
    return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Bütün değerleri gir.</NoResult>} />;
  }
  const m = mosfetThermal({ i: I, rds: R, rth: Rth, tamb: Ta, tjMax: Tm, tjTarget: Tt });
  const st = STATUS[m.status];
  const result = (
    <Hero label="Çip sıcaklığı Tj" value={degC(m.tj)} tone={st.tone}
      std={<strong>{st.title}</strong>}
      stats={[
        { label: 'Kayıp P = I² × RDS(on)', value: si(m.p, 'W') },
        { label: 'Sıcaklık artışı ΔT', value: degC(m.dT) },
        { label: `En yüksek akım (Tj ≤ ${degC(Tt)})`, value: si(m.target.iMax, 'A'), hint: `izin verilen kayıp ${si(Math.max(0, m.target.pMax), 'W')}` },
        { label: 'Sıcak RDS(on) ile Tj (≈ 1,5 kat)', value: degC(m.tjHot), hint: `kayıp ${si(m.pHot, 'W')}` },
      ]}>
      <TempGauge tamb={Ta} tj={m.tj} target={Tt} tjMax={Tm} />
    </Hero>
  );
  const items = [
    { title: 'İletim kaybı', formula: 'P = I² × RDS(on)', subst: <>({si(I, 'A')})² × {si(R, 'Ω')} = <B>{si(m.p, 'W')}</B></> },
    { title: 'Sıcaklık artışı', formula: 'ΔT = P × RθJA', subst: <>{si(m.p, 'W')} × {num(Rth)} °C/W = <B>{degC(m.dT)}</B></> },
    { title: 'Çip sıcaklığı', formula: 'Tj = Tortam + ΔT', subst: <>{degC(Ta)} + {degC(m.dT)} = <B>{degC(m.tj)}</B></> },
    { title: 'Tersten: izin verilen kayıp (Slayt 54)', formula: 'Pmax = (Tj hedef − Tortam) / RθJA', subst: <>({degC(Tt)} − {degC(Ta)}) / {num(Rth)} °C/W = <B>{si(m.target.pMax, 'W')}</B></> },
    { title: 'Tersten: en yüksek akım', formula: 'Imax = √(Pmax / RDS(on))', subst: m.target.pMax > 0 ? <>√({si(m.target.pMax, 'W')} / {si(R, 'Ω')}) = <B>{si(m.target.iMax, 'A')}</B></> : 'Ortam zaten hedefin üstünde; akım taşınamaz.' },
  ];
  const notes = (
    <Notes>
      <Note tone={st.tone} title={st.title}>
        {m.status === 'uygun' && <>Tj = {degC(m.tj)}, hedef {degC(Tt)} ve sınır {degC(Tm)} altında.</>}
        {m.status === 'sicak' && <>Tj = {degC(m.tj)}. Daha büyük kılıf, daha geniş bakır alan ya da daha düşük RDS(on) seç.</>}
        {m.status === 'asildi' && <>Tj = {degC(m.tj)} &gt; {degC(Tm)}. Parça bu koşulda bozulur; daha büyük kılıf ya da daha düşük RDS(on) gerekir.</>}
      </Note>
      {m.p > 0.3 && <Note tone="warn" title="SOT-23 kullanıyorsan dikkat (Slayt 51)">Küçük SOT-23 kılıf kabaca 0,3 W’a kadar güvenle çalışır; kayıp {si(m.p, 'W')}.</Note>}
      <Note title="Datasheet’teki ID yanıltır (Slayt 54)">ID ideal soğutmada verilir; gerçek sınırı ısı hesabı belirler. RDS(on) sıcakken artar (150 °C’de yaklaşık 1,5 katı); sınıra yakın tasarımda %20–30 pay bırak.</Note>
    </Notes>
  );
  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={<Steps items={items} />} />;
}
