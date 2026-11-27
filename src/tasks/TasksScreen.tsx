/**
 * Görevler: liste (/gorevler) ve görev sayfası (/gorev/:taskId).
 * Devre görevleri (Kur / Tasarla / Hata bul) editörde çözülür, ./validate ile kontrol edilir.
 * Parça seç görevi tablo satırı + gerekçe seçimiyle çözülür.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import s from './tasks.module.css';
import { Button, Card, Eyebrow, RichText, cx } from '@/ui';
import { useProgress, type TaskState } from '@/store/progress';
import { tasks, taskById, lessonById, lessons } from '@/content';
import type { Task } from '@/schema/content';
import type { ElementKind } from '@/engine/types';
import * as lab from '@/lab';
import type { CircuitEditorProps, CircuitViewProps, LabCircuit } from '@/lab/types';
import { validateTask, validatePick, type CircuitTask, type PickTask, type TaskOutcome, type PickOutcome, type CheckOutcome } from './validate';
import { MarkPass, MarkFail, MarkSkip, MarkTried, MarkNew, MarkCheck } from './marks';

/* Ajan 3'ün editörü henüz dışa açılmamış olabilir: sözleşmeye göre kullanılır, yoksa salt okunur görünüme düşülür. */
const labExports = lab as unknown as { CircuitEditor?: ComponentType<CircuitEditorProps>; CircuitView: ComponentType<CircuitViewProps> };
const CircuitEditor = labExports.CircuitEditor;
const CircuitView = labExports.CircuitView;

/* ---------- Ortak parçalar ---------- */

type TaskType = Task['type'];
const TYPE_LABEL: Record<TaskType, string> = { build: 'Kur', design: 'Tasarla', fix: 'Hata bul', pick: 'Parça seç' };
const TYPE_ORDER: TaskType[] = ['build', 'design', 'fix', 'pick'];

export type TaskProgressStatus = 'done' | 'tried' | 'new';
export function taskProgressStatus(st: TaskState | undefined): TaskProgressStatus {
  if (st?.done) return 'done';
  if (st && (st.attempts > 0 || st.circuit || st.pickedRows?.length)) return 'tried';
  return 'new';
}
const STATUS_LABEL: Record<TaskProgressStatus, string> = { done: 'Yapıldı', tried: 'Denendi', new: 'Başlanmadı' };

function TypeTag({ type }: { type: TaskType }) {
  return (
    <span className={cx(s.type, s[`type_${type}`])}>
      <span className={s.typeMark} aria-hidden />
      {TYPE_LABEL[type]}
    </span>
  );
}

function StatusMark({ status }: { status: TaskProgressStatus }) {
  const Icon = status === 'done' ? MarkPass : status === 'tried' ? MarkTried : MarkNew;
  return (
    <span className={cx(s.status, s[`status_${status}`])}>
      <Icon /> {STATUS_LABEL[status]}
    </span>
  );
}

const lessonLabel = (lessonId: string) => {
  const l = lessonById(lessonId);
  return l ? `Ders ${l.order}: ${l.title}` : lessonId;
};

/* ---------- Liste ---------- */

type TypeFilter = 'all' | TaskType;
type StatusFilter = 'all' | 'open' | 'done';

