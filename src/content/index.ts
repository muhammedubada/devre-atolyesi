/**
 * İçerik yükleyici. content/ altındaki JSON dosyalarını derleme zamanında toplar ve şemaya göre doğrular.
 * Yeni ders eklemek için content/stages/<aşama>/ altına bir JSON dosyası koymak yeterli.
 */
import { z } from 'zod';
import { Lesson, Task, Experiment, Roadmap, Part } from '@/schema/content';
import type { Lesson as LessonT, Task as TaskT, Experiment as ExperimentT, Roadmap as RoadmapT, Part as PartT } from '@/schema/content';

type Mod = { default: unknown } | unknown;
const unwrap = (m: Mod) => (m && typeof m === 'object' && 'default' in (m as object) ? (m as { default: unknown }).default : m);

function collect<S extends z.ZodTypeAny>(files: Record<string, Mod>, schema: S, label: string): z.output<S>[] {
  const out: z.output<S>[] = [];
  for (const [path, mod] of Object.entries(files)) {
    const data = unwrap(mod);
    const items = Array.isArray(data) ? data : [data];
    items.forEach((item, idx) => {
      const r = schema.safeParse(item);
      if (!r.success) {
        const msg = `${label} şemasına uymayan içerik: ${path}${Array.isArray(data) ? ` [${idx}]` : ''}\n${r.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`;
        throw new Error(msg);
      }
      out.push(r.data);
    });
  }
  return out;
}

const lessonFiles = import.meta.glob('/content/stages/**/*.json', { eager: true });
const taskFiles = import.meta.glob('/content/tasks/**/*.json', { eager: true });
const expFiles = import.meta.glob('/content/realworld/**/*.json', { eager: true });
const partFiles = import.meta.glob('/content/parts/**/*.json', { eager: true });
const roadmapFiles = import.meta.glob('/content/roadmap.json', { eager: true });

export const lessons: LessonT[] = collect(lessonFiles, Lesson, 'Ders').sort((a, b) => a.stageId.localeCompare(b.stageId) || a.order - b.order);
export const tasks: TaskT[] = collect(taskFiles, Task, 'Görev');
export const experiments: ExperimentT[] = collect(expFiles, Experiment, 'Deney');
export const parts: PartT[] = collect(partFiles, Part, 'Parça');
export const roadmap: RoadmapT = collect(roadmapFiles, Roadmap, 'Yol haritası')[0] ?? { stages: [] };

export const lessonById = (id: string) => lessons.find((l) => l.id === id);
export const taskById = (id: string) => tasks.find((t) => t.id === id);
export const experimentById = (id: string) => experiments.find((e) => e.id === id);
export const lessonsOfStage = (stageId: string) => lessons.filter((l) => l.stageId === stageId);
export const allGoals = () => roadmap.stages.flatMap((s) => s.groups.flatMap((g) => g.goals.map((goal) => ({ ...goal, stageId: s.id }))));
