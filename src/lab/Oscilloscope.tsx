/**
 * Zaman analizi / osiloskop paneli (laboratuvar). solveTransient'i düğmeyle çalıştırır; seçilen 1–4 kanalı
 * (düğüm gerilimi, parça akımı, ölçü aleti) SVG ızgarada çizer. Hareket yok (statik çizim); imleç fare,
 * dokunma ya da klavye (oklar, Home/End) ile taşınır ve her kanalın o andaki değeri okunur.
 * Kanallar renkle birlikte çizgi deseni ve "K1…K4" adıyla da ayrılır (renk tek başına anlam taşımaz).
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { solveTransient, type TransientResult } from '@/engine';
import { fmtSI } from '@/i18n';
import { Button } from '@/ui';
import { toNetlist } from './netlist';
import { formatSIInput, parseSI } from './units';
import {
  DIV_CHOICES, MAX_UI_STEPS, autoChannels, autoScale, indexAt, signalOptions, signalSeries, signalUnit, suggestTiming,
  type SignalKey, type SignalOption,
} from './scope';
import type { LabCircuit, NetlistMapping } from './types';
import s from './scope.module.css';

type TOk = Extract<TransientResult, { ok: true }>;

const W = 1000, H = 600, NX = 10, NY = 8;
const CH_COLOR = ['var(--volt)', 'var(--wire-live)', 'var(--focus)', 'var(--ok)'];
const CH_DASH = [undefined, '14 7', '3 6', '16 6 3 6'];
const CH_PATTERN = ['düz çizgi', 'kesik çizgi', 'noktalı çizgi', 'çizgi-nokta'];
const GROUPS: SignalOption['group'][] = ['Ölçü aletleri', 'Düğüm gerilimleri', 'Parça akımları'];

interface Run { tr: TOk; mapping: NetlistMapping; circuit: LabCircuit; tEnd: number; dt: number }

function Swatch({ k }: { k: number }) {
  return (
    <svg className={s.swatch} viewBox="0 0 32 10" aria-hidden>
      <line x1={1} y1={5} x2={31} y2={5} style={{ stroke: CH_COLOR[k] }} strokeDasharray={CH_DASH[k] ? CH_DASH[k]!.split(' ').map((x) => Number(x) / 2).join(' ') : undefined} />
    </svg>
  );
}

export function Oscilloscope({ circuit }: { circuit: LabCircuit }) {
  const uid = useId();
  const clipId = `sc${uid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const mapping = useMemo(() => toNetlist(circuit), [circuit]);
  const options = useMemo(() => signalOptions(circuit, mapping), [circuit, mapping]);
  const suggestion = useMemo(() => suggestTiming(circuit), [circuit]);

  const [tEndText, setTEndText] = useState(() => formatSIInput(suggestion.tEnd));
  const [dtText, setDtText] = useState(() => formatSIInput(suggestion.dt));
  const [channels, setChannels] = useState<(SignalKey | '')[]>(() => {
    const a = autoChannels(circuit, mapping);
    return [0, 1, 2, 3].map((i) => a[i] ?? '');
  });
  const [divs, setDivs] = useState<number[]>([0, 0, 0, 0]);
  const [run, setRun] = useState<Run | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Kanal anahtarlarını seçeneklerdekiyle eşle (aynı düğümün başka pini olabilir); artık yoksa kapat
  useEffect(() => {
    const nodeOf = (k: string) => (k.startsWith('p:') ? mapping.pinNode[k.slice(2)] : undefined);
    const fix = (k: SignalKey | ''): SignalKey | '' => {
      if (!k || options.some((o) => o.key === k)) return k;
      const node = nodeOf(k);
      return (node && options.find((o) => nodeOf(o.key) === node)?.key) || '';
    };
    setChannels((chs) => { const next = chs.map(fix); return next.every((k, i) => k === chs[i]) ? chs : next; });
  }, [options, mapping]);

  const applySuggestion = () => { setTEndText(formatSIInput(suggestion.tEnd)); setDtText(formatSIInput(suggestion.dt)); };

  const start = () => {
    const tEnd = parseSI(tEndText), dt = parseSI(dtText);
    if (tEnd === null || dt === null || !(tEnd > 0) || !(dt > 0)) { setError('Süre ve adım pozitif sayı olmalı (ör. 10m, 10µ).'); return; }
    if (dt > tEnd) { setError('Adım süreden büyük olamaz.'); return; }
    const steps = Math.round(tEnd / dt);
    if (steps > MAX_UI_STEPS) { setError(`Adım sayısı çok büyük (${steps.toLocaleString('tr-TR')}). Adımı büyüt ya da süreyi kısalt (en çok ${MAX_UI_STEPS.toLocaleString('tr-TR')} adım).`); return; }
    setError(null);
    setBusy(true);
    const snapCircuit = circuit, snapMap = mapping;
    // Arayüz "hesaplanıyor" durumunu çizebilsin diye bir kare bekle
    window.setTimeout(() => {
      try {
        const tr = solveTransient(snapMap.netlist, { tEnd, dt, maxSamples: 2001 });
        if (!tr.ok) { setError(tr.error.message); setRun(null); }
        else {
          setRun({ tr, mapping: snapMap, circuit: snapCircuit, tEnd, dt });
          setCursor((c) => (c === null || c > tEnd ? tEnd / 2 : c));
          if (!channels.some(Boolean)) {
            const a = autoChannels(snapCircuit, snapMap);
            setChannels([0, 1, 2, 3].map((i) => a[i] ?? ''));
          }
        }
      } catch (e) {
        setError(`Zaman analizi çalışmadı (${e instanceof Error ? e.message : 'bilinmeyen hata'}).`);
      } finally {
        setBusy(false);
      }
    }, 16);
  };

  const stale = !!run && run.circuit !== circuit;

  // Kanal verileri ve ölçekleri
  const traces = useMemo(() => {
    if (!run) return [];
    return channels.map((key, k) => {
      if (!key) return null;
      const data = signalSeries(key, run.tr, run.mapping);
      if (!data) return null;
      const sc = autoScale(data, NY, divs[k] || undefined);
      const opt = options.find((o) => o.key === key);
      return { k, key, data, unit: signalUnit(key), label: opt?.label ?? key, ...sc };
    }).filter((x): x is NonNullable<typeof x> => !!x);
  }, [run, channels, divs, options]);

  const tEnd = run?.tEnd ?? 0;
  const xOf = (t: number) => (tEnd > 0 ? (t / tEnd) * W : 0);
  const yOf = (v: number, perDiv: number, center: number) => H / 2 - ((v - center) / perDiv) * (H / NY);
  const ci = run && cursor !== null ? indexAt(run.tr.t, cursor) : -1;
  const tAt = ci >= 0 && run ? run.tr.t[ci] : null;

  const readout = tAt === null ? '' : [`t = ${fmtSI(tAt, 's')}`, ...traces.map((tr) => `K${tr.k + 1} ${fmtSI(tr.data[ci], tr.unit)}`)].join(', ');

  const moveTo = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || !run) return;
    const r = svg.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    setCursor(f * run.tEnd);
  };
  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointerdown') (e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId);
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && e.buttons === 0) return;
    moveTo(e.clientX);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!run) return;
    const step = run.tEnd / (e.shiftKey ? 10 : 100);
    const c = cursor ?? 0;
    let n: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') n = c + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') n = c - step;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = run.tEnd;
    else if (e.key === 'PageUp') n = c + run.tEnd / NX;
    else if (e.key === 'PageDown') n = c - run.tEnd / NX;
    if (n === null) return;
    e.preventDefault();
    setCursor(Math.max(0, Math.min(run.tEnd, n)));
  };

  const grid: JSX.Element[] = [];
  for (let i = 1; i < NX; i++) grid.push(<line key={`x${i}`} x1={(i * W) / NX} y1={0} x2={(i * W) / NX} y2={H} className={i === NX / 2 ? s.axis : s.gridLine} />);
  for (let j = 1; j < NY; j++) grid.push(<line key={`y${j}`} x1={0} y1={(j * H) / NY} x2={W} y2={(j * H) / NY} className={j === NY / 2 ? s.axis : s.gridLine} />);

  const ids = { tEnd: `${uid}-t`, dt: `${uid}-dt` };

  return (
    <div className={s.scope}>
      <div className={s.controls}>
        <div className={s.field}>
          <label htmlFor={ids.tEnd}>Süre</label>
          <div className={s.inputRow}>
            <input id={ids.tEnd} inputMode="decimal" autoComplete="off" spellCheck={false} value={tEndText} onChange={(e) => setTEndText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') start(); }} />
            <span className={s.unit} aria-hidden>s</span>
          </div>
        </div>
        <div className={s.field}>
          <label htmlFor={ids.dt}>Adım</label>
          <div className={s.inputRow}>
            <input id={ids.dt} inputMode="decimal" autoComplete="off" spellCheck={false} value={dtText} onChange={(e) => setDtText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') start(); }} />
            <span className={s.unit} aria-hidden>s</span>
          </div>
        </div>
        <div className={s.buttons}>
          <Button variant="primary" onClick={start} disabled={busy}>{busy ? 'Hesaplanıyor…' : run ? 'Yeniden çalıştır' : 'Zaman analizini çalıştır'}</Button>
          <Button onClick={applySuggestion} title={`Önerilen: süre ${fmtSI(suggestion.tEnd, 's')}, adım ${fmtSI(suggestion.dt, 's')}`}>Önerilen ayar</Button>
        </div>
      </div>
      <p className={s.hint}>
        Örnek yazım: 20m = 20 ms, 10µ (ya da 10u) = 10 µs. Önerilen: süre {fmtSI(suggestion.tEnd, 's')}, adım {fmtSI(suggestion.dt, 's')}
        {' '}(kare dalganın 3 periyodu; adım en kısa yarım periyodun en fazla 1/20'si).
      </p>

      <div className={s.chans} role="group" aria-label="Kanallar">
        {[0, 1, 2, 3].map((k) => {
          const tr = traces.find((x) => x.k === k);
          const selId = `${uid}-c${k}`, divId = `${uid}-d${k}`;
          const unit = channels[k] ? signalUnit(channels[k] as string) : 'V';
          return (
            <div key={k} className={s.chan}>
              <div className={s.chanHead}>
                <Swatch k={k} />
                <label htmlFor={selId} className={s.chanName}>Kanal {k + 1} <span className={s.muted}>({CH_PATTERN[k]})</span></label>
              </div>
              <select id={selId} className={s.select} value={channels[k]} onChange={(e) => setChannels((chs) => chs.map((x, i) => (i === k ? e.target.value : x)))}>
                <option value="">Kapalı</option>
                {GROUPS.map((g) => {
                  const opts = options.filter((o) => o.group === g);
                  return opts.length ? <optgroup key={g} label={g}>{opts.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}</optgroup> : null;
                })}
              </select>
              {channels[k] && (
                <div className={s.chanRow}>
                  <label htmlFor={divId} className={s.muted}>{unit}/div</label>
                  <select id={divId} className={`${s.select} ${s.small}`} value={divs[k]} onChange={(e) => setDivs((d) => d.map((x, i) => (i === k ? Number(e.target.value) : x)))}>
                    <option value={0}>Otomatik{tr && !divs[k] ? ` (${fmtSI(tr.perDiv, unit)})` : ''}</option>
                    {DIV_CHOICES.map((v) => <option key={v} value={v}>{fmtSI(v, unit)}</option>)}
                  </select>
                  {tr && tAt !== null && <span className={s.value}>{fmtSI(tr.data[ci], unit)}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && <div className={s.error} role="alert">{error}</div>}
      {stale && <p className={s.stale} role="status">Devre değişti: ekrandaki eğriler önceki devreye ait. Güncellemek için “Yeniden çalıştır”a bas.</p>}

      <div className={s.screenWrap}>
        <svg ref={svgRef} className={s.screen} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
          tabIndex={run ? 0 : -1} role="slider"
          aria-label="Osiloskop ekranı: imleci oklarla taşı, Home başa, End sona"
          aria-valuemin={0} aria-valuemax={tEnd || 1} aria-valuenow={tAt ?? 0}
          aria-valuetext={run ? readout : 'Henüz zaman analizi çalıştırılmadı'}
          aria-disabled={!run}
          onPointerDown={onPointer} onPointerMove={onPointer} onKeyDown={onKey}>
          <defs><clipPath id={clipId}><rect x={0} y={0} width={W} height={H} /></clipPath></defs>
          <rect x={0} y={0} width={W} height={H} className={s.bg} />
          {grid}
          <g clipPath={`url(#${clipId})`}>
            {traces.map((tr) => {
              const pts = run!.tr.t.map((t, i) => `${xOf(t).toFixed(1)},${yOf(tr.data[i], tr.perDiv, tr.center).toFixed(1)}`).join(' ');
              return <polyline key={tr.k} points={pts} className={s.trace} style={{ stroke: CH_COLOR[tr.k] }} strokeDasharray={CH_DASH[tr.k]} vectorEffect="non-scaling-stroke" />;
            })}
          </g>
          {/* Kanalların 0 seviyesi işaretleri (numaralı) */}
          {traces.map((tr) => {
            const y = Math.max(14, Math.min(H - 14, yOf(0, tr.perDiv, tr.center)));
            return (
              <g key={`m${tr.k}`} transform={`translate(${tr.k * 30} ${y})`}>
                <path d="M0 -13H18L28 0L18 13H0Z" style={{ fill: CH_COLOR[tr.k] }} />
                <text x={11} y={8} textAnchor="middle" className={s.markText}>{tr.k + 1}</text>
              </g>
            );
          })}
          {tAt !== null && (
            <g>
              <line x1={xOf(tAt)} y1={0} x2={xOf(tAt)} y2={H} className={s.cursor} vectorEffect="non-scaling-stroke" />
              {traces.map((tr) => {
                const y = yOf(tr.data[ci], tr.perDiv, tr.center);
                return y >= 0 && y <= H ? <circle key={`c${tr.k}`} cx={xOf(tAt)} cy={y} r={6} className={s.dot} style={{ stroke: CH_COLOR[tr.k] }} /> : null;
              })}
            </g>
          )}
          {!run && <text x={W / 2} y={H / 2} textAnchor="middle" className={s.empty}>“Zaman analizini çalıştır” ile başlat</text>}
        </svg>
      </div>

      <div className={s.readout} aria-live="polite">
        {run ? (
          <>
            <span><strong>Zaman/div:</strong> {fmtSI(run.tEnd / NX, 's')}</span>
            {traces.map((tr) => (
              <span key={tr.k}><Swatch k={tr.k} /> <strong>K{tr.k + 1}:</strong> {fmtSI(tr.perDiv, tr.unit)}/div · {tr.label}</span>
            ))}
            {tAt !== null && <span><strong>İmleç:</strong> {readout}</span>}
          </>
        ) : <span className={s.muted}>Kanal seç, süre ve adımı ayarla, sonra çalıştır. Voltmetre ve ampermetreler kendiliğinden kanal olur.</span>}
      </div>
      {run && (
        <p className={s.hint}>
          Not: zaman analizi geri Euler yöntemiyle {Math.round(run.tEnd / run.dt).toLocaleString('tr-TR')} adımda yapıldı;
          kondansatörler V0 başlangıç gerilimiyle (verilmezse 0 V), bobinler 0 A ile başlar. Yanan ya da atan parçalar sonda da öyle görünür.
        </p>
      )}
    </div>
  );
}
