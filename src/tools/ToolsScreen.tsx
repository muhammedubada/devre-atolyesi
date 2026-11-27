import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eyebrow } from '@/ui';
import { TOOLS, findTool } from './registry';
import s from './tools.module.css';

/** Hesap araçları ekranı (/araclar). Seçili araç URL'de ?arac= ile tutulur. */
export function ToolsScreen() {
  const [params] = useSearchParams();
  const tool = findTool(params.get('arac'));
  const Comp = tool.Component;
  const activeRef = useRef<HTMLAnchorElement>(null);

  // Telefonda yatay listede seçili aracı görünür alana getir (sayfayı dikey kaydırmadan)
  useEffect(() => {
    const el = activeRef.current;
    const list = el?.closest('ul');
    if (!el || !list || list.scrollWidth <= list.clientWidth) return;
    const delta = el.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: Math.max(0, list.scrollLeft + delta - 16) });
  }, [tool.id]);

  return (
    <div className={s.page}>
      <header className={s.header}>
        <Eyebrow>Hesap araçları</Eyebrow>
        <h1>Hesap araçları</h1>
        <p className={s.lead}>
          Aşama 1 derslerinin formülleri, kaynaktaki örnek değerlerle açılır. Ondalık için virgül kullan; birimi yandaki listeden seç
          ya da önekle yaz (<code>4k7</code>, <code>100n</code>, <code>2,2M</code>).
        </p>
      </header>

      <div className={s.layout}>
        <nav aria-label="Araçlar" className={s.nav}>
          <ul className={s.navList}>
            {TOOLS.map((t) => {
              const active = t.id === tool.id;
              return (
                <li key={t.id}>
                  <Link to={{ search: `?arac=${t.id}` }} replace className={s.navLink} aria-current={active ? 'page' : undefined} ref={active ? activeRef : undefined}>
                    <span className={s.glyph} aria-hidden>{t.glyph}</span>
                    <span className={s.navText}>
                      <span className={s.navName}>{t.name}</span>
                      <span className={s.navFormula}>{t.formula}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className={s.panel} aria-labelledby="arac-baslik">
          <div className={s.toolHead}>
            <div>
              <div className={s.toolMeta}>
                <span className={s.refTag}>{tool.lesson}</span>
                <span className={s.refTag}>{tool.ref}</span>
              </div>
              <h2 id="arac-baslik" className={s.toolTitle}>{tool.name}</h2>
              <p className={s.toolDesc}>{tool.desc}</p>
            </div>
            <div className={s.toolFormula} aria-label={`Formül: ${tool.formula}`}>{tool.formula}</div>
          </div>
          <Comp key={tool.id} />
        </section>
      </div>
    </div>
  );
}
