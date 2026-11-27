/**
 * Hesap araçlarının saf fonksiyonları. Bütün girişler ve çıkışlar SI birimindedir
 * (V, A, Ω, W, F, s, Hz, °C), aksi yazılmadıkça.
 * Formüllerin kaynağı: content/kaynak/icerik-asama1.md (slayt numaraları yorumlarda).
 */
import { parseNum } from '@/i18n';

/* ───────────────────────── Standart değer serileri ───────────────────────── */
// IEC 60063 serileri. Kaynakta liste yok; değerler standarttır (varsayım değil, standart tablo).
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
export const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
export const E96 = [
  100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174,
  178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309,
  316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549,
  562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976,
].map((v) => v / 100);

export type Series = 'E12' | 'E24' | 'E96';
export const SERIES: Record<Series, number[]> = { E12, E24, E96 };
/** nearest: logaritmik olarak en yakın; up: bir üst (≥); down: bir alt (≤) */
export type RoundMode = 'nearest' | 'up' | 'down';

/**
 * Değere en yakın standart değer. "En yakın" oransal (logaritmik) uzaklıkla seçilir; kaynaktaki
 * örneklerle uyumludur: 4,4 kΩ → 4,7 kΩ (E12), 300 Ω → 330 Ω (E12), 900 Ω → 910 Ω (E24), 159 nF → 150 nF (E12).
 */
export function standardValue(value: number, series: Series = 'E12', mode: RoundMode = 'nearest'): number {
  if (!Number.isFinite(value) || value <= 0) return NaN;
  const list = SERIES[series];
  const dec = Math.floor(Math.log10(value));
  const cands: number[] = [];
  for (let d = dec - 1; d <= dec + 1; d++) for (const m of list) cands.push(Number((m * 10 ** d).toPrecision(4)));
  const eps = 1e-9;
  if (mode === 'up') return Math.min(...cands.filter((c) => c >= value * (1 - eps)));
  if (mode === 'down') return Math.max(...cands.filter((c) => c <= value * (1 + eps)));
  let best = cands[0];
  for (const c of cands) if (Math.abs(Math.log(c / value)) < Math.abs(Math.log(best / value))) best = c;
  return best;
}

/* ───────────────────────── Giriş ayrıştırma ───────────────────────── */
const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6 };

/**
 * Önekli giriş: "4,7" → {4.7}; "4,7k" → {4.7, 1e3}; "4k7" → {4.7, 1e3}; "100n" → {100, 1e-9}.
 * prefix verilirse kullanıcının seçtiği birim çarpanı yerine o kullanılır.
 */
export function parseQty(text: string): { value: number; prefix?: number } | null {
  const t = text.trim().replace(/\s/g, '');
  if (!t) return null;
  let m = t.match(/^(\d+)([pnuµμmkKM])(\d+)$/);
  if (m) return { value: Number(`${m[1]}.${m[3]}`), prefix: PREFIX[m[2]] };
  m = t.match(/^(.+?)([pnuµμmkKM])$/);
  if (m) {
    const n = parseNum(m[1]);
    return n === null ? null : { value: n, prefix: PREFIX[m[2]] };
  }
  const n = parseNum(t);
  return n === null ? null : { value: n };
}

/** Sayıyı giriş kutusuna yazılacak metne çevirir (binlik ayırıcı yok, ondalık virgül). */
export function toInputText(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return '';
  return String(Number(n.toPrecision(digits))).replace('.', ',');
}

/* ───────────────────────── Ohm ve güç (Slayt 7, 8) ───────────────────────── */
type Maybe = number | null | undefined;
const has = (x: Maybe): x is number => typeof x === 'number' && Number.isFinite(x);

export type OhmResult =
  | { ok: true; V: number; I: number; R: number; solved: 'V' | 'I' | 'R' }
  | { ok: false; reason: 'bos-alan-yok' | 'eksik' | 'gecersiz' };

