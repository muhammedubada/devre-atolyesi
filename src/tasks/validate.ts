/**
 * Görev doğrulayıcı (saf TypeScript; React yok).
 * Her senaryo için devrenin kopyasına değişiklikler (overrides) uygulanır, netliste çevrilip DC çözülür
 * ve içerikteki kontroller (Check) tek tek değerlendirilir.
 */
import type { z } from 'zod';
import type { Task, Check, Selector as SelectorSchema } from '@/schema/content';
import type { LabCircuit, PlacedComponent, NetlistMapping } from '@/lab/types';
import type { DCResult, ElementResult } from '@/engine/types';
import { toNetlist } from '@/lab/netlist';
import { solveDC } from '@/engine';
import { fmtSI, fmtNum } from '@/i18n';

export type CircuitTask = Extract<Task, { type: 'build' | 'design' | 'fix' }>;
export type PickTask = Extract<Task, { type: 'pick' }>;
export type Selector = z.infer<typeof SelectorSchema>;

export interface CheckOutcome {
  passed: boolean;
  /** Başarısızlıkta gösterilecek içerik mesajı (geçtiğinde de bilgi için tutulur) */
  message: string;
  /** Kontrolün kısa, kullanıcıya dönük tanımı (geçen kontrolde gösterilir): "LED1 akımı 1,84 mA – 2,06 mA" */
  label: string;
  /** Ölçülen/bulunan değer: "ölçülen: 3,85 V" */
  actual?: string;
  /** Devre çözülemediği için değerlendirilemedi */
  skipped?: boolean;
}

export interface ScenarioOutcome {
  name: string;
  passed: boolean;
  /** Motor hatası (GND yok, kısa devre ...) */
  error?: string;
  checks: CheckOutcome[];
}

export interface TaskOutcome {
  passed: boolean;
  scenarios: ScenarioOutcome[];
}

/* ---------- Yardımcılar ---------- */

const KIND_TR: Record<string, string> = {
  vsource: 'gerilim kaynağı', ground: 'GND', resistor: 'direnç', capacitor: 'kondansatör', switch: 'anahtar', button: 'buton',
  diode: 'diyot', schottky: 'Schottky diyot', zener: 'Zener diyot', led: 'LED', nmos: 'MOSFET', load: 'yük', inductor: 'bobin',
  voltmeter: 'voltmetre', ammeter: 'ampermetre',
};
export const kindName = (k: string) => KIND_TR[k] ?? k;

const PARAM_UNIT: Record<string, string> = { R: 'Ω', V: 'V', C: 'F', L: 'H', Vf: 'V', Vz: 'V', Imax: 'A', Pmax: 'W', Pnom: 'W', Vth: 'V', Rdson: 'Ω', Ron: 'Ω', Tamb: '°C', TjMax: '°C' };

const FIELD: Record<'i' | 'v' | 'p' | 'tj' | 'brightness', { name: string; unit: string }> = {
  i: { name: 'akımı', unit: 'A' },
  v: { name: 'gerilimi', unit: 'V' },
  p: { name: 'gücü', unit: 'W' },
  tj: { name: 'çip sıcaklığı', unit: '°C' },
  brightness: { name: 'parlaklığı', unit: '%' },
};

const STATUS_TR = { ok: 'normal', warning: 'sınırda', burnt: 'yandı' } as const;

function fmtVal(v: number, unit: string): string {
  if (unit === '%') return `%${fmtNum(v * 100, 3)}`;
  if (unit === '°C') return `${fmtNum(v, 3)} °C`;
  return fmtSI(v, unit);
}

function rangeText(min: number | undefined, max: number | undefined, unit: string): string {
  if (min !== undefined && max !== undefined) return `${fmtVal(min, unit)} – ${fmtVal(max, unit)}`;
  if (min !== undefined) return `en az ${fmtVal(min, unit)}`;
  if (max !== undefined) return `en fazla ${fmtVal(max, unit)}`;
  return '';
}

