import type { Section } from '@/schema/content';
export type SectionOf<T extends Section['type']> = Extract<Section, { type: T }>;
export interface SectionProps<T extends Section['type']> {
  section: SectionOf<T>;
  lessonId: string;
  /** Bölümün ders içindeki sırası (0'dan) */
  index: number;
}
