/**
 * Salt okunur / etkileşimli devre görünümü (sözleşme: ./types.ts CircuitViewProps).
 * result verilmezse devreyi kendisi çözer (toNetlist + solveDC). transient + time verilirse o andaki değerler gösterilir.
 */
import { useId, useMemo, useRef } from 'react';
import type { CircuitViewProps } from './types';
import { Schematic, useDotAnimation } from './Schematic';
import { useCircuitSim, useReducedMotion } from './hooks';
import { circuitBounds } from './editOps';
import { SimNotes } from './SimNotes';
import s from './view.module.css';
import sc from './schematic.module.css';

const PAD = 24;

export function CircuitView(props: CircuitViewProps) {
  const { circuit, result, transient, time, showCurrent = false, showVoltages = false, highlight, fit = true, height, ariaLabel, onComponentClick } = props;
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const gid = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { mapping, graph, frame, currents } = useCircuitSim(circuit, { enabled: true, result, transient, time });
  const hl = useMemo(() => new Set(highlight ?? []), [highlight]);

  const b = circuitBounds(circuit) ?? { x0: 0, y0: 0, x1: 200, y1: 100 };
  const vb = { x: Math.floor(b.x0 - PAD), y: Math.floor(b.y0 - PAD), w: Math.ceil(b.x1 - b.x0 + 2 * PAD), h: Math.ceil(b.y1 - b.y0 + 2 * PAD) };

  const animate = showCurrent && !reduced && !!frame?.ok;
  useDotAnimation(svgRef, animate);

  const svgStyle = fit ? undefined : { width: vb.w, height: vb.h };
  const canvasStyle = height !== undefined ? { height } : undefined;

  return (
    <figure className={s.view}>
      <div className={`${s.canvas} ${!fit ? s.scroll : ''}`} style={canvasStyle}>
        <svg ref={svgRef} className={`${s.svg} ${height === undefined && fit ? s.svgAuto : ''}`} style={svgStyle}
          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="xMidYMid meet"
          role={onComponentClick ? 'group' : 'img'} aria-label={ariaLabel}>
          <defs>
            <pattern id={gid} width={20} height={20} patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" className={sc.grid} fill="none" />
            </pattern>
          </defs>
          <rect x={vb.x - 2000} y={vb.y - 2000} width={vb.w + 4000} height={vb.h + 4000} fill={`url(#${gid})`} />
          <Schematic circuit={circuit} graph={graph} mapping={mapping} frame={frame} currents={currents}
            showCurrent={showCurrent} showVoltages={showVoltages} reduced={reduced} highlight={hl}
            onActivate={onComponentClick} />
        </svg>
      </div>
      <SimNotes frame={frame} circuit={circuit} />
    </figure>
  );
}
