/**
 * İçerik şeması (Zod). Orkestratöre aittir.
 * content/ altındaki her JSON dosyası bu şemalardan birine uymalıdır; uymazsa
 * `npm test` (tests/content) ve uygulama açılışı hata verir.
 *
 * Metin alanlarında hafif biçim kullanılabilir: **kalın**, `kod`, satır başında "- " ile liste,
 * $...$ yok (formüller düz metin: "V = I × R").
 */
import { z } from 'zod';

/* ---------- Ortak ---------- */

export const Id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'id küçük harf, rakam ve tire içermeli');

const GridPoint = z.object({ x: z.number(), y: z.number() });
export const LabCircuitSchema = z.object({
  version: z.literal(1),
  components: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['vsource', 'ground', 'resistor', 'capacitor', 'switch', 'button', 'diode', 'schottky', 'zener', 'led', 'nmos', 'load', 'inductor', 'voltmeter', 'ammeter', 'npn', 'pnp', 'pmos', 'potentiometer', 'isource', 'pulse', 'fuse', 'relay', 'ecap', 'buzzer', 'motor']),
      x: z.number(),
      y: z.number(),
      rot: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
      flip: z.boolean().optional(),
      params: z.record(z.number()),
      label: z.string().optional(),
      pkg: z.string().optional(),
      locked: z.boolean().optional(),
    }),
  ),
  wires: z.array(z.object({ id: z.string(), points: z.array(GridPoint).min(2) })),
  annotations: z
    .array(z.object({ id: z.string(), x: z.number(), y: z.number(), text: z.string(), probe: z.object({ component: z.string(), pin: z.number() }).optional() }))
    .optional(),
});

/** Sayısal cevap. value SI biriminde değil, `unit` içinde yazıldığı birimdedir (ör. value 2.4, unit "mA"). */
export const NumericAnswer = z.object({
  label: z.string().optional(),          // "Akım", "Güç" (çok parçalı sorularda)
  value: z.number(),
  unit: z.string(),                      // "mA", "kΩ", "V", "mW", "ms", "Hz", "°C", "%" ...
  tolerance: z.number().default(0.03),   // göreli (±%3)
  /** Ayrıca kabul edilen değerler (ör. standart değer 330 Ω, hesaplanan 300 Ω) */
  accept: z.array(z.number()).optional(),
});
export type NumericAnswer = z.infer<typeof NumericAnswer>;

/** Yanlış cevaba ipucu: belirli bir yanlış değere özel ya da genel */
export const Hint = z.object({
  /** Kullanıcının bu değere yakın (±%3) bir şey girmesi durumunda gösterilir (unit aynı) */
  whenValue: z.number().optional(),
  /** Seçmeli soruda (ya da followUp'ta) bu seçenek işaretlenince gösterilir (0 tabanlı) */
  whenOption: z.number().int().optional(),
  text: z.string(),
});

/* ---------- Sorular ---------- */

export const NumericQuestion = z.object({
  id: Id,
  type: z.literal('numeric'),
  prompt: z.string(),
  answers: z.array(NumericAnswer).min(1),
  /** Kaynaktaki cevap metni (kullanıcı çözdükten ya da pes ettikten sonra gösterilir) */
  solution: z.string(),
  hints: z.array(Hint).min(1),
  /** Ek kavramsal parça varsa (ör. "0,25 W yeter mi?") */
  followUp: z
    .object({ prompt: z.string(), options: z.array(z.string()).min(2), correct: z.number().int(), hints: z.array(Hint).optional() })
    .optional(),
  source: z.string(), // "Slayt 18"
});

export const ChoiceQuestion = z.object({
  id: Id,
  type: z.literal('choice'),
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  correct: z.number().int(),
  solution: z.string(),
  hints: z.array(Hint).min(1),
  source: z.string(),
});

export const Question = z.discriminatedUnion('type', [NumericQuestion, ChoiceQuestion]);
export type Question = z.infer<typeof Question>;

