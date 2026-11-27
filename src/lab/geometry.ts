/**
 * Pin geometrisi: devre belgelerindeki (LabCircuit) tellerin pinlere oturması bu tabloya dayanır.
 * Orkestratöre aittir; içerik yazarları ve editör aynı tabloyu kullanır.
 *
 * Kurallar
 * - Konumlar ızgara birimindedir (1 birim = 20 px).
 * - Parçanın (x, y) noktası her zaman pin 0'ın konumudur.
 * - Döndürme pin 0 etrafında, ekran koordinatlarında saat yönünde yapılır:
 *   rot 90: (dx, dy) → (−dy, dx). Ayna (flip) döndürmeden önce dx'i ters çevirir.
 * - İki uçlu parçalar rot 0'da yataydır: pin 0 solda (0,0), pin 1 sağda (4,0).
 *   rot 90'da dikeydir: pin 0 üstte, pin 1 altta (0,4).
 *   Örnek: vsource rot 90 → artı uç üstte, eksi uç 4 birim altta.
 *   Örnek: led rot 90 → anot üstte, katot altta (akım yukarıdan aşağı).
 * - ground: tek pin (0,0); sembol rot 0'da pinin altına çizilir.
 * - nmos: pin 0 gate (0,0), pin 1 drain (2,−2), pin 2 source (2,2). rot 0'da gate solda, drain yukarıda, source aşağıda.
 *
 * Eklenen elemanlar (Ajan 11; mevcut satırlar değişmedi):
 * - npn: baz (0,0), kollektör (2,−2), emiter (2,2) — nmos ile aynı yerleşim.
 * - pnp: baz (0,0), kollektör (2,2), emiter (2,−2) — emiter yukarıda (yüksek taraf anahtarı çizimi).
 * - pmos: gate (0,0), drain (2,2), source (2,−2) — source yukarıda.
 * - potentiometer: 1. uç (0,0), sürgü (2,−2), 3. uç (4,0).
 * - relay: bobin+ (0,0), bobin− (0,4), COM (4,0), NO (4,4).
 * - isource, pulse, fuse, ecap, buzzer, motor: iki uçlu (0,0)–(4,0). isource pin 0 ok ucu (akımın çıktığı uç).
 */
import type { ElementKind } from '@/engine/types';
import type { PlacedComponent, GridPoint } from './types';

const TWO: GridPoint[] = [{ x: 0, y: 0 }, { x: 4, y: 0 }];

export const PIN_OFFSETS: Record<ElementKind, GridPoint[]> = {
  vsource: TWO,
  ground: [{ x: 0, y: 0 }],
  resistor: TWO,
  capacitor: TWO,
  switch: TWO,
  button: TWO,
  diode: TWO,
  schottky: TWO,
  zener: TWO,
  led: TWO,
  nmos: [{ x: 0, y: 0 }, { x: 2, y: -2 }, { x: 2, y: 2 }],
  load: TWO,
  inductor: TWO,
  voltmeter: TWO,
  ammeter: TWO,
  npn: [{ x: 0, y: 0 }, { x: 2, y: -2 }, { x: 2, y: 2 }],
  pnp: [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: -2 }],
  pmos: [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: -2 }],
  potentiometer: [{ x: 0, y: 0 }, { x: 2, y: -2 }, { x: 4, y: 0 }],
  isource: TWO,
  pulse: TWO,
  fuse: TWO,
  relay: [{ x: 0, y: 0 }, { x: 0, y: 4 }, { x: 4, y: 0 }, { x: 4, y: 4 }],
  ecap: TWO,
  buzzer: TWO,
  motor: TWO,
};

export const PIN_NAMES: Record<ElementKind, string[]> = {
  vsource: ['+', '−'],
  ground: ['GND'],
  resistor: ['1', '2'],
  capacitor: ['1', '2'],
  switch: ['1', '2'],
  button: ['1', '2'],
  diode: ['A', 'K'],
  schottky: ['A', 'K'],
  zener: ['A', 'K'],
  led: ['A', 'K'],
  nmos: ['G', 'D', 'S'],
  load: ['1', '2'],
  inductor: ['1', '2'],
  voltmeter: ['+', '−'],
  ammeter: ['giriş', 'çıkış'],
  npn: ['B', 'C', 'E'],
  pnp: ['B', 'C', 'E'],
  pmos: ['G', 'D', 'S'],
  potentiometer: ['1', 'sürgü', '3'],
  isource: ['çıkış', 'giriş'],
  pulse: ['+', '−'],
  fuse: ['1', '2'],
  relay: ['bobin+', 'bobin−', 'COM', 'NO'],
  ecap: ['+', '−'],
  buzzer: ['+', '−'],
  motor: ['1', '2'],
};

export function transform(p: GridPoint, rot: number, flip?: boolean): GridPoint {
  let { x, y } = p;
  if (flip) x = -x;
  switch (((rot % 360) + 360) % 360) {
    case 90: return { x: -y, y: x };
    case 180: return { x: -x, y: -y };
    case 270: return { x: y, y: -x };
    default: return { x, y };
  }
}

/** Parçanın pinlerinin mutlak ızgara konumları */
export function pinPositions(c: Pick<PlacedComponent, 'kind' | 'x' | 'y' | 'rot' | 'flip'>): GridPoint[] {
  return PIN_OFFSETS[c.kind].map((o) => {
    const t = transform(o, c.rot, c.flip);
    return { x: c.x + t.x, y: c.y + t.y };
  });
}
