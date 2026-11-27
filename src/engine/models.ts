/**
 * Eleman modelleri: varsayılan değerler ve parametre okuma.
 * Parça parça doğrusal (PWL) modeller burada tanımlanır; damgalama (stamp) mna.ts / circuit.ts'dedir.
 *
 * NOT: Kaynakta (içerik) değeri olmayan varsayılanlar motor tarafından seçilmiştir; içerik
 * parametre verdiğinde onlar kullanılır. Seçilen varsayılanlar "SEÇİLDİ" ile işaretlidir.
 */
import type { Element } from './types';

export const DEFAULTS = {
  /** Her düğümden GND'ye eklenen çok küçük iletkenlik (S). SEÇİLDİ */
  GMIN: 1e-12,
  /** Kapalı anahtar/buton direnci (Ω). SEÇİLDİ */
  R_SWITCH_ON: 1e-4,
  /** Açık anahtar, tıkamadaki diyot ve kesimdeki MOSFET direnci (Ω). SEÇİLDİ */
  R_OFF: 1e9,
  /** Bobinin DC'deki (kısa devre yerine) direnci (Ω). SEÇİLDİ */
  R_INDUCTOR_DC: 1e-4,
  /** R ≤ 0 ya da eksik verilen direnç/yük için alt sınır (Ω). SEÇİLDİ */
  R_MIN: 1e-4,
  /** Diyot ailesi iletim direnci (Ω), Ron verilmezse. SEÇİLDİ (görev tanımı: ~1 mΩ) */
  RON_DIODE: 1e-3,
  /** types.ts açıklamalarındaki yaklaşık değerler */
  VF_DIODE: 0.7,
  VF_SCHOTTKY: 0.4,
  VF_LED: 2,
  /** LED en yüksek akımı (A), types.ts varsayılanı */
  IMAX_LED: 0.02,
  /** Zener ileri yön düşümü (V), görev tanımı varsayılanı */
  VF_ZENER: 0.7,
  /** Zener gerilimi verilmezse (V). SEÇİLDİ */
  VZ_ZENER: 5.1,
  /** MOSFET eşik gerilimi (V), verilmezse. SEÇİLDİ */
  NMOS_VTH: 2,
  /** MOSFET RDS(on) (Ω), verilmezse. SEÇİLDİ */
  NMOS_RDSON: 0.1,
  /** SOT-23 tipik RθJA (°C/W), kaynak Ders 4 */
  NMOS_RTHJA: 250,
  /** Ortam sıcaklığı (°C). SEÇİLDİ */
  NMOS_TAMB: 25,
  /** En yüksek çip sıcaklığı (°C). SEÇİLDİ (tipik datasheet değeri) */
  NMOS_TJMAX: 150,
  /** Yük anma gücü (W), verilmezse. SEÇİLDİ */
  LOAD_PNOM: 1,
  /** PWL durum yinelemesi üst sınırı */
  MAX_ITER: 50,
  // ---- Eklenen elemanlar (Ajan 11). Hepsi SEÇİLDİ (ders kaynağında değer yok; tipik ders kitabı/datasheet değerleri)
  /** BJT akım kazancı β */
  BJT_BETA: 100,
  /** BJT baz-emiter iletim gerilimi (V) */
  BJT_VBE: 0.7,
  /** BJT doyum gerilimi VCE(sat) (V) */
  BJT_VCESAT: 0.2,
  /** BJT B-E eklemi ve doyumdaki C-E iletim direnci (Ω) */
  BJT_RON: 1e-3,
  /** Sigorta iç direnci (Ω) */
  FUSE_R: 0.01,
  /** Sigorta anma akımı (A) */
  FUSE_IRATED: 1,
  /** Röle bobin direnci (Ω) — 5 V'luk küçük röle mertebesi */
  RELAY_RCOIL: 100,
  /** Röle çekme akımı (A) */
  RELAY_ION: 0.03,
  /** Bırakma akımı / çekme akımı oranı (histerezis) */
  RELAY_RELEASE_RATIO: 0.5,
  /** Kare dalga varsayılanları: 0 V / 5 V, 1 kHz, %50 */
  PULSE_VLOW: 0,
  PULSE_VHIGH: 5,
  PULSE_F: 1000,
  PULSE_DUTY: 0.5,
  /** Elektrolitik kondansatörde ters gerilim uyarı eşiği (V) */
  ECAP_REVERSE_WARN: 0.5,
  /** Buzzer ve motorda "anma gücünün çok üstünde" uyarı oranı */
  LOAD_OVER_RATIO: 2,
} as const;

export function param(el: Element, name: string, def: number): number {
  const v = el.params?.[name];
  return typeof v === 'number' && Number.isFinite(v) ? v : def;
}

