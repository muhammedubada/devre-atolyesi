/**
 * Şema katmanı: teller, bağlantı noktaları, parçalar, etiketler, akım noktaları, düğüm gerilimleri, durum.
 * CircuitView ve CircuitEditor ortak kullanır. Koordinatlar px (1 ızgara birimi = 20 px).
 */
import { useEffect, type KeyboardEvent, type RefObject } from 'react';
import type { LabCircuit, PlacedComponent, NetlistMapping, GridPoint } from './types';
import { pinPositions } from './geometry';
import { PartSymbol, partTransform } from './parts/Symbol';
import { U, valueText, kindName, centerLetter } from './parts/catalog';
import { componentBox } from './editOps';
import { junctions, voltageAnchors, type EdgeCurrent, type WireGraph } from './wireGraph';
import { CURRENT_EPS, dotSpeed, type SimFrame, type ElementFrame } from './sim';
import { fmtSI } from '@/i18n';
import s from './schematic.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export interface SchematicProps {
  circuit: LabCircuit;
  graph: WireGraph;
  mapping: NetlistMapping | null;
  frame: SimFrame | null;
  currents: EdgeCurrent[] | null;
  showCurrent: boolean;
  showVoltages: boolean;
  reduced: boolean;
  highlight?: Set<string>;
  selectedId?: string | null;
  selectedWire?: string | null;
  /** Editör: pin işaretleri */
  showPins?: boolean;
  hotPin?: GridPoint | null;
  /** Parça etkinleştirme (tıklama / Enter / Boşluk) */
  onActivate?: (id: string) => void;
  focusable?: boolean;
  onFocusPart?: (id: string) => void;
}

/** Parçanın akım yönü (ekranda) ve büyüklüğü için metin: "↓ 2,4 mA" */
function currentText(c: PlacedComponent, r: ElementFrame | undefined): string | null {
  if (!r || Math.abs(r.i) < CURRENT_EPS || c.kind === 'ground' || c.kind === 'voltmeter') return null;
  const pins = pinPositions(c);
  let from: GridPoint, to: GridPoint;
  if (c.kind === 'nmos') { from = pins[1]; to = pins[2]; }
  else if (c.kind === 'pmos') { from = pins[2]; to = pins[1]; }
  else if (c.kind === 'npn') { from = pins[1]; to = pins[2]; }
  else if (c.kind === 'pnp') { from = pins[2]; to = pins[1]; }
  else if (c.kind === 'potentiometer') { from = pins[0]; to = pins[2]; }
  else if (c.kind === 'vsource' || c.kind === 'pulse' || c.kind === 'isource') { from = pins[1]; to = pins[0]; } // kaynağın içinde − → +
  else { from = pins[0]; to = pins[1]; }
  if (r.i < 0) [from, to] = [to, from];
  const dx = to.x - from.x, dy = to.y - from.y;
  const glyph = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? '→' : '←') : dy > 0 ? '↓' : '↑';
  return `${glyph} ${fmtSI(Math.abs(r.i), 'A')}`;
}

const STATUS_WORD = { warning: 'SINIRDA', burnt: 'YANDI', blown: 'ATTI' } as const;

/** Durum etiketi sözcüğü: sigorta "yanmaz", atar */
export function statusWord(kind: PlacedComponent['kind'], status: 'warning' | 'burnt'): string {
  return kind === 'fuse' && status === 'burnt' ? STATUS_WORD.blown : STATUS_WORD[status];
}

export function describePart(c: PlacedComponent, r?: ElementFrame): string {
  const parts = [`${c.label ?? c.id}: ${kindName(c.kind)}`];
  const v = valueText(c);
  if (v) parts.push(v);
  if (c.kind === 'voltmeter' && r) parts.push(`okuma ${fmtSI(r.v, 'V')}`);
  else if (c.kind === 'ammeter' && r) parts.push(`okuma ${fmtSI(r.i, 'A')}`);
  else if (r && Math.abs(r.i) >= CURRENT_EPS && c.kind !== 'ground') parts.push(`akım ${fmtSI(Math.abs(r.i), 'A')}`);
  if (r?.status === 'warning') parts.push(`Sınırda: ${r.messages.join(' ')}`);
  if (r?.status === 'burnt') parts.push(`${statusWord(c.kind, 'burnt')}: ${r.messages.join(' ')}`);
  if (c.locked) parts.push('kilitli');
  return parts.join(', ');
}

