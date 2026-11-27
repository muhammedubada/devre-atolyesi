/**
 * IEC şema sembolleri. Yerel koordinatlarda (px) çizilir: rot 0, pin 0 = (0,0), iki uçlularda pin 1 = (80,0).
 * Çağıran taraf `partTransform` ile konumlar/döndürür/aynalar; pin konumları geometry.ts ile birebir aynıdır.
 * Metinler (etiket, değer, V/A harfleri) burada çizilmez: döndürmede ters dönmesinler diye Schematic.tsx'te.
 */
import type { ElementKind } from '@/engine/types';
import type { PlacedComponent } from '../types';
import { U } from './catalog';
import s from '../schematic.module.css';

export interface SymbolState {
  /** 0..1 (LED, lamba) */
  brightness?: number;
  /** MOSFET kanalı oluştu mu / BJT iletimde mi */
  on?: boolean;
  /** Röle kontağı kapalı mı (verilmezse parametresiz: açık) */
  closed?: boolean;
  /** Sigorta attı mı */
  blown?: boolean;
  /** Buzzer ses / motor dönüş düzeyi (0..1+) */
  level?: number;
}

/** LED rengi → tema değişkeni (sabit renk yok) */
export const LED_VAR = ['var(--danger)', 'var(--ok)', 'var(--focus)', 'var(--ink-3)', 'var(--warn)'];

export function partTransform(c: Pick<PlacedComponent, 'x' | 'y' | 'rot' | 'flip'>): string {
  return `translate(${c.x * U} ${c.y * U}) rotate(${c.rot})${c.flip ? ' scale(-1 1)' : ''}`;
}

/** Artı işareti (metin değil, çizgi: döndürmeden etkilenmez) */
const Plus = ({ x, y }: { x: number; y: number }) => <path className={s.thin} d={`M${x - 4} ${y}h8M${x} ${y - 4}v8`} />;

function DiodeBase({ cathode }: { cathode?: JSX.Element }) {
  return (
    <>
      <path d="M0 0H30M50 0H80" />
      <path d="M30 -10L50 0L30 10Z" className={s.solidFill} />
      {cathode ?? <path d="M50 -10V10" />}
    </>
  );
}