const inRange = (x: number, min?: number, max?: number) => Number.isFinite(x) && (min === undefined || x >= min) && (max === undefined || x <= max);

const nameOf = (c: PlacedComponent) => c.label || c.id;

export function selectComponents(circuit: LabCircuit, sel: Selector): PlacedComponent[] {
  return circuit.components.filter(
    (c) => (sel.id === undefined || c.id === sel.id) && (sel.label === undefined || c.label === sel.label) && (sel.kind === undefined || c.kind === sel.kind),
  );
}

function describeSelector(sel: Selector): string {
  if (sel.id) return sel.id;
  if (sel.label) return sel.label;
  if (sel.kind) return kindName(sel.kind);
  return 'parça';
}

/** Derin kopya + senaryo değişiklikleri */
export function applyOverrides(circuit: LabCircuit, overrides: { target: Selector; param: string; value: number }[]): LabCircuit {
  const copy: LabCircuit = JSON.parse(JSON.stringify(circuit));
  for (const o of overrides) {
    for (const c of selectComponents(copy, o.target)) c.params = { ...c.params, [o.param]: o.value };
  }
  return copy;
}

/**
 * Seçicinin eşleştiği parçalara bir yüklem uygular.
 * match 'all' (varsayılan): eşleşen her parça geçmeli; 'any': en az biri. Eşleşme yoksa kalır.
 */
function overSelection(
  circuit: LabCircuit,
  sel: Selector,
  test: (c: PlacedComponent) => { ok: boolean; actual: string },
): { passed: boolean; actual: string } {
  const comps = selectComponents(circuit, sel);
  if (comps.length === 0) return { passed: false, actual: `devrede ${describeSelector(sel)} bulunamadı` };
  const rs = comps.map((c) => ({ c, ...test(c) }));
  const mode = sel.match ?? 'all';
  const passed = mode === 'any' ? rs.some((r) => r.ok) : rs.every((r) => r.ok);
  const shown = passed ? rs : rs.filter((r) => !r.ok);
  const prefix = (r: (typeof rs)[number]) => (comps.length > 1 || !sel.id ? `${nameOf(r.c)}: ` : '');
  return { passed, actual: shown.map((r) => prefix(r) + r.actual).join(' · ') };
}

/* ---------- Kontroller ---------- */

type Ctx = { circuit: LabCircuit; map: NetlistMapping; result: DCResult };
type Solved = Extract<DCResult, { ok: true }>;

const needsSolution = (c: Check) => ['element', 'voltage', 'status', 'no-burnt'].includes(c.type);

function nodeVoltage(solved: Solved, node: string | undefined): number {
  if (node === undefined) return NaN;
  if (node === '0') return 0;
  return solved.nodeVoltages[node] ?? NaN;
}

function pinOf(ctx: Ctx, ep: { target: Selector; pin: number }): { node?: string; name: string } {
  const c = selectComponents(ctx.circuit, ep.target)[0];
  if (!c) return { name: describeSelector(ep.target) };
  return { node: ctx.map.pinNode[`${c.id}:${ep.pin}`], name: nameOf(c) };
}

function elementValue(r: ElementResult, field: keyof typeof FIELD): number {
  if (field === 'tj') return r.extra?.tj ?? NaN;
  if (field === 'brightness') return r.extra?.brightness ?? NaN;
  return r[field];
}

