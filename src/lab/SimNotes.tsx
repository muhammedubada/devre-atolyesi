/** Simülasyon hata şeridi ve parça durum listesi (renk + metin) */
import type { LabCircuit } from './types';
import type { SimFrame } from './sim';
import { statusWord } from './Schematic';
import s from './view.module.css';

export function SimNotes({ frame, circuit }: { frame: SimFrame | null; circuit: LabCircuit }) {
  if (!frame) return null;
  if (!frame.ok) {
    return (
      <div className={`${s.strip} ${s.stripError}`} role="status">
        <span className={s.stripIcon} aria-hidden>!</span>
        <span><strong>Simülasyon çalışmadı.</strong> {frame.error?.message}</span>
      </div>
    );
  }
  const bad = circuit.components
    .map((c) => ({ c, r: frame.el[c.id] }))
    .filter((x) => x.r && x.r.status !== 'ok');
  const warnings = frame.warnings ?? [];
  if (!bad.length && !warnings.length) return null;
  return (
    <div aria-live="polite">
      {warnings.map((w, i) => (
        <div key={i} className={`${s.strip} ${s.stripWarn}`} style={{ marginBottom: 4 }}>
          <span className={s.stripIcon} aria-hidden>!</span><span>{w.message}</span>
        </div>
      ))}
      {bad.length > 0 && (
        <ul className={s.statusList}>
          {bad.map(({ c, r }) => (
            <li key={c.id} className={s.statusItem}>
              <span className={`${s.statusTag} ${r.status === 'burnt' ? s.tagBurnt : s.tagWarn}`}>{r.status === 'burnt' ? statusWord(c.kind, 'burnt') : 'SINIRDA'}</span>
              <span className={s.statusName}>{c.label ?? c.id}</span>
              <span className={s.statusMsg}>{r.messages.join(' ') || (r.status === 'burnt' ? 'Parça yandı.' : '')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
