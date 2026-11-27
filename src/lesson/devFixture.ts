/**
 * Geliştirme kancası: `#/ders/<herhangi>?fixture=1` adresi, content/ yerine src/lesson/__fixtures__ altındaki
 * örnek dersi açar. Yalnızca `import.meta.env.DEV` iken çağrılır; üretim paketinde ağaç sallama ile düşer.
 */
import { Lesson } from '@/schema/content';
import raw from './__fixtures__/ders-ornek.json';

export function loadFixtureLesson(): Lesson {
  return Lesson.parse(raw);
}