export function evaluateCheck(check: Check, ctx: Ctx): CheckOutcome {
  const solved = ctx.result.ok ? ctx.result : null;
  const base = (label: string, message: string | undefined, fallback: string) => ({ label, message: message ?? fallback });

  if (!solved && needsSolution(check)) {
    const label = check.type === 'no-burnt' ? 'Yanan parça yok' : check.type === 'element' || check.type === 'status' ? `${describeSelector(check.target)} ölçümü` : 'Gerilim ölçümü';
    return { passed: false, skipped: true, label, message: check.message ?? label, actual: 'devre çözülemediği için ölçülemedi' };
  }

  switch (check.type) {
    case 'solves': {
      const b = base('Devre çözülüyor', check.message, 'Devre çözülemiyor.');
      if (ctx.result.ok) return { ...b, passed: true };
      return { ...b, passed: false, actual: ctx.result.error.message };
    }
    case 'count': {
      const n = ctx.circuit.components.filter((c) => c.kind === check.kind).length;
      const passed = inRange(n, check.min, check.max);
      const lim = check.min !== undefined && check.min === check.max ? `${check.min}` : check.min !== undefined && check.max !== undefined ? `${check.min}–${check.max}` : check.min !== undefined ? `en az ${check.min}` : `en fazla ${check.max}`;
      return { passed, message: check.message, label: `${capital(kindName(check.kind))} sayısı: ${lim}`, actual: `devrede ${n} ${kindName(check.kind)} var` };
    }
    case 'no-burnt': {
      const r = solved!;
      const burnt = Object.entries(r.elements).filter(([, e]) => e.status === 'burnt');
      const b = base('Yanan parça yok', check.message, 'Yanan parça var.');
      if (burnt.length === 0) return { ...b, passed: true };
      const names = burnt.map(([id]) => labelById(ctx.circuit, id));
      const why = burnt[0][1].messages[0];
      return { ...b, passed: false, actual: `yanan: ${names.join(', ')}${why ? ` (${why})` : ''}` };
    }
    case 'element': {
      const r = solved!;
      const unit = FIELD[check.field].unit;
      const label = `${capital(describeSelector(check.target))} ${FIELD[check.field].name}${check.abs ? ' (mutlak)' : ''}: ${rangeText(check.min, check.max, unit)}`;
      const o = overSelection(ctx.circuit, check.target, (c) => {
        const er = r.elements[c.id];
        if (!er) return { ok: false, actual: 'sonuç yok' };
        let v = elementValue(er, check.field);
        if (check.abs) v = Math.abs(v);
        return { ok: inRange(v, check.min, check.max), actual: Number.isFinite(v) ? `ölçülen: ${fmtVal(v, unit)}` : 'ölçülemedi' };
      });
      return { passed: o.passed, message: check.message, label, actual: o.actual };
    }
    case 'param': {
      const unit = PARAM_UNIT[check.param] ?? '';
      const label = `${capital(describeSelector(check.target))} ${check.param}: ${rangeText(check.min, check.max, unit)}`;
      const o = overSelection(ctx.circuit, check.target, (c) => {
        const v = c.params[check.param];
        if (v === undefined) return { ok: false, actual: `${check.param} değeri girilmemiş` };
        return { ok: inRange(v, check.min, check.max), actual: `değer: ${fmtVal(v, unit)}` };
      });
      return { passed: o.passed, message: check.message, label, actual: o.actual };
    }
    case 'voltage': {
      const r = solved!;
      const a = pinOf(ctx, check.a);
      const b = check.b ? pinOf(ctx, check.b) : { node: '0', name: 'GND' };
      const label = `${a.name} pin ${check.a.pin} − ${check.b ? `${b.name} pin ${check.b.pin}` : 'GND'}: ${rangeText(check.min, check.max, 'V')}`;
      if (a.node === undefined || b.node === undefined) {
        return { passed: false, message: check.message, label, actual: `${a.node === undefined ? a.name : b.name} devrede bulunamadı` };
      }
      const v = nodeVoltage(r, a.node) - nodeVoltage(r, b.node);
      return { passed: inRange(v, check.min, check.max), message: check.message, label, actual: `ölçülen: ${fmtVal(v, 'V')}` };
    }
    case 'status': {
      const r = solved!;
      const label = `${capital(describeSelector(check.target))} durumu: ${check.allowed.map((s) => STATUS_TR[s]).join(' ya da ')}`;
      const o = overSelection(ctx.circuit, check.target, (c) => {
        const er = r.elements[c.id];
        if (!er) return { ok: false, actual: 'sonuç yok' };
        const extra = er.status !== 'ok' && er.messages[0] ? ` (${er.messages[0]})` : '';
        return { ok: check.allowed.includes(er.status), actual: `durum: ${STATUS_TR[er.status]}${extra}` };
      });
      return { passed: o.passed, message: check.message, label, actual: o.actual };
    }
    case 'pkg': {
      const label = `${capital(describeSelector(check.target))} kılıfı: ${check.oneOf.join(', ')}`;
      const o = overSelection(ctx.circuit, check.target, (c) =>
        c.pkg ? { ok: check.oneOf.includes(c.pkg), actual: `kılıf: ${c.pkg}` } : { ok: false, actual: 'kılıf seçilmemiş' },
      );
      return { passed: o.passed, message: check.message, label, actual: o.actual };
    }
    case 'connected': {
      const a = pinOf(ctx, check.a);
      const b = pinOf(ctx, check.b);
      const expect = check.expect ?? true;
      const label = `${a.name} pin ${check.a.pin} ile ${b.name} pin ${check.b.pin} ${expect ? 'bağlı' : 'ayrı'}`;
      if (a.node === undefined || b.node === undefined) {
        return { passed: false, message: check.message, label, actual: `${a.node === undefined ? a.name : b.name} devrede bulunamadı` };
      }
      const same = a.node === b.node;
      return { passed: same === expect, message: check.message, label, actual: same ? 'aynı düğümde' : 'farklı düğümlerde' };
    }
  }
}

