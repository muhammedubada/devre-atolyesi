/**
 * Komut paleti: Ctrl+K / ⌘K ile açılır. Dersler, bölümler, görevler, deneyler, parçalar,
 * hesap araçları, hedefler ve ekranlar arasında Türkçe karakter duyarsız bulanık arama.
 * Erişilebilirlik: dialog + combobox/listbox (aria-activedescendant), odak tuzağı, Esc ile kapanır.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { lessons, tasks, experiments, parts, roadmap } from '@/content';
import { TOOLS } from '@/tools/registry';
import { useFeatures } from '../store';
import { SCREENS } from '../screens';
import { buildIndex, search, KIND_LABEL, type PaletteItem } from './searchIndex';
import { usePalette, isMac } from './usePalette';
import { IconSearch } from '../icons';
import s from './palette.module.css';

let cachedIndex: PaletteItem[] | null = null;
function getIndex() {
  if (!cachedIndex) cachedIndex = buildIndex({ screens: SCREENS, lessons, tasks, experiments, parts, roadmap, tools: TOOLS });
  return cachedIndex;
}

/** Ctrl+K / ⌘K kısayolunu dinler ve paleti çizer. Shell içinde bir kez bulunmalı. */
export function CommandPalette() {
  const { open, setOpen, toggle } = usePalette();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLocaleLowerCase('en') === 'k') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  if (!open) return null;
  return <PaletteDialog onClose={() => setOpen(false)} />;
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const recent = useFeatures((x) => x.recent);
  const pushRecent = useFeatures((x) => x.pushRecent);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const listId = `pl-${uid}`;
  const titleId = `pt-${uid}`;
  const optId = (i: number) => `po-${uid}-${i}`;

  const results = useMemo(() => search(getIndex(), query, { recent }), [query, recent]);
  const empty = !query.trim();
  const recentCount = empty ? results.filter((r) => recent.includes(r.id)).length : 0;

  useEffect(() => { setActive(0); }, [query]);

  // Açılışta odak girişe; kapanınca önceki öğeye geri
  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      const el = returnFocus.current;
      if (el && document.contains(el)) el.focus({ preventScroll: true });
    };
  }, []);

  // Etkin seçeneği görünür alanda tut
  useEffect(() => {
    document.getElementById(optId(active))?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, results]);

  const go = (item: PaletteItem | undefined) => {
    if (!item) return;
    pushRecent(item.id);
    returnFocus.current = null; // yeni sayfada odak sayfanın kendisine kalsın
    onClose();
    navigate(item.to);
  };

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    const n = results.length;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); if (n) setActive((a) => (a + 1) % n); break;
      case 'ArrowUp': e.preventDefault(); if (n) setActive((a) => (a - 1 + n) % n); break;
      case 'PageDown': e.preventDefault(); if (n) setActive((a) => Math.min(n - 1, a + 8)); break;
      case 'PageUp': e.preventDefault(); if (n) setActive((a) => Math.max(0, a - 8)); break;
      case 'Enter': e.preventDefault(); go(results[active]); break;
      default:
    }
  };

  const onDialogKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (query) setQuery('');
      else onClose();
      return;
    }
    if (e.key === 'Tab') {
      // Odak tuzağı: diyalogdaki odaklanabilir öğeler arasında döner
      const f = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('input, button:not([disabled])') ?? []);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i === f.length - 1 ? 0 : i + 1;
      e.preventDefault();
      f[next].focus();
    }
  };

  const shortcut = isMac() ? '⌘K' : 'Ctrl+K';

  return (
    <div className={s.backdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} className={s.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onDialogKey}>
        <h2 id={titleId} className="visually-hidden">Ara ve git</h2>
        <div className={s.searchRow}>
          <span className={s.searchIcon}><IconSearch /></span>
          <input
            ref={inputRef}
            className={s.input}
            type="text"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? optId(active) : undefined}
            aria-label="Ara: ders, bölüm, görev, deney, parça, hesap aracı, hedef ya da ekran"
            aria-describedby={`${titleId}-help`}
            placeholder="Ders, görev, parça, araç ara…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKey}
          />
          <button type="button" className={s.close} onClick={onClose} aria-label="Aramayı kapat">
            <kbd>Esc</kbd>
          </button>
        </div>

        {empty && <div className={s.groupLabel} aria-hidden="true">{recentCount ? 'Son açılanlar ve ekranlar' : 'Ekranlar'}</div>}

        <ul id={listId} ref={listRef} className={s.list} role="listbox" aria-label="Sonuçlar">
          {results.map((r, i) => (
            <li
              key={r.id}
              id={optId(i)}
              role="option"
              aria-selected={i === active}
              className={`${s.option} ${i === active ? s.optionActive : ''}`}
              onMouseMove={() => { if (i !== active) setActive(i); }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(r)}
            >
              <span className={s.optMain}>
                <span className={s.optTitle}>{r.title}</span>
                {r.subtitle && <span className={s.optSub}>{r.subtitle}</span>}
              </span>
              <span className={s.kind}>{empty && recent.includes(r.id) ? 'Son' : KIND_LABEL[r.kind]}</span>
            </li>
          ))}
        </ul>
        {!results.length && <p className={s.none}>“{query}” için sonuç yok. Daha kısa ya da farklı bir sözcük dene.</p>}

        <div className={s.foot} id={`${titleId}-help`}>
          <span><kbd>↑</kbd> <kbd>↓</kbd> gez</span>
          <span><kbd>Enter</kbd> aç</span>
          <span><kbd>Esc</kbd> kapat</span>
          <span className={s.footRight}><kbd>{shortcut}</kbd> her yerden açar</span>
        </div>
        <div className="visually-hidden" aria-live="polite" aria-atomic="true">
          {empty ? '' : results.length ? `${results.length} sonuç` : 'Sonuç yok'}
        </div>
      </div>
    </div>
  );
}
