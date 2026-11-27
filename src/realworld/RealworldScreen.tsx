/**
 * Gerçek uygulamalar: deney listesi (/uygulamalar) ve deney sayfası (/uygulama/:experimentId).
 * Ölçümler beklenen değerle karşılaştırılır (./compare), kayıt addMeasurement ile saklanır,
 * fotoğraflar IndexedDB'de (photos) Blob olarak durur.
 */
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import s from './realworld.module.css';
import { Badge, Button, Callout, Card, Eyebrow, NumberInput, RichText, cx } from '@/ui';
import { useProgress, type MeasurementRecord } from '@/store/progress';
import { photos } from '@/store/db';
import { experiments, experimentById, lessonById, allGoals } from '@/content';
import type { Experiment } from '@/schema/content';
import { fmtNum, parseNum } from '@/i18n';
import { compareMeasurement, fmtDeviation, isOut, summarize, STATUS_TEXT, type Comparison, type MeasurementSpec } from './compare';
import { MarkPass, MarkFail, MarkSkip, MarkCheck } from '@/tasks/marks';

const dateFmt = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : dateFmt.format(d);
};
const fmtVal = (v: number, unit: string) => `${fmtNum(v, 4)} ${unit}`;
const lessonLabel = (id?: string) => {
  const l = id ? lessonById(id) : undefined;
  return l ? `Ders ${l.order}: ${l.title}` : undefined;
};

/* ---------- Liste ---------- */

