import { useState } from 'react';
import { divider, dividerSolve, standardValue, type RoundMode, type Series } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, SERIES_OPTIONS, Segmented, SplitBar, StdChip, Steps, ToolBody, UNITS, pct, si, useQty, val } from '../kit';
import s from '../tools.module.css';

type Mode = 'cikis' | 'direnc';

/** Gerilim bölücü (Slayt 16–18): çıkışı hesapla ya da hedef çıkış için eksik direnci bul. */
export function DividerTool() {
  const [mode, setMode] = useState<Mode>('cikis');
  const vin = useQty('24', UNITS.V, 'V');
  const r1 = useQty('68', UNITS.Ohm, 'kΩ');
  const r2 = useQty('10', UNITS.Ohm, 'kΩ');
  const rl = useQty('', UNITS.Ohm, 'kΩ');
  // hedef modu
  const tVin = useQty('12', UNITS.V, 'V');
  const tVout = useQty('3', UNITS.V, 'V');
  const known = useQty('10', UNITS.Ohm, 'kΩ');
  const [knownName, setKnownName] = useState<'R1' | 'R2'>('R2');
  const [series, setSeries] = useState<Series>('E24');
  const [round, setRound] = useState<RoundMode | 'safe'>('nearest');

  const presetOut = (a: string, b: string, bu: string, c: string, cu: string, l = '') => { setMode('cikis'); vin.set(a, 'V'); r1.set(b, bu); r2.set(c, cu); rl.set(l, 'kΩ'); };
  const presets = (
    <Presets items={[
      { ref: 'Slayt 16', label: '24 V, 68 kΩ / 10 kΩ', apply: () => presetOut('24', '68', 'kΩ', '10', 'kΩ') },
      { ref: 'Slayt 17', label: 'Çıkışa 10 kΩ yük', apply: () => presetOut('24', '68', 'kΩ', '10', 'kΩ', '10') },
      { ref: 'Slayt 17', label: 'Giriş 30 V’a çıkarsa', apply: () => presetOut('30', '68', 'kΩ', '10', 'kΩ') },
      { ref: 'Slayt 55', label: 'Gate: 3,3 V, 100 Ω / 10 kΩ', apply: () => presetOut('3,3', '100', 'Ω', '10', 'kΩ') },
      { ref: 'Slayt 18', label: '12 V → 3 V, R2 = 10 kΩ', apply: () => { setMode('direnc'); tVin.set('12', 'V'); tVout.set('3', 'V'); known.set('10', 'kΩ'); setKnownName('R2'); setSeries('E24'); setRound('nearest'); } },
      { ref: 'Slayt 19', label: '30 V’ta en çok 3 V, R2 = 10 kΩ', apply: () => { setMode('direnc'); tVin.set('30', 'V'); tVout.set('3', 'V'); known.set('10', 'kΩ'); setKnownName('R2'); setSeries('E12'); setRound('safe'); } },
    ]} />
  );

  const modeSel = <Segmented label="Ne hesaplansın?" value={mode} onChange={setMode} options={[{ value: 'cikis', label: 'Çıkış gerilimi' }, { value: 'direnc', label: 'Hedef çıkış için direnç' }]} />;

  if (mode === 'cikis') {
    const Vin = val(vin), R1 = val(r1), R2 = val(r2), RL = rl.empty ? null : val(rl);
    const ok = Vin !== null && R1 !== null && R2 !== null && (rl.empty || RL !== null);
    const d = ok ? divider(Vin!, R1!, R2!, RL) : null;
    const inputs = (
      <>
        {modeSel}
        <QtyField q={vin} label="Giriş gerilimi" sym="Vin" />
        <QtyField q={r1} label="Üst direnç" sym="R1" />
        <QtyField q={r2} label="Alt direnç" sym="R2" />
        <QtyField q={rl} label="Çıkıştaki yük" sym="RL" optional hint="Boş bırakılırsa yük yok (ADC gibi çok yüksek dirençli giriş)." />
      </>
    );
    if (!d) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Vin, R1 ve R2’yi gir.</NoResult>} />;
    const shown = d.loaded ? d.loaded.vout : d.vout;
    const result = (
      <Hero label={d.loaded ? 'Çıkış gerilimi (yük bağlıyken)' : 'Çıkış gerilimi'} value={si(shown, 'V')} tone={d.loaded && d.loaded.drop > 0.05 ? 'warn' : undefined}
        std={d.loaded ? <>Yüksüz çıkış {si(d.vout, 'V')} · yük çıkışı {pct(d.loaded.drop, 3)} düşürdü</> : undefined}
        stats={[
          { label: 'Bölücü akımı', value: si(d.loaded ? d.loaded.i : d.i, 'A') },
          { label: 'Oran R2 / (R1 + R2)', value: pct(R2! / (R1! + R2!)) },
          { label: 'R1’deki güç', value: si(d.p1, 'W') },
          { label: 'R2’deki güç', value: si(d.p2, 'W') },
        ]}>
        <SplitBar label="Giriş geriliminin paylaşımı" parts={[
          { value: Vin! - shown, label: `R1 üzerinde ${si(Vin! - shown, 'V')}`, tone: 'accent' },
          { value: shown, label: `Çıkış (R2) ${si(shown, 'V')}`, tone: 'volt' },
        ]} />
      </Hero>
    );
    const items = [
      { title: 'Akım (iki dirençten aynı akım geçer)', formula: 'I = Vin / (R1 + R2)', subst: <>{si(Vin!, 'V')} / ({si(R1!, 'Ω')} + {si(R2!, 'Ω')}) = <B>{si(d.i, 'A')}</B></> },
      { title: 'Çıkış', formula: 'Vout = I × R2', subst: <>{si(d.i, 'A')} × {si(R2!, 'Ω')} = <B>{si(d.vout, 'V')}</B></> },
      { title: 'Formülle sağlama', formula: 'Vout = Vin × R2 / (R1 + R2)', subst: <>{si(Vin!, 'V')} × {si(R2!, 'Ω')} / {si(R1! + R2!, 'Ω')} = {si(d.vout, 'V')}</> },
      ...(d.loaded ? [
        { title: 'Yük R2 ile paralel (Slayt 17)', formula: 'R2′ = R2 × RL / (R2 + RL)', subst: <>{si(R2!, 'Ω')} ∥ {si(RL!, 'Ω')} = <B>{si(d.loaded.r2eff, 'Ω')}</B></> },
        { title: 'Yüklü çıkış', formula: 'Vout = Vin × R2′ / (R1 + R2′)', subst: <>{si(Vin!, 'V')} × {si(d.loaded.r2eff, 'Ω')} / {si(R1! + d.loaded.r2eff, 'Ω')} = <B>{si(d.loaded.vout, 'V')}</B></> },
      ] : []),
    ];
    const notes = (
      <Notes>
        {d.loaded && d.loaded.drop > 0.05 && <Note tone="warn" title="Uyarı: yükleme etkisi">Yük çıkışı {si(d.vout, 'V')}’tan {si(d.loaded.vout, 'V')}’a indirdi. Kural: bölücü yük beslemez; yalnızca ADC gibi çok yüksek dirençli girişlere bağla (Slayt 17).</Note>}
        {shown > 3.3 && <Note tone="warn" title="Uyarı: 3,3 V’luk pin için fazla">Çıkış {si(shown, 'V')}. 3,3 V’luk bir ADC pinine bağlanacaksa sınır aşılır. Bölücüyü en yüksek girişe göre hesapla ya da çıkışa Zener ekle (Slayt 17).</Note>}
        <Note title="En kötü duruma göre hesapla (Slayt 17, 19)">24 V’luk pano beslemesi 30 V’a çıkabilir. Bölücüyü normal değere değil, en yüksek girişe göre seç.</Note>
      </Notes>
    );
    return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={<Steps items={items} />} />;
  }

  // ── hedef çıkıştan direnç ──
  const Vin = val(tVin), Vout = val(tVout), K = val(known);
  const other = knownName === 'R2' ? 'R1' : 'R2';
  const sol = Vin !== null && Vout !== null && K !== null ? dividerSolve(Vin, Vout, knownName, K) : null;
  // güvenli yön: çıkış hedefi aşmasın → R1 yukarı, R2 aşağı yuvarlanır
  const rMode: RoundMode = round === 'safe' ? (other === 'R1' ? 'up' : 'down') : round;
  const inputs = (
    <>
      {modeSel}
      <QtyField q={tVin} label="Giriş gerilimi (en kötü durum)" sym="Vin" />
      <QtyField q={tVout} label="Hedef çıkış" sym="Vout" />
      <Segmented label="Bilinen direnç" value={knownName} onChange={setKnownName} options={[{ value: 'R2', label: 'R2 (alt)' }, { value: 'R1', label: 'R1 (üst)' }]} />
      <QtyField q={known} label={`${knownName} değeri`} sym={knownName} />
      <Segmented label="Standart seri" value={series} onChange={setSeries} options={SERIES_OPTIONS} />
      <Segmented label="Yuvarlama" value={round} onChange={setRound} options={[{ value: 'nearest', label: 'En yakın' }, { value: 'safe', label: 'Güvenli (çıkış hedefi aşmaz)' }]} />
    </>
  );
  if (!sol) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Giriş, hedef çıkış ve bilinen direnci gir.</NoResult>} />;
  if (!sol.ok) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>{sol.reason === 'hedef-gecersiz' ? 'Uyarı: hedef çıkış sıfırdan büyük ve girişten küçük olmalı; bölücü gerilimi yalnızca düşürür.' : 'Değerleri kontrol et.'}</NoResult>} />;
  const std = standardValue(sol.r, series, rMode);
  const R1s = other === 'R1' ? std : K!;
  const R2s = other === 'R2' ? std : K!;
  const voutStd = divider(Vin!, R1s, R2s).vout;
  const result = (
    <Hero label={`Hesaplanan ${other}`} value={si(sol.r, 'Ω')}
      std={<StdChip series={series} value={std} unit="Ω" note={`çıkış ${si(voutStd, 'V')}`} />}
      stats={[
        { label: 'Oran Vout / Vin', value: pct(sol.ratio) },
        { label: 'Standart değerle çıkış', value: si(voutStd, 'V') },
        { label: 'Bölücü akımı', value: si(Vin! / (R1s + R2s), 'A') },
      ]} />
  );
  const items = [
    { title: 'Bölücü formülü', formula: 'Vout = Vin × R2 / (R1 + R2)' },
    other === 'R1'
      ? { title: 'R1 için çöz', formula: 'R1 = R2 × (Vin − Vout) / Vout', subst: <>{si(K!, 'Ω')} × ({si(Vin!, 'V')} − {si(Vout!, 'V')}) / {si(Vout!, 'V')} = <B>{si(sol.r, 'Ω')}</B></> }
      : { title: 'R2 için çöz', formula: 'R2 = R1 × Vout / (Vin − Vout)', subst: <>{si(K!, 'Ω')} × {si(Vout!, 'V')} / ({si(Vin!, 'V')} − {si(Vout!, 'V')}) = <B>{si(sol.r, 'Ω')}</B></> },
    { title: `Standart değer (${series})`, subst: <>{si(sol.r, 'Ω')} → <B>{si(std, 'Ω')}</B></> },
    { title: 'Sağlama', formula: 'Vout = Vin × R2 / (R1 + R2)', subst: <>{si(Vin!, 'V')} × {si(R2s, 'Ω')} / {si(R1s + R2s, 'Ω')} = <B>{si(voutStd, 'V')}</B></> },
  ];
  const notes = (
    <Notes>
      {voutStd > Vout! * 1.0001 && <Note tone="warn" title="Dikkat: standart değerle çıkış hedefin üstünde">Çıkış {si(voutStd, 'V')} olur. Sınırı aşmaması gerekiyorsa “Güvenli” yuvarlamayı seç.</Note>}
      <p className={s.small}>Örnek: Slayt 19’daki tasarımda R1 en az 90 kΩ çıkar; standart 100 kΩ seçilir ve 24 V’ta çıkış 2,18 V olur.</p>
    </Notes>
  );
  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={<Steps items={items} />} />;
}
