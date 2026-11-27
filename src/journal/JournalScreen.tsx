/**
 * Günlük (/gunluk): tarihli notlar, "takıldığım yer" işareti, etiketler, ders/görev/deney bağlantısı ve
 * deneylerden gelen ölçüm kayıtları; güne göre gruplanmış zaman çizelgesi.
 *
 * Adres parametreleri: ?q=<arama>&etiket=<etiket>&takildim=1&goster=notlar|olcumler
 * Başka ekranlar not formunu bir bağlantıyla açabilir: /gunluk?bagla=lesson:a1-d1 (ya da task:…, experiment:…).
 */
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useProgress, type JournalEntry, type MeasurementRecord } from '@/store/progress';
import { photos } from '@/store/db';
import { lessons, tasks, experiments, lessonById, taskById, experimentById } from '@/content';
import { Button, Eyebrow, cx } from '@/ui';
import { fmtNum } from '@/i18n';
import { fmtDeviation, isOut } from '@/realworld/compare';
import { MarkPass, MarkFail, MarkSkip } from '@/tasks/marks';
import {
  buildTimeline,
  dayHeading,
  dayKey,
  decodeLink,
  encodeLink,
  filterTimeline,
  fmtTime,
  groupByDay,
  itemRecord,
  linkPath,
  LINK_TYPE_LABEL,
  MEASUREMENT_TAG,
  normalizeTag,
  parseTags,
  tagCounts,
  toEntryDate,
  type LinkType,
  type ShowFilter,
  type TimelineItem,
} from './timeline';
import { summarizeRecord, type MeasureRow } from './measure';
import s from './journal.module.css';

type EntryLink = { type: LinkType; id: string };

/* ---------- İçerik adları ---------- */

function lessonTitle(id: string): string | null {
  const l = lessonById(id);
  if (!l) return null;
  return l.kind === 'lesson' ? `Ders ${l.order}: ${l.title}` : l.title;
}
function linkTitle(link: EntryLink): string | null {
  if (link.type === 'lesson') return lessonTitle(link.id);
  if (link.type === 'task') return taskById(link.id)?.title ?? null;
  return experimentById(link.id)?.title ?? null;
}
function describeItem(it: TimelineItem): string {
  const parts: string[] = [];
  if (it.kind === 'note' && it.entry.link) parts.push(linkTitle(it.entry.link) ?? '');
  const rec = itemRecord(it);
  if (rec) parts.push(experimentById(rec.experimentId)?.title ?? '');
  return parts.join(' ');
}

/* ---------- Simgeler ---------- */

const FlagIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={cx(s.ico, className)}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </svg>
);
const LinkIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden className={s.ico}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
);
const GaugeIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden className={s.ico}>
    <path d="M4 16a8 8 0 1 1 16 0M12 16l4-5M3 20h18" />
  </svg>
);

/* ---------- Ekran ---------- */

