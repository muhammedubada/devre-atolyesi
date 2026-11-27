import { smallestPackage, solvePower } from '../calc';
import { B, Hero, NoResult, Note, Notes, PackageTable, Presets, QtyField, Steps, ToolBody, UNITS, si, useQty } from '../kit';

/** Güç (Slayt 8): P = V × I = I² × R = V² / R ve kılıf sınırı. */
export function PowerTool() {
  const v = useQty('24', UNITS.V, 'V');
  const i = useQty('', UNITS.A, 'mA');
  const r = useQty('10', UNITS.Ohm, 'kΩ');
  const anyInvalid = [v, i, r].some((q) => q.invalid);
  const res = anyInvalid ? null : solvePower(v.empty ? null : v.value, i.empty ? null : i.value, r.empty ? null : r.value);

  const presets = (
    <Presets items={[
      { ref: 'Slayt 9', label: '24 V hatta 10 kΩ', apply: () => { v.set('24', 'V'); i.set('', 'mA'); r.set('10', 'kΩ'); } },
      { ref: 'Slayt 14', label: '22 V, 4,7 kΩ (LED direnci)', apply: () => { v.set('22', 'V'); i.set('', 'mA'); r.set('4,7', 'kΩ'); } },
      { ref: 'Slayt 18', label: '12 V hatta 470 Ω', apply: () => { v.set('12', 'V'); i.set('', 'mA'); r.set('470', 'Ω'); } },
      { ref: 'Slayt 11', label: 'Kablo: 2 A, 0,35 Ω', apply: () => { v.set('', 'V'); i.set('2', 'A'); r.set('0,35', 'Ω'); } },
    ]} />
  );

  const inputs = (
    <>
      <QtyField q={v} label="Gerilim" sym="V" placeholder="boş → hesaplanır" rule="any" />
      <QtyField q={i} label="Akım" sym="I" placeholder="boş → hesaplanır" rule="any" />
      <QtyField q={r} label="Direnç" sym="R" placeholder="boş → hesaplanır" hint="İki değer gir, üçüncüsünü boş bırak." />
    </>
  );

  let result;
  let steps = null;
  let extra = null;
  let notes = null;
  if (anyInvalid) result = <NoResult>Okunamayan bir değer var; kırmızı işaretli alanı düzelt.</NoResult>;
  else if (!res || !res.ok) {
    result = <NoResult>{res?.reason === 'bos-alan-yok' ? 'Üç alan da dolu. Birini boşalt; güç kalan ikisinden hesaplanır.' : res?.reason === 'eksik' ? 'İki değer gir (V ve I, I ve R ya da V ve R).' : 'Bu değerlerle hesap yapılamaz: direnç sıfırdan büyük olmalı.'}</NoResult>;
  } else {
    const { V, I, R, P, from } = res;
    const pick = smallestPackage(P);
    result = (
      <Hero label="Güç (P)" value={si(P, 'W')} tone={pick ? undefined : 'warn'}
        std={<><strong>Yarı kuralı:</strong> en az {si(2 * P, 'W')} sınıflı direnç gerekir{pick ? ` · en küçük uygun SMD kılıf: ${pick.id}` : ' · tablodaki SMD kılıfların hiçbiri yetmez'}</>}
        stats={[{ label: 'Gerilim', value: si(V, 'V') }, { label: 'Akım', value: si(I, 'A') }, { label: 'Direnç', value: si(R, 'Ω') }]} />
    );
    const main = from === 'VI' ? { formula: 'P = V × I', subst: <>{si(V, 'V')} × {si(I, 'A')} = <B>{si(P, 'W')}</B></> }
      : from === 'IR' ? { formula: 'P = I² × R', subst: <>({si(I, 'A')})² × {si(R, 'Ω')} = <B>{si(P, 'W')}</B></> }
        : { formula: 'P = V² / R', subst: <>({si(V, 'V')})² / {si(R, 'Ω')} = <B>{si(P, 'W')}</B></> };
    steps = (
      <Steps items={[
        { title: 'Eksik büyüklük (Ohm kanunu)', formula: from === 'VI' ? 'R = V / I' : from === 'IR' ? 'V = I × R' : 'I = V / R', subst: from === 'VI' ? `${si(V, 'V')} / ${si(I, 'A')} = ${si(R, 'Ω')}` : from === 'IR' ? `${si(I, 'A')} × ${si(R, 'Ω')} = ${si(V, 'V')}` : `${si(V, 'V')} / ${si(R, 'Ω')} = ${si(I, 'A')}` },
        { title: 'Güç', ...main },
        { title: 'Sağlama (diğer iki biçim)', formula: 'P = I² × R = V² / R', subst: `${si(I * I * R, 'W')} = ${si((V * V) / R, 'W')}` },
        { title: 'Karar (yarı kuralı)', formula: 'P ≤ kılıf sınırı / 2', subst: pick ? `${si(P, 'W')} ≤ ${si(pick.half, 'W')} → ${pick.id} uygundur` : `${si(P, 'W')}: 1206’nın yarısını (${si(0.125, 'W')}) da aşıyor; daha büyük güçte direnç seç` },
      ]} />
    );
    extra = <PackageTable p={P} r={R} />;
    notes = (
      <Notes>
        {pick ? <Note tone="ok" title={`Uygun: ${pick.id} ve üstü`}>{si(P, 'W')}, {pick.id} sınırının ({si(pick.limit, 'W')}) yarısından az.</Note>
          : <Note tone="warn" title="Uyarı: tablodaki SMD kılıflar yetmez">Hesaplanan güç 1206 sınırının yarısını aşıyor. Sınırda çalışan direnç çok ısınır ve ömrü kısalır (Slayt 8).</Note>}
      </Notes>
    );
  }

  return <ToolBody presets={presets} inputs={inputs} result={result} notes={notes} steps={steps} extra={extra} />;
}
