/**
 * Devre editörü (sözleşme: ./types.ts CircuitEditorProps).
 * Pointer olaylarıyla fare, kalem ve dokunmatik ekranda çalışır. Belge denetimlidir (value/onChange);
 * geri al/yinele geçmişi editörün içinde tutulur.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { ElementKind } from '@/engine/types';
import type { CircuitEditorProps, GridPoint, LabCircuit } from './types';
import { pinPositions } from './geometry';
import { ALL_KINDS, PARTS, U, centerLetter } from './parts/catalog';
import { PartSymbol, partTransform } from './parts/Symbol';
import { Schematic, useDotAnimation } from './Schematic';
import { useCircuitSim, useReducedMotion } from './hooks';
import { Inspector } from './Inspector';
import { SimNotes } from './SimNotes';
import { emptyHistory, historyReducer, type History } from './history';
import {
  addComponent, addWire, circuitBounds, componentBox, deleteComponent, deleteWire, distToSegment, flipComponent,
  moveComponent, onSeg, parseCircuitJSON, rotateComponent, routeL, setParams,
} from './editOps';
import s from './editor.module.css';
import sc from './schematic.module.css';

type Sel = { type: 'part'; id: string } | { type: 'wire'; id: string } | null;
type Hit =
  | { type: 'pin'; at: GridPoint; id: string }
  | { type: 'part'; id: string }
  | { type: 'wire'; id: string; at: GridPoint }
  | { type: 'none' };

interface View { x0: number; y0: number; scale: number }
interface Draft { points: GridPoint[]; cursor: GridPoint; hf: boolean }
interface Drag { id: string; sx: number; sy: number; dx: number; dy: number }

const MIN_SCALE = 0.3, MAX_SCALE = 4;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sameP = (a: GridPoint, b: GridPoint) => a.x === b.x && a.y === b.y;

const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const I = {
  select: 'M5 3l14 8-6 1.5L10 19z',
  wire: 'M4 18h6V6h10M4 18a1.5 1.5 0 1 0 0 .01M20 6a1.5 1.5 0 1 0 0 .01',
  rotate: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5',
  flip: 'M12 3v18M8 7L3 12l5 5zM16 7l5 5-5 5z',
  del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  zin: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6M11 8v6',
  zout: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6',
  fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  down: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  up: 'M12 16V5M7 10l5-5 5 5M5 20h14',
};

function PaletteIcon({ kind }: { kind: ElementKind }) {
  const b = PARTS[kind].box;
  const pad = 6;
  return (
    <svg viewBox={`${b.x0 - pad} ${b.y0 - pad} ${b.x1 - b.x0 + 2 * pad} ${b.y1 - b.y0 + 2 * pad}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
      <g className={sc.sym}><PartSymbol kind={kind} params={PARTS[kind].defaults} /></g>
      {centerLetter(kind) && <text x={40} y={5} textAnchor="middle" className={sc.meterLetter}>{centerLetter(kind)}</text>}
    </svg>
  );
}

export function CircuitEditor({ value, onChange, palette, readOnly = false, live = false, height = 560 }: CircuitEditorProps) {
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const gid = `eg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // ---- Belge ve geçmiş
  const [hist, setHist] = useState<History>(emptyHistory);
  const valueRef = useRef(value);
  valueRef.current = value;
  const lastEmitted = useRef<LabCircuit | null>(null);
  const prevSeen = useRef(value);
  useEffect(() => {
    if (value !== prevSeen.current) {
      // Dışarıdan gelen değişiklik (ör. kayıtlı devre açıldı): geri alınabilsin
      if (value !== lastEmitted.current) { const prev = prevSeen.current; setHist((h) => historyReducer(h, { type: 'commit', prev }).history); }
      prevSeen.current = value;
    }
  }, [value]);
  const commit = useCallback((next: LabCircuit) => {
    if (readOnly || next === valueRef.current) return;
    const prev = valueRef.current;
    setHist((h) => historyReducer(h, { type: 'commit', prev }).history);
    lastEmitted.current = next;
    onChange(next);
  }, [onChange, readOnly]);
  const undo = useCallback(() => {
    if (readOnly) return;
    const st = historyReducer(hist, { type: 'undo', current: valueRef.current });
    if (st.circuit) { setHist(st.history); lastEmitted.current = st.circuit; onChange(st.circuit); }
  }, [hist, onChange, readOnly]);
  const redo = useCallback(() => {
    if (readOnly) return;
    const st = historyReducer(hist, { type: 'redo', current: valueRef.current });
    if (st.circuit) { setHist(st.history); lastEmitted.current = st.circuit; onChange(st.circuit); }
  }, [hist, onChange, readOnly]);

  // ---- Etkileşim durumu
  const [sel, setSel] = useState<Sel>(null);
  const [tool, setTool] = useState<'select' | 'wire'>('select');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hotPin, setHotPin] = useState<GridPoint | null>(null);
  const [panning, setPanning] = useState(false);
  const [view, setView] = useState<View>({ x0: -60, y0: -60, scale: 1 });
  const [size, setSize] = useState({ w: 600, h: 400 });
  const [ghost, setGhost] = useState<{ kind: ElementKind; cx: number; cy: number; moved: boolean } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const viewRef = useRef(view); viewRef.current = view;
  const draftRef = useRef(draft); draftRef.current = draft;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ kind: 'pan'; sx: number; sy: number; vx: number; vy: number } | { kind: 'pinch'; d0: number; s0: number; wx: number; wy: number } | null>(null);
  const downAt = useRef<{ x: number; y: number } | null>(null);

  const shown = useMemo(() => (drag && (drag.dx || drag.dy) ? moveComponent(value, drag.id, drag.dx, drag.dy) : value), [value, drag]);
  const { mapping, graph, frame, currents } = useCircuitSim(shown, { enabled: live });
  useDotAnimation(svgRef, live && !reduced && !!frame?.ok);

  const selPart = sel?.type === 'part' ? value.components.find((c) => c.id === sel.id) ?? null : null;
  const selWire = sel?.type === 'wire' && value.wires.some((w) => w.id === sel.id) ? sel.id : null;
  const kinds = palette?.length ? palette : ALL_KINDS;

  // ---- Görünüm: boyut ve sığdırma
  useEffect(() => {
    const el = svgRef.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 1, h: el.clientHeight || 1 }));
    ro.observe(el);
    setSize({ w: el.clientWidth || 1, h: el.clientHeight || 1 });
    return () => ro.disconnect();
  }, []);
  const fitView = useCallback(() => {
    const b = circuitBounds(valueRef.current);
    const el = svgRef.current?.parentElement;
    const w = el?.clientWidth || size.w, h = el?.clientHeight || size.h;
    if (!b) { setView({ x0: -w / 2, y0: -h / 2, scale: 1 }); return; }
    const pad = 40;
    const scale = clamp(Math.min(w / (b.x1 - b.x0 + 2 * pad), h / (b.y1 - b.y0 + 2 * pad)), MIN_SCALE, 1.6);
    setView({ scale, x0: (b.x0 + b.x1) / 2 - w / 2 / scale, y0: (b.y0 + b.y1) / 2 - h / 2 / scale });
  }, [size.w, size.h]);
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current && size.w > 10 && size.h > 10) { fitted.current = true; fitView(); }
  }, [size, fitView]);

  const zoomAt = useCallback((factor: number, sx: number, sy: number) => {
    setView((v) => {
      const scale = clamp(v.scale * factor, MIN_SCALE, MAX_SCALE);
      const wx = v.x0 + sx / v.scale, wy = v.y0 + sy / v.scale;
      return { scale, x0: wx - sx / scale, y0: wy - sy / scale };
    });
  }, []);

  // Tekerlek: yakınlaştır (pasif olmayan dinleyici gerekir)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
      else setView((v) => ({ ...v, x0: v.x0 + e.deltaX / v.scale }));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  // ---- Koordinatlar ve isabet
  const toWorld = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    return { x: v.x0 + (clientX - r.left) / v.scale, y: v.y0 + (clientY - r.top) / v.scale };
  };
  const snap = (w: { x: number; y: number }): GridPoint => ({ x: Math.round(w.x / U), y: Math.round(w.y / U) });

  const hitTest = (wx: number, wy: number, touch: boolean): Hit => {
    const tol = (touch ? 16 : 10) / viewRef.current.scale;
    const c = valueRef.current;
    let best: { d: number; at: GridPoint; id: string } | null = null;
    for (const comp of c.components) {
      for (const p of pinPositions(comp)) {
        const d = Math.hypot(p.x * U - wx, p.y * U - wy);
        if (d < tol && (!best || d < best.d)) best = { d, at: p, id: comp.id };
      }
    }
    if (best) return { type: 'pin', at: best.at, id: best.id };
    for (let k = c.components.length - 1; k >= 0; k--) {
      const b = componentBox(c.components[k]);
      if (wx >= b.x0 - 3 && wx <= b.x1 + 3 && wy >= b.y0 - 3 && wy <= b.y1 + 3) return { type: 'part', id: c.components[k].id };
    }
    const wtol = (touch ? 12 : 7) / viewRef.current.scale;
    for (let k = c.wires.length - 1; k >= 0; k--) {
      const w = c.wires[k];
      for (let i = 0; i < w.points.length - 1; i++) {
        const a = w.points[i], b = w.points[i + 1];
        if (distToSegment(wx, wy, a.x * U, a.y * U, b.x * U, b.y * U) < wtol) {
          let at: GridPoint;
          if (a.y === b.y) at = { x: clamp(Math.round(wx / U), Math.min(a.x, b.x), Math.max(a.x, b.x)), y: a.y };
          else if (a.x === b.x) at = { x: a.x, y: clamp(Math.round(wy / U), Math.min(a.y, b.y), Math.max(a.y, b.y)) };
          else at = Math.hypot(a.x * U - wx, a.y * U - wy) < Math.hypot(b.x * U - wx, b.y * U - wy) ? a : b;
          return { type: 'wire', id: w.id, at };
        }
      }
    }
    return { type: 'none' };
  };

  /** Tel ucunun bağlanabileceği hedef mi (pin ya da tel) */
  const isTarget = (p: GridPoint) => {
    const c = valueRef.current;
    if (c.components.some((comp) => pinPositions(comp).some((q) => sameP(q, p)))) return true;
    return c.wires.some((w) => w.points.some((q, i) => sameP(q, p) || (i < w.points.length - 1 && onSeg(p, q, w.points[i + 1]))));
  };

  // ---- Tel çizimi
  const finishDraft = (pts: GridPoint[]) => {
    setDraft(null);
    if (pts.length < 2) return;
    const r = addWire(valueRef.current, pts);
    if (r.id) { commit(r.circuit); setSel({ type: 'wire', id: r.id }); }
  };
  const draftClick = (p: GridPoint, target: boolean) => {
    const d = draftRef.current;
    if (!d) return;
    const last = d.points[d.points.length - 1];
    if (sameP(p, last)) return;
    const pts = [...d.points, ...routeL(last, p, d.hf).slice(1)];
    if (target) finishDraft(pts);
    else setDraft({ ...d, points: pts, cursor: p });
  };
  const cursorPoint = (wx: number, wy: number, touch: boolean): { p: GridPoint; target: boolean } => {
    const h = hitTest(wx, wy, touch);
    if (h.type === 'pin') return { p: h.at, target: true };
    if (h.type === 'wire') return { p: h.at, target: true };
    const p = snap({ x: wx, y: wy });
    return { p, target: isTarget(p) };
  };

  // ---- Pointer olayları
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    svgRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const touch = e.pointerType !== 'mouse';
    if (pointers.current.size === 2) {
      // İki parmak: yakınlaştır/kaydır; süren sürüklemeyi iptal et
      setDrag(null);
      const [a, b] = [...pointers.current.values()];
      const r = svgRef.current!.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      const v = viewRef.current;
      gesture.current = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: v.scale, wx: v.x0 + mx / v.scale, wy: v.y0 + my / v.scale };
      return;
    }
    if (pointers.current.size > 2) return;
    downAt.current = { x: e.clientX, y: e.clientY };
    const w = toWorld(e.clientX, e.clientY);
    if (draftRef.current) return; // tıklama pointerup'ta işlenir
    const h = hitTest(w.x, w.y, touch);
    if (!readOnly && (h.type === 'pin' || (tool === 'wire' && h.type === 'wire'))) {
      const start = h.type === 'pin' || h.type === 'wire' ? h.at : snap(w);
      setDraft({ points: [start], cursor: start, hf: true });
      setSel(null);
      return;
    }
    if (!readOnly && tool === 'wire' && h.type === 'none') {
      const start = snap(w);
      setDraft({ points: [start], cursor: start, hf: true });
      return;
    }
    if (h.type === 'part') {
      setSel({ type: 'part', id: h.id });
      const c = valueRef.current.components.find((x) => x.id === h.id);
      if (!readOnly && c && !c.locked) setDrag({ id: h.id, sx: w.x, sy: w.y, dx: 0, dy: 0 });
      return;
    }
    if (h.type === 'wire') { setSel({ type: 'wire', id: h.id }); return; }
    setSel(null);
    const v = viewRef.current;
    gesture.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: v.x0, vy: v.y0 };
    setPanning(true);
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (g?.kind === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const r = svgRef.current!.getBoundingClientRect();
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      const scale = clamp(g.s0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0), MIN_SCALE, MAX_SCALE);
      setView({ scale, x0: g.wx - mx / scale, y0: g.wy - my / scale });
      return;
    }
    if (g?.kind === 'pan') {
      const v = viewRef.current;
      setView({ ...v, x0: g.vx - (e.clientX - g.sx) / v.scale, y0: g.vy - (e.clientY - g.sy) / v.scale });
      return;
    }
    const w = toWorld(e.clientX, e.clientY);
    const touch = e.pointerType !== 'mouse';
    if (drag) {
      const dx = Math.round((w.x - drag.sx) / U), dy = Math.round((w.y - drag.sy) / U);
      if (dx !== drag.dx || dy !== drag.dy) setDrag({ ...drag, dx, dy });
      return;
    }
    const d = draftRef.current;
    if (d) {
      const { p } = cursorPoint(w.x, w.y, touch);
      const last = d.points[d.points.length - 1];
      const hf = Math.abs(p.x - last.x) >= Math.abs(p.y - last.y);
      if (!sameP(p, d.cursor) || hf !== d.hf) setDraft({ ...d, cursor: p, hf });
      setHotPin(isTarget(p) ? p : null);
      return;
    }
    if (!touch && !readOnly) {
      const h = hitTest(w.x, w.y, false);
      const hp = h.type === 'pin' ? h.at : null;
      if ((hp && (!hotPin || !sameP(hp, hotPin))) || (!hp && hotPin)) setHotPin(hp);
    }
  };

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const wasPinch = gesture.current?.kind === 'pinch';
    pointers.current.delete(e.pointerId);
    if (wasPinch) { if (pointers.current.size < 2) gesture.current = null; return; }
    if (gesture.current?.kind === 'pan') { gesture.current = null; setPanning(false); return; }
    if (drag) {
      if (drag.dx || drag.dy) commit(moveComponent(valueRef.current, drag.id, drag.dx, drag.dy));
      setDrag(null);
      return;
    }
    const d = draftRef.current;
    if (d && e.type === 'pointerup') {
      const w = toWorld(e.clientX, e.clientY);
      const { p, target } = cursorPoint(w.x, w.y, e.pointerType !== 'mouse');
      const last = d.points[d.points.length - 1];
      const hf = Math.abs(p.x - last.x) >= Math.abs(p.y - last.y);
      draftRef.current = { ...d, hf };
      draftClick(p, target);
    }
  };
  const onPointerCancel = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    gesture.current = null;
    setPanning(false);
    setDrag(null);
  };
  const onDoubleClick = () => {
    const d = draftRef.current;
    if (d && d.points.length >= 2) finishDraft(d.points);
  };

  // ---- Komutlar
  const canEditSel = !readOnly && !!selPart && !selPart.locked;
  const rotate = (dir: 1 | -1 = 1) => { if (canEditSel) commit(rotateComponent(valueRef.current, selPart!.id, dir)); };
  const flip = () => { if (canEditSel) commit(flipComponent(valueRef.current, selPart!.id)); };
  const del = () => {
    if (readOnly) return;
    if (selPart && !selPart.locked) { commit(deleteComponent(valueRef.current, selPart.id)); setSel(null); }
    else if (selWire) { commit(deleteWire(valueRef.current, selWire)); setSel(null); }
  };
  const cancel = () => { if (draftRef.current) setDraft(null); else if (tool === 'wire') setTool('select'); else setSel(null); };

  const viewCenter = (): GridPoint => {
    const v = viewRef.current;
    return snap({ x: v.x0 + size.w / 2 / v.scale, y: v.y0 + size.h / 2 / v.scale });
  };
  const place = (kind: ElementKind, at: GridPoint) => {
    if (readOnly) return;
    let p = at;
    const occupied = (q: GridPoint) => valueRef.current.components.some((c) => {
      const b = componentBox(c);
      return q.x * U >= b.x0 - 10 && q.x * U <= b.x1 + 10 && q.y * U >= b.y0 - 10 && q.y * U <= b.y1 + 10;
    });
    for (let k = 0; k < 12 && occupied(p); k++) p = { x: at.x, y: at.y + 3 * (k + 1) };
    const r = addComponent(valueRef.current, kind, p.x, p.y);
    commit(r.circuit);
    setSel({ type: 'part', id: r.id });
    setTool('select');
    // Kısayollar (R, M, Delete) hemen çalışsın
    svgRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('input, select, textarea')) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && (k === 'y' || k === 'Y')) { e.preventDefault(); redo(); return; }
    if (mod) return;
    if (k === 'Escape') { cancel(); return; }
    if (t.tagName === 'BUTTON' && (k === 'Enter' || k === ' ')) return;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); del(); return; }
    if (k === 'r' || k === 'R') { e.preventDefault(); rotate(e.shiftKey ? -1 : 1); return; }
    if (k === 'm' || k === 'M') { e.preventDefault(); flip(); return; }
    if ((k === 'w' || k === 'W') && !readOnly) { setTool((x) => (x === 'wire' ? 'select' : 'wire')); setDraft(null); return; }
    if (k === 'Enter' && draftRef.current) { e.preventDefault(); onDoubleClick(); return; }
    if (k === '+' || k === '=') { zoomAt(1.2, size.w / 2, size.h / 2); return; }
    if (k === '-') { zoomAt(1 / 1.2, size.w / 2, size.h / 2); return; }
    if (k === ' ' && selPart && selPart.kind === 'potentiometer' && !readOnly) {
      // Boşluk: sürgüyü %10 ilerlet (sonda başa döner); Shift+Boşluk geri
      e.preventDefault();
      const cur = Math.round((selPart.params.pos ?? 0.5) * 10) / 10;
      const next = e.shiftKey ? (cur <= 0 ? 1 : cur - 0.1) : (cur >= 1 ? 0 : cur + 0.1);
      commit(setParams(valueRef.current, selPart.id, { params: { pos: Math.round(next * 10) / 10 } }));
      return;
    }
    if (k === ' ' && selPart && (selPart.kind === 'switch' || selPart.kind === 'button') && !readOnly) {
      e.preventDefault();
      const p = selPart.kind === 'switch' ? 'closed' : 'pressed';
      commit(setParams(valueRef.current, selPart.id, { params: { [p]: selPart.params[p] ? 0 : 1 } }));
      return;
    }
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k] && canEditSel) { e.preventDefault(); commit(moveComponent(valueRef.current, selPart!.id, arrows[k][0], arrows[k][1])); }
  };

  // ---- Paletten sürükle-bırak
  const onPalettePointerDown = (kind: ElementKind) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (readOnly || (e.button !== 0 && e.pointerType === 'mouse')) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    setGhost({ kind, cx: sx, cy: sy, moved: false });
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) moved = true;
      setGhost({ kind, cx: ev.clientX, cy: ev.clientY, moved });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setGhost(null);
      if (ev.type === 'pointercancel') return;
      if (!moved) { place(kind, viewCenter()); return; }
      const r = svgRef.current?.getBoundingClientRect();
      if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        place(kind, snap(toWorld(ev.clientX, ev.clientY)));
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const onPaletteKey = (kind: ElementKind) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(kind, viewCenter()); }
  };
  let ghostWorld: GridPoint | null = null;
  if (ghost?.moved && svgRef.current) {
    const r = svgRef.current.getBoundingClientRect();
    if (ghost.cx >= r.left && ghost.cx <= r.right && ghost.cy >= r.top && ghost.cy <= r.bottom) ghostWorld = snap(toWorld(ghost.cx, ghost.cy));
  }

  // ---- JSON
  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(valueRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'devre.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importJSON = async (file: File) => {
    const text = await file.text();
    const r = parseCircuitJSON(text);
    if (!r.ok) { setImportError(r.error); return; }
    setImportError(null);
    commit(r.circuit);
    setSel(null);
    fitted.current = false;
    setSize((x) => ({ ...x }));
  };

  // ---- Çizim
  const vb = `${view.x0} ${view.y0} ${size.w / view.scale} ${size.h / view.scale}`;
  const draftPts = draft ? [...draft.points, ...routeL(draft.points[draft.points.length - 1], draft.cursor, draft.hf).slice(1)] : null;
  const selectedIdForSchematic = drag ? drag.id : selPart?.id ?? null;

  const partActions = selPart && !readOnly ? (
    <div className={s.actions} aria-label="Parça işlemleri">
      <button type="button" className={s.toggle} onClick={() => rotate(1)} disabled={!canEditSel}>Döndür</button>
      <button type="button" className={s.toggle} onClick={flip} disabled={!canEditSel}>Aynala</button>
      <button type="button" className={s.toggle} onClick={del} disabled={!canEditSel}>Sil</button>
    </div>
  ) : null;

  return (
    <div className={s.wrap} ref={wrapRef}>
      <div className={`${s.editor} ${readOnly ? s.ro : ''}`} style={{ height }} onKeyDown={onKeyDown}>
        <div className={s.tools} role="toolbar" aria-label="Editör araçları">
          {!readOnly && (
            <>
              <button type="button" className={`${s.tb} ${s.tbKeep} ${tool === 'select' ? s.tbOn : ''}`} aria-pressed={tool === 'select'} title="Seç ve taşı" onClick={() => { setTool('select'); setDraft(null); }}><Ico d={I.select} /><span className={s.tbText}>Seç</span></button>
              <button type="button" className={`${s.tb} ${s.tbKeep} ${tool === 'wire' ? s.tbOn : ''}`} aria-pressed={tool === 'wire'} title="Tel çek (W)" onClick={() => { setTool((x) => (x === 'wire' ? 'select' : 'wire')); setDraft(null); }}><Ico d={I.wire} /><span className={s.tbText}>Tel</span></button>
              <span className={s.sep} />
              <button type="button" className={s.tb} title="Döndür (R)" aria-label="Döndür" disabled={!canEditSel} onClick={() => rotate(1)}><Ico d={I.rotate} /></button>
              <button type="button" className={s.tb} title="Aynala (M)" aria-label="Aynala" disabled={!canEditSel} onClick={flip}><Ico d={I.flip} /></button>
              <button type="button" className={s.tb} title="Sil (Delete)" aria-label="Sil" disabled={!(canEditSel || selWire)} onClick={del}><Ico d={I.del} /></button>
              <span className={s.sep} />
              <button type="button" className={s.tb} title="Geri al (Ctrl+Z)" aria-label="Geri al" disabled={!hist.past.length} onClick={undo}><Ico d={I.undo} /></button>
              <button type="button" className={s.tb} title="Yinele (Ctrl+Y)" aria-label="Yinele" disabled={!hist.future.length} onClick={redo}><Ico d={I.redo} /></button>
              <span className={s.sep} />
            </>
          )}
          <button type="button" className={s.tb} title="Uzaklaştır" aria-label="Uzaklaştır" onClick={() => zoomAt(1 / 1.25, size.w / 2, size.h / 2)}><Ico d={I.zout} /></button>
          <span className={s.zoom} aria-live="polite" aria-label={`Yakınlık yüzde ${Math.round(view.scale * 100)}`}>%{Math.round(view.scale * 100)}</span>
          <button type="button" className={s.tb} title="Yakınlaştır" aria-label="Yakınlaştır" onClick={() => zoomAt(1.25, size.w / 2, size.h / 2)}><Ico d={I.zin} /></button>
          <button type="button" className={s.tb} title="Devreyi sığdır" aria-label="Devreyi sığdır" onClick={fitView}><Ico d={I.fit} /></button>
          <span className={s.spacer} />
          <button type="button" className={s.tb} title="JSON olarak indir" onClick={exportJSON}><Ico d={I.down} /><span className={s.tbText}>JSON indir</span></button>
          {!readOnly && <button type="button" className={s.tb} title="JSON dosyası yükle" onClick={() => fileRef.current?.click()}><Ico d={I.up} /><span className={s.tbText}>JSON yükle</span></button>}
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJSON(f); e.target.value = ''; }} />
        </div>

        {!readOnly && (
          <div className={s.palette} role="group" aria-label="Parça paleti">
            <div className={s.palTitle}>Parçalar</div>
            {kinds.map((k) => (
              <button key={k} type="button" className={s.palItem} title={`${PARTS[k].name}: sürükle ya da dokun`}
                aria-label={`${PARTS[k].name} ekle`} onPointerDown={onPalettePointerDown(k)} onKeyDown={onPaletteKey(k)}>
                <PaletteIcon kind={k} />
                <span>{PARTS[k].name}</span>
              </button>
            ))}
          </div>
        )}

        <div className={s.canvasWrap}>
          <svg ref={svgRef} className={`${s.svg} ${panning ? s.panning : ''} ${tool === 'wire' || draft ? s.wireMode : ''}`} viewBox={vb}
            tabIndex={0} role="application" aria-roledescription="devre tuvali"
            aria-label={`Devre tuvali: ${value.components.length} parça, ${value.wires.length} tel. Parçalara Sekme ile geç; R döndür, M aynala, Delete sil, oklar taşı.`}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}
            onPointerLeave={() => setHotPin(null)} onDoubleClick={onDoubleClick}>
            <defs>
              <pattern id={gid} width={20} height={20} patternUnits="userSpaceOnUse">
                <path d="M20 0H0V20" className={sc.grid} fill="none" />
              </pattern>
            </defs>
            <rect x={view.x0 - 40} y={view.y0 - 40} width={size.w / view.scale + 80} height={size.h / view.scale + 80} fill={`url(#${gid})`} />
            <Schematic circuit={shown} graph={graph} mapping={mapping} frame={live ? frame : null} currents={currents}
              showCurrent={live} showVoltages={live} reduced={reduced}
              selectedId={selectedIdForSchematic} selectedWire={selWire}
              showPins={!readOnly} hotPin={hotPin}
              focusable onFocusPart={(id) => setSel({ type: 'part', id })} />
            {draftPts && (
              <g>
                <polyline points={draftPts.map((q) => `${q.x * U},${q.y * U}`).join(' ')} className={s.draft} />
                {draft!.points.map((q, i) => <circle key={i} cx={q.x * U} cy={q.y * U} r={3} className={s.draftPt} />)}
              </g>
            )}
            {ghost && ghostWorld && (
              <g className={`${sc.sym} ${s.ghost}`} transform={partTransform({ x: ghostWorld.x - PARTS[ghost.kind].center.x, y: ghostWorld.y - PARTS[ghost.kind].center.y, rot: 0 })}>
                <PartSymbol kind={ghost.kind} params={PARTS[ghost.kind].defaults} />
              </g>
            )}
          </svg>
          {draft && (
            <div className={s.hint} role="status">
              <span>Tel çiziliyor: köşe için tıkla; bir pine ya da tele tıklayınca biter.</span>
              <button type="button" className={s.toggle} disabled={draft.points.length < 2} onClick={() => finishDraft(draft.points)}>Burada bitir</button>
              <button type="button" className={s.toggle} onClick={() => setDraft(null)}>İptal (Esc)</button>
            </div>
          )}
        </div>

        <div className={s.notes}>
          {importError && <div className={s.alert} role="alert">{importError}</div>}
          {live && <SimNotes frame={frame} circuit={shown} />}
        </div>

        <Inspector circuit={value} selected={selPart} selectedWire={selWire} frame={frame} mapping={mapping} readOnly={readOnly} live={live}
          onParams={(id, patch) => commit(setParams(valueRef.current, id, patch))}
          onDeleteWire={(id) => { commit(deleteWire(valueRef.current, id)); setSel(null); }}
          actions={partActions} />
      </div>
      {ghost?.moved && !ghostWorld && (
        <svg className={s.dragGhost} style={{ left: ghost.cx, top: ghost.cy }} viewBox={`${PARTS[ghost.kind].box.x0 - 6} ${PARTS[ghost.kind].box.y0 - 6} ${PARTS[ghost.kind].box.x1 - PARTS[ghost.kind].box.x0 + 12} ${PARTS[ghost.kind].box.y1 - PARTS[ghost.kind].box.y0 + 12}`} aria-hidden>
          <g className={sc.sym}><PartSymbol kind={ghost.kind} params={PARTS[ghost.kind].defaults} /></g>
        </svg>
      )}
    </div>
  );
}