/** V = I × R: hangisi boşsa (null) onu hesaplar. Tam olarak bir alan boş olmalı. */
export function solveOhm(V: Maybe, I: Maybe, R: Maybe): OhmResult {
  const empties = [V, I, R].filter((x) => !has(x)).length;
  if (empties === 0) return { ok: false, reason: 'bos-alan-yok' };
  if (empties > 1) return { ok: false, reason: 'eksik' };
  if (!has(V)) {
    if (!has(I) || !has(R) || R <= 0) return { ok: false, reason: 'gecersiz' };
    return { ok: true, V: I * R, I, R, solved: 'V' };
  }
  if (!has(I)) {
    if (!has(R) || R <= 0) return { ok: false, reason: 'gecersiz' };
    return { ok: true, V, I: V / R, R, solved: 'I' };
  }
  if (I === 0) return { ok: false, reason: 'gecersiz' };
  const Rs = V / I;
  if (Rs <= 0) return { ok: false, reason: 'gecersiz' };
  return { ok: true, V, I, R: Rs, solved: 'R' };
}

export type PowerResult = { ok: true; V: number; I: number; R: number; P: number; from: 'VI' | 'IR' | 'VR' } | { ok: false; reason: 'bos-alan-yok' | 'eksik' | 'gecersiz' };

/** P = V × I = I² × R = V² / R. İki değer verilir, biri boş bırakılır. */
export function solvePower(V: Maybe, I: Maybe, R: Maybe): PowerResult {
  const o = solveOhm(V, I, R);
  if (!o.ok) return o;
  const from = o.solved === 'R' ? 'VI' : o.solved === 'V' ? 'IR' : 'VR';
  return { ok: true, V: o.V, I: o.I, R: o.R, P: o.V * o.I, from };
}

/** SMD direnç kılıflarının güç sınırları (Slayt 8; "yaygın tipik değerler, üreticiye göre biraz değişir"). */
export const SMD_PACKAGES = [
  { id: '0603', limit: 0.1 },
  { id: '0805', limit: 0.125 },
  { id: '1206', limit: 0.25 },
] as const;

export type PackageStatus = 'uygun' | 'sinirda' | 'yetmez';

/** Slayt 8 kuralı: hesaplanan güç kılıf sınırının en fazla yarısı olmalı. */
export function packageStatus(P: number, limit: number): PackageStatus {
  if (P <= limit / 2) return 'uygun';
  if (P <= limit) return 'sinirda';
  return 'yetmez';
}

export function packageChecks(P: number) {
  return SMD_PACKAGES.map((p) => ({ ...p, half: p.limit / 2, status: packageStatus(Math.abs(P), p.limit) }));
}

/** "Yarısı" kuralını sağlayan en küçük kılıf; yoksa null. */
export function smallestPackage(P: number) {
  return packageChecks(P).find((c) => c.status === 'uygun') ?? null;
}

/** Bir dirence kılıf sınırında uygulanabilecek en yüksek gerilim: V = √(P × R) (Slayt 20, soru 2). */
export function maxVoltageForPower(Pmax: number, R: number): number {
  return Math.sqrt(Pmax * R);
}

/* ───────────────────────── LED direnci (Slayt 13–15) ───────────────────────── */
export type LedInput = { vs: number; vf: number; i: number; series?: Series; mode?: RoundMode };
export type LedResult =
  | { ok: true; vr: number; r: number; pCalc: number; rStd: number; iStd: number; pStd: number; pLed: number }
  | { ok: false; reason: 'gerilim-yetmez' | 'gecersiz' };

export function ledResistor({ vs, vf, i, series = 'E12', mode = 'nearest' }: LedInput): LedResult {
  if (!(i > 0) || !(vs > 0) || !(vf >= 0)) return { ok: false, reason: 'gecersiz' };
  const vr = vs - vf;
  if (vr <= 0) return { ok: false, reason: 'gerilim-yetmez' };
  const r = vr / i;
  const rStd = standardValue(r, series, mode);
  const iStd = vr / rStd;
  return { ok: true, vr, r, pCalc: vr * i, rStd, iStd, pStd: vr * iStd, pLed: vf * iStd };
}

/* ───────────────────────── Gerilim bölücü (Slayt 16–17) ───────────────────────── */
export const parallel = (a: number, b: number) => (a * b) / (a + b);