export function optParam(el: Element, name: string): number | undefined {
  const v = el.params?.[name];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

export function resistance(el: Element): number {
  const r = param(el, 'R', 0);
  return r > DEFAULTS.R_MIN ? r : DEFAULTS.R_MIN;
}

export function diodeVf(el: Element): number {
  switch (el.kind) {
    case 'schottky': return param(el, 'Vf', DEFAULTS.VF_SCHOTTKY);
    case 'led': return param(el, 'Vf', DEFAULTS.VF_LED);
    case 'zener': return param(el, 'Vf', DEFAULTS.VF_ZENER);
    default: return param(el, 'Vf', DEFAULTS.VF_DIODE);
  }
}

export function diodeRon(el: Element): number {
  const r = param(el, 'Ron', DEFAULTS.RON_DIODE);
  return r > 1e-6 ? r : 1e-6;
}

export function zenerVz(el: Element): number {
  return Math.abs(param(el, 'Vz', DEFAULTS.VZ_ZENER));
}

export function nmosParams(el: Element) {
  const rd = param(el, 'Rdson', DEFAULTS.NMOS_RDSON);
  return {
    vth: param(el, 'Vth', DEFAULTS.NMOS_VTH),
    rdson: rd > 1e-6 ? rd : 1e-6,
    rthja: param(el, 'RthJA', DEFAULTS.NMOS_RTHJA),
    tamb: param(el, 'Tamb', DEFAULTS.NMOS_TAMB),
    tjmax: param(el, 'TjMax', DEFAULTS.NMOS_TJMAX),
    vdsMax: optParam(el, 'Vds_max'),
  };
}

export const isDiodeLike = (k: Element['kind']) => k === 'diode' || k === 'schottky' || k === 'led';
export const isCapLike = (k: Element['kind']) => k === 'capacitor' || k === 'ecap';
export const isBjt = (k: Element['kind']) => k === 'npn' || k === 'pnp';
export const isMos = (k: Element['kind']) => k === 'nmos' || k === 'pmos';
/** Dal akımı değişkeni olan gerilim kaynağı benzeri elemanlar */
export const isVSourceLike = (k: Element['kind']) => k === 'vsource' || k === 'pulse';
/** Direnç gibi davranan yükler (R, Pnom) */
export const isLoadLike = (k: Element['kind']) => k === 'load' || k === 'buzzer' || k === 'motor';

export function bjtParams(el: Element) {
  const beta = param(el, 'beta', DEFAULTS.BJT_BETA);
  return {
    beta: beta > 0 ? beta : DEFAULTS.BJT_BETA,
    vbe: Math.abs(param(el, 'Vbe', DEFAULTS.BJT_VBE)),
    vcesat: Math.abs(param(el, 'VceSat', DEFAULTS.BJT_VCESAT)),
    ron: DEFAULTS.BJT_RON,
    pmax: optParam(el, 'Pmax'),
  };
}

/** PMOS: Vth büyüklük olarak okunur (−2 V da 2 V da aynı) */
export function pmosParams(el: Element) {
  const p = nmosParams(el);
  return { ...p, vth: Math.abs(p.vth) };
}

export function potParams(el: Element) {
  const R = resistance(el);
  const pos = Math.max(0, Math.min(1, param(el, 'pos', 0.5)));
  return { R, pos, r1: Math.max(R * pos, DEFAULTS.R_MIN), r2: Math.max(R * (1 - pos), DEFAULTS.R_MIN), pmax: optParam(el, 'Pmax') };
}

export function fuseParams(el: Element) {
  const r = param(el, 'R', DEFAULTS.FUSE_R);
  const ir = Math.abs(param(el, 'Irated', DEFAULTS.FUSE_IRATED));
  return { r: r > DEFAULTS.R_MIN ? r : DEFAULTS.R_MIN, irated: ir > 0 ? ir : DEFAULTS.FUSE_IRATED };
}

export function relayParams(el: Element) {
  const rc = param(el, 'Rcoil', DEFAULTS.RELAY_RCOIL);
  const ion = Math.abs(param(el, 'Ion', DEFAULTS.RELAY_ION));
  const ioff = Math.abs(param(el, 'Ioff', ion * DEFAULTS.RELAY_RELEASE_RATIO));
  return { rcoil: rc > DEFAULTS.R_MIN ? rc : DEFAULTS.R_MIN, ion, ioff: Math.min(ioff, ion) };
}

/** Kare dalga kaynağının t anındaki gerilimi (t = null: DC, t = 0 değeri) */
export function pulseValue(el: Element, t: number | null): number {
  const lo = param(el, 'Vlow', DEFAULTS.PULSE_VLOW);
  const hi = param(el, 'Vhigh', DEFAULTS.PULSE_VHIGH);
  const f = param(el, 'f', DEFAULTS.PULSE_F);
  const duty = Math.max(0, Math.min(1, param(el, 'duty', DEFAULTS.PULSE_DUTY)));
  const delay = Math.max(0, param(el, 'delay', 0));
  const tt = (t ?? 0) - delay;
  if (tt < 0) return lo;
  if (!(f > 0)) return hi;
  const T = 1 / f;
  // Kayan nokta: kenara çok yakın anlar (k·T) bir sonraki periyodun başı sayılır
  const ph = tt / T - Math.floor(tt / T + 1e-9);
  return ph < duty - 1e-9 ? hi : lo;
}
export const isSwitchLike = (k: Element['kind']) => k === 'switch' || k === 'button';

/** Anahtar/butonun başlangıç durumu (1 = kapalı). */
export function switchInitiallyClosed(el: Element): boolean {
  return param(el, el.kind === 'button' ? 'pressed' : 'closed', 0) >= 0.5;
}

/** Zaman analizinde t anındaki anahtar durumu (toggleAt verilmişse o andan itibaren ters çevrilir). */
export function switchClosedAt(el: Element, t: number | null): boolean {
  const c0 = switchInitiallyClosed(el);
  if (t === null) return c0;
  const ta = optParam(el, 'toggleAt');
  return ta !== undefined && t >= ta ? !c0 : c0;
}

/** PWL durum kodları */
export const OFF = 0, ON = 1, FWD = 1, REV = 2;
