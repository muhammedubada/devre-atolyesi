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
import { fmtSI, fmtNum } from '@/i18n';
import type { PlacedComponent } from '../types';

export const U = 20; // 1 ızgara birimi = 20 px

export interface ParamField {
  key: string;
  label: string;
  unit: string;
  /** Boş bırakılabilir (silinince motor varsayılanı/sınırsız) */
  optional?: boolean;
  /** si: önekli sayı; toggle: iki durum; slider: 0..1 kaydırıcı (potansiyometre konumu); percent: 0..1 değeri yüzde olarak girilir */
  kind?: 'si' | 'toggle' | 'slider' | 'percent';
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

function BJT_FIELDS(vbe: string, vcesat: string): ParamField[] {
  return [
    { key: 'beta', label: 'Akım kazancı β', unit: '' },
    { key: 'Vbe', label: `İletim gerilimi ${vbe}`, unit: 'V' },
    { key: 'VceSat', label: `Doyum gerilimi ${vcesat}`, unit: 'V' },
    { key: 'Pmax', label: 'En yüksek güç', unit: 'W', optional: true },
  ];
}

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

  // ---- Eklenen elemanlar (Ajan 11). Varsayılanlar SEÇİLDİ: motorun ENGINE_DEFAULTS değerleriyle aynı.
  npn: {
    name: 'NPN transistör', prefix: 'Q', pkg: 'TO-92',
    defaults: { beta: D.BJT_BETA, Vbe: D.BJT_VBE, VceSat: D.BJT_VCESAT, Pmax: 0.5 },
    fields: BJT_FIELDS('VBE', 'VCE(sat)'),
    center: { x: 1, y: 0 }, box: { x0: 0, y0: -40, x1: 44, y1: 40 },
  },
  pnp: {
    name: 'PNP transistör', prefix: 'Q', pkg: 'TO-92',
    defaults: { beta: D.BJT_BETA, Vbe: D.BJT_VBE, VceSat: D.BJT_VCESAT, Pmax: 0.5 },
    fields: BJT_FIELDS('VEB', 'VEC(sat)'),
    center: { x: 1, y: 0 }, box: { x0: 0, y0: -40, x1: 44, y1: 40 },
  },
  pmos: {
    name: 'P-kanal MOSFET', prefix: 'Q', pkg: 'SOT-23',
    defaults: { Vth: D.NMOS_VTH, Rdson: D.NMOS_RDSON, RthJA: D.NMOS_RTHJA, Tamb: D.NMOS_TAMB },
    fields: [
      { key: 'Vth', label: 'Eşik gerilimi |VGS(th)|', unit: 'V' },
      { key: 'Rdson', label: 'RDS(on)', unit: 'Ω' },
      { key: 'RthJA', label: 'RθJA', unit: '°C/W' },
      { key: 'Tamb', label: 'Ortam sıcaklığı', unit: '°C' },
      { key: 'TjMax', label: 'En yüksek çip sıcaklığı', unit: '°C', optional: true },
      { key: 'Vds_max', label: 'En yüksek |VDS|', unit: 'V', optional: true },
    ],
    center: { x: 1, y: 0 }, box: { x0: 0, y0: -40, x1: 44, y1: 40 },
  },
  potentiometer: {
    name: 'Potansiyometre', prefix: 'RV', defaults: { R: 10000, pos: 0.5 },
    fields: [
      { key: 'R', label: 'Toplam direnç', unit: 'Ω' },
      { key: 'pos', label: 'Sürgü konumu (1. uçtan 3. uca)', unit: '', kind: 'slider' },
      { key: 'Pmax', label: 'En yüksek güç', unit: 'W', optional: true },
    ],
    center: { x: 2, y: 0 }, box: { x0: 0, y0: -42, x1: 80, y1: 12 },
  },
  isource: { name: 'DC akım kaynağı', prefix: 'I', defaults: { I: 0.01 }, fields: [{ key: 'I', label: 'Akım', unit: 'A' }], center: { x: 2, y: 0 }, box: two() },
  pulse: {
    name: 'Kare dalga kaynağı', prefix: 'V', defaults: { Vlow: D.PULSE_VLOW, Vhigh: D.PULSE_VHIGH, f: D.PULSE_F, duty: D.PULSE_DUTY },
    fields: [
      { key: 'Vlow', label: 'Düşük seviye', unit: 'V' },
      { key: 'Vhigh', label: 'Yüksek seviye', unit: 'V' },
      { key: 'f', label: 'Frekans', unit: 'Hz' },
      { key: 'duty', label: 'Doluluk oranı', unit: '%', kind: 'percent' },
      { key: 'delay', label: 'Gecikme', unit: 's', optional: true },
    ],
    center: { x: 2, y: 0 }, box: two(),
  },
  fuse: {
    name: 'Sigorta', prefix: 'F', defaults: { Irated: D.FUSE_IRATED },
    fields: [{ key: 'Irated', label: 'Anma akımı', unit: 'A' }, { key: 'R', label: 'İç direnç', unit: 'Ω', optional: true }],
    center: { x: 2, y: 0 }, box: two(-9, 9),
  },
  relay: {
    name: 'Röle', prefix: 'K', defaults: { Rcoil: D.RELAY_RCOIL, Ion: D.RELAY_ION },
    fields: [
      { key: 'Rcoil', label: 'Bobin direnci', unit: 'Ω' },
      { key: 'Ion', label: 'Çekme akımı', unit: 'A' },
      { key: 'Ioff', label: 'Bırakma akımı', unit: 'A', optional: true },
    ],
    center: { x: 2, y: 2 }, box: { x0: -2, y0: -6, x1: 82, y1: 86 },
  },
  ecap: {
    name: 'Elektrolitik kondansatör', prefix: 'C', defaults: { C: 100e-6, Vmax: 25 },
    fields: [
      { key: 'C', label: 'Kapasite', unit: 'F' },
      { key: 'Vmax', label: 'Anma gerilimi', unit: 'V', optional: true },
      { key: 'V0', label: 'Başlangıç gerilimi', unit: 'V', optional: true },
    ],
    center: { x: 2, y: 0 }, box: two(),
  },
  buzzer: {
    name: 'Buzzer', prefix: 'BZ', defaults: { R: 200, Pnom: 0.125 },
    fields: [{ key: 'R', label: 'Direnç', unit: 'Ω' }, { key: 'Pnom', label: 'Anma gücü', unit: 'W' }],
    center: { x: 2, y: 0 }, box: two(-20, 16),
  },
  motor: {
    name: 'DC motor', prefix: 'M', defaults: { R: 10, Pnom: 2.5 },
    fields: [{ key: 'R', label: 'Sargı direnci', unit: 'Ω' }, { key: 'Pnom', label: 'Anma gücü', unit: 'W' }],
    center: { x: 2, y: 0 }, box: two(),
  },
};