export function TasksScreen() {
  const touch = useProgress((x) => x.touch);
  const prog = useProgress((x) => x.tasks);
  const [type, setType] = useState<TypeFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  useEffect(() => touch('/gorevler', 'Görevler'), [touch]);

  const doneCount = tasks.filter((t) => prog[t.id]?.done).length;
  const visible = tasks.filter((t) => {
    if (type !== 'all' && t.type !== type) return false;
    const st = taskProgressStatus(prog[t.id]);
    if (status === 'done' && st !== 'done') return false;
    if (status === 'open' && st === 'done') return false;
    return true;
  });
  const lessonOrder = (id: string) => {
    const i = lessons.findIndex((l) => l.id === id);
    return i < 0 ? 1e6 : i;
  };
  const groups = [...new Set(visible.map((t) => t.lessonId))].sort((a, b) => lessonOrder(a) - lessonOrder(b));
  const presentTypes = TYPE_ORDER.filter((ty) => tasks.some((t) => t.type === ty));

  return (
    <div className={s.page}>
      <div className={s.head}>
        <div>
          <Eyebrow>Görevler</Eyebrow>
          <h1>Kur, tasarla, hatayı bul</h1>
          <p className={s.lead}>Her görev simülasyonla kontrol edilir: devren bütün senaryolarda gereksinimleri karşılıyorsa görev tamamlanır. Tasarım görevlerinde birden çok doğru çözüm olabilir.</p>
        </div>
        <div className={s.meter} aria-label={`${tasks.length} görevden ${doneCount} tanesi yapıldı`}>
          <span className={s.meterValue}>{doneCount}</span>
          <span className={s.meterUnit}>/ {tasks.length} yapıldı</span>
        </div>
      </div>

      <div className={s.filters}>
        <fieldset className={s.filterGroup}>
          <legend>Tür</legend>
          <button type="button" className={s.chip} aria-pressed={type === 'all'} onClick={() => setType('all')}>Hepsi</button>
          {presentTypes.map((ty) => (
            <button key={ty} type="button" className={s.chip} aria-pressed={type === ty} onClick={() => setType(ty)}>{TYPE_LABEL[ty]}</button>
          ))}
        </fieldset>
        <fieldset className={s.filterGroup}>
          <legend>Durum</legend>
          {(
            [
              ['all', 'Hepsi'],
              ['open', 'Yapılmadı'],
              ['done', 'Yapıldı'],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" className={s.chip} aria-pressed={status === k} onClick={() => setStatus(k)}>{label}</button>
          ))}
        </fieldset>
      </div>

      {groups.length === 0 && (
        <Card>
          <p className={s.empty} style={{ margin: 0 }}>Bu filtreye uyan görev yok.</p>
        </Card>
      )}

      {groups.map((lid) => {
        const list = visible.filter((t) => t.lessonId === lid);
        const all = tasks.filter((t) => t.lessonId === lid);
        const done = all.filter((t) => prog[t.id]?.done).length;
        return (
          <section key={lid} className={cx(s.bench, s.group)} aria-labelledby={`g-${lid}`}>
            <div className={s.groupHead}>
              <div>
                <h2 id={`g-${lid}`}>{lessonLabel(lid)}</h2>
                <span className={cx(s.muted, 'num')}>{done} / {all.length} yapıldı</span>
              </div>
              {lessonById(lid) && <Link to={`/ders/${lid}`}>Derse git</Link>}
            </div>
            {list.map((t) => (
              <Link key={t.id} to={`/gorev/${t.id}`} className={s.taskRow}>
                <TypeTag type={t.type} />
                <div style={{ minWidth: 0 }}>
                  <div className={s.taskTitle}>{t.title}</div>
                  <div className={s.taskBrief}>{t.brief}</div>
                </div>
                <StatusMark status={taskProgressStatus(prog[t.id])} />
              </Link>
            ))}
          </section>
        );
      })}
    </div>
  );
}

/* ---------- Görev sayfası ---------- */

export function TaskScreen() {
  const { taskId = '' } = useParams();
  const task = taskById(taskId);
  const touch = useProgress((x) => x.touch);
  useEffect(() => {
    if (task) touch(`/gorev/${task.id}`, `Görev: ${task.title}`);
  }, [task, touch]);

  if (!task) {
    return (
      <div className={s.page}>
        <h1>Görev bulunamadı</h1>
        <p className={s.lead}>“{taskId}” adında bir görev yok.</p>
        <p><Link to="/gorevler">Görevlere dön</Link></p>
      </div>
    );
  }
  return <TaskPage key={task.id} task={task} />;
}

function TaskPage({ task }: { task: Task }) {
  const st = useProgress((x) => x.tasks[task.id]);
  const lesson = lessonById(task.lessonId);
  return (
    <div className={s.page}>
      <nav className={s.crumbs} aria-label="Konum">
        <Link to="/gorevler">Görevler</Link>
        <span aria-hidden>/</span>
        {lesson ? <Link to={`/ders/${lesson.id}`}>{lessonLabel(lesson.id)}</Link> : <span>{task.lessonId}</span>}
      </nav>
      <header className={s.titleBlock}>
        <div className={s.metaRow}>
          <TypeTag type={task.type} />
          <StatusMark status={taskProgressStatus(st)} />
          <span className={s.source}>Kaynak: {task.source}</span>
        </div>
        <h1>{task.title}</h1>
        <div className={s.lead}><RichText text={task.brief} /></div>
      </header>
      {task.type === 'pick' ? <PickTaskView task={task} /> : <CircuitTaskView task={task as CircuitTask} />}
    </div>
  );
}

