/** Türetilmiş ilerleme hesapları. Ders "bitti" kuralı burada tek yerde tanımlıdır. */
import type { Lesson } from '@/schema/content';
import type { ProgressData } from './progress';
import { allGoals, roadmap, lessons, experimentById } from '@/content';

export interface LessonStatus {
  questionsTotal: number;
  questionsCorrect: number;
  tasksTotal: number;
  tasksDone: number;
  experimentsTotal: number;
  experimentsDone: number;
  complete: boolean;
  started: boolean;
  /** 0..1 */
  ratio: number;
}

/**
 * Deney tamam sayılır: en az bir ölçüm değeri girilmiş bir kayıt varsa.
 * Ölçüm alanı olmayan deneylerde (ör. Gerber yükleme) kontrol listesinin tamamı işaretlenmiş bir kayıt yeterlidir.
 * Yalnızca not ya da fotoğraf içeren kayıt deneyi bitirmez.
 */
export function experimentDone(id: string, measurements: ProgressData['measurements']): boolean {
  const exp = experimentById(id);
  const recs = measurements.filter((m) => m.experimentId === id);
  if (!exp) return recs.length > 0;
  if (exp.measurements.length > 0) return recs.some((m) => Object.values(m.values).some((v) => typeof v === 'number' && Number.isFinite(v)));
  const n = exp.checklist?.length ?? 0;
  return recs.some((m) => n === 0 || exp.checklist!.every((c) => m.checklist?.[c] === true));
}

export function lessonStatus(lesson: Lesson, p: Pick<ProgressData, 'lessons' | 'tasks' | 'measurements'>): LessonStatus {
  const ls = p.lessons[lesson.id];
  const qs = lesson.sections.flatMap((s) => (s.type === 'questions' ? s.questions : []));
  const taskIds = lesson.sections.flatMap((s) => (s.type === 'circuit-task' ? s.taskIds : []));
  const expIds = lesson.sections.flatMap((s) => (s.type === 'realworld' ? s.experimentIds : []));
  const questionsCorrect = qs.filter((q) => ls?.questions[q.id]?.correct).length;
  const tasksDone = taskIds.filter((id) => p.tasks[id]?.done).length;
  const experimentsDone = expIds.filter((id) => experimentDone(id, p.measurements)).length;
  const total = qs.length + taskIds.length + expIds.length;
  const done = questionsCorrect + tasksDone + experimentsDone;
  return {
    questionsTotal: qs.length,
    questionsCorrect,
    tasksTotal: taskIds.length,
    tasksDone,
    experimentsTotal: expIds.length,
    experimentsDone,
    complete: total > 0 && done === total,
    started: !!ls && (ls.sectionIndex > 0 || Object.keys(ls.questions).length > 0),
    ratio: total ? done / total : 0,
  };
}

export function goalStats(p: Pick<ProgressData, 'goals'>) {
  const goals = allGoals();
  const done = goals.filter((g) => p.goals[g.id]?.done).length;
  const byStage = roadmap.stages.map((s) => {
    const ids = s.groups.flatMap((g) => g.goals.map((x) => x.id));
    return { stageId: s.id, total: ids.length, done: ids.filter((id) => p.goals[id]?.done).length };
  });
  return { total: goals.length, done, byStage };
}

/** "Kaldığın yerden devam et" önerisi: bitmemiş ilk ders */
export function nextLesson(p: Pick<ProgressData, 'lessons' | 'tasks' | 'measurements'>) {
  return lessons.find((l) => !lessonStatus(l, p).complete);
}