/* ---------- Ders bölümleri ---------- */

const Slider = z.object({
  component: z.string(),         // devredeki parça id
  param: z.string(),             // "R", "V", "C" ...
  label: z.string(),
  /** min, max, step, snap: SI değil, `unit` ile verilen gösterim biriminde */
  min: z.number(),
  max: z.number(),
  step: z.number().optional(),
  /** Logaritmik sürgü (direnç ve kapasite için uygun) */
  log: z.boolean().optional(),
  unit: z.string(),              // gösterim birimi, SI'dan çevrim için: "kΩ" → 1e3
  /** Hazır standart değerler (E12 vb.), verilirse sürgü bunlara oturur */
  snap: z.array(z.number()).optional(),
});

const Readout = z.object({
  label: z.string(),
  /** Okunacak büyüklük */
  source: z.union([
    z.object({ type: z.literal('node'), component: z.string(), pin: z.number() }),       // düğüm gerilimi (GND'ye göre)
    z.object({ type: z.literal('element'), component: z.string(), field: z.enum(['i', 'v', 'p']) }),
  ]),
  unit: z.string(),
  /** Sınır aşılınca uyarı (ör. ADC 3,3 V); gösterim biriminde */
  warnAbove: z.number().optional(),
  warnText: z.string().optional(),
});

/** Etkileşimli denemede birden fazla senaryo (ör. "yük yok" / "10 kΩ yük") */
const Toggle = z.object({
  label: z.string(),
  component: z.string(),
  param: z.string(),
  on: z.number(),
  off: z.number(),
});

export const Section = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('concept'),
    title: z.string(),
    body: z.string(),
    cards: z.array(z.object({ title: z.string(), body: z.string() })).optional(),
    note: z.string().optional(),
    source: z.string(),
  }),
  z.object({
    type: z.literal('animation'),
    title: z.string(),
    circuit: LabCircuitSchema,
    caption: z.string(),
    bullets: z.array(z.string()).optional(),
    /** Zaman analizi gerekiyorsa (RC dolması vb.) */
    transient: z.object({ tEnd: z.number(), dt: z.number(), playbackSeconds: z.number().default(6) }).optional(),
    /** Kullanıcının tıklayarak açıp kapatabileceği anahtar/buton id'leri */
    interactive: z.array(z.string()).optional(),
    ariaLabel: z.string(),
    note: z.string().optional(),
    source: z.string(),
  }),
  z.object({
    type: z.literal('formula'),
    title: z.string(),
    formulas: z.array(z.object({ expr: z.string(), label: z.string(), desc: z.string().optional() })).min(1),
    shortcut: z.string().optional(),
    table: z.object({ caption: z.string().optional(), headers: z.array(z.string()), rows: z.array(z.array(z.string())) }).optional(),
    body: z.string().optional(),
    note: z.string().optional(),
    source: z.string(),
  }),
  z.object({
    type: z.literal('worked-example'),
    title: z.string(),
    steps: z
      .array(
        z.object({
          text: z.string(),
          /** Adım açılmadan önce kullanıcıdan tahmin istenir (isteğe bağlı) */
          predict: NumericAnswer.optional(),
        }),
      )
      .min(1),
    takeaway: z.object({ title: z.string(), body: z.string() }).optional(),
    circuit: LabCircuitSchema.optional(),
    note: z.string().optional(),
    source: z.string(),
  }),
  z.object({
    type: z.literal('playground'),
    title: z.string(),
    intro: z.string(),
    circuit: LabCircuitSchema,
    sliders: z.array(Slider).min(1),
    toggles: z.array(Toggle).optional(),
    readouts: z.array(Readout).min(1),
    ariaLabel: z.string(),
  }),
  z.object({
    type: z.literal('questions'),
    title: z.string(),
    questions: z.array(Question).min(1),
  }),
  z.object({
    type: z.literal('circuit-task'),
    title: z.string(),
    taskIds: z.array(Id).min(1),
  }),
  z.object({
    type: z.literal('realworld'),
    title: z.string(),
    experimentIds: z.array(Id).min(1),
  }),
]);
export type Section = z.infer<typeof Section>;

