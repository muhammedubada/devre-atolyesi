/**
 * Cevap kontrolü (saf mantık, React'ten bağımsız).
 * Sayısal cevaplar içerikte yazıldığı birimdedir (ör. 2,4 mA → value 2.4, unit "mA");
 * kullanıcı da aynı birimde girer, bu yüzden burada birim çevrimi yapılmaz.
 */
import { parseNum } from '@/i18n';

export const DEFAULT_TOLERANCE = 0.03;

export interface AnswerSpec {
  value: number;
  tolerance?: number;
  accept?: number[];
}

export interface HintSpec {
  whenValue?: number;
  /** Seçmeli soruda bu seçenek (0 tabanlı) işaretlenince */
  whenOption?: number;
  text: string;
}

/** Genel ipucu: belirli bir değere ya da seçeneğe bağlı olmayan */
const isGeneral = (h: HintSpec) => h.whenValue === undefined && h.whenOption === undefined;

function nextGeneral(hints: HintSpec[], generalIndex: number): PickedHint | null {
  const general = hints.filter(isGeneral);
  if (!general.length) return null;
  const idx = Math.min(Math.max(0, generalIndex), general.length - 1);
  return { text: general[idx].text, kind: 'general' };
}

export type PartVerdict = 'empty' | 'invalid' | 'correct' | 'wrong';

/** x, hedefin göreli toleransı içinde mi? Hedef 0 ise tolerans mutlak kabul edilir. */
export function near(x: number, target: number, tolerance = DEFAULT_TOLERANCE): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(target)) return false;
  const tol = Math.abs(tolerance);
  if (target === 0) return Math.abs(x) <= tol;
  return Math.abs(x - target) <= Math.abs(target) * tol * (1 + 1e-9);
}

/** Tek bir cevap parçasını kontrol eder (Türkçe virgül kabul edilir). */
export function checkPart(answer: AnswerSpec, raw: string): PartVerdict {
  if (!raw.trim()) return 'empty';
  const x = parseNum(raw);
  if (x === null) return 'invalid';
  const tol = answer.tolerance ?? DEFAULT_TOLERANCE;
  const targets = [answer.value, ...(answer.accept ?? [])];
  return targets.some((t) => near(x, t, tol)) ? 'correct' : 'wrong';
}

export interface CheckResult {
  verdicts: PartVerdict[];
  /** Bütün parçalar sayı olarak girilmiş mi (boş ya da geçersiz yok) */
  complete: boolean;
  allCorrect: boolean;
  /** Yanlış parçalara girilen sayılar (ipucu eşleştirmesi için) */
  wrongValues: number[];
}

export function checkAnswers(answers: AnswerSpec[], raws: string[]): CheckResult {
  const verdicts = answers.map((a, i) => checkPart(a, raws[i] ?? ''));
  const complete = verdicts.every((v) => v === 'correct' || v === 'wrong');
  const wrongValues = verdicts.flatMap((v, i) => (v === 'wrong' ? [parseNum(raws[i] ?? '') as number] : []));
  return { verdicts, complete, allCorrect: complete && verdicts.every((v) => v === 'correct'), wrongValues };
}

export interface PickedHint {
  text: string;
  /** 'value': girilen yanlış değere özel; 'option': seçilen seçeneğe özel; 'general': sıradaki genel ipucu */
  kind: 'value' | 'option' | 'general';
}

/**
 * Yanlış cevaptan sonra gösterilecek ipucu.
 * Önce girilen yanlış değerlerden birine (±%3) uyan whenValue ipucu; yoksa sıradaki genel ipucu
 * (generalIndex, daha önce gösterilen genel ipucu sayısıdır; liste biterse sonuncusu kalır).
 */
export function pickHint(hints: HintSpec[], wrongValues: number[], generalIndex: number): PickedHint | null {
  for (const h of hints) {
    if (h.whenValue === undefined) continue;
    const w = h.whenValue;
    if (wrongValues.some((v) => near(v, w, DEFAULT_TOLERANCE))) return { text: h.text, kind: 'value' };
  }
  return nextGeneral(hints, generalIndex);
}

/**
 * Seçmeli soruda (ya da followUp'ta) yanlış seçimden sonra gösterilecek ipucu:
 * önce whenOption seçilen seçenekle eşleşen ipucu, yoksa sıradaki genel ipucu.
 */
export function pickOptionHint(hints: HintSpec[], option: number, generalIndex: number): PickedHint | null {
  const h = hints.find((x) => x.whenOption === option);
  if (h) return { text: h.text, kind: 'option' };
  return nextGeneral(hints, generalIndex);
}

/** Bu kadar yanlıştan sonra "Çözümü göster" düğmesi açılır. */
export const REVEAL_AFTER = 3;
