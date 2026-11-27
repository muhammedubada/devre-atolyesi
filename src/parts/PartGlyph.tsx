/**
 * Parçanın şema sembolü. `kind` editördeki bir ElementKind ise editörün IEC sembolü (lab/parts/Symbol)
 * aynen kullanılır; değilse kategoriye göre kesik çizgili genel bir gösterim çizilir ve
 * "editörde sembolü yok" diye yazılır (sembol uydurulmaz).
 */
import type { ElementKind } from '@/engine/types';
import type { Part } from '@/schema/content';
import { PartSymbol } from '@/lab/parts/Symbol';
import { PARTS } from '@/lab/parts/catalog';
import sc from '@/lab/schematic.module.css';
import { cx } from '@/ui';
import s from './parts.module.css';

export function editorKind(kind: string | undefined): ElementKind | null {
  return kind && Object.prototype.hasOwnProperty.call(PARTS, kind) ? (kind as ElementKind) : null;
}

/** Editördeki adı (ör. "Direnç"), yoksa null */
export function editorKindName(kind: string | undefined): string | null {
  const k = editorKind(kind);
  return k ? PARTS[k].name : null;
}

function Placeholder({ category }: { category: Part['category'] }) {
  // Yerel koordinat: 0..80 × −20..20. Bilerek kesik çizgi: gerçek sembol değil.
  switch (category) {
    case 'modul':
      return (
        <g className={s.phStroke}>
          <rect x={16} y={-22} width={48} height={44} rx={2} />
          <path d="M4 -12H16M4 0H16M4 12H16M64 -12H76M64 0H76M64 12H76" />
        </g>
      );
    case 'baglanti':
      return (
        <g className={s.phStroke}>
          <rect x={26} y={-22} width={28} height={44} rx={2} />
          <path d="M8 -11H32M8 11H32" />
          <circle cx={36} cy={-11} r={3} />
          <circle cx={36} cy={11} r={3} />
        </g>
      );
    default:
      return (
        <g className={s.phStroke}>
          <path d="M0 0H22M58 0H80" />
          <rect x={22} y={-12} width={36} height={24} rx={2} />
        </g>
      );
  }
}

export function PartGlyph({ part, size = 'card' }: { part: Part; size?: 'card' | 'large' }) {
  const k = editorKind(part.kind);
  if (k) {
    const b = PARTS[k].box;
    const pad = 8;
    const w = b.x1 - b.x0 + 2 * pad;
    const h = b.y1 - b.y0 + 2 * pad;
    return (
      <figure className={cx(s.glyph, size === 'large' && s.glyphLarge)}>
        <svg viewBox={`${b.x0 - pad} ${b.y0 - pad} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${part.name}: şema sembolü (${PARTS[k].name})`}>
          <g className={sc.sym}>
            <PartSymbol kind={k} params={PARTS[k].defaults} />
          </g>
          {(k === 'voltmeter' || k === 'ammeter') && (
            <text x={40} y={5} textAnchor="middle" className={sc.meterLetter}>{k === 'voltmeter' ? 'V' : 'A'}</text>
          )}
        </svg>
      </figure>
    );
  }
  return (
    <figure className={cx(s.glyph, s.glyphPh, size === 'large' && s.glyphLarge)}>
      <svg viewBox="-8 -30 96 60" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${part.name}: editörde sembolü yok, genel gösterim`}>
        <Placeholder category={part.category} />
      </svg>
      <figcaption className={s.phCaption}>Editörde sembolü yok</figcaption>
    </figure>
  );
}
