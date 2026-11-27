/**
 * Ders oynatıcı (rota: /ders/:lessonId).
 * Bölümler sırayla açılır: "Devam et" bir sonrakini görünür yapar ve setSectionIndex ile kaydedilir.
 * Açılmış bölümler her zaman yeniden okunabilir. Ders bitti kuralı store/selectors.lessonStatus'tadır.
 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Lesson, Section } from '@/schema/content';
import { lessonById, lessonsOfStage, roadmap } from '@/content';
import { useProgress } from '@/store/progress';
import { lessonStatus } from '@/store/selectors';
import { Button, Eyebrow, ProgressBar, cx } from '@/ui';
import { loadFixtureLesson } from './devFixture';
import { ConceptSection, FormulaSection } from './sections/Static';
import { AnimationSection } from './sections/Animation';
import { WorkedExampleSection } from './sections/WorkedExample';
import { PlaygroundSection } from './sections/Playground';
import { QuestionsSection } from './sections/Questions';
import { CircuitTaskSection, RealworldSection } from './sections/Links';
import { LessonSummary } from './LessonSummary';
import { useReducedMotion } from './sim';
import s from './lesson.module.css';

export const SECTION_LABEL: Record<Section['type'], string> = {
  concept: 'Kavram',
  animation: 'Hareketli devre',
  formula: 'Formül',
  'worked-example': 'Çözümlü örnek',
  playground: 'Deneme',
  questions: 'Sorular',
  'circuit-task': 'Devre görevi',
  realworld: 'Gerçek uygulama',
};

const pad = (n: number) => String(n).padStart(2, '0');

export function LessonScreen() {
  const { lessonId = '' } = useParams();
  const [search] = useSearchParams();
  const useFixture = import.meta.env.DEV && search.get('fixture') === '1';
  const lesson = useMemo(() => (useFixture ? loadFixtureLesson() : lessonById(lessonId)), [useFixture, lessonId]);
  if (!lesson) return <LessonNotFound id={lessonId} />;
  return <LessonPlayer key={lesson.id} lesson={lesson} isFixture={useFixture} />;
}

function LessonNotFound({ id }: { id: string }) {
  return (
    <div className={s.page}>
      <Eyebrow>Ders</Eyebrow>
      <h1>Ders bulunamadı</h1>
      <p className={s.lead}>“<code>{id}</code>” kimlikli bir ders yok. Bağlantı eski olabilir ya da ders henüz eklenmemiş olabilir.</p>
      <div><Link to="/dersler" className={`${s.btnLink} ${s.btnLinkPrimary}`}>Ders listesine dön</Link></div>
    </div>
  );
}

/** Bölüm "tamamlandı" sayılır mı (içindekiler işareti için) */
function sectionDone(sec: Section, idx: number, opened: number, p: ReturnType<typeof useProgress.getState>, lessonId: string): boolean {
  if (sec.type === 'questions') return sec.questions.every((q) => p.lessons[lessonId]?.questions[q.id]?.correct);
  if (sec.type === 'circuit-task') return sec.taskIds.every((id) => p.tasks[id]?.done);
  if (sec.type === 'realworld') return sec.experimentIds.every((id) => p.measurements.some((m) => m.experimentId === id));
  return idx < opened;
}