function labelById(circuit: LabCircuit, id: string) {
  const c = circuit.components.find((x) => x.id === id);
  return c ? nameOf(c) : id;
}
function capital(s: string) {
  return s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s;
}

/* ---------- Görev ---------- */

export function validateTask(task: CircuitTask, circuit: LabCircuit): TaskOutcome {
  const scenarios: ScenarioOutcome[] = task.scenarios.map((sc) => {
    const c = applyOverrides(circuit, sc.overrides ?? []);
    let map: NetlistMapping;
    let result: DCResult;
    try {
      map = toNetlist(c);
      result = solveDC(map.netlist);
    } catch (e) {
      return { name: sc.name, passed: false, error: `Devre çözülemedi: ${(e as Error).message}`, checks: [] };
    }
    const ctx: Ctx = { circuit: c, map, result };
    const checks = sc.checks.map((ch) => evaluateCheck(ch, ctx));
    const error = result.ok ? undefined : result.error.message;
    return { name: sc.name, passed: !error && checks.every((x) => x.passed), error, checks };
  });
  return { passed: scenarios.every((s) => s.passed), scenarios };
}

/* ---------- Parça seç ---------- */

export interface PickOutcome {
  passed: boolean;
  rowsCorrect: boolean;
  reasonsCorrect: boolean;
  /** Seçilmesi gerekirken seçilmeyen satırlar */
  missingRows: string[];
  /** Yanlış seçilen satırlar */
  wrongRows: string[];
  /** Doğru olup işaretlenmeyen gerekçeler */
  missingReasons: string[];
  /** Yanlış olup işaretlenen gerekçeler */
  wrongReasons: string[];
}

export function validatePick(task: PickTask, rowIds: string[], reasonIds: string[]): PickOutcome {
  const rows = new Set(rowIds);
  const reasons = new Set(reasonIds);
  const missingRows = task.correctRowIds.filter((id) => !rows.has(id));
  const wrongRows = rowIds.filter((id) => !task.correctRowIds.includes(id));
  const correctReasons = task.reasons.filter((r) => r.correct).map((r) => r.id);
  const missingReasons = correctReasons.filter((id) => !reasons.has(id));
  const wrongReasons = reasonIds.filter((id) => !correctReasons.includes(id));
  const rowsCorrect = missingRows.length === 0 && wrongRows.length === 0;
  const reasonsCorrect = missingReasons.length === 0 && wrongReasons.length === 0;
  return { passed: rowsCorrect && reasonsCorrect, rowsCorrect, reasonsCorrect, missingRows, wrongRows, missingReasons, wrongReasons };
}
