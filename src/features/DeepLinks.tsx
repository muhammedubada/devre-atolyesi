/**
 * Derin bağlantılar (FeatureGlobals içinde):
 * - /ders/<id>?bolum=N  → N. bölüme kaydırır ve başlığına odaklanır (bölüm açıksa)
 * - /yol-haritasi?hedef=<id> → hedefin aşamasını açar, hedefin kutusuna odaklanır
 * Ders oynatıcı ve yol haritası bu parametreleri kendileri desteklerse bu bileşen kaldırılabilir.
 */
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { lessonById, roadmap } from '@/content';
import { useReducedMotion } from '@/lab/hooks';
import { IconClose } from './icons';
import s from './deeplinks.module.css';

/** Öğe çıkana kadar (en çok ~1,5 s) her karede dener */
function waitFor<T>(find: () => T | null | undefined, onFound: (x: T) => void, onTimeout: () => void): () => void {
  let raf = 0;
  const start = performance.now();
  const step = () => {
    const x = find();
    if (x) return onFound(x);
    if (performance.now() - start > 1500) return onTimeout();
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

export function DeepLinks() {
  const { pathname, search } = useLocation();
  const reduced = useReducedMotion();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';

    const lm = pathname.match(/^\/ders\/([^/]+)$/);
    const bolum = Number(params.get('bolum'));
    if (lm && Number.isInteger(bolum) && bolum > 0) {
      const lesson = lessonById(lm[1]);
      return waitFor(
        () => document.getElementById(`bolum-${bolum}`),
        (el) => {
          el.scrollIntoView({ behavior, block: 'start' });
          el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
        },
        () => {
          const sec = lesson?.sections[bolum - 1];
          if (sec) setNotice(`“${sec.title}” (bölüm ${bolum}) henüz açılmadı. Derste sırayla “Devam et” diyerek bu bölüme ulaşabilirsin.`);
        },
      );
    }

    const hedef = pathname === '/yol-haritasi' ? params.get('hedef') : null;
    if (hedef) {
      const stage = roadmap.stages.find((st) => st.groups.some((g) => g.goals.some((x) => x.id === hedef)));
      const goal = stage?.groups.flatMap((g) => g.goals).find((x) => x.id === hedef);
      if (!stage || !goal) return;
      return waitFor(
        () => document.getElementById(stage.id),
        (li) => {
          const btn = li.querySelector<HTMLButtonElement>(`button[aria-controls="${stage.id}-panel"]`);
          if (btn?.getAttribute('aria-expanded') === 'false') btn.click();
          requestAnimationFrame(() => {
            const labels = Array.from(li.querySelectorAll('label'));
            const label = labels.find((l) => l.textContent?.trim() === goal.text.trim());
            const target = (label ?? li) as HTMLElement;
            target.scrollIntoView({ behavior, block: 'center' });
            (label?.querySelector('input') ?? btn)?.focus({ preventScroll: true });
          });
        },
        () => undefined,
      );
    }
    return undefined;
  }, [pathname, search, reduced]);

  useEffect(() => { setNotice(null); }, [pathname]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 10_000);
    return () => clearTimeout(id);
  }, [notice]);

  return (
    <div className={s.region} role="status" aria-live="polite">
      {notice && (
        <div className={s.toast}>
          <span>{notice}</span>
          <button type="button" className={s.close} onClick={() => setNotice(null)} aria-label="Bildirimi kapat"><IconClose /></button>
        </div>
      )}
    </div>
  );
}