function Requirements({ task, children }: { task: Task; children?: ReactNode }) {
  return (
    <Card eyebrow="Gereksinimler" title={null}>
      <ol className={s.reqs}>
        {task.requirements.map((r, i) => (
          <li key={i}>
            <span className={s.reqNo}>{String(i + 1).padStart(2, '0')}</span>
            <span>{r}</span>
          </li>
        ))}
      </ol>
      {children}
    </Card>
  );
}

function Hints({ hints }: { hints: string[] }) {
  const [n, setN] = useState(0);
  if (hints.length === 0) return null;
  return (
    <Card eyebrow="İpuçları" title={null}>
      {n > 0 && (
        <ol className={s.hints} aria-live="polite">
          {hints.slice(0, n).map((h, i) => (
            <li key={i} className={s.hint}>
              <span className={s.hintNo}>İpucu {i + 1}</span>
              <span><RichText text={h} /></span>
            </li>
          ))}
        </ol>
      )}
      {n < hints.length ? (
        <Button size="sm" onClick={() => setN(n + 1)}>
          {n === 0 ? 'İpucu göster' : 'Bir ipucu daha'} <span className="num">({n + 1}/{hints.length})</span>
        </Button>
      ) : (
        <p className={s.muted} style={{ margin: 0 }}>Bütün ipuçları açıldı.</p>
      )}
    </Card>
  );
}

function DoneCard({ task, focus }: { task: Task; focus: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const prog = useProgress((x) => x.tasks);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus]);
  const siblings = tasks.filter((t) => t.lessonId === task.lessonId);
  const next = siblings.find((t) => t.id !== task.id && !prog[t.id]?.done);
  return (
    <section className={s.doneCard} aria-labelledby="done-title">
      <div className={s.doneMark} aria-hidden><MarkCheck /></div>
      <div>
        <div className={s.doneEyebrow}>Bütün senaryolar geçti</div>
        <h2 id="done-title" ref={ref} tabIndex={-1}>Görev tamam</h2>
      </div>
      <div className={s.doneBody}>
        <div className={s.explain}>
          <Eyebrow>Çözüm açıklaması</Eyebrow>
          <RichText text={task.explanation} />
        </div>
      </div>
      <div className={s.doneActions}>
        {lessonById(task.lessonId) && (
          <Link to={`/ders/${task.lessonId}`} className={cx(s.linkBtn, s.linkBtnPrimary)}>Derse dön</Link>
        )}
        {next && <Link to={`/gorev/${next.id}`} className={s.linkBtn}>Sıradaki görev: {next.title}</Link>}
        <Link to="/gorevler" className={cx(s.linkBtn, s.linkBtnGhost)}>Bütün görevler</Link>
      </div>
    </section>
  );
}

/* ---------- Devre görevi ---------- */

