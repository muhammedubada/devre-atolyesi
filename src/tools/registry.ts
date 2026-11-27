import type { ComponentType } from 'react';
import { OhmTool } from './arac/OhmTool';
import { PowerTool } from './arac/PowerTool';
import { LedTool } from './arac/LedTool';
import { DividerTool } from './arac/DividerTool';
import { RcTool } from './arac/RcTool';
import { MosfetTool } from './arac/MosfetTool';
import { BuckTool } from './arac/BuckTool';
import { FeedbackTool } from './arac/FeedbackTool';
import { TraceTool } from './arac/TraceTool';

export type ToolDef = {
  /** URL'deki ?arac= değeri */
  id: string;
  name: string;
  glyph: string;
  formula: string;
  lesson: string;
  ref: string;
  desc: string;
  Component: ComponentType;
};

export const TOOLS: ToolDef[] = [
  { id: 'ohm', name: 'Ohm kanunu', glyph: 'Ω', formula: 'V = I × R', lesson: 'Ders 1', ref: 'Slayt 7', desc: 'İkisini bilirsen üçüncüyü bulursun. Hesaplamak istediğin alanı boş bırak.', Component: OhmTool },
  { id: 'guc', name: 'Güç ve kılıf', glyph: 'P', formula: 'P = V × I', lesson: 'Ders 1', ref: 'Slayt 8', desc: 'Parçanın ısıya çevirdiği güç ve SMD kılıf sınırı; hesaplanan güç sınırın en fazla yarısı olmalı.', Component: PowerTool },
  { id: 'led', name: 'LED seri direnci', glyph: '▷', formula: 'R = (Vs − Vf) / I', lesson: 'Ders 1', ref: 'Slayt 14', desc: 'Gereken direnç, en yakın standart değer, o değerle gerçek akım ve dirençteki güç.', Component: LedTool },
  { id: 'bolucu', name: 'Gerilim bölücü', glyph: '÷', formula: 'Vout = Vin·R2/(R1+R2)', lesson: 'Ders 1', ref: 'Slayt 16–18', desc: 'Çıkış gerilimi, yükleme etkisi ya da hedef çıkış için eksik direnç.', Component: DividerTool },
  { id: 'rc', name: 'RC: τ ve fc', glyph: 'τ', formula: 'τ = R × C', lesson: 'Ders 2', ref: 'Slayt 25–30', desc: 'Zaman sabiti, %63 süresi, 5τ ve alçak geçiren filtrenin kesim frekansı.', Component: RcTool },
  { id: 'mosfet', name: 'MOSFET kayıp ve sıcaklık', glyph: 'Q', formula: 'Tj = Ta + I²·R·RθJA', lesson: 'Ders 4', ref: 'Slayt 51–54', desc: 'İletim kaybı, çip sıcaklığı ve bu kılıfta taşınabilecek en yüksek akım.', Component: MosfetTool },
  { id: 'buck', name: 'Buck giriş akımı', glyph: '↓', formula: 'Iin = Pout / (η·Vin)', lesson: 'Ders 5', ref: 'Slayt 63', desc: 'Regülatörün giriş tarafından çektiği akım, kayıp ve LDO ile karşılaştırma.', Component: BuckTool },
  { id: 'geri-besleme', name: 'Geri besleme dirençleri', glyph: 'FB', formula: 'Vout = VFB(1 + R1/R2)', lesson: 'Ders 5', ref: 'Slayt 66–67', desc: 'Hedef çıkış için R1 ya da verilen dirençlerle çıkış gerilimi.', Component: FeedbackTool },
  { id: 'yol', name: 'PCB yol genişliği', glyph: '═', formula: 'IPC-2221', lesson: 'KiCad', ref: 'Slayt 92', desc: 'Akıma göre en az yol genişliği; kaynaktaki tablo ve IPC-2221 standart formülü.', Component: TraceTool },
];

export function findTool(id: string | null): ToolDef {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0];
}