export function RealworldScreen() {
  const touch = useProgress((x) => x.touch);
  const measurements = useProgress((x) => x.measurements);
  useEffect(() => touch('/uygulamalar', 'Gerçek uygulamalar'), [touch]);

  return (
    <div className={s.page}>
      <div className={s.head}>
        <div>
          <Eyebrow>Gerçek uygulamalar</Eyebrow>
          <h1>Masadaki deneyler</h1>
          <p className={s.lead}>Hesapladığın devreyi breadboard’da kur, multimetreyle ölç ve değeri gir. Uygulama ölçümü beklenenle karşılaştırır, sapmayı yüzde olarak gösterir ve fark büyükse olası nedenleri sıralar.</p>
        </div>
      </div>
      {experiments.length === 0 ? (
        <Card><p className={s.muted} style={{ margin: 0 }}>Henüz deney eklenmedi.</p></Card>
      ) : (
        <div className={s.grid}>
          {experiments.map((e) => {
            const recs = measurements.filter((m) => m.experimentId === e.id);
            const last = recs.length ? recs.reduce((a, b) => (a.date > b.date ? a : b)) : undefined;
            return (
              <Link key={e.id} to={`/uygulama/${e.id}`} className={s.expCard}>
                <div className={s.metaRow} style={{ margin: 0 }}>
                  <Eyebrow>{lessonLabel(e.lessonId) ?? 'Deney'}</Eyebrow>
                </div>
                <h2>{e.title}</h2>
                <p>{e.summary}</p>
                <div className={s.specs}>
                  <span className={s.spec}>{e.materials.length} malzeme</span>
                  <span className={s.spec}>{e.measurements.length} ölçüm</span>
                  <span className={s.spec}>{e.steps.length} adım</span>
                </div>
                <div>
                  {recs.length ? (
                    <Badge tone="ok">{recs.length} kayıt · son: {last ? fmtDate(last.date) : ''}</Badge>
                  ) : (
                    <Badge>Kayıt yok</Badge>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- Deney sayfası ---------- */

export function ExperimentScreen() {
  const { experimentId = '' } = useParams();
  const exp = experimentById(experimentId);
  const touch = useProgress((x) => x.touch);
  useEffect(() => {
    if (exp) touch(`/uygulama/${exp.id}`, `Deney: ${exp.title}`);
  }, [exp, touch]);
  if (!exp) {
    return (
      <div className={s.page}>
        <h1>Deney bulunamadı</h1>
        <p className={s.lead}>“{experimentId}” adında bir deney yok.</p>
        <p><Link to="/uygulamalar">Deneylere dön</Link></p>
      </div>
    );
  }
  return <ExperimentPage key={exp.id} exp={exp} />;
}

interface Draft {
  values: Record<string, string>;
  materials: Record<number, boolean>;
  checklist: Record<number, boolean>;
  note: string;
}
const emptyDraft = (): Draft => ({ values: {}, materials: {}, checklist: {}, note: '' });
const draftKey = (id: string) => `deney-taslak:${id}`;
function loadDraft(id: string): Draft {
  try {
    const raw = localStorage.getItem(draftKey(id));
    if (raw) return { ...emptyDraft(), ...(JSON.parse(raw) as Partial<Draft>) };
  } catch { /* yok say */ }
  return emptyDraft();
}
function saveDraft(id: string, d: Draft) {
  try { localStorage.setItem(draftKey(id), JSON.stringify(d)); } catch { /* yok say */ }
}

interface PendingPhoto { id: string; blob: Blob; url: string }
const photoId = () => `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Güvenlik maddesi: akım sınırı geçiyorsa vurgula */
function SafetyItem({ text }: { text: string }) {
  if (/akım sınır/i.test(text)) {
    return (
      <li className={s.limit}>
        <span className={s.limitTag}>Akım sınırı</span>
        {text}
      </li>
    );
  }
  return <li>{text}</li>;
}

function ExperimentPage({ exp }: { exp: Experiment }) {
  const addMeasurement = useProgress((x) => x.addMeasurement);
  const addJournal = useProgress((x) => x.addJournal);
  const records = useProgress((x) => x.measurements).filter((m) => m.experimentId === exp.id);
  const [draft, setDraft] = useState<Draft>(() => loadDraft(exp.id));
  const [pending, setPending] = useState<PendingPhoto[]>([]);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const savedRef = useRef<HTMLDivElement>(null);

  useEffect(() => saveDraft(exp.id, draft), [exp.id, draft]);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const parsed = useMemo(() => {
    const out: Record<string, number | null> = {};
    for (const m of exp.measurements) out[m.id] = parseNum(draft.values[m.id] ?? '');
    return out;
  }, [draft.values, exp.measurements]);
  const summary = summarize(exp.measurements, parsed);
  const linked = new Set(exp.steps.map((st) => st.measurementId).filter(Boolean));
  const unlinked = exp.measurements.filter((m) => !linked.has(m.id));
  const matDone = exp.materials.filter((_, i) => draft.materials[i]).length;
  const hasChecklist = !!exp.checklist?.length;
  const canSave = summary.filled > 0 || draft.note.trim() !== '' || pending.length > 0 || Object.values(draft.checklist).some(Boolean);

  const setValue = (id: string, v: string) => { setDraft((d) => ({ ...d, values: { ...d.values, [id]: v } })); setSaved(null); };

  const onFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    setPending((p) => [...p, ...files.map((f) => ({ id: photoId(), blob: f as Blob, url: URL.createObjectURL(f) }))]);
  };
  const removePending = (id: string) =>
    setPending((p) => {
      const x = p.find((q) => q.id === id);
      if (x) URL.revokeObjectURL(x.url);
      return p.filter((q) => q.id !== id);
    });

  const save = async () => {
    setSaving(true);
    setPhotoError(null);
    const photoIds: string[] = [];
    for (const p of pending) {
      try {
        await photos.put(p.id, p.blob);
        photoIds.push(p.id);
      } catch {
        setPhotoError('Fotoğraf kaydedilemedi (tarayıcı depolaması kapalı ya da dolu olabilir). Ölçümler yine de kaydedildi.');
      }
    }
    const values: Record<string, number | null> = {};
    for (const m of exp.measurements) values[m.id] = parsed[m.id];
    const checklist = hasChecklist ? Object.fromEntries(exp.checklist!.map((c, i) => [c, !!draft.checklist[i]])) : undefined;
    const id = addMeasurement({
      experimentId: exp.id,
      values,
      ...(checklist ? { checklist } : {}),
      ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
      ...(photoIds.length ? { photoIds } : {}),
    });
    addJournal({ text: `${exp.title}: ölçüm kaydı`, link: { type: 'experiment', id: exp.id }, stuck: false, tags: ['ölçüm'] });
    pending.forEach((p) => URL.revokeObjectURL(p.url));
    setPending([]);
    setDraft((d) => ({ ...emptyDraft(), materials: d.materials }));
    setSaved(id);
    setSaving(false);
    requestAnimationFrame(() => savedRef.current?.focus());
  };

  const measureField = (m: MeasurementSpec) => (
    <MeasureField key={m.id} m={m} raw={draft.values[m.id] ?? ''} value={parsed[m.id]} onChange={(v) => setValue(m.id, v)} />
  );

  return (
    <div className={s.page}>
      <nav className={s.crumbs} aria-label="Konum">
        <Link to="/uygulamalar">Gerçek uygulamalar</Link>
        {exp.lessonId && lessonById(exp.lessonId) && (
          <>
            <span aria-hidden>/</span>
            <Link to={`/ders/${exp.lessonId}`}>{lessonLabel(exp.lessonId)}</Link>
          </>
        )}
      </nav>
      <header>
        <div className={s.metaRow}>
          <Eyebrow>Masadaki deney</Eyebrow>
          <span className={s.source}>Kaynak: {exp.source}</span>
          {records.length > 0 && <Badge tone="ok">{records.length} kayıt</Badge>}
        </div>
        <h1>{exp.title}</h1>
        <div className={s.lead}><RichText text={exp.summary} /></div>
      </header>

      <Callout tone="warn" title="Güvenlik: başlamadan önce">
        <ul className={s.safety}>
          {exp.safety.map((t, i) => <SafetyItem key={i} text={t} />)}
        </ul>
      </Callout>

      <div className={s.layout}>
        <aside className={s.aside}>
          <Card eyebrow="Malzeme" title={null} actions={<span className={cx(s.muted, 'num')}>{matDone}/{exp.materials.length} hazır</span>}>
            <ul className={s.checklist}>
              {exp.materials.map((mt, i) => (
                <li key={i}>
                  <label>
                    <input type="checkbox" checked={!!draft.materials[i]} onChange={(e) => setDraft((d) => ({ ...d, materials: { ...d.materials, [i]: e.target.checked } }))} />
                    <span className={draft.materials[i] ? s.checked : undefined}>{mt}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <div className={s.mainCol}>
          <Card eyebrow="Yönerge" title="Adım adım">
            <ol className={s.steps}>
              {exp.steps.map((st, i) => {
                const m = st.measurementId ? exp.measurements.find((x) => x.id === st.measurementId) : undefined;
                return (
                  <li key={i} className={cx(s.step, m && s.stepMeasure)}>
                    <span className={s.stepNo} aria-hidden>{i + 1}</span>
                    <div style={{ minWidth: 0 }}>
                      <span className="visually-hidden">Adım {i + 1}: </span>
                      <p className={s.stepText}>{st.text}</p>
                      {m && measureField(m)}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>

          {unlinked.length > 0 && <Card eyebrow="Ölçümler" title="Diğer ölçümler">{unlinked.map(measureField)}</Card>}

          {summary.out > 0 && (
            <Callout tone="warn" title={`Olası nedenler (${summary.out} ölçüm aralık dışında)`}>
              <ul className={s.causes}>
                {exp.causes.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </Callout>
          )}

          <Card eyebrow="Kayıt" title="Ölçümü kaydet">
            <div className={s.form}>
              {hasChecklist && (
                <div>
                  <span className={s.fieldLabel} id="cl-label">Öz değerlendirme</span>
                  <ul className={s.checklist} aria-labelledby="cl-label">
                    {exp.checklist!.map((c, i) => (
                      <li key={i}>
                        <label>
                          <input type="checkbox" checked={!!draft.checklist[i]} onChange={(e) => setDraft((d) => ({ ...d, checklist: { ...d.checklist, [i]: e.target.checked } }))} />
                          <span>{c}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <span className={s.fieldLabel}>Fotoğraf (isteğe bağlı)</span>
                <label className={s.fileBtn}>
                  <input type="file" accept="image/*" capture="environment" multiple onChange={onFiles} aria-label="Fotoğraf ekle" />
                  <span aria-hidden>＋</span> Fotoğraf ekle
                </label>
                {pending.length > 0 && (
                  <div className={s.thumbs}>
                    {pending.map((p, i) => (
                      <div key={p.id} className={s.thumb}>
                        <img src={p.url} alt={`Eklenecek fotoğraf ${i + 1}`} />
                        <button type="button" className={s.thumbDel} onClick={() => removePending(p.id)} aria-label={`Fotoğraf ${i + 1}’i çıkar`}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className={s.fieldLabel} htmlFor={`note-${exp.id}`}>Not</label>
                <textarea id={`note-${exp.id}`} className={s.textarea} value={draft.note} placeholder="Ne gözledin? Kaynak gerçekte kaç volttu, hangi multimetreyi kullandın?" onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
              </div>
              <div className={s.saveRow}>
                <Button variant="primary" onClick={save} disabled={!canSave || saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</Button>
                <span className={s.muted}>
                  <span className="num">{summary.filled}/{exp.measurements.length}</span> ölçüm girildi
                  {summary.filled > 0 && (summary.out === 0 ? ' · hepsi aralık içinde' : ` · ${summary.out} tanesi aralık dışında`)}
                </span>
                {exp.measurements.length > 0 && summary.filled === 0 && canSave && (
                  <span className={s.muted}>Not olarak kaydedilir; deneyin tamamlanması için en az bir ölçüm gir.</span>
                )}
              </div>
            </div>
          </Card>

          {saved && (
            <div ref={savedRef} tabIndex={-1} style={{ outline: 'none' }}>
              <Callout tone="ok" title="Kayıt eklendi">
                <p style={{ margin: 0 }}>Ölçümler aşağıdaki geçmişe ve günlüğe yazıldı.</p>
                {photoError && <p style={{ margin: '8px 0 0' }}>{photoError}</p>}
              </Callout>
            </div>
          )}

          {(saved || records.length > 0) && exp.goalIds.length > 0 && <GoalCard goalIds={exp.goalIds} />}

          <History exp={exp} records={records} />
        </div>
      </div>
    </div>
  );
}

function verdictOf(c: Comparison) {
  if (c.status === 'ok') return { Icon: MarkPass, cls: s.vOk };
  if (isOut(c.status)) return { Icon: MarkFail, cls: s.vOut };
  return { Icon: MarkSkip, cls: s.vInfo };
}

function MeasureField({ m, raw, value, onChange }: { m: MeasurementSpec; raw: string; value: number | null; onChange: (v: string) => void }) {
  const c = compareMeasurement(m, value);
  const invalid = raw.trim() !== '' && value === null;
  const { Icon, cls } = verdictOf(c);
  const boundsText = c.bounds ? `${fmtNum(c.bounds[0], 3)}–${fmtNum(c.bounds[1], 3)} ${m.unit}` : '—';
  const basisText = c.basis === 'range' ? 'kaynaktaki aralık' : c.basis === 'tolerance' ? `±%${fmtNum((m.tolerance ?? 0) * 100, 3)}` : c.basis === 'default' ? '±%5, varsayılan' : '';
  return (
    <div className={s.meas}>
      <div className={s.measHead}>
        <span className={s.measLabel}>{m.label}</span>
        <span className={s.measExpected}>{m.expected !== undefined ? `Beklenen: ${fmtVal(m.expected, m.unit)}` : 'Beklenen değer yok: yalnızca kaydedilir'}</span>
      </div>
      <div className={s.measBody}>
        <NumberInput value={raw} onChange={(v) => onChange(v)} unit={m.unit} label={`${m.label} (${m.unit})`} state={c.status === 'ok' ? 'ok' : isOut(c.status) || invalid ? 'bad' : undefined} />
        <div className={s.readout} aria-live="polite">
          <div className={s.readoutCell}>
            <span className={s.readoutKey}>Sapma</span>
            <span className={s.readoutVal}>{c.deviation !== null ? fmtDeviation(c.deviation) : '—'}</span>
          </div>
          <div className={s.readoutCell} title={basisText}>
            <span className={s.readoutKey}>Kabul{basisText ? ` (${basisText})` : ''}</span>
            <span className={s.readoutVal}>{boundsText}</span>
          </div>
          <div className={s.readoutCell}>
            <span className={s.readoutKey}>Durum</span>
            <span className={cx(s.verdict, cls)}>
              <Icon /> {invalid ? 'Sayı olarak okunamadı' : STATUS_TEXT[c.status]}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoalCard({ goalIds }: { goalIds: string[] }) {
  const goals = useProgress((x) => x.goals);
  const setGoal = useProgress((x) => x.setGoal);
  const all = allGoals();
  return (
    <Card eyebrow="Yol haritası" title="Hedef">
      {goalIds.map((gid) => {
        const g = all.find((x) => x.id === gid);
        const done = goals[gid]?.done;
        return (
          <div key={gid} className={s.goalRow}>
            <span>{g?.text ?? gid}</span>
            {done ? (
              <span className={s.goalDone}><MarkCheck /> Hedef listesinde işaretli</span>
            ) : (
              <Button size="sm" onClick={() => setGoal(gid, true)}>Hedef listesinde işaretle</Button>
            )}
          </div>
        );
      })}
    </Card>
  );
}

function History({ exp, records }: { exp: Experiment; records: MeasurementRecord[] }) {
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card eyebrow="Geçmiş" title="Önceki kayıtlar" actions={<span className={cx(s.muted, 'num')}>{records.length}</span>}>
      {sorted.length === 0 ? (
        <p className={s.muted} style={{ margin: 0 }}>Henüz kayıt yok. Ölçümleri girip “Kaydet”e bastığında burada görünür.</p>
      ) : (
        <ul className={s.records}>
          {sorted.map((r) => <RecordItem key={r.id} exp={exp} rec={r} />)}
        </ul>
      )}
    </Card>
  );
}

function RecordItem({ exp, rec }: { exp: Experiment; rec: MeasurementRecord }) {
  const deleteMeasurement = useProgress((x) => x.deleteMeasurement);
  const [confirm, setConfirm] = useState(false);
  const rows = exp.measurements.filter((m) => rec.values[m.id] !== null && rec.values[m.id] !== undefined);
  const checked = rec.checklist ? Object.values(rec.checklist).filter(Boolean).length : 0;
  const remove = async () => {
    deleteMeasurement(rec.id);
    for (const id of rec.photoIds ?? []) {
      try { await photos.del(id); } catch { /* yok say */ }
    }
  };
  return (
    <li className={s.record}>
      <div className={s.recordHead}>
        <span className={s.recordDate}>{fmtDate(rec.date)}</span>
        {confirm ? (
          <span className={s.confirm}>
            Kayıt silinsin mi?
            <Button size="sm" variant="danger" onClick={remove} autoFocus>Sil</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Vazgeç</Button>
          </span>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirm(true)} aria-label={`${fmtDate(rec.date)} kaydını sil`}>Sil</Button>
        )}
      </div>
      <div className={s.recordBody}>
        {rows.length > 0 ? (
          <table className={s.vals}>
            <caption className="visually-hidden">Ölçülen değerler</caption>
            <tbody>
              {rows.map((m) => {
                const v = rec.values[m.id] as number;
                const c = compareMeasurement(m, v);
                const { Icon, cls } = verdictOf(c);
                return (
                  <tr key={m.id}>
                    <th scope="row">{m.label}</th>
                    <td>{fmtVal(v, m.unit)}</td>
                    <td>{c.deviation !== null ? fmtDeviation(c.deviation) : '—'}</td>
                    <td className={cx(s.vstat, cls)}><Icon /> <span className={s.muted} style={{ color: 'inherit' }}>{c.status === 'ok' ? 'içinde' : isOut(c.status) ? 'dışında' : 'kayıt'}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className={s.muted} style={{ margin: 0 }}>Ölçüm değeri girilmemiş.</p>
        )}
        {rec.checklist && <p className={s.muted} style={{ margin: 0 }}>Öz değerlendirme: <span className="num">{checked}/{Object.keys(rec.checklist).length}</span></p>}
        {rec.note && <p className={s.recordNote}>{rec.note}</p>}
        {!!rec.photoIds?.length && (
          <div className={s.thumbs}>
            {rec.photoIds.map((id, i) => <PhotoThumb key={id} id={id} alt={`Kayıt fotoğrafı ${i + 1}`} />)}
          </div>
        )}
      </div>
    </li>
  );
}

function PhotoThumb({ id, alt }: { id: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let u: string | null = null;
    let alive = true;
    photos
      .get(id)
      .then((b) => {
        if (!alive) return;
        if (b) { u = URL.createObjectURL(b); setUrl(u); } else setMissing(true);
      })
      .catch(() => alive && setMissing(true));
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [id]);
  if (missing) return <div className={s.thumb} role="img" aria-label={`${alt}: bulunamadı`} />;
  return (
    <a className={s.thumb} href={url ?? undefined} target="_blank" rel="noreferrer" aria-label={`${alt}: büyük aç`}>
      {url && <img src={url} alt={alt} />}
    </a>
  );
}