function Tag({ x, y, kind, anchor, word = STATUS_WORD[kind] }: { x: number; y: number; kind: 'warning' | 'burnt'; anchor: 'start' | 'middle'; word?: string }) {
  const w = word.length * 7 + 10;
  const x0 = anchor === 'middle' ? x - w / 2 : x;
  return (
    <g aria-hidden>
      <rect x={x0} y={y - 10} width={w} height={14} rx={3} className={kind === 'burnt' ? s.tagBurnt : s.tagWarn} />
      <text x={x0 + w / 2} y={y + 0.5} textAnchor="middle" className={s.tagText}>{word}</text>
    </g>
  );
}

interface Rect { x0: number; y0: number; x1: number; y1: number }
const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Metin çakışması için engeller: parça kutuları ve tel parçaları (px) */
function obstaclesOf(circuit: LabCircuit): { id: string; r: Rect }[] {
  const out: { id: string; r: Rect }[] = circuit.components.map((c) => ({ id: c.id, r: componentBox(c) }));
  for (const w of circuit.wires) {
    for (let i = 0; i < w.points.length - 1; i++) {
      const a = w.points[i], b = w.points[i + 1];
      out.push({ id: '', r: { x0: Math.min(a.x, b.x) * U - 1, y0: Math.min(a.y, b.y) * U - 1, x1: Math.max(a.x, b.x) * U + 1, y1: Math.max(a.y, b.y) * U + 1 } });
    }
  }
  return out;
}

function PartTexts({ c, r, showCurrent, sim, obstacles }: { c: PlacedComponent; r?: ElementFrame; showCurrent: boolean; sim: boolean; obstacles: { id: string; r: Rect }[] }) {
  if (c.kind === 'ground') return null;
  const b = componentBox(c);
  const vertical = b.y1 - b.y0 > b.x1 - b.x0;
  const label = c.label ?? '';
  let value = valueText(c);
  if (value === label) value = '';
  if (sim && r && c.kind === 'voltmeter') value = fmtSI(r.v, 'V');
  if (sim && r && c.kind === 'ammeter') value = fmtSI(r.i, 'A');
  const cur = sim && showCurrent && c.kind !== 'ammeter' ? currentText(c, r) : null;
  const status = sim && r && r.status !== 'ok' ? r.status : null;
  const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
  const letter = centerLetter(c.kind);
  const center = letter ? (() => { const p = pinPositions(c); return { x: ((p[0].x + p[1].x) / 2) * U, y: ((p[0].y + p[1].y) / 2) * U }; })() : mid;

  const out: JSX.Element[] = [];
  if (letter) out.push(<text key="l" x={center.x} y={center.y + 5} textAnchor="middle" className={s.meterLetter} aria-hidden>{letter}</text>);
  if (vertical) {
    const lines: { t: string; cls: string }[] = [];
    if (label) lines.push({ t: label, cls: cx(s.text, s.label) });
    if (value) lines.push({ t: value, cls: cx(s.text, s.value) });
    if (cur) lines.push({ t: cur, cls: cx(s.text, s.current) });
    const total = lines.length + (status ? 1 : 0);
    const w = Math.max(0, ...lines.map((l) => l.t.length * 7), status ? 60 : 0);
    const h = total * 14;
    // Sağ taraf doluysa (komşu parça/tel) ve sol boşsa metni sola yaz
    const hits = (rect: Rect) => obstacles.some((o) => o.id !== c.id && overlaps(rect, o.r));
    const right: Rect = { x0: b.x1 + 8, y0: mid.y - h / 2, x1: b.x1 + 12 + w, y1: mid.y + h / 2 };
    const left: Rect = { x0: b.x0 - 12 - w, y0: mid.y - h / 2, x1: b.x0 - 8, y1: mid.y + h / 2 };
    const onLeft = hits(right) && !hits(left);
    const x = onLeft ? b.x0 - 12 : b.x1 + 12;
    const anchor = onLeft ? 'end' : 'start';
    let y = mid.y - ((total - 1) * 14) / 2 + 4;
    lines.forEach((ln, i) => { out.push(<text key={`v${i}`} x={x} y={y} textAnchor={anchor} className={ln.cls} aria-hidden>{ln.t}</text>); y += 14; });
    if (status) out.push(<Tag key="tag" x={onLeft ? x - 59 : x} y={y} kind={status} anchor="start" word={statusWord(c.kind, status)} />);
  } else {
    let y = b.y0 - 10;
    if (value) { out.push(<text key="val" x={mid.x} y={y} textAnchor="middle" className={cx(s.text, s.value)} aria-hidden>{value}</text>); y -= 13; }
    if (label) { out.push(<text key="lab" x={mid.x} y={y} textAnchor="middle" className={cx(s.text, s.label)} aria-hidden>{label}</text>); y -= 15; }
    if (status) out.push(<Tag key="tag" x={mid.x} y={y + 2} kind={status} anchor="middle" word={statusWord(c.kind, status)} />);
    if (cur) out.push(<text key="cur" x={mid.x} y={b.y1 + 19} textAnchor="middle" className={cx(s.text, s.current)} aria-hidden>{cur}</text>);
  }
  return <>{out}</>;
}

