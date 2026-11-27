/** Formül defteri (/formuller): derslerdeki formül bölümleri tek yerde, derse göre gruplu ve aranabilir. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { lessons } from '@/content';
import { Button, Eyebrow, RichText } from '@/ui';
import { useProgress } from '@/store/progress';
import { collectFormulas, filterFormulas, countFormulas, type FormulaEntry } from './collect';
import { lessonLabel, lessonShort, sectionHref } from '../labels';
import { IconArrowRight, IconSearch } from '../icons';
import p from '../page.module.css';
import s from './formulas.module.css';

const ALL = collectFormulas(lessons);

export function FormulasScreen() {
  const touch = useProgress((x) => x.touch);
  useEffect(() => touch('/formuller', 'Formül defteri'), [touch]);
  // Yazdırırken uygulama menüsünü gizlemek için (formulas.module.css @media print)
  useEffect(() => {
    document.documentElement.classList.add('fd-print');
    return () => document.documentElement.classList.remove('fd-print');
  }, []);

  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  // Sorguyu adres çubuğunda tut (geri tuşu ve paylaşım için), her tuşta geçmişe yazmadan
  useEffect(() => {
    const id = setTimeout(() => setParams(query ? { q: query } : {}, { replace: true }), 250);
    return () => clearTimeout(id);
  }, [query, setParams]);

  const groups = useMemo(() => filterFormulas(ALL, query), [query]);
  const total = countFormulas(ALL);
  const shown = countFormulas(groups);
  const sectionCount = groups.reduce((n, g) => n + g.entries.length, 0);

  return (
    <div className={p.page}>
      <header className={p.head}>
        <div>
          <Eyebrow>Başvuru</Eyebrow>
          <h1>Formül defteri</h1>
          <p className={p.lead}>
            Derslerdeki bütün formüller ve birim kısayolları bir arada. Her kartın altındaki bağlantı, formülün geçtiği ders bölümüne götürür;
            kaynak slayt numarası kartın köşesinde.
          </p>
        </div>
        <Button onClick={() => window.print()} className={s.noPrint}>Yazdır</Button>
      </header>

      <div className={`${p.toolbar} ${s.noPrint}`} role="search">
        <label className={p.search}>
          <IconSearch />
          <span className="visually-hidden">Formüllerde ara</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ör. güç, I × R, τ, Zener, kılıf" autoComplete="off" spellCheck={false} />
        </label>
        <span className={p.muted} aria-live="polite">
          {query ? `${sectionCount} bölümde ${shown} formül bulundu` : `${groups.length} derste ${total} formül`}
        </span>
      </div>

      {groups.length > 1 && (
        <nav aria-label="Derslere atla" className={s.noPrint}>
          <ul className={p.chips}>
            {groups.map((g) => (
              <li key={g.lesson.id}>
                <a className={p.chip} href={`#f-${g.lesson.id}`} onClick={(e) => { e.preventDefault(); const el = document.getElementById(`f-${g.lesson.id}`); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); }}>
                  {lessonShort(g.lesson)} <span className={p.count}>{g.entries.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {groups.length === 0 ? (
        <div className={p.empty}>
          <p>“{query}” için formül bulunamadı.</p>
          <p><Button size="sm" onClick={() => setQuery('')}>Aramayı temizle</Button></p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.lesson.id} className={s.group} aria-labelledby={`f-${g.lesson.id}`}>
            <h2 id={`f-${g.lesson.id}`} tabIndex={-1} className={s.groupTitle}>
              {lessonLabel(g.lesson)}
            </h2>
            <div className={s.grid}>
              {g.entries.map((e) => <FormulaCard key={e.sectionIndex} entry={e} filtered={!!query} />)}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function FormulaCard({ entry, filtered }: { entry: FormulaEntry; filtered: boolean }) {
  const { section: sec, lesson } = entry;
  const hidden = sec.formulas.length - entry.formulaIdx.length;
  const rows = sec.table ? entry.rowIdx.map((i) => sec.table!.rows[i]) : [];
  const hid = `fc-${lesson.id}-${entry.sectionIndex}`;
  return (
    <article className={s.card} aria-labelledby={hid}>
      <div className={s.cardHead}>
        <h3 id={hid} className={s.cardTitle}>{sec.title}</h3>
        <span className={s.source}>{sec.source}</span>
      </div>

      {entry.formulaIdx.length > 0 && (
        <dl className={s.formulas}>
          {entry.formulaIdx.map((i) => {
            const f = sec.formulas[i];
            return (
              <div key={i} className={s.formula}>
                <dt className={s.expr}><code>{f.expr}</code></dt>
                <dd className={s.fLabel}>
                  <span className={s.fName}>{f.label}</span>
                  {f.desc && <span className={s.fDesc}>{f.desc}</span>}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {filtered && hidden > 0 && <p className={p.muted}>Bu bölümde aramaya uymayan {hidden} formül daha var.</p>}

      {sec.shortcut && <p className={s.shortcut}><span className={s.tag}>Kısayol</span> {sec.shortcut}</p>}
      {sec.body && <div className={s.body}><RichText text={sec.body} /></div>}

      {sec.table && rows.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            {sec.table.caption && <caption>{sec.table.caption}</caption>}
            <thead><tr>{sec.table.headers.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}

      {sec.note && <p className={s.note}><span className={s.tag}>Not</span> {sec.note}</p>}

      <Link className={`${p.link} ${s.noPrint}`} to={sectionHref(lesson.id, entry.sectionIndex)}>
        Derste aç: {lessonShort(lesson)}, bölüm {entry.sectionIndex + 1} <IconArrowRight />
      </Link>
    </article>
  );
}
