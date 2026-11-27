import { buckInput } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, SplitBar, Steps, ToolBody, UNITS, pct, si, useQty, val } from '../kit';

/** Buck regülatörün giriş akımı (Slayt 61–63). */
export function BuckTool() {
  const vout = useQty('3,3', UNITS.V, 'V');
  const iout = useQty('0,3', UNITS.A, 'A');
  const vin = useQty('24', UNITS.V, 'V');
  const eff = useQty('88', UNITS.pct, '%', { noPrefix: true });

  const set = (a: string, b: string, c: string, d: string) => { vout.set(a, 'V'); iout.set(b, 'A'); vin.set(c, 'V'); eff.set(d); };
  const presets = (
    <Presets items={[
      { ref: 'Slayt 63', label: '3,3 V, 0,3 A, %88, 24 V', apply: () => set('3,3', '0,3', '24', '88') },
      { ref: 'Slayt 69', label: '3,3 V, 0,5 A, %90, 12 V', apply: () => set('3,3', '0,5', '12', '90') },
    ]} />
  );
  const inputs = (
    <>
      <QtyField q={vout} label="Çıkış gerilimi" sym="Vout" />
      <QtyField q={iout} label="Çıkış akımı" sym="Iout" />
      <QtyField q={vin} label="Giriş gerilimi" sym="Vin" />
      <QtyField q={eff} label="Verim" sym="η" hint="Buck’ta verim tipik %85–90 (Slayt 62). Kendi entegrenin datasheet eğrisinden oku." />
    </>
  );

  const Vo = val(vout), Io = val(iout), Vi = val(vin), E = val(eff);
  if (Vo === null || Io === null || Vi === null || E === null) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Bütün değerleri gir.</NoResult>} />;
  if (E > 1) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Uyarı: verim %100’den büyük olamaz.</NoResult>} />;
  if (Vo >= Vi) return <ToolBody presets={presets} inputs={inputs} result={<NoResult>Uyarı: buck gerilimi yalnızca düşürür; çıkış girişten küçük olmalı.</NoResult>} />;
  const b = buckInput(Vo, Io, Vi, E);
  const result = (
    <Hero label="Giriş akımı Iin" value={si(b.iin, 'A')}
      std={<>Çıkış tarafında {si(Io, 'A')} çeken kart, {si(Vi, 'V')} tarafında yalnızca {si(b.iin, 'A')} çeker.</>}
      stats={[
        { label: 'Çıkış gücü', value: si(b.pout, 'W') },
        { label: 'Giriş gücü', value: si(b.pin, 'W') },
        { label: 'Kayıp (ısı)', value: si(b.ploss, 'W') },
        { label: 'Doluluk D ≈ Vout / Vin', value: pct(b.duty) },
        { label: 'Aynı işi LDO yapsaydı kayıp', value: si(b.ldoLoss, 'W'), hint: `LDO verimi ≈ ${pct(b.ldoEff)}` },
      ]}>
      <SplitBar label="Giriş gücünün dağılımı" parts={[
        { value: b.pout, label: `Yüke giden ${si(b.pout, 'W')}`, tone: 'volt' },
        { value: b.ploss, label: `Isı ${si(b.ploss, 'W')}`, tone: 'warn' },
      ]} />
    </Hero>
  );
  const items = [
    { title: 'Çıkış gücü', formula: 'Pout = Vout × Iout', subst: <>{si(Vo, 'V')} × {si(Io, 'A')} = <B>{si(b.pout, 'W')}</B></> },
    { title: 'Giriş gücü', formula: 'Pin = Pout / η', subst: <>{si(b.pout, 'W')} / {pct(E)} = <B>{si(b.pin, 'W')}</B></> },
    { title: 'Giriş akımı', formula: 'Iin = Pin / Vin', subst: <>{si(b.pin, 'W')} / {si(Vi, 'V')} = <B>{si(b.iin, 'A')}</B></> },
    { title: 'Kayıp', formula: 'Pkayıp = Pin − Pout', subst: <>{si(b.pin, 'W')} − {si(b.pout, 'W')} = <B>{si(b.ploss, 'W')}</B></> },
    { title: 'Karşılaştırma: LDO kaybı (Slayt 61)', formula: 'P = (Vin − Vout) × I', subst: <>({si(Vi, 'V')} − {si(Vo, 'V')}) × {si(Io, 'A')} = <B>{si(b.ldoLoss, 'W')}</B></> },
  ];
  const notes = (
    <Notes>
      <Note title="Devreye almada kullan (Slayt 63)">İlk enerjide güç kaynağının akım sınırını bu hesaba göre ayarla: Slayt 63’te 47 mA beklenen kart için 50 mA. Kaynak beklenenden çok daha fazla akım gösteriyorsa bir yerde sorun vardır.</Note>
      {b.ldoLoss > 1 && <Note tone="warn" title="LDO burada uygun değil (Slayt 61)">Doğrusal regülatör {si(b.ldoLoss, 'W')} ısı üretirdi; küçük bir kılıf bunu atamaz (SOT-223 bile yaklaşık 1 W ile sınırlı).</Note>}
      <Note title="Güç korunur (Slayt 63)">Buck’ta gerilim düşerken akım artar: giriş akımı çıkış akımından küçüktür.</Note>
    </Notes>
  );
  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={<Steps items={items} />} />;
}
