/**
 * Osiloskop (zaman analizi) için saf yardımcılar: kanal kaynakları, önerilen süre/adım, 1-2-5 bölme ölçeği.
 * React yok; testleri scope.test.ts.
 */
import type { TransientResult } from '@/engine';
import type { LabCircuit, NetlistMapping } from './types';
import { PIN_NAMES } from './geometry';

/**
 * Kanal kaynağı anahtarı:
 * - `p:<parçaId>:<pin>` → o pinin bağlı olduğu düğümün GND'ye göre gerilimi (düğüm adları devre değişince değişebildiği için pinle tutulur)
 * - `i:<parçaId>` → parçanın akımı (motorun işaret kuralıyla)
 * - `v:<parçaId>` → parçanın uçları arası gerilim (voltmetre okuması)
 */
export type SignalKey = string;

export interface SignalOption {
  key: SignalKey;
  label: string;
  unit: 'V' | 'A';
  group: 'Düğüm gerilimleri' | 'Ölçü aletleri' | 'Parça akımları';
}

const nameOf = (c: { id: string; label?: string }) => c.label || c.id;

/** Devredeki seçilebilir sinyaller (düğümler pin başına değil, düğüm başına bir kez) */
export function signalOptions(circuit: LabCircuit, mapping: NetlistMapping): SignalOption[] {
  const out: SignalOption[] = [];
  const byNode = new Map<string, string[]>();
  const firstPin = new Map<string, string>();
  for (const c of circuit.components) {
    if (c.kind === 'ground') continue;
    const names = PIN_NAMES[c.kind];
    names.forEach((pn, i) => {
      const node = mapping.pinNode[`${c.id}:${i}`];
      if (!node || node === '0') return;
      if (!byNode.has(node)) { byNode.set(node, []); firstPin.set(node, `p:${c.id}:${i}`); }
      byNode.get(node)!.push(names.length > 1 ? `${nameOf(c)}.${pn}` : nameOf(c));
    });
  }
  for (const [node, pins] of byNode) {
    const shown = pins.slice(0, 3).join(', ') + (pins.length > 3 ? ` +${pins.length - 3}` : '');
    out.push({ key: firstPin.get(node)!, label: `V: ${shown}`, unit: 'V', group: 'Düğüm gerilimleri' });
  }
  for (const c of circuit.components) {
    if (c.kind === 'voltmeter') out.push({ key: `v:${c.id}`, label: `${nameOf(c)} (voltmetre)`, unit: 'V', group: 'Ölçü aletleri' });
    if (c.kind === 'ammeter') out.push({ key: `i:${c.id}`, label: `${nameOf(c)} (ampermetre)`, unit: 'A', group: 'Ölçü aletleri' });
  }
  for (const c of circuit.components) {
    if (c.kind === 'ground' || c.kind === 'voltmeter' || c.kind === 'ammeter') continue;
    out.push({ key: `i:${c.id}`, label: `I ${nameOf(c)}`, unit: 'A', group: 'Parça akımları' });
  }
  return out;
}

/** Varsayılan kanallar: önce ölçü aletleri, yoksa kaynak çıkışı ve kondansatör/bobin/yük düğümleri (en çok 4) */
export function autoChannels(circuit: LabCircuit, mapping: NetlistMapping): SignalKey[] {
  const keys: SignalKey[] = [];
  const add = (k: SignalKey) => { if (keys.length < 4 && !keys.includes(k)) keys.push(k); };
  for (const c of circuit.components) {
    if (c.kind === 'voltmeter') add(`v:${c.id}`);
    if (c.kind === 'ammeter') add(`i:${c.id}`);
  }
  if (keys.length) return keys;
  const seenNodes = new Set<string>();
  const addNode = (id: string, pin: number) => {
    const node = mapping.pinNode[`${id}:${pin}`];
    if (!node || node === '0' || seenNodes.has(node)) return;
    seenNodes.add(node);
    add(`p:${id}:${pin}`);
  };
  const order: LabCircuit['components'][number]['kind'][] = ['pulse', 'vsource', 'capacitor', 'ecap', 'inductor', 'led', 'load'];
  for (const kind of order) {
    for (const c of circuit.components) {
      if (c.kind !== kind) continue;
      addNode(c.id, 0);
      if (kind !== 'pulse' && kind !== 'vsource') addNode(c.id, 1);
    }
    if (keys.length >= 2) break;
  }
  if (!keys.length) {
    const first = circuit.components.find((c) => c.kind !== 'ground');
    if (first) addNode(first.id, 0);
  }
  return keys;
}

