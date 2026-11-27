/**
 * Parça kütüphanesi (/parcalar). Kategori filtresi ve arama, kart ızgarası, ayrıntı paneli.
 * Durum adres çubuğunda: ?parca=<id>&kategori=<kategori>&q=<arama> (paylaşılabilir, geri tuşu çalışır).
 * Geniş ekranda ayrıntı ızgaranın yanında yapışkan paneldir; dar ekranda listenin yerini alır.
 */
import { useEffect, useMemo, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { parts } from '@/content';
import type { Part } from '@/schema/content';
import { useProgress } from '@/store/progress';
import { Eyebrow, Callout, cx } from '@/ui';
import { CATEGORY_LABEL, categoryCounts, filterParts, isCategory, presentCategories, type PartCategory } from './filter';
import { PartGlyph, editorKindName } from './PartGlyph';
import s from './parts.module.css';

function withParams(params: URLSearchParams, patch: Record<string, string | null>): string {
  const next = new URLSearchParams(params);
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === '') next.delete(k);
    else next.set(k, v);
  }
  const str = next.toString();
  return str ? `?${str}` : '';
}

export function PartsScreen() {
  const touch = useProgress((x) => x.touch);
  useEffect(() => touch('/parcalar', 'Parça kütüphanesi'), [touch]);

  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const catParam = params.get('kategori');
  const category: PartCategory | null = isCategory(catParam) ? catParam : null;
  const selectedId = params.get('parca');
  const selected = selectedId ? parts.find((p) => p.id === selectedId) : undefined;

  const cats = useMemo(() => presentCategories(parts), []);
  const counts = useMemo(() => categoryCounts(parts, query), [query]);
  const list = useMemo(() => filterParts(parts, { category, query }), [category, query]);

  const setParam = (patch: Record<string, string | null>, replace = true) =>
    setParams(new URLSearchParams(withParams(params, patch).slice(1)), { replace });

  /* Odak yönetimi: seçilince başlığa, kapatılınca karta */
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cardRefs = useRef(new Map<string, HTMLAnchorElement>());
  const prevSelected = useRef<string | null>(selectedId);
  useEffect(() => {
    const prev = prevSelected.current;
    prevSelected.current = selectedId;
    if (selectedId && selectedId !== prev) headingRef.current?.focus({ preventScroll: false });
    else if (!selectedId && prev) cardRefs.current.get(prev)?.focus();
  }, [selectedId]);

  const closeTo = withParams(params, { parca: null }) || '?';
  const onDetailKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setParam({ parca: null }, false);
    }
  };

  const idx = selected ? list.findIndex((p) => p.id === selected.id) : -1;
  const prev = idx > 0 ? list[idx - 1] : undefined;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : undefined;

  return (
    <div className={s.page}>
      <header className={s.head}>
        <Eyebrow>Parça kütüphanesi</Eyebrow>
        <h1>Kartındaki parçalar</h1>
        <p className={s.lead}>Şemadaki sembolü, masadaki gerçek hali ve hangi işte kullanıldığı. Bir karta dokun, ayrıntısı açılsın.</p>
      </header>

      <div className={s.toolbar} role="search">
        <label className={s.search}>
          <span className="visually-hidden">Parça ara</span>
          <svg viewBox="0 0 24 24" aria-hidden className={s.searchIcon}>
            <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5" />
          </svg>
          <input
            type="search"
            value={query}
            placeholder="Ara: pull-up, 0805, ters polarite…"
            onChange={(e) => setParam({ q: e.target.value })}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className={s.chips} role="group" aria-label="Kategori">
          <button type="button" className={s.chip} aria-pressed={!category} onClick={() => setParam({ kategori: null })}>
            Tümü <span className={s.chipCount}>{counts.all}</span>
          </button>
          {cats.map((c) => (
            <button key={c} type="button" className={s.chip} aria-pressed={category === c} onClick={() => setParam({ kategori: category === c ? null : c })}>
              {CATEGORY_LABEL[c]} <span className={s.chipCount}>{counts[c]}</span>
            </button>
          ))}
        </div>
      </div>

      <p className={s.count} aria-live="polite">
        <span className="num">{list.length}</span> parça
        {category && <> · {CATEGORY_LABEL[category]}</>}
        {query.trim() && <> · “{query.trim()}” araması</>}
      </p>

      <div className={cx(s.layout, selectedId && s.layoutDetail)}>
        <div className={s.listCol}>
          {list.length === 0 ? (
            <div className={s.empty}>
              <p>Bu aramaya uyan parça yok.</p>
              <button type="button" className={s.linkBtn} onClick={() => setParam({ q: null, kategori: null })}>Aramayı ve filtreyi temizle</button>
            </div>
          ) : (
            <ul className={s.grid} aria-label="Parçalar">
              {list.map((p) => (
                <li key={p.id}>
                  <Link
                    ref={(el) => {
                      if (el) cardRefs.current.set(p.id, el);
                      else cardRefs.current.delete(p.id);
                    }}
                    to={{ search: withParams(params, { parca: p.id }) }}
                    className={s.card}
                    aria-current={p.id === selectedId ? 'true' : undefined}
                  >
                    <PartGlyph part={p} />
                    <span className={s.cardBody}>
                      <span className={s.cardCat}>{CATEGORY_LABEL[p.category]}</span>
                      <span className={s.cardName}>{p.name}</span>
                      {p.uses.length > 0 && (
                        <span className={s.cardUses}>
                          {p.uses.slice(0, 2).map((u) => u.task).join(' · ')}
                          {p.uses.length > 2 && ` · +${p.uses.length - 2}`}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {selectedId && (
          <aside className={s.detail} aria-labelledby="parca-baslik" onKeyDown={onDetailKey}>
            <div className={s.detailNav}>
              <Link to={{ search: closeTo }} className={s.back}>
                <span aria-hidden>←</span> Listeye dön
              </Link>
              {selected && (
                <span className={s.pager}>
                  {prev ? (
                    <Link to={{ search: withParams(params, { parca: prev.id }) }} replace aria-label={`Önceki parça: ${prev.name}`}>‹ Önceki</Link>
                  ) : (
                    <span aria-hidden className={s.pagerOff}>‹ Önceki</span>
                  )}
                  {next ? (
                    <Link to={{ search: withParams(params, { parca: next.id }) }} replace aria-label={`Sonraki parça: ${next.name}`}>Sonraki ›</Link>
                  ) : (
                    <span aria-hidden className={s.pagerOff}>Sonraki ›</span>
                  )}
                </span>
              )}
            </div>
            {selected ? (
              <PartDetail part={selected} headingRef={headingRef} />
            ) : (
              <div>
                <h2 id="parca-baslik" ref={headingRef} tabIndex={-1}>Parça bulunamadı</h2>
                <Callout tone="warn">“{selectedId}” adında bir parça kütüphanede yok.</Callout>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon?: JSX.Element; children: ReactNode }) {
  return (
    <section className={s.section}>
      <h3 className={s.sectionTitle}>
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}

const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={s.secIcon}>
    <path d={d} />
  </svg>
);

function PartDetail({ part, headingRef }: { part: Part; headingRef: RefObject<HTMLHeadingElement> }) {
  const editorName = editorKindName(part.kind);
  return (
    <article className={s.detailBody}>
      <header className={s.detailHead}>
        <span className={s.cardCat}>{CATEGORY_LABEL[part.category]}</span>
        <h2 id="parca-baslik" ref={headingRef} tabIndex={-1} className={s.detailTitle}>{part.name}</h2>
      </header>

      <div className={s.hero}>
        <PartGlyph part={part} size="large" />
        <div className={s.heroText}>
          <span className={s.k}>Şema sembolü</span>
          <p>{part.symbolNote}</p>
          {editorName && <p className={s.muted}>Laboratuvardaki karşılığı: <strong>{editorName}</strong></p>}
        </div>
      </div>

      <Section title="Gerçek görünüş" icon={<Ico d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />}>
        <p className={s.p}>{part.realLook}</p>
      </Section>

      {part.orientation && (
        <div className={s.orient}>
          <span className={s.orientTag}>
            <svg viewBox="0 0 24 24" aria-hidden className={s.secIcon}>
              <path d="M4 12h14M13 6l6 6-6 6" />
            </svg>
            Yön işareti
          </span>
          <p className={s.p}>{part.orientation}</p>
        </div>
      )}

      {part.uses.length > 0 && (
        <Section title={`Kullanım alanları (${part.uses.length})`} icon={<Ico d="M4 6h16M4 12h16M4 18h10" />}>
          <ul className={s.uses}>
            {part.uses.map((u, i) => (
              <li key={i} className={s.use}>
                <div className={s.useTask}>{u.task}</div>
                <div className={s.useDetail}>{u.detail}</div>
                {(u.typical || u.example) && (
                  <dl className={s.useMeta}>
                    {u.typical && (
                      <div>
                        <dt>Tipik</dt>
                        <dd className="num">{u.typical}</dd>
                      </div>
                    )}
                    {u.example && (
                      <div>
                        <dt>Örnek</dt>
                        <dd>{u.example}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {part.typicalValues.length > 0 && (
        <Section title="Tipik değerler" icon={<Ico d="M5 19V9M12 19V5M19 19v-7" />}>
          <ul className={s.values}>
            {part.typicalValues.map((v, i) => <li key={i}>{v}</li>)}
          </ul>
        </Section>
      )}

      {part.notes.length > 0 && (
        <Section title="Notlar" icon={<Ico d="M12 8v5M12 16.5v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />}>
          <ul className={s.notes}>
            {part.notes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        </Section>
      )}

      <p className={s.source}>Kaynak: {part.source}</p>
    </article>
  );
}
