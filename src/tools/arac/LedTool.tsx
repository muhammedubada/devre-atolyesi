import { useState } from 'react';
import { ledResistor, smallestPackage, type RoundMode, type Series } from '../calc';
import { B, Hero, NoResult, Note, Notes, PackageTable, Presets, QtyField, Segmented, SplitBar, StdChip, Steps, ToolBody, UNITS, si, useQty, val } from '../kit';
import s from '../tools.module.css';

/** LED seri direnci (Slayt 13–15). */
export function LedTool() {
  const vs = useQty('24', UNITS.V, 'V');
  const vf = useQty('2', UNITS.V, 'V');
  const i = useQty('5', UNITS.A, 'mA');
  const [series, setSeries] = useState<Series>('E12');
  const [mode, setMode] = useState<RoundMode>('nearest');

  const set = (a: string, b: string, c: string, sr: Series = 'E12', m: RoundMode = 'nearest') => { vs.set(a, 'V'); vf.set(b, 'V'); i.set(c, 'mA'); setSeries(sr); setMode(m); };
  const presets = (
    <Presets items={[
      { ref: 'Slayt 14', label: '24 V, LED 2 V, 5 mA', apply: () => set('24', '2', '5') },
      { ref: 'Slayt 15', label: 'GPIO 3,3 V, 2 V, 2 mA', apply: () => set('3,3', '2', '2') },
      { ref: 'Slayt 18', label: '5 V, 2 V, 10 mA', apply: () => set('5', '2', '10') },
      { ref: 'Slayt 20', label: '12 V, mavi 3 V, 10 mA', apply: () => set('12', '3', '10', 'E24') },
    ]} />
  );

  const inputs = (
    <>
      <QtyField q={vs} label="Kaynak gerilimi" sym="Vkaynak" />
      <QtyField q={vf} label="LED ileri gerilimi" sym="Vf" rule="nonneg" hint="Kırmızı LED ≈ 2 V; mavi ve beyaz ≈ 3 V (Slayt 15)." />
      <QtyField q={i} label="İstenen akım" sym="I" />
      <Segmented label="Standart seri" value={series} onChange={setSeries} options={[{ value: 'E12', label: 'E12' }, { value: 'E24', label: 'E24' }]} />
      <Segmented label="Yuvarlama" value={mode} onChange={setMode} options={[{ value: 'nearest', label: 'En yakın' }, { value: 'up', label: 'Bir üst (akım hedefi aşmaz)' }]} />
    </>
  );

  const V = val(vs), F = val(vf, 'nonneg'), I = val(i);
  const res = V !== null && F !== null && I !== null ? ledResistor({ vs: V, vf: F, i: I, series, mode }) : null;

  let result, steps = null, extra = null, notes = null;
  if (!res) result = <NoResult>Kaynak gerilimi, LED gerilimi ve akımı gir.</NoResult>;
  else if (!res.ok) result = <NoResult>{res.reason === 'gerilim-yetmez' ? 'Uyarı: kaynak gerilimi LED ileri geriliminden büyük olmalı; aksi hâlde LED yanmaz.' : 'Değerleri kontrol et.'}</NoResult>;
  else {
    const pick = smallestPackage(res.pStd);
    result = (
      <Hero label="Hesaplanan direnç" value={si(res.r, 'Ω')}
        std={<StdChip series={series} value={res.rStd} unit="Ω" note={mode === 'up' ? 'bir üst değer' : 'en yakın değer'} />}
        stats={[
          { label: 'Gerçek akım (standart R ile)', value: si(res.iStd, 'A') },
          { label: 'Dirençteki güç', value: si(res.pStd, 'W'), hint: pick ? `En küçük uygun kılıf: ${pick.id}` : 'Tablodaki SMD kılıflar yetmez' },
          { label: 'Dirençteki gerilim', value: si(res.vr, 'V') },
          { label: 'LED’deki güç', value: si(res.pLed, 'W') },
        ]}>
        <SplitBar label="Kaynak geriliminin paylaşımı" parts={[
          { value: res.vr, label: `Direnç ${si(res.vr, 'V')}`, tone: 'accent' },
          { value: F!, label: `LED ${si(F!, 'V')}`, tone: 'volt' },
        ]} />
      </Hero>
    );
    steps = (
      <Steps items={[
        { title: 'Direncin üzerinde kalan gerilim (Kirchhoff, Slayt 13)', formula: 'VR = Vkaynak − Vf', subst: <>{si(V!, 'V')} − {si(F!, 'V')} = <B>{si(res.vr, 'V')}</B></> },
        { title: 'Gereken direnç', formula: 'R = VR / I', subst: <>{si(res.vr, 'V')} / {si(I!, 'A')} = <B>{si(res.r, 'Ω')}</B> → standart {series}: <B>{si(res.rStd, 'Ω')}</B></> },
        { title: 'Gerçek akım', formula: 'I = VR / Rstandart', subst: <>{si(res.vr, 'V')} / {si(res.rStd, 'Ω')} = <B>{si(res.iStd, 'A')}</B></> },
        { title: 'Dirençteki güç', formula: 'P = VR × I', subst: <>{si(res.vr, 'V')} × {si(res.iStd, 'A')} = <B>{si(res.pStd, 'W')}</B></> },
        { title: 'Karar', subst: pick ? `${si(res.rStd, 'Ω')}, ${pick.id} kılıf (yarı kuralı: ${si(res.pStd, 'W')} ≤ ${si(pick.half, 'W')})` : `${si(res.rStd, 'Ω')}; güç tablodaki SMD kılıflar için fazla. Akımı düşür ya da daha büyük güçte direnç seç.` },
      ]} />
    );
    extra = <PackageTable p={res.pStd} />;
    const over = res.iStd > I! * 1.0001;
    notes = (
      <Notes>
        {over && <Note tone="warn" title="Dikkat: gerçek akım hedefin üstünde">Standart değer hesaplanandan küçük çıktı; akım {si(res.iStd, 'A')} olur. Akımın hedefi aşmaması gerekiyorsa “Bir üst” yuvarlamayı seç.</Note>}
        {V! > 5 && res.pStd > 0.05 && <Note title="24 V’ta direnç gücü (Slayt 14, 15)">5 V’luk devrelerde hiç düşünülmeyen direnç gücü, 24 V’ta ilk yanan parça olur. Gösterge LED’lerini mümkünse 3,3 V hattından besle.</Note>}
        <p className={s.small}>Standart seri değerleri IEC 60063 tablosundandır; “en yakın” oransal (logaritmik) uzaklıkla seçilir.</p>
      </Notes>
    );
  }

  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={steps} extra={extra} />;
}
