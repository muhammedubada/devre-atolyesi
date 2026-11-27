/**
 * Parça kataloğu: Türkçe adlar, etiket önekleri, editörde yeni parçanın varsayılan parametreleri,
 * düzenlenebilir alanlar ve çizim kutuları (yerel koordinat, px; rot 0, pin 0 = (0,0)).
 *
 * NOT (SEÇİLDİ): Yeni parçanın varsayılan değerleri editörün seçimidir; kaynakta değeri olmayanlar
 * motorun varsayılanlarıyla (ENGINE_DEFAULTS) aynı tutulmuştur. Lamba (yük) 100 Ω / 1 W, bobin 1 mH,
 * kondansatör 100 nF, kaynak 24 V, direnç 10 kΩ 0805 editörün seçtiği başlangıç değerleridir.
 */
import type { ElementKind } from '@/engine/types';
import { ENGINE_DEFAULTS as D } from '@/engine';
import { fmtSI } from '@/i18n';
import type { PlacedComponent } from '../types';

export const U = 20; // 1 ızgara birimi = 20 px

export interface ParamField {
  key: string;
  label: string;
  unit: string;
  /** Boş bırakılabilir (silinince motor varsayılanı/sınırsız) */
  optional?: boolean;
  kind?: 'si' | 'toggle';
  /** toggle için metinler [0, 1] */
  states?: [string, string];
}

export interface PartInfo {
  name: string;
  prefix: string;
  defaults: Record<string, number>;
  pkg?: string;
  fields: ParamField[];
  /** Döndürme/aynalama merkezi (ızgara birimi, yerel) */
  center: { x: number; y: number };
  /** Çizim kutusu (px, yerel) */
  box: { x0: number; y0: number; x1: number; y1: number };
}

const two = (y0 = -16, y1 = 16) => ({ x0: 0, y0, x1: 80, y1 });

export const PARTS: Record<ElementKind, PartInfo> = {
  vsource: { name: 'DC gerilim kaynağı', prefix: 'V', defaults: { V: 24 }, fields: [{ key: 'V', label: 'Gerilim', unit: 'V' }], center: { x: 2, y: 0 }, box: two() },
  ground: { name: 'GND', prefix: '', defaults: {}, fields: [], center: { x: 0, y: 0 }, box: { x0: -14, y0: -2, x1: 14, y1: 24 } },
  resistor: { name: 'Direnç', prefix: 'R', defaults: { R: 10000 }, pkg: '0805', fields: [{ key: 'R', label: 'Direnç', unit: 'Ω' }], center: { x: 2, y: 0 }, box: two(-12, 12) },
  capacitor: {
    name: 'Kondansatör', prefix: 'C', defaults: { C: 100e-9 },
    fields: [{ key: 'C', label: 'Kapasite', unit: 'F' }, { key: 'V0', label: 'Başlangıç gerilimi', unit: 'V', optional: true }],
    center: { x: 2, y: 0 }, box: two(),
  },
  switch: { name: 'Anahtar', prefix: 'S', defaults: { closed: 0 }, fields: [{ key: 'closed', label: 'Durum', unit: '', kind: 'toggle', states: ['açık', 'kapalı'] }], center: { x: 2, y: 0 }, box: two(-18, 8) },
  button: { name: 'Buton', prefix: 'SW', defaults: { pressed: 0 }, fields: [{ key: 'pressed', label: 'Durum', unit: '', kind: 'toggle', states: ['bırakıldı', 'basılı'] }], center: { x: 2, y: 0 }, box: two(-24, 8) },
  diode: {
    name: 'Diyot', prefix: 'D', defaults: { Vf: D.VF_DIODE },
    fields: [{ key: 'Vf', label: 'İleri gerilim Vf', unit: 'V' }, { key: 'Imax', label: 'En yüksek akım', unit: 'A', optional: true }, { key: 'Vrrm', label: 'Ters gerilim sınırı', unit: 'V', optional: true }],
    center: { x: 2, y: 0 }, box: two(-14, 14),
  },
  schottky: {
    name: 'Schottky diyot', prefix: 'D', defaults: { Vf: D.VF_SCHOTTKY },
    fields: [{ key: 'Vf', label: 'İleri gerilim Vf', unit: 'V' }, { key: 'Imax', label: 'En yüksek akım', unit: 'A', optional: true }, { key: 'Vrrm', label: 'Ters gerilim sınırı', unit: 'V', optional: true }],
    center: { x: 2, y: 0 }, box: two(-14, 14),
  },
  zener: {
    name: 'Zener diyot', prefix: 'D', defaults: { Vz: D.VZ_ZENER, Vf: D.VF_ZENER },
    fields: [{ key: 'Vz', label: 'Zener gerilimi', unit: 'V' }, { key: 'Vf', label: 'İleri gerilim Vf', unit: 'V' }, { key: 'Pmax', label: 'En yüksek güç', unit: 'W', optional: true }],
    center: { x: 2, y: 0 }, box: two(-14, 14),
  },
  led: {
    name: 'LED', prefix: 'LED', defaults: { Vf: D.VF_LED, Imax: D.IMAX_LED, color: 0 },
    fields: [{ key: 'Vf', label: 'İleri gerilim Vf', unit: 'V' }, { key: 'Imax', label: 'En yüksek akım', unit: 'A' }],
    center: { x: 2, y: 0 }, box: two(-24, 14),
  },
  nmos: {
    name: 'N-kanal MOSFET', prefix: 'Q', pkg: 'SOT-23',
    defaults: { Vth: D.NMOS_VTH, Rdson: D.NMOS_RDSON, RthJA: D.NMOS_RTHJA, Tamb: D.NMOS_TAMB },
    fields: [
      { key: 'Vth', label: 'Eşik gerilimi VGS(th)', unit: 'V' },
      { key: 'Rdson', label: 'RDS(on)', unit: 'Ω' },
      { key: 'RthJA', label: 'RθJA', unit: '°C/W' },
      { key: 'Tamb', label: 'Ortam sıcaklığı', unit: '°C' },
      { key: 'TjMax', label: 'En yüksek çip sıcaklığı', unit: '°C', optional: true },
      { key: 'Vds_max', label: 'En yüksek VDS', unit: 'V', optional: true },
    ],
    center: { x: 1, y: 0 }, box: { x0: 0, y0: -40, x1: 44, y1: 40 },
  },
  load: {
    name: 'Lamba / yük', prefix: 'Y', defaults: { R: 100, Pnom: D.LOAD_PNOM },
    fields: [{ key: 'R', label: 'Direnç', unit: 'Ω' }, { key: 'Pnom', label: 'Anma gücü', unit: 'W' }],
    center: { x: 2, y: 0 }, box: two(),
  },
  inductor: {
    name: 'Bobin', prefix: 'L', defaults: { L: 1e-3 },
    fields: [{ key: 'L', label: 'Endüktans', unit: 'H' }, { key: 'I0', label: 'Başlangıç akımı', unit: 'A', optional: true }],
    center: { x: 2, y: 0 }, box: two(-12, 8),
  },
  voltmeter: { name: 'Voltmetre', prefix: 'VM', defaults: {}, fields: [], center: { x: 2, y: 0 }, box: two() },
  ammeter: { name: 'Ampermetre', prefix: 'AM', defaults: {}, fields: [], center: { x: 2, y: 0 }, box: two() },
};

