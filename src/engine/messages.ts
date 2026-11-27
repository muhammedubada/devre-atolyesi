/**
 * Kullanıcıya görünen Türkçe metinler. Motor saf kalsın diye i18n yerine küçük bir yerel biçimlendirici kullanılır
 * (ondalık ayırıcı virgül, SI önekleri).
 */
import type { SimError } from './types';

const PREFIXES: [number, string][] = [
  [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'],
];

/** 0,10296 W → "103 mW" (3 anlamlı basamak). */
export function fmtSI(value: number, unit: string): string {
  if (!Number.isFinite(value) || value === 0) return `0 ${unit}`;
  const a = Math.abs(value);
  let scale = PREFIXES[PREFIXES.length - 1];
  for (const p of PREFIXES) {
    if (a >= p[0] * 0.9995) { scale = p; break; }
  }
  let s = (value / scale[0]).toPrecision(3);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return `${s.replace('.', ',')} ${scale[1]}${unit}`;
}

export function fmtNum(value: number, digits = 0): string {
  return value.toFixed(digits).replace('.', ',');
}

const nameOf = (id: string, label?: string) => label || id;

export const errors = {
  empty: (): SimError => ({ code: 'EMPTY', message: 'Devre boş: önce bir kaynak ve en az bir parça ekle.' }),
  noGround: (): SimError => ({
    code: 'NO_GROUND',
    message: 'Devrede GND yok: gerilimler bir referansa göre ölçülür, bir GND sembolü ekle.',
  }),
  shortSelf: (id: string, label?: string): SimError => ({
    code: 'SHORT_CIRCUIT',
    message: `Kısa devre: ${nameOf(id, label)} kaynağının iki ucu aynı noktaya bağlı. İdeal bir kaynak bu durumda sınırsız akım verirdi; uçları ayır ve araya bir yük koy.`,
    elementIds: [id],
  }),
  shortPath: (id: string, label: string | undefined, path: string[]): SimError => ({
    code: 'SHORT_CIRCUIT',
    message: `Kısa devre: ${nameOf(id, label)} kaynağının iki ucu yalnızca tel, ampermetre ya da kapalı anahtar üzerinden birbirine bağlı. Akımı sınırlayan bir direnç ya da yük yok; araya bir yük ekle.`,
    elementIds: [id, ...path],
  }),
  sourceLoop: (ids: string[], names: string[]): SimError => ({
    code: 'SHORT_CIRCUIT',
    message: `Kısa devre: ${names.join(', ')} kaynakları doğrudan paralel bağlı ya da arada direnç olmadan bir döngü oluşturuyor. İdeal gerilim kaynakları böyle bağlanamaz.`,
    elementIds: ids,
  }),
  floating: (ids: string[]): SimError => ({
    code: 'FLOATING',
    message: 'Askıda düğüm: bazı uçların GND\'ye giden bir yolu yok, bu noktalardaki gerilim belirsiz. Telleri ve bağlantıları kontrol et.',
    elementIds: ids,
  }),
  singular: (): SimError => ({
    code: 'SINGULAR',
    message: 'Devre çözülemedi: denklemler tek bir çözüm vermiyor. Paralel bağlı ampermetreler ya da yalnızca kaynaklardan oluşan bir döngü olabilir; bağlantıları kontrol et.',
  }),
  noConvergence: (ids: string[]): SimError => ({
    code: 'NO_CONVERGENCE',
    message: 'Devre kararlı bir çalışma noktasına oturmadı: diyot ya da MOSFET durumları sürekli değişiyor. Bağlantıları ve değerleri kontrol et.',
    elementIds: ids,
  }),
  badOptions: (): SimError => ({
    code: 'EMPTY',
    message: 'Zaman analizi ayarları geçersiz: süre ve adım pozitif olmalı, adım sayısı en fazla 1 000 000 olabilir.',
  }),
};

export const msg = {
  resistorBurnt: (p: number, pmax: number) =>
    `Direnç yandı: harcanan güç ${fmtSI(p, 'W')}, kılıf sınırı ${fmtSI(pmax, 'W')}. Daha büyük kılıf seç ya da akımı azalt.`,
  resistorWarning: (p: number, pmax: number) =>
    `Uyarı: güç ${fmtSI(p, 'W')}, kılıf sınırının (${fmtSI(pmax, 'W')}) yarısını aşıyor. Kural: hesaplanan güç sınırın en fazla yarısı olmalı; daha büyük kılıf seç.`,
  ledBurnt: (i: number, imax: number) =>
    `LED yandı: akım ${fmtSI(i, 'A')}, en yüksek akım ${fmtSI(imax, 'A')}. Seri direnci büyüt.`,
  ledReverse: () => 'LED ters bağlı: anot ve katot yer değiştirmiş, akım geçmiyor ve LED yanmıyor.',
  diodeOverCurrent: (i: number, imax: number) =>
    `Diyot yandı: akım ${fmtSI(i, 'A')}, sınır ${fmtSI(imax, 'A')}. Daha yüksek akımlı bir diyot seç.`,
  diodeReverseBreakdown: (vr: number, vrrm: number) =>
    `Diyot ters gerilimde delindi: ters gerilim ${fmtSI(vr, 'V')}, VRRM sınırı ${fmtSI(vrrm, 'V')}.`,
  zenerBurnt: (p: number, pmax: number) =>
    `Zener yandı: harcanan güç ${fmtSI(p, 'W')}, sınır ${fmtSI(pmax, 'W')}. Seri direnci büyüt.`,
  nmosHot: (tj: number, tjmax: number) =>
    `MOSFET aşırı ısındı ve yandı: çip sıcaklığı ${fmtNum(tj)} °C, sınır ${fmtNum(tjmax)} °C (Tj = ortam + P × RθJA).`,
  nmosVds: (vds: number, vmax: number) =>
    `MOSFET delinir: drain–source gerilimi ${fmtSI(vds, 'V')}, sınır ${fmtSI(vmax, 'V')}.`,
  // ---- Eklenen elemanlar
  bjtBurnt: (p: number, pmax: number) =>
    `Transistör aşırı ısındı ve yandı: harcanan güç ${fmtSI(p, 'W')}, sınır ${fmtSI(pmax, 'W')} (P = VCE × IC + VBE × IB).`,
  bjtWarning: (p: number, pmax: number) =>
    `Uyarı: transistörün gücü ${fmtSI(p, 'W')}, sınırın (${fmtSI(pmax, 'W')}) yarısını aşıyor. Transistörü doyuma sok ya da daha güçlü bir kılıf seç.`,
  bjtBaseHint: (ib: number) =>
    `Baz akımı çok büyük (${fmtSI(ib, 'A')}): baza seri bir direnç koy.`,
  pmosHot: (tj: number, tjmax: number) =>
    `P-kanal MOSFET aşırı ısındı ve yandı: çip sıcaklığı ${fmtNum(tj)} °C, sınır ${fmtNum(tjmax)} °C (Tj = ortam + P × RθJA).`,
  pmosVds: (vds: number, vmax: number) =>
    `P-kanal MOSFET delinir: source–drain gerilimi ${fmtSI(vds, 'V')}, sınır ${fmtSI(vmax, 'V')}.`,
  potBurnt: (p: number, pmax: number) =>
    `Potansiyometre yandı: harcanan güç ${fmtSI(p, 'W')}, sınır ${fmtSI(pmax, 'W')}. Sürgü uca çok yakınken akım küçük dirençten geçer.`,
  isourceOpen: (v: number) =>
    `Akım kaynağının uçlarında akımın geçeceği yol yok: uçlar arası gerilim ${fmtSI(v, 'V')} gibi gerçekçi olmayan bir değere çıktı. Kaynağı bir yükle kapat.`,
  fuseBlown: (i: number, irated: number) =>
    `Sigorta attı: akım ${fmtSI(Math.abs(i), 'A')}, anma akımı ${fmtSI(irated, 'A')}. Sigorta devreyi açarak kabloyu ve parçaları korudu; arızayı gider ve sigortayı değiştir.`,
  ecapReverse: (v: number) =>
    `Elektrolitik kondansatör ters bağlı: artı ucu eksi ucundan ${fmtSI(-v, 'V')} daha düşük. Ters gerilimde ısınır ve patlayabilir; + ucunu yüksek gerilime bağla.`,
  ecapOverVoltage: (v: number, vmax: number) =>
    `Elektrolitik kondansatör anma gerilimini aştı ve bozuldu: ${fmtSI(v, 'V')} > ${fmtSI(vmax, 'V')}. Daha yüksek gerilimli kondansatör seç.`,
  buzzerReverse: () => 'Buzzer ters bağlı: kutuplu (aktif) buzzer ters gerilimde ses çıkarmaz; + ucunu yüksek gerilime bağla.',
  overPower: (name: string, p: number, pnom: number) =>
    `Uyarı: ${name} anma gücünün çok üstünde çalışıyor (${fmtSI(p, 'W')}, anma ${fmtSI(pnom, 'W')}). Isınır ve ömrü kısalır.`,
};
