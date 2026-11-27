import { Button } from '@/ui';
import { solveOhm } from '../calc';
import { B, Hero, NoResult, Note, Notes, Presets, QtyField, SeriesLine, Steps, ToolBody, UNITS, si, useQty, type Qty } from '../kit';
import s from '../tools.module.css';

type Key = 'V' | 'I' | 'R';

/** Ohm kanunu (Slayt 7): üç alandan hangisi boşsa o hesaplanır. */
export function OhmTool() {
  const v = useQty('24', UNITS.V, 'V');
  const i = useQty('', UNITS.A, 'mA');
  const r = useQty('10', UNITS.Ohm, 'kΩ');
  const qs: Record<Key, Qty> = { V: v, I: i, R: r };
  const anyInvalid = [v, i, r].some((q) => q.invalid);
  const res = anyInvalid ? null : solveOhm(v.empty ? null : v.value, i.empty ? null : i.value, r.empty ? null : r.value);

  /** Seçilen büyüklüğü boşaltır; önceki hesaplanan değeri kendi kutusuna yazar */
  const solveFor = (k: Key) => {
    if (res?.ok && res.solved !== k) qs[res.solved].setValue(res[res.solved]);
    qs[k].setText('');
  };

  const presets = (
    <Presets items={[
      { ref: 'Slayt 9', label: '24 V, 10 kΩ → akım', apply: () => { v.set('24', 'V'); i.set('', 'mA'); r.set('10', 'kΩ'); } },
      { ref: 'Slayt 7', label: '10 kΩ × 2,4 mA → gerilim', apply: () => { v.set('', 'V'); i.set('2,4', 'mA'); r.set('10', 'kΩ'); } },
      { ref: 'Slayt 19', label: '0,2 Ω yolda 3 A → düşüm', apply: () => { v.set('', 'V'); i.set('3', 'A'); r.set('0,2', 'Ω'); } },
      { ref: 'Slayt 14', label: '22 V, 5 mA → direnç', apply: () => { v.set('22', 'V'); i.set('5', 'mA'); r.set('', 'kΩ'); } },
    ]} />
  );

  const inputs = (
    <>
      <QtyField q={v} label="Gerilim" sym="V" placeholder="boş → hesaplanır" rule="any" />
      <QtyField q={i} label="Akım" sym="I" placeholder="boş → hesaplanır" rule="any" />
      <QtyField q={r} label="Direnç" sym="R" placeholder="boş → hesaplanır" />
      <div className={s.solveRow} role="group" aria-label="Hangisini hesaplayayım?">
        <span className={s.hint}>Hesapla:</span>
        {(['V', 'I', 'R'] as Key[]).map((k) => (
          <Button key={k} size="sm" variant={res?.ok && res.solved === k ? 'primary' : 'default'} aria-pressed={res?.ok && res.solved === k} onClick={() => solveFor(k)}>
            {k}
          </Button>
        ))}
      </div>
    </>
  );

  let result;
  let steps = null;
  if (anyInvalid) result = <NoResult>Okunamayan bir değer var; kırmızı işaretli alanı düzelt.</NoResult>;
  else if (!res || !res.ok) {
    const msg = res?.reason === 'bos-alan-yok' ? 'Üç alan da dolu. Hesaplamak istediğin büyüklüğü boşalt ya da yukarıdaki "Hesapla" düğmelerinden birini seç.'
      : res?.reason === 'eksik' ? 'İki değer gir, hesaplanacak olanı boş bırak.'
        : 'Bu değerlerle hesap yapılamaz: direnç sıfırdan büyük, akım sıfırdan farklı olmalı.';
    result = <NoResult>{msg}</NoResult>;
  } else {
    const { V, I, R, solved } = res;
    const label = { V: 'Gerilim (V)', I: 'Akım (I)', R: 'Direnç (R)' }[solved];
    const value = solved === 'V' ? si(V, 'V') : solved === 'I' ? si(I, 'A') : si(R, 'Ω');
    result = (
      <Hero label={label} value={value}
        std={solved === 'R' ? <><span className={s.stdSeries}>En yakın standart</span> <SeriesLine value={R} /></> : undefined}
        stats={[
          { label: 'Güç P = V × I', value: si(V * I, 'W') },
          ...(solved !== 'V' ? [{ label: 'Gerilim', value: si(V, 'V') }] : []),
          ...(solved !== 'I' ? [{ label: 'Akım', value: si(I, 'A') }] : []),
        ]} />
    );
    const f = {
      V: { formula: 'V = I × R', subst: <>{si(I, 'A')} × {si(R, 'Ω')} = <B>{si(V, 'V')}</B></> },
      I: { formula: 'I = V / R', subst: <>{si(V, 'V')} / {si(R, 'Ω')} = <B>{si(I, 'A')}</B></> },
      R: { formula: 'R = V / I', subst: <>{si(V, 'V')} / {si(I, 'A')} = <B>{si(R, 'Ω')}</B></> },
    }[solved];
    steps = (
      <Steps items={[
        { title: 'Verilenler', subst: (['V', 'I', 'R'] as Key[]).filter((k) => k !== solved).map((k) => `${k} = ${k === 'V' ? si(V, 'V') : k === 'I' ? si(I, 'A') : si(R, 'Ω')}`).join(', ') },
        { title: 'Formül ve sonuç', ...f },
        { title: 'Sağlama', formula: 'V = I × R', subst: <>{si(I, 'A')} × {si(R, 'Ω')} = {si(I * R, 'V')}</> },
      ]} />
    );
  }

  const notes = (
    <Notes>
      <Note title="Birim kısayolu (Slayt 7)">Direnci kΩ, akımı mA alırsan sonuç doğrudan volt çıkar: 10 kΩ × 2,4 mA = 24 V. Üç formül aynı eşitliğin farklı yazılışıdır; V = I × R’den türet.</Note>
    </Notes>
  );

  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={steps} />;
}