/** Kanalın zaman serisi (yoksa null) */
export function signalSeries(key: SignalKey, tr: Extract<TransientResult, { ok: true }>, mapping: NetlistMapping): number[] | null {
  if (key.startsWith('p:')) {
    const node = mapping.pinNode[key.slice(2)];
    if (node === undefined) return null;
    if (node === '0') return tr.t.map(() => 0);
    return tr.nodeVoltages[node] ?? null;
  }
  const id = key.slice(2);
  const s = tr.elements[id];
  if (!s) return null;
  return key.startsWith('i:') ? s.i : s.v;
}

export function signalUnit(key: SignalKey): 'V' | 'A' {
  return key.startsWith('i:') ? 'A' : 'V';
}

/** 1-2-5 dizisinde `x`ten büyük ya da eşit en küçük değer */
export function nice125(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return 1;
  const e = Math.floor(Math.log10(x));
  const base = 10 ** e;
  for (const m of [1, 2, 5, 10]) if (m * base >= x * (1 - 1e-9)) return m * base;
  return 10 * base;
}

/** 1-2-5 dizisinde `x`ten küçük ya da eşit en büyük değer */
export function floor125(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return 1;
  const e = Math.floor(Math.log10(x));
  const base = 10 ** e;
  for (const m of [5, 2, 1]) if (m * base <= x * (1 + 1e-9)) return m * base;
  return base;
}

/** Elle seçilebilen bölme değerleri (1-2-5; 1 µ … 100) */
export const DIV_CHOICES: number[] = (() => {
  const out: number[] = [];
  for (let e = -6; e <= 2; e++) for (const m of [1, 2, 5]) out.push(m * 10 ** e);
  return out;
})();

/**
 * Kanal ölçeği: bölme başına değer ve ekran ortasındaki değer. 0 her zaman görünür kalır (DC bağlaşım),
 * sinyal dikeyde 8 bölmenin yaklaşık 6'sını kaplar.
 */
export function autoScale(data: number[], divs = 8, fixedDiv?: number): { perDiv: number; center: number } {
  let lo = 0, hi = 0;
  for (const v of data) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const span = hi - lo;
  const perDiv = fixedDiv ?? nice125(span > 0 ? span / (divs * 0.75) : Math.max(Math.abs(hi), 1e-6) / 2);
  // Ortayı bölme sınırına oturt: ızgara çizgileri okunur kalsın
  const center = Math.round(((lo + hi) / 2) / (perDiv / 2)) * (perDiv / 2);
  return { perDiv, center };
}

/** Önerilen süre ve adım: kare dalga varsa en yavaşının 3 periyodu; anahtar değişimi varsa ondan sonra da gözlem; yoksa 10 ms */
export function suggestTiming(circuit: LabCircuit): { tEnd: number; dt: number } {
  let tEnd = 0;
  let minT = Infinity;
  for (const c of circuit.components) {
    if (c.kind === 'pulse') {
      const f = c.params.f ?? 1000;
      const duty = Math.min(1, Math.max(0, c.params.duty ?? 0.5));
      if (f > 0) {
        const T = 1 / f;
        tEnd = Math.max(tEnd, 3 * T + (c.params.delay ?? 0));
        // En kısa yarım periyot (yüksek ya da düşük kısım) en az 20 adım olsun
        const part = Math.min(duty, 1 - duty);
        minT = Math.min(minT, T * (part > 0 ? part : 1));
      }
    }
    const ta = c.params.toggleAt;
    if (typeof ta === 'number' && ta > 0) tEnd = Math.max(tEnd, 2 * ta);
  }
  if (!(tEnd > 0)) tEnd = 10e-3;
  tEnd = nice125(tEnd / 10) * 10; // zaman/div 1-2-5 olsun
  let dt = tEnd / 1000;
  if (Number.isFinite(minT)) dt = Math.min(dt, minT / 20);
  return { tEnd, dt: floor125(dt) };
}

/** Sıralı t dizisinde zamana en yakın örnek (ikili arama) */
export function indexAt(t: number[], time: number): number {
  if (!t.length) return -1;
  let lo = 0, hi = t.length - 1;
  if (time <= t[0]) return 0;
  if (time >= t[hi]) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t[mid] <= time) lo = mid; else hi = mid;
  }
  return time - t[lo] <= t[hi] - time ? lo : hi;
}

/** Adım sayısı üst sınırı (arayüz donmasın) */
export const MAX_UI_STEPS = 200_000;