export const ALL_KINDS: ElementKind[] = [
  'vsource', 'pulse', 'isource', 'ground', 'resistor', 'potentiometer', 'capacitor', 'ecap', 'inductor', 'switch', 'button', 'fuse', 'relay',
  'diode', 'schottky', 'zener', 'led', 'npn', 'pnp', 'nmos', 'pmos', 'load', 'buzzer', 'motor', 'voltmeter', 'ammeter',
];

/** Sembolün ortasına yazılan harf (döndürmede ters dönmesin diye sembolde değil, metin katmanında çizilir) */
export function centerLetter(kind: ElementKind): string | null {
  return kind === 'voltmeter' ? 'V' : kind === 'ammeter' ? 'A' : kind === 'motor' ? 'M' : null;
}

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
    case 'npn': case 'pnp': return `β ${fmtNum(p.beta ?? D.BJT_BETA)}`;
    case 'pmos': return `Vth ${fmtSI(-Math.abs(p.Vth ?? D.NMOS_VTH), 'V')}`;
    case 'potentiometer': return `${p.R !== undefined ? fmtBig(p.R, 'Ω') : ''} · %${Math.round((p.pos ?? 0.5) * 100)}`;
    case 'isource': return p.I !== undefined ? fmtSI(p.I, 'A') : '';
    case 'pulse': return `${fmtSI(p.Vlow ?? D.PULSE_VLOW, 'V')}/${fmtSI(p.Vhigh ?? D.PULSE_VHIGH, 'V')} · ${fmtSI(p.f ?? D.PULSE_F, 'Hz')}`;
    case 'fuse': return fmtSI(p.Irated ?? D.FUSE_IRATED, 'A');
    case 'ecap': return p.C !== undefined ? `${fmtSI(p.C, 'F')}${p.Vmax ? ` · ${fmtSI(p.Vmax, 'V')}` : ''}` : '';
    case 'relay': return `bobin ${fmtBig(p.Rcoil ?? D.RELAY_RCOIL, 'Ω')}`;
    case 'motor': case 'buzzer': return p.R !== undefined ? fmtBig(p.R, 'Ω') : '';
    case 'switch': return p.closed ? 'kapalı' : 'açık';
    case 'button': return p.pressed ? 'basılı' : 'bırakıldı';
    default: return '';
  }
}