function CircuitTaskView({ task }: { task: CircuitTask }) {
  const st = useProgress((x) => x.tasks[task.id]);
  const updateTask = useProgress((x) => x.updateTask);
  const circuit: LabCircuit = st?.circuit ?? task.start;
  const [outcome, setOutcome] = useState<TaskOutcome | null>(null);
  const [stale, setStale] = useState(false);
  const [justDone, setJustDone] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const palette = useMemo(() => task.palette as ElementKind[], [task.palette]);

  const onChange = (next: LabCircuit) => {
    updateTask(task.id, { circuit: next });
    if (outcome) setStale(true);
  };

  const check = () => {
    const r = validateTask(task, circuit);
    setOutcome(r);
    setStale(false);
    updateTask(task.id, { attempts: (st?.attempts ?? 0) + 1, ...(r.passed ? { done: true } : {}) });
    if (r.passed && !st?.done) setJustDone(true);
    else requestAnimationFrame(() => resultsRef.current?.focus());
  };

  const reset = () => {
    updateTask(task.id, { circuit: task.start });
    setOutcome(null);
    setStale(false);
    setConfirmReset(false);
  };

  const scenarioCount = task.scenarios.length;
  const passedCount = outcome?.scenarios.filter((x) => x.passed).length ?? 0;

  return (
    <>
      <div className={s.specGrid}>
        <Requirements task={task}>
          <div className={s.scenarios}>
            <span className={s.muted}>Kontrol senaryoları:</span>
            {task.scenarios.map((sc) => <span key={sc.name} className={s.scenarioTag}>{sc.name}</span>)}
          </div>
        </Requirements>
        {task.type === 'build' && task.reference && (
          <Card eyebrow="Hedef şema · salt okunur" title={null}>
            <CircuitView circuit={task.reference} ariaLabel={`Hedef şema: ${task.title}. ${task.requirements.join('. ')}`} height={260} showVoltages={false} />
          </Card>
        )}
      </div>

      <section className={s.bench} aria-labelledby="bench-title">
        <div className={s.benchBar}>
          <div>
            <Eyebrow>Laboratuvar</Eyebrow>
            <h2 id="bench-title">Devren</h2>
          </div>
          <div className={s.benchActions}>
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)} disabled={!st?.circuit}>Başa al</Button>
            <Button variant="primary" onClick={check}>Kontrol et</Button>
          </div>
        </div>
        {confirmReset && (
          <div className={s.confirm} role="alertdialog" aria-label="Başa alma onayı">
            <span>Devre başlangıç durumuna dönecek; yaptığın değişiklikler silinir.</span>
            <Button size="sm" variant="danger" onClick={reset} autoFocus>Evet, başa al</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Vazgeç</Button>
          </div>
        )}
        <div className={s.benchBody}>
          {CircuitEditor ? (
            <CircuitEditor value={circuit} onChange={onChange} palette={palette} live height="min(68vh, 520px)" />
          ) : (
            <CircuitView circuit={circuit} ariaLabel={`Görev devresi: ${task.title}`} height={320} />
          )}
        </div>
        {!CircuitEditor && <p className={s.placeholder}>Devre editörü henüz hazır değil; şimdilik devre salt okunur gösteriliyor. “Kontrol et” mevcut devreyi denetler.</p>}
      </section>

      {outcome && (
        <section className={s.results} aria-labelledby="results-title">
          <div className={s.resultsHead}>
            <h2 id="results-title" ref={resultsRef} tabIndex={-1}>Kontrol sonucu</h2>
            <span className={cx(s.verdict, outcome.passed ? s.verdictPass : s.verdictFail)}>
              {outcome.passed ? 'Geçti' : 'Kaldı'} · <span className="num">{passedCount}/{scenarioCount}</span> senaryo
            </span>
            {stale && <span className={s.stale}>Devre değişti; sonucu güncellemek için yeniden kontrol et.</span>}
          </div>
          <div aria-live="polite" style={{ display: 'contents' }}>
            {outcome.scenarios.map((sc) => (
              <div key={sc.name} className={cx(s.scenario, sc.passed ? s.scenarioPass : s.scenarioFail)}>
                <div className={s.scenarioHead}>
                  <span className={s.scenarioName}>{sc.name}</span>
                  <span className={cx(s.verdict, sc.passed ? s.verdictPass : s.verdictFail)}>
                    {sc.passed ? 'Geçti' : 'Kaldı'}
                  </span>
                </div>
                {sc.error && <p className={s.engineError}><strong>Simülasyon hatası:</strong> {sc.error}</p>}
                <ul className={s.checks}>
                  {orderChecks(sc.checks).map((c, i) => <CheckLine key={i} c={c} />)}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {st?.done && <DoneCard task={task} focus={justDone} />}

      <Hints hints={task.hints} />
    </>
  );
}

/** Kalan kontroller önce, sonra geçenler (kullanıcı önce düzeltmesi gerekeni görsün) */
function orderChecks(cs: CheckOutcome[]) {
  const rank = (c: CheckOutcome) => (c.passed ? 2 : c.skipped ? 1 : 0);
  return [...cs].sort((a, b) => rank(a) - rank(b));
}

function CheckLine({ c }: { c: CheckOutcome }) {
  const Icon = c.passed ? MarkPass : c.skipped ? MarkSkip : MarkFail;
  const word = c.passed ? 'Geçti' : c.skipped ? 'Ölçülemedi' : 'Kaldı';
  return (
    <li className={cx(s.check, c.passed ? s.checkPass : c.skipped ? s.checkSkip : s.checkFail)}>
      <Icon className={s.checkIcon} />
      <span className={s.checkText}>
        <span className="visually-hidden">{word}: </span>
        {c.passed ? c.label : c.message}
      </span>
      {c.actual && <span className={s.actual}>{c.actual}</span>}
    </li>
  );
}

/* ---------- Parça seç ---------- */

function PickTaskView({ task }: { task: PickTask }) {
  const st = useProgress((x) => x.tasks[task.id]);
  const updateTask = useProgress((x) => x.updateTask);
  const rows = st?.pickedRows ?? [];
  const reasons = st?.pickedReasons ?? [];
  const single = task.correctRowIds.length === 1;
  const [outcome, setOutcome] = useState<PickOutcome | null>(null);
  const [justDone, setJustDone] = useState(false);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const toggleRow = (id: string) => {
    const next = single ? [id] : rows.includes(id) ? rows.filter((r) => r !== id) : [...rows, id];
    updateTask(task.id, { pickedRows: next });
    setOutcome(null);
  };
  const toggleReason = (id: string) => {
    updateTask(task.id, { pickedReasons: reasons.includes(id) ? reasons.filter((r) => r !== id) : [...reasons, id] });
    setOutcome(null);
  };
  const check = () => {
    const r = validatePick(task, rows, reasons);
    setOutcome(r);
    updateTask(task.id, { attempts: (st?.attempts ?? 0) + 1, ...(r.passed ? { done: true } : {}) });
    if (r.passed && !st?.done) setJustDone(true);
    else requestAnimationFrame(() => resultsRef.current?.focus());
  };
  const rowName = (id: string) => task.table.rows.find((r) => r.id === id)?.cells[0] ?? id;
  const reasonText = (id: string) => task.reasons.find((r) => r.id === id)?.text ?? id;

  return (
    <>
      <Requirements task={task} />
      <Card eyebrow={single ? 'Bir parça seç' : 'Uygun parçaları seç'} title={null}>
        <div className={s.pickWrap}>
          <table className={s.pickTable}>
            <caption className="visually-hidden">Parça tablosu</caption>
            <thead>
              <tr>
                <th scope="col"><span className="visually-hidden">Seç</span></th>
                {task.table.headers.map((h, i) => <th key={i} scope="col">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {task.table.rows.map((r) => {
                const on = rows.includes(r.id);
                return (
                  <tr key={r.id} className={on ? s.picked : undefined} onClick={() => toggleRow(r.id)}>
                    <td>
                      <input type={single ? 'radio' : 'checkbox'} name={`pick-${task.id}`} checked={on} onChange={() => toggleRow(r.id)} onClick={(e) => e.stopPropagation()} aria-label={`${r.cells[0]} seç`} />
                    </td>
                    {r.cells.map((c, i) => <td key={i}>{c}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card eyebrow="Gerekçe: doğru olanların hepsini işaretle" title={null}>
        <ul className={s.reasons}>
          {task.reasons.map((r) => (
            <li key={r.id}>
              <label>
                <input type="checkbox" checked={reasons.includes(r.id)} onChange={() => toggleReason(r.id)} />
                <span>{r.text}</span>
              </label>
            </li>
          ))}
        </ul>
        <div style={{ marginTop: 'var(--space-4)' }}>
          <Button variant="primary" onClick={check} disabled={rows.length === 0}>Kontrol et</Button>
        </div>
      </Card>

      {outcome && (
        <section className={s.results} aria-labelledby="pick-results">
          <div className={s.resultsHead}>
            <h2 id="pick-results" ref={resultsRef} tabIndex={-1}>Kontrol sonucu</h2>
            <span className={cx(s.verdict, outcome.passed ? s.verdictPass : s.verdictFail)}>{outcome.passed ? 'Geçti' : 'Kaldı'}</span>
          </div>
          <div className={cx(s.scenario, outcome.passed ? s.scenarioPass : s.scenarioFail)}>
            <ul className={s.checks} aria-live="polite">
              <CheckLine c={{ passed: outcome.rowsCorrect, label: 'Parça seçimi doğru', message: 'Parça seçimi gereksinimlere uymuyor.', actual: outcome.rowsCorrect ? `seçilen: ${rows.map(rowName).join(', ')}` : [outcome.wrongRows.length ? `uymayan: ${outcome.wrongRows.map(rowName).join(', ')}` : '', outcome.missingRows.length ? `eksik seçim: ${outcome.missingRows.length}` : ''].filter(Boolean).join(' · ') }} />
              <CheckLine c={{ passed: outcome.reasonsCorrect, label: 'Gerekçeler doğru', message: 'Gerekçeler eksik ya da yanlış.', actual: outcome.reasonsCorrect ? undefined : [outcome.wrongReasons.length ? `yanlış: ${outcome.wrongReasons.map(reasonText).join('; ')}` : '', outcome.missingReasons.length ? `işaretlenmemiş doğru gerekçe: ${outcome.missingReasons.length}` : ''].filter(Boolean).join(' · ') }} />
            </ul>
          </div>
        </section>
      )}

      {st?.done && <DoneCard task={task} focus={justDone} />}
      <Hints hints={task.hints} />
    </>
  );
}