export type DividerResult = {
  i: number; vout: number; vr1: number; p1: number; p2: number;
  loaded?: { r2eff: number; vout: number; i: number; drop: number };
};

/** Vout = Vin × R2 / (R1 + R2). rl verilirse çıkışa bağlı yük R2 ile paralel olur (Slayt 17). */
export function divider(vin: number, r1: number, r2: number, rl?: number | null): DividerResult {
  const i = vin / (r1 + r2);
  const vout = i * r2;
  const res: DividerResult = { i, vout, vr1: i * r1, p1: i * i * r1, p2: i * i * r2 };
  if (rl && rl > 0) {
    const r2eff = parallel(r2, rl);
    const il = vin / (r1 + r2eff);
    const vl = il * r2eff;
    res.loaded = { r2eff, vout: vl, i: il, drop: (vout - vl) / vout };
  }
  return res;
}

export type DividerSolve = { ok: true; r: number; ratio: number } | { ok: false; reason: 'hedef-gecersiz' | 'gecersiz' };

/** Hedef Vout için eksik direnç. known = bilinen direncin adı. */
export function dividerSolve(vin: number, vout: number, known: 'R1' | 'R2', value: number): DividerSolve {
  if (!(vin > 0) || !(value > 0)) return { ok: false, reason: 'gecersiz' };
  if (!(vout > 0) || vout >= vin) return { ok: false, reason: 'hedef-gecersiz' };
  const ratio = vout / vin;
  // R1 = R2 × (Vin − Vout) / Vout ; R2 = R1 × Vout / (Vin − Vout)
  const r = known === 'R2' ? (value * (vin - vout)) / vout : (value * vout) / (vin - vout);
  return { ok: true, r, ratio };
}

/* ───────────────────────── RC (Slayt 25–30) ───────────────────────── */
export const rcTau = (r: number, c: number) => r * c;
/** Alçak geçiren kesim frekansı fc = 1 / (2π R C) (Slayt 29) */
export const rcCutoff = (r: number, c: number) => 1 / (2 * Math.PI * r * c);
/** Dolma oranı 1 − e^(−t/τ) (Slayt 25 notu) */
export const chargeFraction = (t: number, tau: number) => 1 - Math.exp(-t / tau);
export const rcVoltage = (vs: number, t: number, tau: number) => vs * chargeFraction(t, tau);
/** Hedef gerilime ulaşma süresi: t = −τ ln(1 − V/Vs) */
export const rcTimeTo = (v: number, vs: number, tau: number) => (v >= vs || v < 0 ? NaN : -tau * Math.log(1 - v / vs));
/** C = 1 / (2π R fc) (Slayt 30) */
export const capForCutoff = (r: number, fc: number) => 1 / (2 * Math.PI * r * fc);
/** R = 1 / (2π C fc) (Slayt 32, soru 2) */
export const resForCutoff = (c: number, fc: number) => 1 / (2 * Math.PI * c * fc);

export function rc(r: number, c: number) {
  const tau = rcTau(r, c);
  return { tau, t63: tau, t5: 5 * tau, fc: rcCutoff(r, c), table: [1, 2, 3, 4, 5].map((n) => ({ n, fraction: 1 - Math.exp(-n) })) };
}

/* ───────────────────────── MOSFET kayıp ve sıcaklık (Slayt 51–54) ───────────────────────── */
export const conductionLoss = (i: number, rds: number) => i * i * rds;
export const junctionTemp = (p: number, rth: number, tamb: number) => tamb + p * rth;
/** İzin verilen sıcaklıkta en yüksek akım: I = √(((Tj − Tamb) / RθJA) / RDS(on)) (Slayt 54) */
export function maxCurrent(tjLimit: number, tamb: number, rth: number, rds: number) {
  const pMax = (tjLimit - tamb) / rth;
  return { pMax, iMax: pMax > 0 ? Math.sqrt(pMax / rds) : 0 };
}

export type MosfetStatus = 'uygun' | 'sicak' | 'asildi';
export type MosfetInput = { i: number; rds: number; rth: number; tamb: number; tjMax: number; tjTarget: number; hotFactor?: number };

