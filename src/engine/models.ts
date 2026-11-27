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