function LessonPlayer({ lesson, isFixture }: { lesson: Lesson; isFixture: boolean }) {
  const p = useProgress();
  const reduced = useReducedMotion();
  const opened = Math.min(lesson.sections.length - 1, p.lessons[lesson.id]?.sectionIndex ?? 0);
  const status = lessonStatus(lesson, p);
  const focusTarget = useRef<number | null>(null);
  const touch = p.touch;

  useEffect(() => {
    touch(isFixture ? `/ders/${lesson.id}?fixture=1` : `/ders/${lesson.id}`, lesson.title);
  }, [touch, lesson.id, lesson.title, isFixture]);

  const goTo = (idx: number) => {
    const el = document.getElementById(`bolum-${idx + 1}`);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (focusTarget.current === null) return;
    const idx = focusTarget.current;
    focusTarget.current = null;
    goTo(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const advance = () => {
    focusTarget.current = opened + 1;
    p.setSectionIndex(lesson.id, opened + 1);
  };

  const stage = roadmap.stages.find((st) => st.id === lesson.stageId);
  const stageLessons = lessonsOfStage(lesson.stageId);
  const nextLesson = stageLessons.find((l) => l.order > lesson.order);
  const allOpen = opened >= lesson.sections.length - 1;
  const doneMarks = lesson.sections.map((sec, i) => sectionDone(sec, i, opened, p, lesson.id));

  const toc = (
    <ol className={s.tocList}>
      {lesson.sections.map((sec, i) => {
        const locked = i > opened;
        const done = doneMarks[i];
        return (
          <li key={i}>
            <button type="button" className={cx(s.tocItem, locked && s.tocLocked, done && s.tocDone)} disabled={locked} onClick={() => goTo(i)}>
              <span className={s.tocNo} aria-hidden>{done ? '✓' : pad(i + 1)}</span>
              <span className={s.tocText}>
                <span className={s.tocType}>{SECTION_LABEL[sec.type]}</span>
                <span className={s.tocTitle}>{sec.title}</span>
              </span>
              <span className="visually-hidden">{done ? ' (tamamlandı)' : locked ? ' (henüz açılmadı)' : ''}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className={s.page}>
      {isFixture && <p className={s.devBanner}>Geliştirme: örnek ders (src/lesson/__fixtures__) gösteriliyor.</p>}
      <header className={s.lessonHead}>
        <Eyebrow>{stage ? `Aşama ${stage.order} · ` : ''}{lesson.kind === 'practice' ? 'Pratik' : `Ders ${lesson.order}`}</Eyebrow>
        <h1 className={s.lessonTitle}>{lesson.title}</h1>
        <p className={s.lead}>{lesson.subtitle}</p>
        <dl className={s.meta}>
          <div className={s.metaGoal}><dt>Hedef</dt><dd>{lesson.goal}</dd></div>
          <div><dt>Süre</dt><dd>{lesson.duration}</dd></div>
          {lesson.needs && <div><dt>Gerekenler</dt><dd>{lesson.needs}</dd></div>}
        </dl>
        <div className={s.headProgress}>
          <ProgressBar value={Math.round(status.ratio * 100)} max={100} showValue={false} hideLabel label="Ders ilerlemesi" />
          <span className={s.muted}>
            <span className="num">{opened + 1}/{lesson.sections.length}</span> bölüm açık · <span className="num">{status.questionsCorrect}/{status.questionsTotal}</span> soru
            {status.tasksTotal > 0 && <> · <span className="num">{status.tasksDone}/{status.tasksTotal}</span> görev</>}
            {status.experimentsTotal > 0 && <> · <span className="num">{status.experimentsDone}/{status.experimentsTotal}</span> deney</>}
          </span>
        </div>
      </header>

      <div className={s.layout}>
        <nav className={s.toc} aria-label="Dersin bölümleri">
          <div className={s.tocHead}>İçindekiler</div>
          {toc}
        </nav>
        <details className={s.tocMobile}>
          <summary>İçindekiler <span className="num">· {opened + 1}/{lesson.sections.length} açık</span></summary>
          <nav aria-label="Dersin bölümleri (kısa)">{toc}</nav>
        </details>

        <div className={s.sections}>
          {lesson.sections.slice(0, opened + 1).map((sec, i) => (
            <SectionFrame key={i} index={i} total={lesson.sections.length} section={sec} done={doneMarks[i]}>
              {renderSection(sec, lesson.id, i)}
            </SectionFrame>
          ))}

          {!allOpen ? (
            <div className={s.continue}>
              <Button variant="primary" onClick={advance}>Devam et</Button>
              <span className={s.muted}>Sıradaki: {SECTION_LABEL[lesson.sections[opened + 1].type]} · {lesson.sections[opened + 1].title}</span>
            </div>
          ) : (
            <LessonSummary lesson={lesson} status={status} nextLesson={nextLesson} />
          )}
        </div>
      </div>
    </div>
  );
}

function SectionFrame({ index, total, section, done, children }: { index: number; total: number; section: Section; done: boolean; children: ReactNode }) {
  const hid = `bolum-${index + 1}-baslik`;
  const source = 'source' in section ? section.source : undefined;
  return (
    <section id={`bolum-${index + 1}`} className={s.section} aria-labelledby={hid}>
      <div className={s.secHead}>
        <span className={s.secNo}>{pad(index + 1)}<span className={s.secTotal}>/{pad(total)}</span></span>
        <span className={s.secType}>{SECTION_LABEL[section.type]}</span>
        {done && <span className={s.secDone}>✓ tamamlandı</span>}
        {source && <span className={s.source}>{source}</span>}
      </div>
      <h2 id={hid} tabIndex={-1} className={s.secTitle}>{section.title}</h2>
      <div className={s.secBody}>{children}</div>
    </section>
  );
}

function renderSection(sec: Section, lessonId: string, index: number) {
  switch (sec.type) {
    case 'concept': return <ConceptSection section={sec} lessonId={lessonId} index={index} />;
    case 'animation': return <AnimationSection section={sec} lessonId={lessonId} index={index} />;
    case 'formula': return <FormulaSection section={sec} lessonId={lessonId} index={index} />;
    case 'worked-example': return <WorkedExampleSection section={sec} lessonId={lessonId} index={index} />;
    case 'playground': return <PlaygroundSection section={sec} lessonId={lessonId} index={index} />;
    case 'questions': return <QuestionsSection section={sec} lessonId={lessonId} index={index} />;
    case 'circuit-task': return <CircuitTaskSection section={sec} lessonId={lessonId} index={index} />;
    case 'realworld': return <RealworldSection section={sec} lessonId={lessonId} index={index} />;
  }
}