export const Lesson = z.object({
  id: Id,                    // "a1-d1"
  stageId: Id,               // "asama-1"
  order: z.number().int(),
  kind: z.enum(['lesson', 'practice']).default('lesson'),
  title: z.string(),
  subtitle: z.string(),
  goal: z.string(),          // "Bu dersin sonunda ..."
  duration: z.string(),      // "yaklaşık 60 dakika"
  needs: z.string().optional(),
  /** Bu ders bitince işaretlenmesi önerilen hedef(ler) */
  goalIds: z.array(Id).default([]),
  sections: z.array(Section).min(1),
});
export type Lesson = z.infer<typeof Lesson>;

/* ---------- Görevler ---------- */

/** Parça seçici: id, etiket ya da tür ile */
export const Selector = z.object({
  id: z.string().optional(),
  label: z.string().optional(),
  kind: z.string().optional(),
  /** Birden çok eşleşirse: 'any' en az biri, 'all' hepsi (varsayılan 'all') */
  match: z.enum(['any', 'all']).optional(),
});

/** Senaryo: kontrol öncesi devrede geçici değişiklik (ör. kaynağı 30 V yap) */
export const Override = z.object({ target: Selector, param: z.string(), value: z.number() });

export const Check = z.discriminatedUnion('type', [
  z.object({ type: z.literal('solves'), message: z.string().optional() }),                       // devre çözülebiliyor
  z.object({ type: z.literal('count'), kind: z.string(), min: z.number().int().optional(), max: z.number().int().optional(), message: z.string() }),
  z.object({ type: z.literal('no-burnt'), message: z.string().optional() }),
  z.object({
    type: z.literal('element'),
    target: Selector,
    field: z.enum(['i', 'v', 'p', 'tj', 'brightness']),
    /** SI biriminde */
    min: z.number().optional(),
    max: z.number().optional(),
    abs: z.boolean().optional(),
    message: z.string(),
  }),
  z.object({
    type: z.literal('param'),
    target: Selector,
    param: z.string(),
    min: z.number().optional(),
    max: z.number().optional(),
    message: z.string(),
  }),
  z.object({
    type: z.literal('voltage'),
    /** a düğümü − b düğümü; b verilmezse GND */
    a: z.object({ target: Selector, pin: z.number().int() }),
    b: z.object({ target: Selector, pin: z.number().int() }).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    message: z.string(),
  }),
  /** Eleman durumu: ör. allowed ['ok'] → "sınırda" uyarısı da kabul edilmez (Slayt 8: güç ≤ kılıf sınırının yarısı) */
  z.object({
    type: z.literal('status'),
    target: Selector,
    allowed: z.array(z.enum(['ok', 'warning', 'burnt'])).min(1),
    message: z.string(),
  }),
  /** Kılıf kontrolü (PlacedComponent.pkg) */
  z.object({
    type: z.literal('pkg'),
    target: Selector,
    oneOf: z.array(z.string()).min(1),
    message: z.string(),
  }),
  /** İki parçanın belirtilen pinleri aynı düğümde mi */
  z.object({
    type: z.literal('connected'),
    a: z.object({ target: Selector, pin: z.number().int() }),
    b: z.object({ target: Selector, pin: z.number().int() }),
    expect: z.boolean().default(true),
    message: z.string(),
  }),
]);
export type Check = z.infer<typeof Check>;

/** Bir senaryo: değişiklikler + kontroller. Görev ancak bütün senaryolar geçerse tamamlanır. */
export const Scenario = z.object({
  name: z.string(),              // "Normal: 24 V", "En kötü durum: 30 V"
  overrides: z.array(Override).default([]),
  checks: z.array(Check).min(1),
});