export function mosfetThermal({ i, rds, rth, tamb, tjMax, tjTarget, hotFactor = 1.5 }: MosfetInput) {
  const p = conductionLoss(i, rds);
  const dT = p * rth;
  const tj = tamb + dT;
  const status: MosfetStatus = tj > tjMax ? 'asildi' : tj > tjTarget ? 'sicak' : 'uygun';
  const pHot = p * hotFactor;
  const tjHot = junctionTemp(pHot, rth, tamb);
  return { p, dT, tj, status, target: maxCurrent(tjTarget, tamb, rth, rds), abs: maxCurrent(tjMax, tamb, rth, rds), pHot, tjHot };
}

/* ───────────────────────── Buck giriş akımı (Slayt 61–63) ───────────────────────── */
export function buckInput(vout: number, iout: number, vin: number, eff: number) {
  const pout = vout * iout;
  const pin = pout / eff;
  return { pout, pin, iin: pin / vin, ploss: pin - pout, duty: vout / vin, ldoLoss: (vin - vout) * iout, ldoEff: vout / vin };
}

/* ───────────────────────── Geri besleme dirençleri (Slayt 66–67) ───────────────────────── */
/** Vout = VFB × (1 + R1 / R2) */
export const fbVout = (vfb: number, r1: number, r2: number) => vfb * (1 + r1 / r2);
/** R1 = R2 × (Vout / VFB − 1) */
export const fbR1 = (vfb: number, vout: number, r2: number) => r2 * (vout / vfb - 1);
/** R2 = R1 / (Vout / VFB − 1) */
export const fbR2 = (vfb: number, vout: number, r1: number) => r1 / (vout / vfb - 1);

/* ───────────────────────── PCB yol genişliği (Slayt 92) ───────────────────────── */
/** Slayt 92 tablosu: 1 oz bakır, dış katman, yaklaşık 10 °C ısınma. */
export const PCB_TABLE: { label: string; current: number | null; widthMm: number }[] = [
  { label: 'Sinyal', current: null, widthMm: 0.25 },
  { label: '1 A', current: 1, widthMm: 0.3 },
  { label: '2 A', current: 2, widthMm: 0.8 },
  { label: '3 A', current: 3, widthMm: 1.4 },
];

/**
 * VARSAYIM / STANDART FORMÜL: IPC-2221 akım–kesit bağıntısı I = k × ΔT^0,44 × A^0,725
 * (A: mil², ΔT: °C, I: A). k dış katman 0,048, iç katman 0,024. 1 oz bakır = 1,378 mil = 35 µm.
 * Bu katsayılar kaynakta yazmaz; kaynak (Slayt 92 notu) yalnızca tablonun IPC-2221'e dayandığını söyler.
 */
export const IPC2221 = { kExternal: 0.048, kInternal: 0.024, b: 0.44, c: 0.725, milPerOz: 1.378, umPerOz: 35 } as const;
export const MM_PER_MIL = 0.0254;

export type Layer = 'dis' | 'ic';
export function traceWidth(i: number, dT: number, oz: number, layer: Layer = 'dis') {
  const k = layer === 'dis' ? IPC2221.kExternal : IPC2221.kInternal;
  const areaMil2 = (i / (k * dT ** IPC2221.b)) ** (1 / IPC2221.c);
  const thickMil = oz * IPC2221.milPerOz;
  const widthMil = areaMil2 / thickMil;
  return { k, areaMil2, thickMil, widthMil, widthMm: widthMil * MM_PER_MIL, areaMm2: areaMil2 * MM_PER_MIL ** 2 };
}

/** Bakır özdirenci 0,0175 Ω·mm²/m (Slayt 11). Kalınlık oz × 35 µm (standart varsayım). */
export const COPPER_RHO = 0.0175;
export function traceResistance(widthMm: number, lengthMm: number, oz: number) {
  const areaMm2 = widthMm * oz * (IPC2221.umPerOz / 1000);
  return (COPPER_RHO * (lengthMm / 1000)) / areaMm2;
}
