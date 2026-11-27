/**
 * Uygulama durumu (Zustand) ve IndexedDB'ye kalıcı kayıt.
 * Ders oynatıcı, görevler ve gerçek uygulamalar ilerlemeyi yalnızca buradaki eylemlerle yazar.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { kv } from './db';
import type { LabCircuit } from '@/lab/types';

export type ThemePref = 'system' | 'light' | 'dark';

export interface QuestionState { correct: boolean; attempts: number; revealed?: boolean; lastAnswer?: string[] }
export interface LessonState {
  /** Açılmış bölüm sayısı (oynatıcıda ilerleme) */
  sectionIndex: number;
  /** Çözümlü örneklerde açılmış adım sayısı: sectionKey → n */
  revealedSteps: Record<string, number>;
  questions: Record<string, QuestionState>;
  completedAt?: string;
}
export interface TaskState { done: boolean; doneAt?: string; attempts: number; circuit?: LabCircuit; pickedRows?: string[]; pickedReasons?: string[] }
export interface MeasurementRecord {
  id: string;
  experimentId: string;
  date: string;
  values: Record<string, number | null>;
  checklist?: Record<string, boolean>;
  note?: string;
  photoIds?: string[];
}
export interface JournalEntry { id: string; date: string; text: string; stuck: boolean; tags: string[]; link?: { type: 'lesson' | 'task' | 'experiment'; id: string } }

export interface ProgressData {
  version: 1;
  goals: Record<string, { done: boolean; doneAt?: string }>;
  stageTargets: Record<string, { target?: string; finished?: string }>;
  lessons: Record<string, LessonState>;
  tasks: Record<string, TaskState>;
  measurements: MeasurementRecord[];
  journal: JournalEntry[];
  labCircuits: Record<string, { name: string; savedAt: string; circuit: LabCircuit }>;
  studyDays: string[]; // YYYY-MM-DD
  last?: { path: string; title: string; at: string };
  settings: { theme: ThemePref; reducedMotion: boolean };
}

export const emptyProgress = (): ProgressData => ({
  version: 1,
  goals: {},
  stageTargets: {},
  lessons: {},
  tasks: {},
  measurements: [],
  journal: [],
  labCircuits: {},
  studyDays: [],
  settings: { theme: 'system', reducedMotion: false },
});

const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const emptyLesson = (): LessonState => ({ sectionIndex: 0, revealedSteps: {}, questions: {} });

interface Actions {
  touch(path: string, title: string): void;
  setGoal(goalId: string, done: boolean): void;
  setStageTarget(stageId: string, patch: { target?: string; finished?: string }): void;
  lesson(lessonId: string): LessonState;
  setSectionIndex(lessonId: string, idx: number): void;
  setRevealedSteps(lessonId: string, key: string, n: number): void;
  recordQuestion(lessonId: string, qid: string, patch: Partial<QuestionState>): void;
  completeLesson(lessonId: string): void;
  updateTask(taskId: string, patch: Partial<TaskState>): void;
  addMeasurement(rec: Omit<MeasurementRecord, 'id' | 'date'> & { date?: string }): string;
  deleteMeasurement(id: string): void;
  addJournal(e: Omit<JournalEntry, 'id' | 'date'> & { date?: string }): string;
  updateJournal(id: string, patch: Partial<JournalEntry>): void;
  deleteJournal(id: string): void;
  saveLabCircuit(name: string, circuit: LabCircuit): string;
  deleteLabCircuit(id: string): void;
  setSettings(patch: Partial<ProgressData['settings']>): void;
  replaceAll(data: ProgressData): void;
}

export type Store = ProgressData & Actions & { hydrated: boolean };

const markDay = (days: string[]) => (days.includes(today()) ? days : [...days, today()].slice(-400));

