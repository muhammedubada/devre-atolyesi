/** GEÇİCİ YER TUTUCU: Ajan 3 (devre editörü) bu bileşeni gerçek SVG çizimiyle değiştirecek. Sözleşme: ./types.ts CircuitViewProps */
import type { CircuitViewProps } from './types';
export function CircuitView({ ariaLabel, height = 240 }: CircuitViewProps) {
  return <div role="img" aria-label={ariaLabel} style={{ height, border: '1px dashed var(--border-strong)', borderRadius: 8, display: 'grid', placeItems: 'center', color: 'var(--ink-3)' }}>Devre çizimi (hazırlanıyor)</div>;
}