export function JournalScreen() {
  const touch = useProgress((x) => x.touch);
  useEffect(() => touch('/gunluk', 'Günlük'), [touch]);

  const journal = useProgress((x) => x.journal);
  const measurements = useProgress((x) => x.measurements);
  const addJournal = useProgress((x) => x.addJournal);

  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const tag = params.get('etiket');
  const stuckOnly = params.get('takildim') === '1';
  const goster = params.get('goster');
  const show: ShowFilter = goster === 'notlar' ? 'notes' : goster === 'olcumler' ? 'measurements' : 'all';
  const presetLink = decodeLink(params.get('bagla') ?? '');

  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  const items = useMemo(() => buildTimeline(journal, measurements), [journal, measurements]);
  const filtered = useMemo(() => filterTimeline(items, { query, tag, stuckOnly, show }, describeItem), [items, query, tag, stuckOnly, show]);
  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const tags = useMemo(() => tagCounts(journal), [journal]);
  const stuckCount = journal.filter((j) => j.stuck).length;
  const filtersOn = !!(query.trim() || tag || stuckOnly || show !== 'all');

  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const listHeadRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!focusId) return;
    const el = document.getElementById(`gunluk-${focusId}`);
    el?.focus();
    setFocusId(null);
  }, [focusId, items]);

  const announce = (msg: string) => {
    setStatus('');
    requestAnimationFrame(() => setStatus(msg));
  };

  const onAdd = (v: FormValue) => {
    const id = addJournal({ text: v.text, stuck: v.stuck, tags: v.tags, ...(v.link ? { link: v.link } : {}), date: toEntryDate(v.day) });
    announce(v.stuck ? 'Not “takıldığım yer” olarak eklendi.' : 'Not eklendi.');
    if (presetLink) setParam({ bagla: null });
    return id;
  };

  const onDeleted = () => {
    announce('Not silindi.');
    requestAnimationFrame(() => listHeadRef.current?.focus());
  };

  const addNoteFor = (rec: MeasurementRecord) => {
    const exp = experimentById(rec.experimentId);
    const id = addJournal({ text: `${exp?.title ?? 'Deney'}: ölçüm kaydı`, link: { type: 'experiment', id: rec.experimentId }, stuck: false, tags: [MEASUREMENT_TAG], date: rec.date });
    setEditing(id);
  };

  const allTagNames = tags.map((t) => t.tag);
  const noteCount = journal.length;

  return (
    <div className={s.page}>
      <header className={s.head}>
        <Eyebrow>Günlük</Eyebrow>
        <h1>Çalışma günlüğü</h1>
        <p className={s.lead}>Ne öğrendin, nerede takıldın, masada ne ölçtün. Takıldığın yerleri işaretle; sonra dönüp çözdüğünde işareti kaldır.</p>
        <dl className={s.stats}>
          <div>
            <dt>Not</dt>
            <dd className="num">{noteCount}</dd>
          </div>
          <div>
            <dt>Ölçüm kaydı</dt>
            <dd className="num">{measurements.length}</dd>
          </div>
          <div className={stuckCount > 0 ? s.statStuck : undefined}>
            <dt>
              <FlagIcon /> Takıldığım yer
            </dt>
            <dd className="num">{stuckCount}</dd>
          </div>
        </dl>
      </header>

      <section className={s.composer} aria-labelledby="yeni-not">
        <h2 id="yeni-not" className={s.composerTitle}>Yeni not</h2>
        <EntryForm
          key={encodeLink(presetLink)}
          idPrefix="yeni"
          initial={{ text: '', stuck: false, tags: [], link: presetLink, day: dayKey(new Date()) }}
          allTags={allTagNames}
          submitLabel="Notu ekle"
          resetOnSubmit
          onSubmit={(v) => {
            onAdd(v);
          }}
        />
      </section>

      <div className={s.layout}>
        <aside className={s.filters} aria-label="Günlük filtreleri">
          <label className={s.search}>
            <span className="visually-hidden">Günlükte ara</span>
            <svg viewBox="0 0 24 24" aria-hidden className={s.searchIcon}>
              <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5" />
            </svg>
            <input type="search" value={query} placeholder="Notlarda ara" onChange={(e) => setParam({ q: e.target.value })} autoComplete="off" />
          </label>

          <button type="button" className={s.stuckFilter} aria-pressed={stuckOnly} onClick={() => setParam({ takildim: stuckOnly ? null : '1' })}>
            <FlagIcon />
            <span>Yalnızca takıldığım yerler</span>
            <span className={s.countPill}>{stuckCount}</span>
          </button>

          <div className={s.seg} role="group" aria-label="Gösterilecek kayıtlar">
            {([
              ['all', 'Tümü', null],
              ['notes', 'Notlar', 'notlar'],
              ['measurements', 'Ölçümler', 'olcumler'],
            ] as const).map(([k, label, val]) => (
              <button key={k} type="button" aria-pressed={show === k} onClick={() => setParam({ goster: val })}>
                {label}
              </button>
            ))}
          </div>

          {tags.length > 0 && (
            <div className={s.tagBox}>
              <span className={s.k} id="etiket-baslik">Etiketler</span>
              <div className={s.tagCloud} role="group" aria-labelledby="etiket-baslik">
                {tags.map(({ tag: t, count }) => (
                  <button key={t} type="button" className={s.tagBtn} aria-pressed={tag === t} onClick={() => setParam({ etiket: tag === t ? null : t })}>
                    #{t} <span className={s.tagCount}>{count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filtersOn && (
            <button type="button" className={s.clear} onClick={() => setParam({ q: null, etiket: null, takildim: null, goster: null })}>
              Filtreleri temizle
            </button>
          )}
        </aside>

        <section className={s.timelineCol} aria-labelledby="zaman-cizelgesi">
          <div className={s.timelineHead}>
            <h2 id="zaman-cizelgesi" ref={listHeadRef} tabIndex={-1} className={s.timelineTitle}>
              Zaman çizelgesi
            </h2>
            <span className={s.muted}>
              <span className="num">{filtered.length}</span> kayıt{filtersOn && ` / ${items.length}`}
            </span>
          </div>
          <p className="visually-hidden" role="status" aria-live="polite">{status}</p>

          {items.length === 0 ? (
            <div className={s.empty}>
              <p className={s.emptyTitle}>Günlük henüz boş.</p>
              <p>İlk notunu yukarıdan ekle. Bir deneyde ölçüm kaydettiğinde o da burada görünür.</p>
            </div>
          ) : groups.length === 0 ? (
            <div className={s.empty}>
              <p className={s.emptyTitle}>Filtreye uyan kayıt yok.</p>
              <button type="button" className={s.clear} onClick={() => setParam({ q: null, etiket: null, takildim: null, goster: null })}>
                Filtreleri temizle
              </button>
            </div>
          ) : (
            groups.map((g) => {
              const h = dayHeading(g.key);
              return (
                <section key={g.key} className={s.day} aria-labelledby={`gun-${g.key}`}>
                  <h3 id={`gun-${g.key}`} className={s.dayHead}>
                    <time dateTime={g.key}>{h.title}</time>
                    <span className={s.daySub}>{h.sub}</span>
                    <span className={s.dayCount}>
                      <span className="num">{g.items.length}</span> kayıt
                    </span>
                  </h3>
                  <ol className={s.items}>
                    {g.items.map((it) =>
                      it.kind === 'note' ? (
                        editing === it.id ? (
                          <li key={it.id} className={cx(s.item, s.itemEditing)}>
                            <span className={s.marker} data-kind="edit" aria-hidden />
                            <EditEntry
                              entry={it.entry}
                              allTags={allTagNames}
                              onDone={(saved) => {
                                setEditing(null);
                                setFocusId(it.id);
                                if (saved) announce('Not güncellendi.');
                              }}
                            />
                          </li>
                        ) : (
                          <NoteItem
                            key={it.id}
                            entry={it.entry}
                            measurement={it.measurement}
                            onEdit={() => setEditing(it.id)}
                            onDeleted={onDeleted}
                            onTag={(t) => setParam({ etiket: t })}
                            onResolved={() => announce('“Takıldığım yer” işareti kaldırıldı.')}
                          />
                        )
                      ) : (
                        <MeasurementOnlyItem key={it.id} rec={it.rec} onAddNote={() => addNoteFor(it.rec)} />
                      ),
                    )}
                  </ol>
                </section>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------- Form ---------- */

export interface FormValue {
  text: string;
  stuck: boolean;
  tags: string[];
  link?: EntryLink;
  day: string;
}

function LinkSelect({ id, value, onChange }: { id: string; value?: EntryLink; onChange: (v?: EntryLink) => void }) {
  const enc = encodeLink(value);
  const known = !value || linkTitle(value) !== null;
  return (
    <select id={id} className={s.select} value={enc} onChange={(e) => onChange(decodeLink(e.target.value))}>
      <option value="">Bağlantı yok</option>
      {!known && value && <option value={enc}>{`${LINK_TYPE_LABEL[value.type]}: ${value.id} (bulunamadı)`}</option>}
      <optgroup label="Dersler">
        {lessons.map((l) => (
          <option key={l.id} value={`lesson:${l.id}`}>
            {lessonTitle(l.id)}
          </option>
        ))}
      </optgroup>
      {tasks.length > 0 && (
        <optgroup label="Görevler">
          {tasks.map((t) => (
            <option key={t.id} value={`task:${t.id}`}>
              {(lessonById(t.lessonId) ? `D${lessonById(t.lessonId)!.order} · ` : '') + t.title}
            </option>
          ))}
        </optgroup>
      )}
      {experiments.length > 0 && (
        <optgroup label="Deneyler">
          {experiments.map((e) => (
            <option key={e.id} value={`experiment:${e.id}`}>
              {e.title}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

function TagInput({ id, tags, onChange, suggestions, pending, setPending }: { id: string; tags: string[]; onChange: (t: string[]) => void; suggestions: string[]; pending: string; setPending: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const commit = (raw: string) => {
    const add = parseTags(raw).filter((t) => !tags.includes(t));
    if (add.length) onChange([...tags, ...add]);
    setPending('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      if (pending.trim()) {
        e.preventDefault();
        commit(pending);
      } else if (e.key === ',') e.preventDefault();
    } else if (e.key === 'Backspace' && !pending && tags.length) {
      onChange(tags.slice(0, -1));
    }
  };
  const sugg = suggestions.filter((t) => !tags.includes(t) && (!pending.trim() || t.includes(normalizeTag(pending)))).slice(0, 8);
  return (
    <div className={s.tagInputWrap}>
      <div className={s.tagInput} onClick={() => inputRef.current?.focus()}>
        {tags.map((t) => (
          <span key={t} className={s.tagChip}>
            #{t}
            <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} aria-label={`${t} etiketini çıkar`}>
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          value={pending}
          placeholder={tags.length ? '' : 'ör. rc, pull-up'}
          onChange={(e) => {
            const v = e.target.value;
            if (v.includes(',')) commit(v);
            else setPending(v);
          }}
          onKeyDown={onKey}
          onBlur={() => pending.trim() && commit(pending)}
          autoComplete="off"
          aria-describedby={`${id}-ipucu`}
        />
      </div>
      <span id={`${id}-ipucu`} className={s.hint}>
        Virgül ya da Enter ile ekle.
      </span>
      {sugg.length > 0 && (
        <div className={s.suggest} role="group" aria-label="Önceki etiketler">
          {sugg.map((t) => (
            <button key={t} type="button" className={s.suggestBtn} onClick={() => onChange([...tags, t])}>
              + {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EntryForm({
  idPrefix,
  initial,
  allTags,
  submitLabel,
  onSubmit,
  onCancel,
  resetOnSubmit,
  autoFocus,
}: {
  idPrefix: string;
  initial: FormValue;
  allTags: string[];
  submitLabel: string;
  onSubmit: (v: FormValue) => void;
  onCancel?: () => void;
  resetOnSubmit?: boolean;
  autoFocus?: boolean;
}) {
  const [v, setV] = useState<FormValue>(initial);
  const [pendingTag, setPendingTag] = useState('');
  const [error, setError] = useState<string | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const today = dayKey(new Date());

  useEffect(() => {
    if (autoFocus) textRef.current?.focus();
  }, [autoFocus]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const text = v.text.trim();
    if (!text) {
      setError('Not boş olamaz.');
      textRef.current?.focus();
      return;
    }
    const tags = [...v.tags, ...parseTags(pendingTag).filter((t) => !v.tags.includes(t))];
    onSubmit({ ...v, text, tags, day: v.day || today });
    if (resetOnSubmit) {
      setV({ text: '', stuck: false, tags: [], link: undefined, day: today });
      setPendingTag('');
      textRef.current?.focus();
    }
    setError(null);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape' && onCancel) {
      e.preventDefault();
      onCancel();
    }
  };

  const id = (x: string) => `${idPrefix}-${x}`;

  return (
    <form className={s.form} onSubmit={submit} onKeyDown={onKey} noValidate>
      <div className={s.field}>
        <label htmlFor={id('metin')} className={s.label}>
          Not
        </label>
        <textarea
          ref={textRef}
          id={id('metin')}
          className={cx(s.textarea, error && s.invalid)}
          value={v.text}
          rows={3}
          placeholder="Bugün ne yaptın? Nerede takıldın?"
          aria-invalid={!!error || undefined}
          aria-describedby={error ? id('hata') : id('kisayol')}
          onChange={(e) => {
            setV({ ...v, text: e.target.value });
            if (error) setError(null);
          }}
        />
        {error ? (
          <span id={id('hata')} className={s.error} role="alert">
            {error}
          </span>
        ) : (
          <span id={id('kisayol')} className={s.hint}>
            Ctrl + Enter ile kaydet.
          </span>
        )}
      </div>

      <label className={cx(s.stuckToggle, v.stuck && s.stuckToggleOn)}>
        <input type="checkbox" checked={v.stuck} onChange={(e) => setV({ ...v, stuck: e.target.checked })} />
        <FlagIcon />
        <span>
          <strong>Takıldığım yer</strong>
          <span className={s.hint}>Anlamadığın ya da sonra dönmek istediğin bir nokta</span>
        </span>
      </label>

      <div className={s.formGrid}>
        <div className={s.field}>
          <label htmlFor={id('etiket')} className={s.label}>
            Etiketler
          </label>
          <TagInput id={id('etiket')} tags={v.tags} onChange={(tags) => setV({ ...v, tags })} suggestions={allTags} pending={pendingTag} setPending={setPendingTag} />
        </div>
        <div className={s.field}>
          <label htmlFor={id('bag')} className={s.label}>
            Bağlantı
          </label>
          <LinkSelect id={id('bag')} value={v.link} onChange={(link) => setV({ ...v, link })} />
        </div>
        <div className={s.field}>
          <label htmlFor={id('tarih')} className={s.label}>
            Tarih
          </label>
          <input id={id('tarih')} type="date" className={s.select} value={v.day} max={today} onChange={(e) => setV({ ...v, day: e.target.value })} />
        </div>
      </div>

      <div className={s.formActions}>
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Vazgeç
          </Button>
        )}
      </div>
    </form>
  );
}

function EditEntry({ entry, allTags, onDone }: { entry: JournalEntry; allTags: string[]; onDone: (saved: boolean) => void }) {
  const updateJournal = useProgress((x) => x.updateJournal);
  return (
    <div className={cx(s.entry, s.entryEdit)}>
      <div className={s.k}>Notu düzenle</div>
      <EntryForm
        idPrefix={`duzenle-${entry.id}`}
        initial={{ text: entry.text, stuck: entry.stuck, tags: entry.tags, link: entry.link, day: dayKey(entry.date) }}
        allTags={allTags}
        submitLabel="Kaydet"
        autoFocus
        onCancel={() => onDone(false)}
        onSubmit={(v) => {
          updateJournal(entry.id, { text: v.text, stuck: v.stuck, tags: v.tags, link: v.link, date: toEntryDate(v.day, new Date(), entry.date) });
          onDone(true);
        }}
      />
    </div>
  );
}

/* ---------- Çizelge öğeleri ---------- */

function LinkChip({ link }: { link: EntryLink }) {
  const title = linkTitle(link);
  if (!title) {
    return (
      <span className={cx(s.linkChip, s.linkMissing)}>
        <LinkIcon /> {LINK_TYPE_LABEL[link.type]}: bulunamadı
      </span>
    );
  }
  return (
    <Link to={linkPath(link)} className={s.linkChip}>
      <LinkIcon />
      <span className={s.linkType}>{LINK_TYPE_LABEL[link.type]}</span>
      <span className={s.linkTitle}>{title}</span>
    </Link>
  );
}

function NoteItem({
  entry,
  measurement,
  onEdit,
  onDeleted,
  onTag,
  onResolved,
}: {
  entry: JournalEntry;
  measurement?: MeasurementRecord;
  onEdit: () => void;
  onDeleted: () => void;
  onTag: (t: string) => void;
  onResolved: () => void;
}) {
  const updateJournal = useProgress((x) => x.updateJournal);
  const deleteJournal = useProgress((x) => x.deleteJournal);
  const [confirm, setConfirm] = useState(false);
  const time = fmtTime(entry.date);
  const kind = entry.stuck ? 'stuck' : measurement ? 'measure' : 'note';

  const cancel = () => {
    setConfirm(false);
    requestAnimationFrame(() => document.getElementById(`sil-${entry.id}`)?.focus());
  };

  return (
    <li className={s.item}>
      <span className={s.marker} data-kind={kind} aria-hidden />
      <article id={`gunluk-${entry.id}`} tabIndex={-1} className={cx(s.entry, entry.stuck && s.entryStuck)} aria-label={`${time} notu${entry.stuck ? ', takıldığım yer' : ''}`}>
        <header className={s.entryHead}>
          <time dateTime={entry.date} className={s.time}>
            {time}
          </time>
          {entry.stuck && (
            <span className={s.stuckBadge}>
              <FlagIcon /> Takıldığım yer
            </span>
          )}
          {entry.link && <LinkChip link={entry.link} />}
        </header>

        <p className={s.text}>{entry.text}</p>

        {measurement && <MeasurementBlock rec={measurement} showTitle={!(entry.link?.type === 'experiment' && entry.link.id === measurement.experimentId)} />}

        <footer className={s.entryFoot}>
            {entry.tags.length > 0 && (
              <ul className={s.tags} aria-label="Etiketler">
                {entry.tags.map((t) => (
                  <li key={t}>
                    <button type="button" className={s.tag} onClick={() => onTag(t)} aria-label={`#${t} etiketine göre süz`}>
                      #{t}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {confirm ? (
              <div
                className={s.confirm}
                role="group"
                aria-label="Silme onayı"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    cancel();
                  }
                }}
              >
                <span className={s.confirmText}>
                  Bu not silinsin mi?
                  {measurement && <span className={s.hint}> Ölçüm kaydı kalır; onu deney sayfasından silebilirsin.</span>}
                </span>
                <span className={s.confirmBtns}>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      deleteJournal(entry.id);
                      onDeleted();
                    }}
                  >
                    Evet, sil
                  </Button>
                  <Button size="sm" variant="ghost" onClick={cancel} autoFocus>
                    Vazgeç
                  </Button>
                </span>
              </div>
            ) : (
              <span className={s.actions}>
                {entry.stuck && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      updateJournal(entry.id, { stuck: false, tags: entry.tags.includes('çözüldü') ? entry.tags : [...entry.tags, 'çözüldü'] });
                      onResolved();
                    }}
                  >
                    Çözüldü
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={onEdit} aria-label={`${time} notunu düzenle`}>
                  Düzenle
                </Button>
                <Button id={`sil-${entry.id}`} size="sm" variant="ghost" onClick={() => setConfirm(true)} aria-label={`${time} notunu sil`}>
                  Sil
                </Button>
              </span>
            )}
        </footer>
      </article>
    </li>
  );
}

function MeasurementOnlyItem({ rec, onAddNote }: { rec: MeasurementRecord; onAddNote: () => void }) {
  const exp = experimentById(rec.experimentId);
  const time = fmtTime(rec.date);
  return (
    <li className={s.item}>
      <span className={s.marker} data-kind="measure" aria-hidden />
      <article id={`gunluk-m-${rec.id}`} tabIndex={-1} className={cx(s.entry, s.entryMeasure)} aria-label={`${time} ölçüm kaydı`}>
        <header className={s.entryHead}>
          <time dateTime={rec.date} className={s.time}>
            {time}
          </time>
          <span className={s.measureBadge}>
            <GaugeIcon /> Ölçüm kaydı
          </span>
          {exp ? <LinkChip link={{ type: 'experiment', id: exp.id }} /> : <span className={cx(s.linkChip, s.linkMissing)}>Deney bulunamadı</span>}
        </header>
        <MeasurementBlock rec={rec} showTitle={false} />
        <footer className={s.entryFoot}>
          <span className={s.hint}>Bu kayda bağlı not yok.</span>
          <span className={s.actions}>
            <Button size="sm" variant="ghost" onClick={onAddNote}>
              Not ekle
            </Button>
          </span>
        </footer>
      </article>
    </li>
  );
}

/* ---------- Ölçüm bloğu ---------- */

function verdict(r: MeasureRow) {
  const st = r.comparison.status;
  if (st === 'ok') return { Icon: MarkPass, cls: s.vOk, text: 'içinde' };
  if (isOut(st)) return { Icon: MarkFail, cls: s.vOut, text: st === 'low' ? 'dışında, düşük' : 'dışında, yüksek' };
  return { Icon: MarkSkip, cls: s.vInfo, text: 'yalnızca kayıt' };
}
const fmtVal = (v: number, unit: string) => `${fmtNum(v, 4)}${unit ? ` ${unit}` : ''}`;

function MeasurementBlock({ rec, showTitle }: { rec: MeasurementRecord; showTitle: boolean }) {
  const exp = experimentById(rec.experimentId);
  const sum = summarizeRecord(exp, rec);
  const hasExpected = sum.rows.some((r) => r.expected !== undefined);
  return (
    <div className={s.meas}>
      <div className={s.measHead}>
        <span className={s.measTitle}>
          <GaugeIcon /> {showTitle && exp ? exp.title : 'Ölçümler'}
        </span>
        {sum.rows.length > 0 && hasExpected && (
          <span className={cx(s.measSum, sum.out > 0 ? s.vOut : s.vOk)}>
            {sum.out > 0 ? (
              <>
                <MarkFail className={s.ico} /> {sum.out} ölçüm aralık dışında
              </>
            ) : (
              <>
                <MarkPass className={s.ico} /> Hepsi aralık içinde
              </>
            )}
          </span>
        )}
      </div>
      {sum.rows.length > 0 ? (
        <table className={s.vals}>
          <caption className="visually-hidden">Ölçülen değerler</caption>
          <thead>
            <tr>
              <th scope="col">Ölçüm</th>
              <th scope="col">Ölçülen</th>
              <th scope="col">Beklenen</th>
              <th scope="col">Sapma</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            {sum.rows.map((r) => {
              const v = verdict(r);
              return (
                <tr key={r.id}>
                  <th scope="row">{r.label}</th>
                  <td data-label="Ölçülen" className={s.numCell}>{fmtVal(r.value, r.unit)}</td>
                  <td data-label="Beklenen" className={s.numCell}>{r.expected !== undefined ? fmtVal(r.expected, r.unit) : '—'}</td>
                  <td data-label="Sapma" className={s.numCell}>{r.comparison.deviation !== null ? fmtDeviation(r.comparison.deviation) : '—'}</td>
                  <td data-label="Durum" className={cx(s.vcell, v.cls)}>
                    <v.Icon className={s.ico} /> {v.text}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className={s.measEmpty}>Ölçüm değeri girilmemiş.</p>
      )}
      {sum.checklist && (
        <p className={s.measEmpty}>
          Öz değerlendirme: <span className="num">{sum.checklist.done}/{sum.checklist.total}</span>
        </p>
      )}
      {rec.note && <p className={s.measNote}>{rec.note}</p>}
      {!!rec.photoIds?.length && (
        <div className={s.thumbs}>
          {rec.photoIds.map((id, i) => (
            <PhotoThumb key={id} id={id} alt={`${exp?.title ?? 'Deney'}: fotoğraf ${i + 1}`} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Fotoğraf küçük resmi: Blob → object URL; bileşen kalkınca ya da id değişince URL serbest bırakılır. */
function PhotoThumb({ id, alt }: { id: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let created: string | null = null;
    let alive = true;
    setUrl(null);
    setMissing(false);
    photos
      .get(id)
      .then((b) => {
        if (!alive) return;
        if (b) {
          created = URL.createObjectURL(b);
          setUrl(created);
        } else setMissing(true);
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [id]);
  if (missing) {
    return (
      <span className={cx(s.thumb, s.thumbMissing)} role="img" aria-label={`${alt}: bulunamadı`}>
        <span aria-hidden>?</span>
      </span>
    );
  }
  return (
    <a className={s.thumb} href={url ?? undefined} target="_blank" rel="noreferrer" aria-label={`${alt}: büyük aç (yeni sekme)`}>
      {url && <img src={url} alt="" loading="lazy" />}
    </a>
  );
}
