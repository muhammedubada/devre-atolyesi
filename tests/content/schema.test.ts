/** Bütün içerik dosyaları şemaya uymalı ve çapraz başvurular (görev, deney, hedef id'leri) var olmalı. */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Lesson, Task, Experiment, Roadmap, Part } from '../../src/schema/content';

const root = join(fileURLToPath(new URL(".", import.meta.url)), '../../content');
function files(dir: string): string[] {
  try { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.json') ? [p] : []; }); }
  catch { return []; }
}
const load = (p: string) => JSON.parse(readFileSync(p, 'utf-8'));
const items = (dir: string) => files(join(root, dir)).flatMap((p) => { const d = load(p); return (Array.isArray(d) ? d : [d]).map((x) => ({ p, x })); });

describe('içerik şeması', () => {
  const roadmap = Roadmap.parse(load(join(root, 'roadmap.json')));
  const goalIds = new Set(roadmap.stages.flatMap((s) => s.groups.flatMap((g) => g.goals.map((x) => x.id))));
  it('yol haritası 7 aşama ve 76 hedef içerir', () => {
    expect(roadmap.stages).toHaveLength(7);
    expect(goalIds.size).toBe(76);
  });
  const lessons = items('stages').map(({ p, x }) => ({ p, r: Lesson.safeParse(x) }));
  const tasks = items('tasks').map(({ p, x }) => ({ p, r: Task.safeParse(x) }));
  const exps = items('realworld').map(({ p, x }) => ({ p, r: Experiment.safeParse(x) }));
  const parts = items('parts').map(({ p, x }) => ({ p, r: Part.safeParse(x) }));
  for (const group of [lessons, tasks, exps, parts]) for (const { p, r } of group) {
    it(`şemaya uyar: ${p.replace(root, 'content')}`, () => { expect(r.success, r.success ? '' : JSON.stringify(r.error.issues.slice(0, 5), null, 1)).toBe(true); });
  }
  it('çapraz başvurular geçerli', () => {
    const taskIds = new Set(tasks.flatMap(({ r }) => (r.success ? [r.data.id] : [])));
    const expIds = new Set(exps.flatMap(({ r }) => (r.success ? [r.data.id] : [])));
    const missing: string[] = [];
    for (const { r } of lessons) if (r.success) {
      r.data.goalIds.forEach((g) => goalIds.has(g) || missing.push(`hedef ${g}`));
      for (const s of r.data.sections) {
        if (s.type === 'circuit-task') s.taskIds.forEach((t) => taskIds.has(t) || missing.push(`görev ${t}`));
        if (s.type === 'realworld') s.experimentIds.forEach((e) => expIds.has(e) || missing.push(`deney ${e}`));
      }
    }
    expect(missing).toEqual([]);
  });
});
