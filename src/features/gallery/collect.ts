/**
 * Devre galerisi: içerikteki LabCircuit'leri toplar (saf mantık). Yeni devre üretmez.
 */
import type { Lesson, Task } from '@/schema/content';
import type { LabCircuit } from '@/lab/types';
import { matchesAll } from '../text';
import { lessonLabel, sectionHref, TASK_TYPE_LABEL } from '../labels';

export type GalleryKind = 'animation' | 'playground' | 'example' | 'task-reference' | 'task-start';

export const GALLERY_KIND_LABEL: Record<GalleryKind, string> = {
  animation: 'Ders animasyonu',
  playground: 'Etkileşimli deneme',
  example: 'Çözümlü örnek',
  'task-reference': 'Görev: örnek şema',
  'task-start': 'Görev: başlangıç devresi',
};

export interface GalleryItem {
  id: string;
  kind: GalleryKind;
  title: string;
  /** "Ders 1 · Ohm ve Kirchhoff" */
  lessonId: string;
  lessonLabel: string;
  /** Kaynağa bağlantı (ders bölümü ya da görev) */
  href: string;
  source?: string;
  caption?: string;
  ariaLabel: string;
  circuit: LabCircuit;
  partCount: number;
}

/** En az bu kadar parçası olan devreler galeriye girer (boş görev tuvalleri girmez) */
const MIN_PARTS = 2;

/** Bileşen sırası dahil aynı devreyi bir kez göster */
const fingerprint = (c: LabCircuit) => JSON.stringify({ c: c.components.map(({ locked: _l, ...rest }) => rest), w: c.wires.map((w) => w.points) });

export function collectCircuits(lessons: Lesson[], tasks: Task[]): GalleryItem[] {
  const out: GalleryItem[] = [];
  const seen = new Set<string>();
  const lessonOf = new Map(lessons.map((l) => [l.id, l]));
  const add = (item: Omit<GalleryItem, 'partCount'>) => {
    const n = item.circuit.components.length;
    if (n < MIN_PARTS) return;
    const fp = fingerprint(item.circuit);
    if (seen.has(fp)) return;
    seen.add(fp);
    out.push({ ...item, partCount: n });
  };

  for (const l of lessons) {
    const ll = lessonLabel(l);
    l.sections.forEach((s, i) => {
      const base = { lessonId: l.id, lessonLabel: ll, href: sectionHref(l.id, i), title: s.title };
      if (s.type === 'animation') add({ ...base, id: `${l.id}:${i}`, kind: 'animation', source: s.source, caption: s.caption, ariaLabel: s.ariaLabel, circuit: s.circuit });
      else if (s.type === 'playground') add({ ...base, id: `${l.id}:${i}`, kind: 'playground', caption: s.intro, ariaLabel: s.ariaLabel, circuit: s.circuit });
      else if (s.type === 'worked-example' && s.circuit) add({ ...base, id: `${l.id}:${i}`, kind: 'example', source: s.source, ariaLabel: `${s.title}: örnek devre`, circuit: s.circuit });
    });
  }

  for (const t of tasks) {
    if (t.type === 'pick') continue;
    const l = lessonOf.get(t.lessonId);
    const base = { lessonId: t.lessonId, lessonLabel: l ? lessonLabel(l) : t.lessonId, href: `/gorev/${t.id}`, source: t.source };
    if (t.reference) add({ ...base, id: `task:${t.id}:ref`, kind: 'task-reference', title: t.title, caption: t.brief, ariaLabel: `${t.title}: görevin örnek şeması`, circuit: t.reference });
    // Kur görevlerinin başlangıcı yarım bir kurulumdur; örnek şeması varsa onu göstermek yeter
    if (t.type !== 'build' || !t.reference) {
      const note = t.type === 'fix' ? `${TASK_TYPE_LABEL.fix}: bu devrede bir hata var.` : t.brief;
      add({ ...base, id: `task:${t.id}:start`, kind: 'task-start', title: t.title, caption: note, ariaLabel: `${t.title}: görevin başlangıç devresi`, circuit: t.start });
    }
  }
  return out;
}

export function filterCircuits(items: GalleryItem[], f: { query?: string; lessonId?: string | null; kind?: GalleryKind | null }): GalleryItem[] {
  return items.filter(
    (i) =>
      (!f.lessonId || i.lessonId === f.lessonId) &&
      (!f.kind || i.kind === f.kind) &&
      (!f.query || matchesAll(f.query, i.title, i.caption, i.lessonLabel, GALLERY_KIND_LABEL[i.kind], ...i.circuit.components.map((c) => c.label ?? ''))),
  );
}

/** Laboratuvara kopyalanacak devre: kilitler kaldırılır ki serbestçe düzenlenebilsin */
export function forLab(c: LabCircuit): LabCircuit {
  return {
    ...c,
    components: c.components.map(({ locked: _locked, ...rest }) => ({ ...rest })),
    wires: c.wires.map((w) => ({ ...w, points: w.points.map((p) => ({ ...p })) })),
    annotations: c.annotations?.map((a) => ({ ...a })),
  };
}

/** Laboratuvarda kayıt adı (LabScreen ad alanı en çok 60 karakter) */
export function labName(item: Pick<GalleryItem, 'title'>): string {
  const t = item.title.trim();
  return t.length <= 60 ? t : `${t.slice(0, 59).trimEnd()}…`;
}
