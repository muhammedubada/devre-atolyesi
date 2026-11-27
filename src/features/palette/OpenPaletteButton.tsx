import { usePalette, isMac } from './usePalette';
import { IconSearch } from '../icons';
import s from './palette.module.css';

/**
 * Komut paletini açan görünür düğme (ör. kenar çubuğu ya da üst çubuk için).
 * compact: yalnızca simge (telefon üst çubuğu için), erişilebilir adı yine "Ara".
 */
export function OpenPaletteButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const setOpen = usePalette((x) => x.setOpen);
  const sc = isMac() ? '⌘K' : 'Ctrl+K';
  return (
    <button
      type="button"
      className={`${compact ? s.trigCompact : s.trig} ${className ?? ''}`}
      onClick={() => setOpen(true)}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      aria-label={compact ? `Ara (${sc})` : undefined}
    >
      <IconSearch />
      {!compact && (
        <>
          <span className={s.trigText}>Ara</span>
          <kbd className={s.trigKbd} aria-hidden="true">{sc}</kbd>
        </>
      )}
    </button>
  );
}
