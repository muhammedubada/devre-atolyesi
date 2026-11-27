/** Etkileşimli deneme: sürgüler + seçenekler + canlı okumalar. Çözüm kare başına en fazla bir kez yapılır. */
import { useMemo, useState } from 'react';
import { CircuitView } from '@/lab';
import { Callout, RichText, Slider } from '@/ui';
import { fmtSI, unitScale } from '@/i18n';
import { applyOverrides, baseUnit, readValue, useReducedMotion, useThrottledSolve, type ParamOverrides } from '../sim';
import { SimStatus } from './SimStatus';
import s from '../lesson.module.css';
import type { SectionProps } from '../types';

export function PlaygroundSection({ section }: SectionProps<'playground'>) {
  const reduced = useReducedMotion();
  const paramOf = (component: string, param: string) => section.circuit.components.find((c) => c.id === component)?.params[param];

  // Sürgü değerleri gösterim biriminde tutulur.
  const [values, setValues] = useState<number[]>(() =>
    section.sliders.map((sl) => {
      const si = paramOf(sl.component, sl.param);
      const v = si === undefined ? sl.min : si / unitScale(sl.unit);
      return Math.min(sl.max, Math.max(sl.min, v));
    }),
  );
  const toggles = section.toggles ?? [];
  const [toggleOn, setToggleOn] = useState<boolean[]>(() => toggles.map((t) => paramOf(t.component, t.param) === t.on));

  const circuit = useMemo(() => {
    const ov: ParamOverrides = {};
    const put = (c: string, p: string, v: number) => { ov[c] = { ...ov[c], [p]: v }; };
    section.sliders.forEach((sl, i) => put(sl.component, sl.param, values[i] * unitScale(sl.unit)));
    toggles.forEach((t, i) => put(t.component, t.param, toggleOn[i] ? t.on : t.off));
    return applyOverrides(section.circuit, ov);
  }, [section, values, toggleOn, toggles]);
  const solved = useThrottledSolve(circuit);

  return (
    <>
      <div className={s.prose}><RichText text={section.intro} /></div>
      <div className={s.simGrid}>
        <div className={s.stage}>
          <CircuitView circuit={circuit} result={solved.result} showCurrent={!reduced} showVoltages ariaLabel={section.ariaLabel} height={260} />
        </div>
        <div className={s.side}>
          <div className={s.controls} role="group" aria-label="Devre değerleri">
            {section.sliders.map((sl, i) => (
              <Slider key={`${sl.component}.${sl.param}`} label={sl.label} unit={sl.unit} value={values[i]} min={sl.min} max={sl.max}
                step={sl.step} log={sl.log} snap={sl.snap}
                onChange={(v) => setValues((vs) => vs.map((x, j) => (j === i ? v : x)))} />
            ))}
            {toggles.map((t, i) => (
              <label key={`${t.component}.${t.param}`} className={s.toggle}>
                <input type="checkbox" checked={toggleOn[i]} onChange={(e) => setToggleOn((ts) => ts.map((x, j) => (j === i ? e.target.checked : x)))} />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className={s.readouts} aria-live="polite">
        {section.readouts.map((r, i) => {
          const v = readValue(r.source, solved);
          const scale = unitScale(r.unit);
          const over = v !== null && r.warnAbove !== undefined && v / scale > r.warnAbove;
          return (
            <div key={i} className={s.readout} data-warn={over || undefined}>
              <div className={s.readoutLabel}>{r.label}</div>
              <div className={s.readoutValue}>{v === null ? '—' : fmtSI(v, baseUnit(r.unit))}</div>
              {over && <div className={s.readoutFlag}>Sınır aşıldı</div>}
            </div>
          );
        })}
      </div>
      {section.readouts.map((r, i) => {
        const v = readValue(r.source, solved);
        if (v === null || r.warnAbove === undefined || v / unitScale(r.unit) <= r.warnAbove) return null;
        return (
          <Callout key={`warn${i}`} tone="warn" title={`${r.label} sınırın üstünde (> ${fmtSI(r.warnAbove * unitScale(r.unit), baseUnit(r.unit))})`}>
            {r.warnText ?? `${r.label} ${fmtSI(r.warnAbove * unitScale(r.unit), baseUnit(r.unit))} sınırını aşıyor.`}
          </Callout>
        );
      })}
      <SimStatus result={solved.result} circuit={circuit} />
    </>
  );
}
