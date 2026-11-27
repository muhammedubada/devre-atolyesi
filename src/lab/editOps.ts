/**
 * Editör işlemleri (saf işlevler): parça ekleme/taşıma/döndürme/aynalama/silme, tel ekleme ve sadeleştirme,
 * otomatik etiket, JSON içe aktarma doğrulaması, sınır kutusu.
 */
import type { ElementKind } from '@/engine/types';
import type { LabCircuit, PlacedComponent, GridPoint, Rotation, Wire } from './types';
import { pinPositions, transform, PIN_OFFSETS } from './geometry';
import { PARTS, U } from './parts/catalog';

const same = (a: GridPoint, b: GridPoint) => a.x === b.x && a.y === b.y;
const key = (p: GridPoint) => `${p.x},${p.y}`;

/** Aynı önekli etiketlerin en büyük numarasının bir fazlası: R1, R2 … (D önekini diyot/Schottky/Zener paylaşır) */
export function nextLabel(circuit: LabCircuit, kind: ElementKind): string | undefined {
  const prefix = PARTS[kind].prefix;
  if (!prefix) return undefined;
  const re = new RegExp(`^${prefix}(\\d+)$`);
  let max = 0;
  for (const c of circuit.components) {
    const m = re.exec(c.label ?? '') ?? re.exec(c.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}${max + 1}`;
}

export function uniqueId(existing: Iterable<string>, base: string): string {
  const set = new Set(existing);
  if (!set.has(base)) return base;
  let n = 2;
  while (set.has(`${base}_${n}`)) n++;
  return `${base}_${n}`;
}

export function addComponent(circuit: LabCircuit, kind: ElementKind, x: number, y: number): { circuit: LabCircuit; id: string } {
  const label = nextLabel(circuit, kind);
  const id = uniqueId(circuit.components.map((c) => c.id), label ?? (kind === 'ground' ? 'GND' : kind));
  const info = PARTS[kind];
  const rot: Rotation = 0;
  // Referans noktası pin 0; parçayı verilen noktaya merkezle
  const cx = Math.round(x - info.center.x), cy = Math.round(y - info.center.y);
  const c: PlacedComponent = { id, kind, x: cx, y: cy, rot, params: { ...info.defaults } };
  if (label) c.label = label;
  if (info.pkg) c.pkg = info.pkg;
  return { circuit: { ...circuit, components: [...circuit.components, c] }, id };
}

/** Parçanın döndürme merkezi (mutlak ızgara) */
export function centerOf(c: Pick<PlacedComponent, 'kind' | 'x' | 'y' | 'rot' | 'flip'>): GridPoint {
  const t = transform(PARTS[c.kind].center, c.rot, c.flip);
  return { x: c.x + t.x, y: c.y + t.y };
}

/** Bir doğru parçasının yatay/dikey olup olmadığı */
const axisAligned = (a: GridPoint, b: GridPoint) => a.x === b.x || a.y === b.y;

/** Aynı doğru üzerindeki ara noktaları ve tekrarları atar; keep(p) doğruysa nokta korunur (T bağlantısı) */
export function simplifyPoints(points: GridPoint[], keep: (p: GridPoint) => boolean = () => false): GridPoint[] {
  const dedup: GridPoint[] = [];
  for (const p of points) if (!dedup.length || !same(dedup[dedup.length - 1], p)) dedup.push({ x: p.x, y: p.y });
  if (dedup.length < 3) return dedup;
  const out: GridPoint[] = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out[out.length - 1], b = dedup[i], c = dedup[i + 1];
    const collinear = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) === 0;
    const between = collinear && (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) >= 0;
    if (between && !keep(b)) continue;
    out.push(b);
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

/** Bir noktanın başka tel/pin bağlantısı için gerekli olup olmadığı */
function anchorChecker(circuit: LabCircuit, exceptWire?: string) {
  const pins = new Set<string>();
  for (const c of circuit.components) pinPositions(c).forEach((p) => pins.add(key(p)));
  return (p: GridPoint) => {
    if (pins.has(key(p))) return true;
    for (const w of circuit.wires) {
      if (w.id === exceptWire) continue;
      for (let i = 0; i < w.points.length; i++) {
        if (same(w.points[i], p)) return true;
        if (i < w.points.length - 1 && onSeg(p, w.points[i], w.points[i + 1])) return true;
      }
    }
    return false;
  };
}

export function onSeg(p: GridPoint, a: GridPoint, b: GridPoint): boolean {
  if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) !== 0) return false;
  return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x) && p.y >= Math.min(a.y, b.y) && p.y <= Math.max(a.y, b.y);
}

/**
 * Parçanın pinleri oldP → newP taşındığında, o pinlere oturan tel noktalarını da taşır.
 * Komşu parça eğik kalırsa dik açılı bir köşe eklenir (özgün parçanın yönü korunur).
 */
export function reattachWires(wires: Wire[], oldP: GridPoint[], newP: GridPoint[]): Wire[] {
  const map = new Map<string, GridPoint>();
  oldP.forEach((p, i) => map.set(key(p), newP[i]));
  return wires.map((w) => {
    const moved = w.points.map((p) => map.get(key(p)));
    if (!moved.some(Boolean)) return w;
    const np = w.points.map((p, i) => moved[i] ?? p);
    const out: GridPoint[] = [np[0]];
    for (let i = 1; i < np.length; i++) {
      const a = np[i - 1], b = np[i];
      const oa = w.points[i - 1], ob = w.points[i];
      if (!axisAligned(a, b)) {
        const wasHorizontal = oa.y === ob.y;
        // Taşınmayan uçtaki doğrultuyu koru
        if (moved[i] && !moved[i - 1]) out.push(wasHorizontal ? { x: b.x, y: a.y } : { x: a.x, y: b.y });
        else if (moved[i - 1] && !moved[i]) out.push(wasHorizontal ? { x: a.x, y: b.y } : { x: b.x, y: a.y });
        else out.push({ x: b.x, y: a.y });
      }
      out.push(b);
    }
    return { ...w, points: simplifyPoints(out) };
  }).filter((w) => w.points.length >= 2);
}

function updateComponent(circuit: LabCircuit, id: string, f: (c: PlacedComponent) => PlacedComponent, moveWires = true): LabCircuit {
  const c = circuit.components.find((x) => x.id === id);
  if (!c) return circuit;
  const n = f(c);
  const wires = moveWires ? reattachWires(circuit.wires, pinPositions(c), pinPositions(n)) : circuit.wires;
  return { ...circuit, components: circuit.components.map((x) => (x.id === id ? n : x)), wires };
}

export function moveComponent(circuit: LabCircuit, id: string, dx: number, dy: number): LabCircuit {
  if (!dx && !dy) return circuit;
  return updateComponent(circuit, id, (c) => (c.locked ? c : { ...c, x: c.x + dx, y: c.y + dy }));
}

export function rotateComponent(circuit: LabCircuit, id: string, dir: 1 | -1 = 1): LabCircuit {
  return updateComponent(circuit, id, (c) => {
    if (c.locked) return c;
    const ctr = centerOf(c);
    const rot = ((((c.rot + dir * 90) % 360) + 360) % 360) as Rotation;
    const t = transform(PARTS[c.kind].center, rot, c.flip);
    return { ...c, rot, x: ctr.x - t.x, y: ctr.y - t.y };
  });
}

export function flipComponent(circuit: LabCircuit, id: string): LabCircuit {
  return updateComponent(circuit, id, (c) => {
    if (c.locked) return c;
    const ctr = centerOf(c);
    const flip = !c.flip;
    const t = transform(PARTS[c.kind].center, c.rot, flip);
    const n: PlacedComponent = { ...c, x: ctr.x - t.x, y: ctr.y - t.y };
    if (flip) n.flip = true; else delete n.flip;
    return n;
  });
}

export function deleteComponent(circuit: LabCircuit, id: string): LabCircuit {
  const c = circuit.components.find((x) => x.id === id);
  if (!c || c.locked) return circuit;
  return { ...circuit, components: circuit.components.filter((x) => x.id !== id) };
}

export function deleteWire(circuit: LabCircuit, id: string): LabCircuit {
  return { ...circuit, wires: circuit.wires.filter((w) => w.id !== id) };
}

export function setParams(circuit: LabCircuit, id: string, patch: Partial<Pick<PlacedComponent, 'label' | 'pkg'>> & { params?: Record<string, number | undefined> }): LabCircuit {
  return {
    ...circuit,
    components: circuit.components.map((c) => {
      if (c.id !== id) return c;
      const n: PlacedComponent = { ...c };
      if (patch.params) {
        const p = { ...c.params };
        for (const [k, v] of Object.entries(patch.params)) { if (v === undefined) delete p[k]; else p[k] = v; }
        n.params = p;
      }
      if ('label' in patch) { if (patch.label) n.label = patch.label; else delete n.label; }
      if ('pkg' in patch) { if (patch.pkg) n.pkg = patch.pkg; else delete n.pkg; }
      return n;
    }),
  };
}

/** Dik açılı rota: a → b, gerekiyorsa tek köşeyle */
export function routeL(a: GridPoint, b: GridPoint, horizontalFirst: boolean): GridPoint[] {
  if (a.x === b.x || a.y === b.y) return [a, b];
  return horizontalFirst ? [a, { x: b.x, y: a.y }, b] : [a, { x: a.x, y: b.y }, b];
}

export function addWire(circuit: LabCircuit, points: GridPoint[]): { circuit: LabCircuit; id: string | null } {
  const pts = simplifyPoints(points, anchorChecker(circuit));
  if (pts.length < 2) return { circuit, id: null };
  const id = uniqueId(circuit.wires.map((w) => w.id), `w${circuit.wires.length + 1}`);
  return { circuit: { ...circuit, wires: [...circuit.wires, { id, points: pts }] }, id };
}

/** Parçanın çizim kutusu (mutlak, px) */
export function componentBox(c: PlacedComponent): { x0: number; y0: number; x1: number; y1: number } {
  const b = PARTS[c.kind].box;
  const corners = [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x0, y: b.y1 }, { x: b.x1, y: b.y1 }].map((p) => transform(p, c.rot, c.flip));
  const xs = corners.map((p) => p.x + c.x * U), ys = corners.map((p) => p.y + c.y * U);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Bütün çizimin sınırları (px); metinler için kaba pay dahil */
export function circuitBounds(circuit: LabCircuit): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const addPt = (x: number, y: number) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const c of circuit.components) {
    const b = componentBox(c);
    addPt(b.x0, b.y0); addPt(b.x1, b.y1);
    const vertical = b.y1 - b.y0 > b.x1 - b.x0;
    if (c.kind !== 'ground') {
      if (vertical) addPt(b.x1 + 84, (b.y0 + b.y1) / 2);
      else { addPt((b.x0 + b.x1) / 2, b.y0 - 40); addPt((b.x0 + b.x1) / 2, b.y1 + 24); }
    }
  }
  for (const w of circuit.wires) for (const p of w.points) addPt(p.x * U, p.y * U);
  for (const a of circuit.annotations ?? []) {
    const half = (a.text.length * 7 + (a.probe ? 50 : 0)) / 2;
    addPt(a.x * U - half, a.y * U - 12); addPt(a.x * U + half, a.y * U + 6);
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, y0, x1, y1 };
}

/** Nokta–doğru parçası uzaklığı (px) */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const KINDS = new Set(Object.keys(PIN_OFFSETS));
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** JSON metnini doğrulayıp LabCircuit'e çevirir */
export function parseCircuitJSON(text: string): { ok: true; circuit: LabCircuit } | { ok: false; error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'Dosya JSON olarak okunamadı.' }; }
  const o = raw as Record<string, unknown>;
  if (!o || typeof o !== 'object') return { ok: false, error: 'Dosya bir devre içermiyor.' };
  // Kayıtlı devre sarmalayıcısı da kabul edilir: { name, circuit }
  const c = (o.circuit && typeof o.circuit === 'object' ? o.circuit : o) as Record<string, unknown>;
  if (c.version !== 1) return { ok: false, error: 'Desteklenmeyen sürüm: yalnızca "version": 1 devreleri yüklenebilir.' };
  if (!Array.isArray(c.components) || !Array.isArray(c.wires)) return { ok: false, error: 'Devrede "components" ve "wires" listeleri olmalı.' };
  const ids = new Set<string>();
  const components: PlacedComponent[] = [];
  for (const x of c.components as Record<string, unknown>[]) {
    if (!x || typeof x.id !== 'string' || typeof x.kind !== 'string' || !KINDS.has(x.kind) || !isNum(x.x) || !isNum(x.y)) {
      return { ok: false, error: `Geçersiz parça: ${JSON.stringify(x).slice(0, 80)}` };
    }
    if (ids.has(x.id)) return { ok: false, error: `Aynı kimlikte iki parça var: ${x.id}` };
    ids.add(x.id);
    const rot = [0, 90, 180, 270].includes(x.rot as number) ? (x.rot as Rotation) : 0;
    const params: Record<string, number> = {};
    if (x.params && typeof x.params === 'object') for (const [k, v] of Object.entries(x.params as object)) if (isNum(v)) params[k] = v;
    const pc: PlacedComponent = { id: x.id, kind: x.kind as ElementKind, x: Math.round(x.x), y: Math.round(x.y), rot, params };
    if (x.flip === true) pc.flip = true;
    if (typeof x.label === 'string') pc.label = x.label;
    if (typeof x.pkg === 'string') pc.pkg = x.pkg;
    if (x.locked === true) pc.locked = true;
    components.push(pc);
  }
  const wires: Wire[] = [];
  const wids = new Set<string>();
  for (const w of c.wires as Record<string, unknown>[]) {
    if (!w || typeof w.id !== 'string' || !Array.isArray(w.points)) return { ok: false, error: 'Geçersiz tel kaydı.' };
    const pts = (w.points as Record<string, unknown>[]).filter((p) => p && isNum(p.x) && isNum(p.y)).map((p) => ({ x: p.x as number, y: p.y as number }));
    if (pts.length < 2) continue;
    wires.push({ id: uniqueId(wids, w.id), points: pts });
    wids.add(wires[wires.length - 1].id);
  }
  const out: LabCircuit = { version: 1, components, wires };
  if (Array.isArray(c.annotations)) {
    out.annotations = (c.annotations as Record<string, unknown>[])
      .filter((a) => a && typeof a.id === 'string' && typeof a.text === 'string' && isNum(a.x) && isNum(a.y))
      .map((a) => {
        const r: NonNullable<LabCircuit['annotations']>[number] = { id: a.id as string, x: a.x as number, y: a.y as number, text: a.text as string };
        const pr = a.probe as Record<string, unknown> | undefined;
        if (pr && typeof pr.component === 'string' && isNum(pr.pin)) r.probe = { component: pr.component, pin: pr.pin };
        return r;
      });
  }
  return { ok: true, circuit: out };
}
