import { useState } from 'react';
import { Button } from '@/ui';
import { fbR1, fbVout, standardValue, type Series } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, SERIES_OPTIONS, Segmented, StdChip, Steps, ToolBody, UNITS, num, pct, si, useQty, val } from '../kit';
import s from '../tools.module.css';

type Mode = 'r1' | 'vout';
const VFB_COMMON = ['0,6', '0,765', '0,8', '1,0']; // Slayt 66 notu

/** Buck geri besleme dirençleri (Slayt 66–67): Vout = VFB × (1 + R1 / R2). */
export function FeedbackTool() {
  const [mode, setMode] = useState<Mode>('r1');
  const vfb = useQty('0,6', UNITS.V, 'V');
  const vout = useQty('5', UNITS.V, 'V');
  const r1 = useQty('100', UNITS.Ohm, 'kΩ');
  const r2 = useQty('22,1', UNITS.Ohm, 'kΩ');
  const [series, setSeries] = useState<Series>('E96');

  const presets = (
    <Presets items={[
      { ref: 'Slayt 66', label: 'VFB 0,6 V, 100 kΩ / 22,1 kΩ → Vout', apply: () => { setMode('vout'); vfb.set('0,6', 'V'); r1.set('100', 'kΩ'); r2.set('22,1', 'kΩ'); } },
      { ref: 'Slayt 67', label: '5 V çıkış için R1 (R2 = 22,1 kΩ)', apply: () => { setMode('r1'); vfb.set('0,6', 'V'); vout.set('5', 'V'); r2.set('22,1', 'kΩ'); setSeries('E96'); } },
      { ref: 'Slayt 69', label: 'VFB 0,8 V, 3,3 V, R2 = 10 kΩ', apply: () => { setMode('r1'); vfb.set('0,8', 'V'); vout.set('3,3', 'V'); r2.set('10', 'kΩ'); setSeries('E96'); } },
    ]} />
  );
  const inputs = (
    <>
      <Segmented label="Ne hesaplansın?" value={mode} onChange={setMode} options={[{ value: 'r1', label: 'Hedef Vout için R1' }, { value: 'vout', label: 'R1 ve R2’den Vout' }]} />
      <QtyField q={vfb} label="Geri besleme gerilimi" sym="VFB" hint="Entegreye göre değişir; kendi parçanın datasheet değerini kullan." />
      <div className={s.chipRow} role="group" aria-label="Yaygın VFB değerleri (Slayt 66)">
        {VFB_COMMON.map((v) => <Button key={v} size="sm" variant={vfb.text === v && vfb.unit === 'V' ? 'primary' : 'default'} onClick={() => vfb.set(v, 'V')}>{v} V</Button>)}
      </div>
      {mode === 'r1' ? <QtyField q={vout} label="İstenen çıkış" sym="Vout" /> : <QtyField q={r1} label="Üst direnç" sym="R1" />}
      <QtyField q={r2} label="Alt direnç" sym="R2" hint="Genellikle 10–100 kΩ; çok büyük değerler gürültüye duyarlı olur (Slayt 67)." />
      {mode === 'r1' && <Segmented label="Standart seri" value={series} onChange={setSeries} options={SERIES_OPTIONS} />}
    </>
  );

  const Vfb = val(vfb), R2 = val(r2);
  const r2Note = R2 !== null && (R2 < 10e3 || R2 > 100e3) && (
    <Note tone="warn" title="Dikkat: R2 alışılmış aralığın dışında">R2 = {si(R2, 'Ω')}. Datasheet’in önerdiği aralıkta seç (genellikle 10–100 kΩ).</Note>
  );
  const tolNote = <Note title="Tolerans (Slayt 67)">%1’lik dirençlerle çıkış yaklaşık ±%2 oynar. Geri beslemede %5’lik direnç kullanma.</Note>;

  if (mode === 'r1') {
    const Vo = val(vout);
    if (Vfb === null || Vo === null || R2 === null) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>VFB, hedef çıkış ve R2’yi gir.</NoResult>} />;
    if (Vo <= Vfb) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Uyarı: çıkış VFB’den büyük olmalı; bu bağlantıyla çıkış VFB’nin altına inemez.</NoResult>} />;
    const r = fbR1(Vfb, Vo, R2);
    const std = standardValue(r, series);
    const voStd = fbVout(Vfb, std, R2);
    const result = (
      <Hero label="Hesaplanan R1" value={si(r, 'Ω')}
        std={<StdChip series={series} value={std} unit="Ω" note={`çıkış ${si(voStd, 'V', 4)}`} />}
        stats={[
          { label: 'Standart R1 ile çıkış', value: si(voStd, 'V', 4) },
          { label: 'Hedeften sapma', value: pct((voStd - Vo) / Vo, 2) },
          { label: 'Oran Vout / VFB', value: num(Vo / Vfb, 4) },
        ]} />
    );
    const items = [
      { title: 'Formül', formula: 'Vout = VFB × (1 + R1 / R2)' },
      { title: 'Tersten R1', formula: 'R1 = R2 × (Vout / VFB − 1)', subst: <>{si(R2, 'Ω')} × ({si(Vo, 'V')} / {si(Vfb, 'V')} − 1) = <B>{si(r, 'Ω')}</B></> },
      { title: `Standart değer (${series})`, subst: <>{si(r, 'Ω')} → <B>{si(std, 'Ω')}</B></> },
      { title: 'Sağlama', formula: 'Vout = VFB × (1 + R1 / R2)', subst: <>{si(Vfb, 'V')} × (1 + {si(std, 'Ω')} / {si(R2, 'Ω')}) = <B>{si(voStd, 'V', 4)}</B></> },
    ];
    return <ToolBody presets={presets} inputs={inputs} result={result} notes={<Notes>{r2Note}{tolNote}</Notes>} steps={<Steps items={items} />} />;
  }

  const R1 = val(r1);
  if (Vfb === null || R1 === null || R2 === null) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>VFB, R1 ve R2’yi gir.</NoResult>} />;
  const vo = fbVout(Vfb, R1, R2);
  const result = (
    <Hero label="Çıkış gerilimi" value={si(vo, 'V', 4)}
      std={<>Bölücü çıkışı VFB’de ({si(Vfb, 'V')}) tutulur; entegre doluluğu buna göre ayarlar.</>}
      stats={[{ label: 'R1 / R2', value: num(R1 / R2, 4) }, { label: 'Bölücü akımı', value: si(vo / (R1 + R2), 'A') }]} />
  );
  const items = [
    { title: 'Formül', formula: 'Vout = VFB × (1 + R1 / R2)', subst: <>{si(Vfb, 'V')} × (1 + {si(R1, 'Ω')} / {si(R2, 'Ω')}) = <B>{si(vo, 'V', 4)}</B></> },
    { title: 'Bölücü gözüyle (Slayt 67)', formula: 'VFB = Vout × R2 / (R1 + R2)', subst: <>{si(vo, 'V', 4)} × {si(R2, 'Ω')} / {si(R1 + R2, 'Ω')} = {si(Vfb, 'V')}</> },
  ];
  return <ToolBody presets={presets} inputs={inputs} result={result} notes={<Notes>{r2Note}{tolNote}</Notes>} steps={<Steps items={items} />} />;
}