export const ALL_KINDS: ElementKind[] = ['vsource', 'ground', 'resistor', 'capacitor', 'inductor', 'switch', 'button', 'diode', 'schottky', 'zener', 'led', 'nmos', 'load', 'voltmeter', 'ammeter'];

export const RESISTOR_PACKAGES = ['0603', '0805', '1206', 'THT-0.25W', 'THT-5W'];

export const LED_COLORS: { value: number; name: string }[] = [
  { value: 0, name: 'kırmızı' }, { value: 1, name: 'yeşil' }, { value: 2, name: 'mavi' }, { value: 3, name: 'beyaz' }, { value: 4, name: 'sarı' },
];

export function kindName(kind: ElementKind): string {
  return PARTS[kind].name;
}

/** fmtSI'nin G/T önekleriyle genişletilmiş hali (ör. 1 TΩ "bağlı değil" yükleri için) */
function fmtBig(v: number, unit: string): string {
  const a = Math.abs(v);
  if (a >= 1e12 * 0.9995) return fmtSI(v / 1e12, `T${unit}`);
  if (a >= 1e9 * 0.9995) return fmtSI(v / 1e9, `G${unit}`);
  return fmtSI(v, unit);
}

/** Şemada parçanın yanında görünen değer metni */
export function valueText(c: PlacedComponent): string {
  const p = c.params ?? {};
  switch (c.kind) {
    case 'vsource': return p.V !== undefined ? fmtSI(p.V, 'V') : '';
    case 'resistor': return p.R !== undefined ? `${fmtBig(p.R, 'Ω')}${c.pkg ? ` · ${c.pkg}` : ''}` : '';
    case 'capacitor': return p.C !== undefined ? fmtSI(p.C, 'F') : '';
    case 'inductor': return p.L !== undefined ? fmtSI(p.L, 'H') : '';
    case 'load': return p.R !== undefined ? fmtBig(p.R, 'Ω') : '';
    case 'zener': return fmtSI(p.Vz ?? D.VZ_ZENER, 'V');
    case 'led': {
      const col = LED_COLORS.find((x) => x.value === (p.color ?? 0));
      return col ? col.name : '';
    }
    case 'nmos': return `Vth ${fmtSI(p.Vth ?? D.NMOS_VTH, 'V')}`;
    case 'switch': return p.closed ? 'kapalı' : 'açık';
    case 'button': return p.pressed ? 'basılı' : 'bırakıldı';
    default: return '';
  }
}
