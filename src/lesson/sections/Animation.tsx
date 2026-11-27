/** Hareketli devre: gerçek çözüme bağlı görünüm; anahtar/buton tıklaması ve zaman analizi oynatma. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CircuitView, type LabCircuit } from '@/lab';
import { solveTransient, type TransientResult } from '@/engine';
import { Button, RichText } from '@/ui';
import { fmtSI } from '@/i18n';
import { applyOverrides, solveCircuit, useReducedMotion, type ParamOverrides } from '../sim';
import { TransientPlot } from '../TransientPlot';
import { SimStatus } from './SimStatus';
import { Note } from './Static';
import s from '../lesson.module.css';
import type { SectionProps } from '../types';

type TransientOk = Extract<TransientResult, { ok: true }>;
const toggleParam = (kind: string) => (kind === 'button' ? 'pressed' : 'closed');

export function AnimationSection({ section }: SectionProps<'animation'>) {
  const reduced = useReducedMotion();
  const [ov, setOv] = useState<ParamOverrides>({});
  const circuit = useMemo(() => applyOverrides(section.circuit, ov), [section.circuit, ov]);
  const solved = useMemo(() => solveCircuit(circuit), [circuit]);

  const tr = section.transient;
  const transient = useMemo<TransientResult | undefined>(() => {
    if (!tr) return undefined;
    try {
      return solveTransient(solved.mapping.netlist, { tEnd: tr.tEnd, dt: tr.dt, maxSamples: 800 });
    } catch (e) {
      return { ok: false, error: { code: 'SINGULAR', message: `Zaman analizi yapılamadı (${e instanceof Error ? e.message : 'bilinmeyen hata'}).` } };
    }
  }, [tr, solved.mapping.netlist]);
  const tOk = transient?.ok ? transient : undefined;
  const pb = usePlayback(tr?.tEnd ?? 1, tr?.playbackSeconds ?? 6, reduced, !!tOk, tOk);

  const interactive = (section.interactive ?? [])
    .map((id) => circuit.components.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c && (c.kind === 'switch' || c.kind === 'button'));
  const toggle = (id: string) => {
    const c = circuit.components.find((x) => x.id === id);
    if (!c || !(section.interactive ?? []).includes(id)) return;
    const p = toggleParam(c.kind);
    setOv((o) => ({ ...o, [id]: { ...o[id], [p]: c.params[p] ? 0 : 1 } }));
  };
  const series = tOk ? pickSeries(tOk, circuit) : null;
  const shownResult = tOk ? tOk.final : solved.result;

  return (
    <>
      <div className={s.simGrid}>
        <div className={s.stage}>
          <CircuitView circuit={circuit} result={shownResult} transient={tOk} time={tOk ? pb.time : undefined}
            showCurrent={!reduced} showVoltages height={260}
            ariaLabel={tOk ? `${section.ariaLabel} Zaman: ${fmtSI(pb.time, 's')}.` : section.ariaLabel}
            onComponentClick={interactive.length ? toggle : undefined} />
          {interactive.length > 0 && (
            <div className={s.toolbar} role="group" aria-label="Devredeki anahtarlar">
              {interactive.map((c) => {
                const on = !!c.params[toggleParam(c.kind)];
                const name = c.label ?? c.id;
                const state = c.kind === 'button' ? (on ? 'basılı' : 'bırakıldı') : on ? 'kapalı' : 'açık';
                return (
                  <Button key={c.id} size="sm" aria-pressed={on} onClick={() => toggle(c.id)}>
                    <span className={s.switchDot} data-on={on} aria-hidden /> {name}: {state}
                  </Button>
                );
              })}
              <span className={s.muted}>Anahtara tıkla ya da düğmeyi kullan.</span>
            </div>
          )}
          {tOk && (
            <div className={s.transport}>
              <Button size="sm" variant={pb.playing ? 'default' : 'primary'} onClick={pb.toggle}>
                <span aria-hidden className={s.transportIcon}>{pb.playing ? '❚❚' : '▶'}</span> {pb.playing ? 'Duraklat' : pb.time >= pb.tEnd ? 'Baştan oynat' : 'Oynat'}
              </Button>
              <label className={s.timeSlider}>
                <span className={s.timeLabel}>Zaman <output className="num">{fmtSI(pb.time, 's')}</output></span>
                <input type="range" min={0} max={1000} step={1} value={Math.round((pb.time / pb.tEnd) * 1000)}
                  aria-valuetext={fmtSI(pb.time, 's')} onChange={(e) => pb.seek((Number(e.target.value) / 1000) * pb.tEnd)} />
              </label>
            </div>
          )}
          {tOk && reduced && <p className={s.muted}>Hareketi azalt açık: otomatik oynatma yok. Zamanı sürgüyle değiştir.</p>}
        </div>
        <div className={s.side}>
          <div className={s.prose}><RichText text={section.caption} /></div>
          {section.bullets && <ul className={s.bullets}>{section.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
          {tOk && series && <TransientPlot t={tOk.t} y={series.y} time={pb.time} label={series.label} unit={series.unit} />}
        </div>
      </div>
      {transient && !transient.ok
        ? <SimStatus result={{ ok: false, error: transient.error }} circuit={circuit} />
        : <SimStatus result={shownResult} circuit={circuit} />}
      <Note text={section.note} />
    </>
  );
}

/** Oynatma durumu: playbackSeconds içinde 0 → tEnd. Hareketi azalt açıksa otomatik başlamaz. */
function usePlayback(tEnd: number, playbackSeconds: number, reduced: boolean, enabled: boolean, resetKey: unknown) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timeRef = useRef(time);
  timeRef.current = time;

  // Yeni zaman sonucu geldiğinde (ör. anahtar değişti) baştan başla; hareketi azalt açıksa son anı göster.
  useEffect(() => {
    if (!enabled) return;
    setTime(reduced ? tEnd : 0);
    setPlaying(!reduced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, enabled]);
  useEffect(() => { if (reduced) setPlaying(false); }, [reduced]);

  useEffect(() => {
    if (!playing) return;
    const ms = Math.max(0.5, playbackSeconds) * 1000;
    const start = performance.now() - (timeRef.current / tEnd) * ms;
    let id = 0;
    const tick = (now: number) => {
      const tv = Math.min(tEnd, ((now - start) / ms) * tEnd);
      setTime(tv);
      if (tv >= tEnd) { setPlaying(false); return; }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, tEnd, playbackSeconds]);

  return {
    time, playing, tEnd,
    toggle: () => { if (!playing && timeRef.current >= tEnd) setTime(0); setPlaying((p) => !p); },
    seek: (t: number) => { setPlaying(false); setTime(Math.max(0, Math.min(tEnd, t))); },
  };
}

function pickSeries(tr: TransientOk, circuit: LabCircuit) {
  const short = (label: string | undefined, fallback: string) => (label && /^[A-Za-z]+\d*$/.test(label) ? label : fallback);
  const cap = circuit.components.find((c) => c.kind === 'capacitor' && tr.elements[c.id]);
  if (cap) return { y: tr.elements[cap.id].v, label: `${short(cap.label, 'Kondansatör')} gerilimi`, unit: 'V' };
  const ind = circuit.components.find((c) => c.kind === 'inductor' && tr.elements[c.id]);
  if (ind) return { y: tr.elements[ind.id].i, label: `${short(ind.label, 'Bobin')} akımı`, unit: 'A' };
  const src = circuit.components.find((c) => c.kind === 'vsource' && tr.elements[c.id]);
  if (src) return { y: tr.elements[src.id].i, label: 'Kaynak akımı', unit: 'A' };
  return null;
}
