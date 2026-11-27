/** Ortak etiketler ve yardımcılar (saf). */
import type { Lesson, Section, Task } from '@/schema/content';

export const SECTION_LABEL: Record<Section['type'], string> = {
  concept: 'Kavram',
  animation: 'Hareketli devre',
  formula: 'Formül',
  'worked-example': 'Çözümlü örnek',
  playground: 'Etkileşimli deneme',
  questions: 'Sorular',
  'circuit-task': 'Devre görevi',
  realworld: 'Gerçek uygulama',
};

export const TASK_TYPE_LABEL: Record<Task['type'], string> = {
  build: 'Kur',
  design: 'Tasarla',
  fix: 'Hata bul',
  pick: 'Parça seç',
};

/** "Ders 1" ya da pratik bölümlerinde kendi adı ("Pratik", "KiCad") */
export const lessonShort = (l: Pick<Lesson, 'kind' | 'order' | 'title'>) => (l.kind === 'practice' ? l.title : `Ders ${l.order}`);

/** "Ders 1 · Ohm ve Kirchhoff" */
export const lessonLabel = (l: Pick<Lesson, 'kind' | 'order' | 'title'>) => (l.kind === 'practice' ? l.title : `Ders ${l.order} · ${l.title}`);

/** Ders içindeki bir bölüme bağlantı (1 tabanlı bölüm numarası; bkz. SectionLinkHandler) */
export const sectionHref = (lessonId: string, sectionIndex: number) => `/ders/${lessonId}?bolum=${sectionIndex + 1}`;

/** Hafif biçim işaretlerini (**kalın**, `kod`) düz metne çevirir (kısa özetler için) */
export const plain = (t: string) => t.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