export function PartSymbol({ kind, params, state }: { kind: ElementKind; params: Record<string, number>; state?: SymbolState }) {
  const b = Math.max(0, Math.min(1, state?.brightness ?? 0));
  switch (kind) {
    case 'resistor':
      return <g><path d="M0 0H22M58 0H80" /><rect x={22} y={-7} width={36} height={14} className={s.bodyFill} /></g>;
    case 'capacitor':
      return <g><path d="M0 0H36M44 0H80" /><path d="M36 -14V14M44 -14V14" className={s.plate} /></g>;
    case 'inductor':
      return <g><path d="M0 0H20M60 0H80" /><path d="M20 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0" /></g>;
    case 'vsource':
      return (
        <g>
          <path d="M0 0H36M44 0H80" />
          <path d="M36 -15V15" />
          <path d="M44 -8V8" className={s.plate} />
          <Plus x={24} y={-11} />
        </g>
      );
    case 'ground':
      return <g><path d="M0 0V10M-12 10H12M-8 15H8M-4 20H4" /></g>;
    case 'diode':
      return <g><DiodeBase /></g>;
    case 'schottky':
      return <g><DiodeBase cathode={<path d="M55 -7V-10H50V10H45V7" />} /></g>;
    case 'zener':
      return <g><DiodeBase cathode={<path d="M45 -13L50 -10V10L55 13" />} /></g>;
    case 'led': {
      const col = LED_VAR[params.color ?? 0] ?? LED_VAR[0];
      return (
        <g>
          {b > 0.01 && <circle cx={40} cy={0} r={18} style={{ fill: col, opacity: 0.12 + 0.4 * b }} className={s.noStroke} />}
          <path d="M0 0H30M50 0H80M50 -10V10" />
          <path d="M30 -10L50 0L30 10Z" style={b > 0.01 ? { fill: col, fillOpacity: 0.35 + 0.65 * b } : undefined} className={b > 0.01 ? undefined : s.bodyFill} />
          <path className={s.thin} d="M40 -13L47 -20M43 -20H47V-16M47 -11L54 -18M50 -18H54V-14" />
        </g>
      );
    }
    case 'load':
      return (
        <g>
          {b > 0.01 && <circle cx={40} cy={0} r={13} style={{ fill: 'var(--warn)', opacity: 0.15 + 0.6 * Math.min(1, b) }} className={s.noStroke} />}
          <path d="M0 0H27M53 0H80" />
          <circle cx={40} cy={0} r={13} className={b > 0.01 ? undefined : s.bodyFill} />
          <path d="M30.8 -9.2L49.2 9.2M30.8 9.2L49.2 -9.2" />
        </g>
      );
    case 'switch': {
      const closed = !!params.closed;
      return (
        <g>
          <path d="M0 0H26M54 0H80" />
          <circle cx={26} cy={0} r={2.5} className={s.solidFill} />
          <circle cx={54} cy={0} r={2.5} className={s.bodyFill} />
          <path d={closed ? 'M26 0L55 -3' : 'M26 0L52 -15'} className={closed ? s.live : undefined} />
        </g>
      );
    }
    case 'button': {
      const pressed = !!params.pressed;
      const y = pressed ? -3 : -11;
      return (
        <g>
          <path d="M0 0H26M54 0H80" />
          <circle cx={26} cy={0} r={2.5} className={s.solidFill} />
          <circle cx={54} cy={0} r={2.5} className={s.solidFill} />
          <path d={`M22 ${y}H58`} className={pressed ? s.live : undefined} />
          <path className={s.thin} d={`M40 ${y}V${y - 10}M34 ${y - 10}H46`} />
        </g>
      );
    }
    case 'voltmeter':
    case 'ammeter':
      return (
        <g>
          <path d="M0 0H26M54 0H80" />
          <circle cx={40} cy={0} r={14} className={s.bodyFill} />
          <Plus x={16} y={-9} />
        </g>
      );
    case 'nmos': {
      const on = !!state?.on;
      return (
        <g>
          <path d="M0 0H14M14 -14V14" />
          {on ? <path d="M21 -17V17" className={s.live} /> : <path d="M21 -17V-9M21 -4V4M21 9V17" />}
          <path d="M21 -12H40V-40M21 12H40V40M40 12V0H23" />
          <path d="M22 0L29 -4V4Z" className={s.solidFill} />
        </g>
      );
    }
    case 'npn':
    case 'pnp': {
      const on = !!state?.on;
      const npn = kind === 'npn';
      return (
        <g>
          <circle cx={25} cy={0} r={19} className={s.thin} />
          <path d="M0 0H14" />
          <path d="M14 -13V13" className={on ? `${s.plate} ${s.live}` : s.plate} />
          {/* Üst bacak: npn kollektör, pnp emiter; alt bacak: npn emiter, pnp kollektör */}
          <path d="M14 -6L40 -22V-40M14 6L40 22V40" />
          {npn
            ? <path d="M36.1 19.8L27.2 19.2L31.2 12.3Z" className={s.solidFill} />
            : <path d="M20.5 -10.7L29.4 -11.3L25.4 -18.2Z" className={s.solidFill} />}
        </g>
      );
    }
    case 'pmos': {
      const on = !!state?.on;
      return (
        <g>
          <path d="M0 0H14M14 -14V14" />
          {on ? <path d="M21 -17V17" className={s.live} /> : <path d="M21 -17V-9M21 -4V4M21 9V17" />}
          <path d="M21 -12H40V-40M21 12H40V40M40 -12V0H23" />
          <path d="M30 0L23 -4V4Z" className={s.solidFill} />
        </g>
      );
    }
    case 'potentiometer':
      return (
        <g>
          <path d="M0 0H22M58 0H80" />
          <rect x={22} y={-7} width={36} height={14} className={s.bodyFill} />
          <path d="M40 -40V-14" />
          <path d="M40 -8L35.5 -16H44.5Z" className={s.solidFill} />
        </g>
      );
    case 'isource':
      return (
        <g>
          <path d="M0 0H26M54 0H80" />
          <circle cx={40} cy={0} r={14} className={s.bodyFill} />
          <path d="M50 0H33" />
          <path d="M29 0L36 -4.5V4.5Z" className={s.solidFill} />
        </g>
      );
    case 'pulse':
      return (
        <g>
          <path d="M0 0H26M54 0H80" />
          <circle cx={40} cy={0} r={14} className={s.bodyFill} />
          <path className={s.thin} d="M31 5H35V-5H40V5H45V-5H49" />
          <Plus x={18} y={-11} />
        </g>
      );
    case 'fuse': {
      const blown = !!state?.blown;
      return (
        <g>
          <path d="M0 0H22M58 0H80" />
          <rect x={22} y={-6} width={36} height={12} className={s.bodyFill} />
          {blown ? <path d="M22 0H33L36 -4M58 0H47L44 4" className={s.thin} /> : <path d="M22 0H58" className={s.thin} />}
        </g>
      );
    }
    case 'relay': {
      const closed = !!state?.closed;
      return (
        <g>
          <path d="M0 0H20V14M0 80H20V66" />
          <rect x={10} y={14} width={20} height={52} className={s.bodyFill} />
          <path d="M10 58L30 22" className={s.thin} />
          <path d="M80 0H62V22M80 80H62V58" />
          <circle cx={62} cy={22} r={2.5} className={s.solidFill} />
          <circle cx={62} cy={58} r={2.5} className={s.bodyFill} />
          <path d={closed ? 'M62 22L60 57' : 'M62 22L48 54'} className={closed ? s.live : undefined} />
          <path d={closed ? 'M30 40H60' : 'M30 40H55'} className={s.thin} strokeDasharray="3 3" />
        </g>
      );
    }
    case 'ecap':
      return (
        <g>
          <path d="M0 0H36M45 0H80" />
          <path d="M36 -14V14" className={s.plate} />
          <path d="M49 -14Q42 0 49 14" className={s.plate} />
          <Plus x={24} y={-11} />
        </g>
      );
    case 'buzzer': {
      const lv = state?.level ?? 0;
      return (
        <g>
          <path d="M0 0H28M52 0H80" />
          <path d="M27 4H53A13 13 0 0 0 27 4Z" className={lv > 0.05 ? s.liveFill : s.bodyFill} />
          {lv > 0.05 && <path className={`${s.thin} ${s.live}`} d="M33 -14A9 9 0 0 1 47 -14M29 -18A14 14 0 0 1 51 -18" />}
          <Plus x={16} y={-11} />
        </g>
      );
    }
    case 'motor': {
      const lv = state?.level ?? 0;
      return (
        <g>
          <path d="M0 0H26M54 0H80" />
          <circle cx={40} cy={0} r={14} className={s.bodyFill} />
          {lv > 0.05 && <path className={`${s.thin} ${s.live}`} d="M29 -15A17 17 0 0 1 51 -15M51 -15L50 -10M51 -15L46 -16" />}
        </g>
      );
    }
    default:
      return <rect x={0} y={-8} width={80} height={16} />;
  }
}