const TaskBase = {
  id: Id,
  lessonId: Id,
  title: z.string(),
  brief: z.string(),
  requirements: z.array(z.string()).min(1),
  hints: z.array(z.string()).default([]),
  source: z.string(),
};

export const CircuitTask = z.object({
  ...TaskBase,
  type: z.enum(['build', 'design', 'fix']),
  /** Kur görevinde gösterilecek hedef şema (salt okunur) */
  reference: LabCircuitSchema.optional(),
  /** Editörün başlangıç durumu (hata bul görevinde hatalı devre) */
  start: LabCircuitSchema,
  palette: z.array(z.string()).min(1),
  scenarios: z.array(Scenario).min(1),
  /** Çözüm açıklaması (tamamlandıktan sonra gösterilir) */
  explanation: z.string(),
});

export const PickTask = z.object({
  ...TaskBase,
  type: z.literal('pick'),
  table: z.object({ headers: z.array(z.string()), rows: z.array(z.object({ id: z.string(), cells: z.array(z.string()) })) }),
  correctRowIds: z.array(z.string()).min(1),
  reasons: z.array(z.object({ id: z.string(), text: z.string(), correct: z.boolean() })).min(2),
  explanation: z.string(),
});

export const Task = z.discriminatedUnion('type', [
  CircuitTask.extend({ type: z.literal('build') }),
  CircuitTask.extend({ type: z.literal('design') }),
  CircuitTask.extend({ type: z.literal('fix') }),
  PickTask,
]);
export type Task = z.infer<typeof Task>;

/* ---------- Gerçek uygulamalar (masadaki deneyler) ---------- */

export const Experiment = z.object({
  id: Id,
  lessonId: Id.optional(),
  stageId: Id,
  title: z.string(),
  summary: z.string(),
  goalIds: z.array(Id).default([]),
  materials: z.array(z.string()).min(1),
  safety: z.array(z.string()).min(1),
  steps: z.array(z.object({ text: z.string(), measurementId: z.string().optional() })).min(1),
  measurements: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      unit: z.string(),
      /** Beklenen değer; yoksa (ör. öz değerlendirme) yalnızca kaydedilir */
      expected: z.number().optional(),
      /** Kabul aralığı göreli (0,05 = ±%5) */
      tolerance: z.number().optional(),
      /** Kaynakta verilen aralık varsa (ör. 2,9–3,3 V) */
      range: z.tuple([z.number(), z.number()]).optional(),
    }),
  ),
  /** Sapma görülürse olası nedenler */
  causes: z.array(z.string()).min(1),
  /** Öz değerlendirme listesi (KiCad, lehim gibi ölçümsüz işler) */
  checklist: z.array(z.string()).optional(),
  source: z.string(),
});
export type Experiment = z.infer<typeof Experiment>;

/* ---------- Yol haritası ---------- */

export const Roadmap = z.object({
  stages: z.array(
    z.object({
      id: Id,
      order: z.number().int(),
      title: z.string(),
      period: z.string(),
      goal: z.string(),
      /** Bu sürümde dersleri açık mı */
      available: z.boolean(),
      groups: z.array(z.object({ title: z.string(), goals: z.array(z.object({ id: Id, text: z.string() })).min(1) })).min(1),
    }),
  ),
});
export type Roadmap = z.infer<typeof Roadmap>;

/* ---------- Parça kütüphanesi ---------- */

export const Part = z.object({
  id: Id,
  name: z.string(),
  kind: z.string().optional(),     // editördeki ElementKind ile eşleşirse sembol oradan çizilir
  category: z.enum(['pasif', 'yariiletken', 'baglanti', 'modul', 'olcum']),
  symbolNote: z.string(),
  realLook: z.string(),
  orientation: z.string().optional(),
  uses: z.array(z.object({ task: z.string(), detail: z.string(), typical: z.string().optional(), example: z.string().optional() })),
  typicalValues: z.array(z.string()).default([]),
  notes: z.array(z.string()).default([]),
  source: z.string(),
});
export type Part = z.infer<typeof Part>;
