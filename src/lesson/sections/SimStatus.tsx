/** Motor hatası ve eleman uyarıları (metinle; renk tek başına anlam taşımaz). */
import { Callout } from '@/ui';
import type { DCResult } from '@/engine';
import type { LabCircuit } from '@/lab';
import s from '../lesson.module.css';

export function SimStatus({ result, circuit }: { result: DCResult; circuit: LabCircuit }) {
  if (!result.ok) {
    return (
      <Callout tone="warn" title="Devre çözülemedi">
        {result.error.message}
      </Callout>
    );
  }
  const labelOf = (id: string) => circuit.components.find((c) => c.id === id)?.label ?? id;
  const issues = Object.entries(result.elements).filter(([, e]) => e.status !== 'ok' && e.messages.length);
  if (!issues.length && !result.warnings.length) return null;
  return (
    <div className={s.issues}>
      {issues.map(([id, e]) => (
        <Callout key={id} tone={e.status === 'burnt' ? 'danger' : 'warn'} title={`${labelOf(id)}: ${e.status === 'burnt' ? 'yandı' : 'uyarı'}`}>
          {e.messages.join(' ')}
        </Callout>
      ))}
      {result.warnings.map((w, i) => (
        <Callout key={`w${i}`} tone="warn" title="Uyarı">{w.message}</Callout>
      ))}
    </div>
  );
}
