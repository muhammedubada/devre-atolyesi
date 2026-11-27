/**
 * Devre editörü belge biçimi ve dışa açılan bileşen sözleşmesi.
 * Orkestratöre aittir. İçerik dosyalarındaki devreler (animasyon, deneme, görev başlangıcı)
 * bu biçimde yazılır; editör aynı biçimde kaydeder/yükler.
 */
import type { ElementKind, Netlist, DCResult, TransientResult } from '@/engine/types';

/** Izgara birimi cinsinden konum (1 birim = 20 px, tuval ölçeğinden bağımsız) */
export interface GridPoint { x: number; y: number }

export type Rotation = 0 | 90 | 180 | 270;

export interface PlacedComponent {
  id: string;
  kind: ElementKind;
  /** Parçanın referans noktası (pin geometrisi src/lab/parts tarafından tanımlanır) */
  x: number;
  y: number;
  rot: Rotation;
  /** Ayna (yatay çevirme) */
  flip?: boolean;
  params: Record<string, number>;
  label?: string;            // R1, LED1 ...
  /** Kılıf adı: '0603' | '0805' | '1206' | 'THT-0.25W' | 'THT-5W' | 'SOT-23' ... (direnç Pmax'ı buradan da gelebilir) */
  pkg?: string;
  /** Kullanıcı bu parçayı silemez/taşıyamaz (görev başlangıç devrelerinde) */
  locked?: boolean;
}

export interface Wire {
  id: string;
  /** Köşe noktaları dahil çoklu çizgi. Uçlar pinlere ya da başka bir telin noktasına oturur. */
  points: GridPoint[];
}

/** İsteğe bağlı, şemada görünen metin/etiket (ör. “Vout”, “Dönüş yolu (GND)”) */
export interface Annotation {
  id: string;
  x: number;
  y: number;
  text: string;
  /** Bir düğüme iliştirilirse gerilimi canlı gösterilebilir */
  probe?: { component: string; pin: number };
}

export interface LabCircuit {
  version: 1;
  components: PlacedComponent[];
  wires: Wire[];
  annotations?: Annotation[];
}

/** Editörden motora dönüşüm sonucu */
export interface NetlistMapping {
  netlist: Netlist;
  /** `${componentId}:${pinIndex}` → düğüm adı */
  pinNode: Record<string, string>;
  /** tel id → düğüm adı */
  wireNode: Record<string, string>;
}

/** Salt okunur/etkileşimli devre görünümü (ders animasyonları ve denemeler bunu kullanır). */
export interface CircuitViewProps {
  circuit: LabCircuit;
  /** Verilirse motor sonucu bununla gösterilir; verilmezse bileşen kendisi solveDC çalıştırır */
  result?: DCResult;
  /** Zaman analizi sonucunu oynatmak için (kondansatör dolması vb.) */
  transient?: TransientResult;
  /** Oynatma zamanı (s); transient ile birlikte */
  time?: number;
  showCurrent?: boolean;      // hareketli akım noktaları
  showVoltages?: boolean;     // düğüm gerilimi etiketleri
  /** Belirli parçaları vurgula (ör. çözümlü örnek adımı) */
  highlight?: string[];
  /** Görünür alanı içeriğe sığdır (varsayılan true) */
  fit?: boolean;
  height?: number | string;
  /** Erişilebilirlik için devrenin metin açıklaması */
  ariaLabel: string;
  /** Parçaya tıklanınca (ör. anahtarı açıp kapamak için) */
  onComponentClick?: (componentId: string) => void;
}

/** Tam editör (laboratuvar ve görevler) */
export interface CircuitEditorProps {
  value: LabCircuit;
  onChange: (next: LabCircuit) => void;
  /** Paletteki parça türleri; verilmezse hepsi */
  palette?: ElementKind[];
  readOnly?: boolean;
  /** Simülasyonu canlı çalıştır */
  live?: boolean;
  height?: number | string;
}