export const useProgress = create<Store>()(
  persist(
    (set, get) => ({
      ...emptyProgress(),
      hydrated: false,
      touch: (path, title) => set((s) => ({ last: { path, title, at: now() }, studyDays: markDay(s.studyDays) })),
      setGoal: (goalId, done) => set((s) => ({ goals: { ...s.goals, [goalId]: { done, doneAt: done ? now() : undefined } } })),
      setStageTarget: (stageId, patch) => set((s) => ({ stageTargets: { ...s.stageTargets, [stageId]: { ...s.stageTargets[stageId], ...patch } } })),
      lesson: (lessonId) => get().lessons[lessonId] ?? emptyLesson(),
      setSectionIndex: (lessonId, idx) =>
        set((s) => {
          const l = s.lessons[lessonId] ?? emptyLesson();
          return { lessons: { ...s.lessons, [lessonId]: { ...l, sectionIndex: Math.max(l.sectionIndex, idx) } }, studyDays: markDay(s.studyDays) };
        }),
      setRevealedSteps: (lessonId, key, n) =>
        set((s) => {
          const l = s.lessons[lessonId] ?? emptyLesson();
          return { lessons: { ...s.lessons, [lessonId]: { ...l, revealedSteps: { ...l.revealedSteps, [key]: n } } } };
        }),
      recordQuestion: (lessonId, qid, patch) =>
        set((s) => {
          const l = s.lessons[lessonId] ?? emptyLesson();
          const q = l.questions[qid] ?? { correct: false, attempts: 0 };
          return { lessons: { ...s.lessons, [lessonId]: { ...l, questions: { ...l.questions, [qid]: { ...q, ...patch } } } }, studyDays: markDay(s.studyDays) };
        }),
      completeLesson: (lessonId) =>
        set((s) => {
          const l = s.lessons[lessonId] ?? emptyLesson();
          return { lessons: { ...s.lessons, [lessonId]: { ...l, completedAt: l.completedAt ?? now() } } };
        }),
      updateTask: (taskId, patch) =>
        set((s) => {
          const t = s.tasks[taskId] ?? { done: false, attempts: 0 };
          const next = { ...t, ...patch };
          if (patch.done && !t.done) next.doneAt = now();
          return { tasks: { ...s.tasks, [taskId]: next }, studyDays: markDay(s.studyDays) };
        }),
      addMeasurement: (rec) => {
        const id = uid();
        set((s) => ({ measurements: [...s.measurements, { ...rec, id, date: rec.date ?? now() }], studyDays: markDay(s.studyDays) }));
        return id;
      },
      deleteMeasurement: (id) => set((s) => ({ measurements: s.measurements.filter((m) => m.id !== id) })),
      addJournal: (e) => {
        const id = uid();
        set((s) => ({ journal: [{ ...e, id, date: e.date ?? now() }, ...s.journal], studyDays: markDay(s.studyDays) }));
        return id;
      },
      updateJournal: (id, patch) => set((s) => ({ journal: s.journal.map((j) => (j.id === id ? { ...j, ...patch } : j)) })),
      deleteJournal: (id) => set((s) => ({ journal: s.journal.filter((j) => j.id !== id) })),
      saveLabCircuit: (name, circuit) => {
        const id = uid();
        set((s) => ({ labCircuits: { ...s.labCircuits, [id]: { name, savedAt: now(), circuit } } }));
        return id;
      },
      deleteLabCircuit: (id) =>
        set((s) => {
          const next = { ...s.labCircuits };
          delete next[id];
          return { labCircuits: next };
        }),
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      replaceAll: (data) => set(() => ({ ...emptyProgress(), ...data })),
    }),
    {
      name: 'progress',
      version: 1,
      storage: createJSONStorage(() => ({
        getItem: (k) => kv.get(k),
        setItem: (k, v) => kv.set(k, v),
        removeItem: (k) => kv.del(k),
      })),
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { hydrated, ...rest } = s;
        const data: Partial<Store> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') (data as Record<string, unknown>)[k] = v;
        return data as ProgressData;
      },
      onRehydrateStorage: () => () => useProgress.setState({ hydrated: true }),
    },
  ),
);

/** Saf veri kopyası (dışa aktarım için) */
export function snapshot(): ProgressData {
  const s = useProgress.getState();
  const out = emptyProgress();
  for (const k of Object.keys(out) as (keyof ProgressData)[]) (out as unknown as Record<string, unknown>)[k] = s[k];
  return out;
}