export function Schematic(p: SchematicProps) {
  const { circuit, graph, frame, currents } = p;
  const sim = !!frame?.ok;
  const junc = junctions(graph);
  const obstacles = obstaclesOf(circuit);
  const probed = new Set((circuit.annotations ?? []).filter((a) => a.probe && p.mapping).map((a) => p.mapping!.pinNode[`${a.probe!.component}:${a.probe!.pin}`]));

  // Akım okları (hareket azaltıldığında): her telin en uzun akımlı parçasının ortasına
  const arrows: { x: number; y: number; ang: number }[] = [];
  if (sim && p.showCurrent && p.reduced && currents) {
    const best = new Map<string, EdgeCurrent>();
    for (const e of currents) {
      if (e.i < CURRENT_EPS) continue;
      const len = Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y);
      const cur = best.get(e.wireId);
      if (!cur || len > Math.hypot(cur.to.x - cur.from.x, cur.to.y - cur.from.y)) best.set(e.wireId, e);
    }
    for (const e of best.values()) {
      arrows.push({ x: ((e.from.x + e.to.x) / 2) * U, y: ((e.from.y + e.to.y) / 2) * U, ang: (Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x) * 180) / Math.PI });
    }
  }

  // Prob etiketi olan düğümün gerilimi zaten etiketinde yazıyor: ikinci kez yazma
  const anchors = sim && p.showVoltages && p.mapping ? voltageAnchors(graph, p.mapping.wireNode, p.mapping.pinNode).filter((a) => !probed.has(a.node)) : [];
  const connectedPins = new Set<string>();
  if (p.showPins) {
    for (const [v, pins] of graph.pinsAt) {
      const hasWire = graph.edges.some((e) => e.a === v || e.b === v);
      if (hasWire || pins.length > 1) pins.forEach((k) => connectedPins.add(k));
    }
  }

  const keyAct = (id: string) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.onActivate?.(id); }
  };

  return (
    <g>
      {/* Teller */}
      <g>
        {circuit.wires.map((w) => (
          <polyline key={w.id} points={w.points.map((q) => `${q.x * U},${q.y * U}`).join(' ')} className={cx(s.wire, p.selectedWire === w.id && s.wireSelected)} />
        ))}
        {junc.map((q) => <circle key={`j${q.x},${q.y}`} cx={q.x * U} cy={q.y * U} r={4} className={s.junction} />)}
      </g>

      {/* Parçalar */}
      <g>
        {circuit.components.map((c) => {
          const r = sim ? frame!.el[c.id] : undefined;
          const status = r?.status ?? 'ok';
          const b = componentBox(c);
          const hl = p.highlight?.has(c.id);
          const interactive = !!p.onActivate || p.focusable;
          const bright = r?.extra?.brightness;
          const on = (c.kind === 'nmos' || c.kind === 'pmos') ? !!r?.extra?.on : (c.kind === 'npn' || c.kind === 'pnp') ? !!r?.extra?.region : false;
          const symState = {
            brightness: c.kind === 'led' || c.kind === 'load' ? bright : undefined, on,
            closed: c.kind === 'relay' ? !!r?.extra?.closed : undefined,
            blown: c.kind === 'fuse' ? !!r?.extra?.blown : undefined,
            level: c.kind === 'buzzer' ? r?.extra?.level : c.kind === 'motor' ? r?.extra?.speed : undefined,
          };
          return (
            <g key={c.id} className={cx(s.part, status === 'burnt' && s.burnt, p.onActivate && s.clickable)}
              data-part={c.id}
              tabIndex={interactive ? 0 : undefined}
              role={interactive ? 'button' : undefined}
              aria-label={interactive ? describePart(c, r) : undefined}
              onClick={p.onActivate ? () => p.onActivate!(c.id) : undefined}
              onKeyDown={p.onActivate ? keyAct(c.id) : undefined}
              onFocus={p.onFocusPart ? () => p.onFocusPart!(c.id) : undefined}>
              <title>{describePart(c, r)}</title>
              {hl && <rect x={b.x0 - 6} y={b.y0 - 6} width={b.x1 - b.x0 + 12} height={b.y1 - b.y0 + 12} rx={5} className={s.frameHighlight} />}
              {status === 'warning' && <rect x={b.x0 - 4} y={b.y0 - 4} width={b.x1 - b.x0 + 8} height={b.y1 - b.y0 + 8} rx={4} className={s.frameWarn} />}
              {status === 'burnt' && <rect x={b.x0 - 4} y={b.y0 - 4} width={b.x1 - b.x0 + 8} height={b.y1 - b.y0 + 8} rx={4} className={s.frameBurnt} />}
              {p.selectedId === c.id && <rect x={b.x0 - 7} y={b.y0 - 7} width={b.x1 - b.x0 + 14} height={b.y1 - b.y0 + 14} rx={5} className={s.frameSelected} />}
              <rect x={b.x0 - 3} y={b.y0 - 3} width={b.x1 - b.x0 + 6} height={b.y1 - b.y0 + 6} rx={4} className={interactive ? s.focusRing : s.hit} />
              <g className={s.sym} transform={partTransform(c)}>
                <PartSymbol kind={c.kind} params={c.params} state={symState} />
              </g>
            </g>
          );
        })}
      </g>

      {/* Pinler (editör) */}
      {p.showPins && (
        <g aria-hidden>
          {circuit.components.flatMap((c) => pinPositions(c).map((q, i) => (connectedPins.has(`${c.id}:${i}`) ? null : (
            <circle key={`${c.id}:${i}`} cx={q.x * U} cy={q.y * U} r={3.5} className={s.pin} />
          ))))}
          {p.hotPin && <circle cx={p.hotPin.x * U} cy={p.hotPin.y * U} r={6} className={cx(s.pin, s.pinHot)} />}
        </g>
      )}

      {/* Akım noktaları */}
      {sim && p.showCurrent && currents && (
        <g aria-hidden>
          {currents.filter((e) => e.i >= CURRENT_EPS).map((e, k) => (
            <path key={k} d={`M${e.from.x * U} ${e.from.y * U}L${e.to.x * U} ${e.to.y * U}`} className={s.dots} data-speed={p.reduced ? undefined : dotSpeed(e.i)} />
          ))}
          {arrows.map((a, k) => (
            <path key={`a${k}`} d="M5 0L-4 -5V5Z" transform={`translate(${a.x} ${a.y - 0}) rotate(${a.ang})`} className={s.arrow} />
          ))}
        </g>
      )}

      {/* Metinler */}
      <g>
        {circuit.components.map((c) => <PartTexts key={c.id} c={c} r={sim ? frame!.el[c.id] : undefined} showCurrent={p.showCurrent} sim={sim} obstacles={obstacles} />)}
        {anchors.map((a) => {
          const v = frame!.nodeV[a.node];
          if (v === undefined) return null;
          return a.horizontal
            ? <text key={a.node} x={a.at.x * U} y={a.at.y * U - 7} textAnchor="middle" className={cx(s.text, s.volt)}>{fmtSI(v, 'V')}</text>
            : <text key={a.node} x={a.at.x * U + 7} y={a.at.y * U + 4} className={cx(s.text, s.volt)}>{fmtSI(v, 'V')}</text>;
        })}
        {(circuit.annotations ?? []).map((a) => {
          let probe: string | null = null;
          if (a.probe && sim && p.mapping) {
            const node = p.mapping.pinNode[`${a.probe.component}:${a.probe.pin}`];
            const v = node === '0' ? 0 : node ? frame!.nodeV[node] : undefined;
            if (v !== undefined) probe = fmtSI(v, 'V');
          }
          return (
            <text key={a.id} x={a.x * U} y={a.y * U + 4} textAnchor="middle" className={cx(s.text, s.annotation)}>
              {a.text}{probe && <tspan className={s.volt}>{` = ${probe}`}</tspan>}
            </text>
          );
        })}
      </g>
    </g>
  );
}

/**
 * Akım noktalarını requestAnimationFrame ile kaydırır; görünmezken (ekran dışı/sekme gizli) durur.
 * Her karede `path[data-speed]` öğeleri yeniden okunur; her öğenin evresi ayrı tutulur (hız değişince sıçramaz).
 */
export function useDotAnimation(svgRef: RefObject<SVGSVGElement>, active: boolean) {
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !active) return;
    const phase = new WeakMap<Element, number>();
    let raf = 0;
    let visible = true;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      svg.querySelectorAll<SVGPathElement>('path[data-speed]').forEach((el) => {
        const v = Number(el.dataset.speed) || 0;
        const ph = ((phase.get(el) ?? 0) + v * dt) % 20;
        phase.set(el, ph);
        el.style.strokeDashoffset = String(-ph);
      });
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf && visible && document.visibilityState === 'visible') { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((en) => { visible = en.some((e) => e.isIntersecting); if (visible) start(); else stop(); }) : null;
    io?.observe(svg);
    const onVis = () => (document.visibilityState === 'visible' ? start() : stop());
    document.addEventListener('visibilitychange', onVis);
    start();
    return () => { stop(); io?.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, [svgRef, active]);
}
