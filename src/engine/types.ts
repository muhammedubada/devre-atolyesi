/**
 * Simülasyon motoru arayüz sözleşmesi.
 * Bu dosya orkestratöre aittir; değişiklik gerekiyorsa orkestratöre bildirin.
 * Motor arayüzden bağımsızdır: React, DOM ya da src/lab içe aktarmaz.
 *
 * Birimler: her zaman SI (V, A, Ω, F, H, W, s, °C). mA ya da kΩ yalnızca arayüzde gösterilir.
 */

export type ElementKind =
  | 'vsource'   // DC gerilim kaynağı. nodes: [artı, eksi]. params: V
  | 'ground'    // GND. nodes: [n]. Bu düğüm 0 V referansıdır.
  | 'resistor'  // nodes: [a, b]. params: R, Pmax? (W, kılıf sınırı)
  | 'capacitor' // nodes: [a, b]. params: C, V0? (başlangıç gerilimi, a−b)
  | 'switch'    // nodes: [a, b]. params: closed (0|1), toggleAt? (s; zaman analizinde bu anda durum değişir)
  | 'button'    // nodes: [a, b]. params: pressed (0|1), toggleAt?
  | 'diode'     // nodes: [anot, katot]. params: Vf (≈0,7), Ron?, Imax?, Vrrm?
  | 'schottky'  // nodes: [anot, katot]. params: Vf (≈0,4), Ron?, Imax?, Vrrm?
  | 'zener'     // nodes: [anot, katot]. params: Vz, Vf?, Ron?, Pmax?
  | 'led'       // nodes: [anot, katot]. params: Vf (≈2), Imax (varsayılan 0,02), color? (0 kırmızı,1 yeşil,2 mavi,3 beyaz,4 sarı)
  | 'nmos'      // nodes: [gate, drain, source]. params: Vth, Rdson, RthJA, Tamb, TjMax?, Vds_max?
  | 'load'      // lamba / genel yük. nodes: [a, b]. params: R, Pnom? (anma gücü; parlaklık P/Pnom)
  | 'inductor'  // nodes: [a, b]. params: L, I0?
  | 'voltmeter' // nodes: [artı, eksi]. İdeal (sonsuz direnç). Okuma: v
  | 'ammeter';  // nodes: [giriş, çıkış]. 0 V kaynak. Okuma: i (giriş→çıkış)

export type NodeId = string;

export interface Element {
  id: string;
  kind: ElementKind;
  /** Pin sırası yukarıdaki açıklamaya göre. */
  nodes: NodeId[];
  params: Record<string, number>;
  label?: string; // R1, LED1 gibi kullanıcıya görünen ad
}

export interface Netlist {
  elements: Element[];
}

export type ElementStatus = 'ok' | 'warning' | 'burnt';

export interface ElementResult {
  /** Eleman üzerinden nodes[0]'dan nodes[1]'e akan akım (A). nmos için drain→source. vsource için artı uçtan devreye verilen akım pozitiftir. */
  i: number;
  /** nodes[0] − nodes[1] gerilimi (V). nmos için Vds. */
  v: number;
  /** Elemanın harcadığı güç (W). Kaynak için verdiği güç pozitiftir. */
  p: number;
  status: ElementStatus;
  /** Türkçe, kullanıcıya gösterilebilir açıklamalar (uyarı/yanma nedeni). Renk tek başına anlam taşımaz. */
  messages: string[];
  /** Türe özgü ek bilgiler: nmos → { vgs, on (0|1), tj }, led → { brightness 0..1 }, diyotlar → { conducting 0|1 }, load → { brightness } */
  extra?: Record<string, number>;
}

export type SimErrorCode =
  | 'EMPTY'
  | 'NO_GROUND'
  | 'SHORT_CIRCUIT'      // ideal kaynak sıfır dirençle kısa devre
  | 'FLOATING'           // GND'ye yolu olmayan düğüm (uyarı olarak da dönebilir)
  | 'SINGULAR'
  | 'NO_CONVERGENCE';

export interface SimError {
  code: SimErrorCode;
  /** Türkçe, anlaşılır açıklama */
  message: string;
  elementIds?: string[];
}

export type DCResult =
  | { ok: true; nodeVoltages: Record<NodeId, number>; elements: Record<string, ElementResult>; warnings: SimError[] }
  | { ok: false; error: SimError };

export interface TransientOptions {
  tEnd: number;      // s
  dt: number;        // s (geri Euler adımı)
  /** Kaydedilecek örnek sayısını sınırlar (varsayılan: hepsi) */
  maxSamples?: number;
}

export type TransientResult =
  | {
      ok: true;
      t: number[];
      nodeVoltages: Record<NodeId, number[]>;
      /** Her eleman için i, v, p zaman serileri */
      elements: Record<string, { i: number[]; v: number[]; p: number[] }>;
      /** Son andaki durum (yanma vb.) */
      final: Extract<DCResult, { ok: true }>;
    }
  | { ok: false; error: SimError };

/** Motorun dışa açtığı işlevler (src/engine/index.ts bunları uygular). */
export interface EngineApi {
  solveDC(netlist: Netlist): DCResult;
  solveTransient(netlist: Netlist, opts: TransientOptions): TransientResult;
}
