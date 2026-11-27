/** Devre galerisi (/galeri): ders ve görev içeriğindeki devreler; laboratuvarda kopyası açılabilir. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { lessons, tasks } from '@/content';
import { CircuitView } from '@/lab';
import { Button, Eyebrow } from '@/ui';
import { useProgress } from '@/store/progress';
import { collectCircuits, filterCircuits, forLab, labName, GALLERY_KIND_LABEL, type GalleryItem, type GalleryKind } from './collect';
import { lessonLabel, plain } from '../labels';
import { IconArrowRight, IconSearch } from '../icons';
import p from '../page.module.css';
import s from './gallery.module.css';

const ALL = collectCircuits(lessons, tasks);
const KINDS = (Object.keys(GALLERY_KIND_LABEL) as GalleryKind[]).filter((k) => ALL.some((i) => i.kind === k));
const LESSONS = lessons.filter((l) => ALL.some((i) => i.lessonId === l.id));

export function GalleryScreen() {
  const touch = useProgress((x) => x.touch);
  useEffect(() => touch('/galeri', 'Devre galerisi'), [touch]);

  const [query, setQuery] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [kind, setKind] = useState<GalleryKind | null>(null);
  const list = useMemo(() => filterCircuits(ALL, { query, lessonId: lessonId || null, kind }), [query, lessonId, kind]);

  return (
    <div className={p.page}>
      <header className={p.head}>
        <div>
          <Eyebrow>Örnekler</Eyebrow>
          <h1>Devre galerisi</h1>
          <p className={p.lead}>
            Derslerdeki hareketli devreler, denemeler ve görevlerin şemaları. “Laboratuvarda aç” devrenin bir kopyasını kayıtlı devrelerine ekler;
            orada değerleri değiştirip istediğin gibi deneyebilirsin. Ders ve görevdeki asıl devre değişmez.
          </p>
        </div>
      </header>

      <div className={p.toolbar} role="search">
        <label className={p.search}>
          <IconSearch />
          <span className="visually-hidden">Devrelerde ara</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ör. bölücü, Zener, MOSFET, R1" autoComplete="off" spellCheck={false} />
        </label>
        <label className={p.label}>
          <span className="visually-hidden">Derse göre süz</span>
          <select className={p.select} value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
            <option value="">Bütün dersler</option>
            {LESSONS.map((l) => <option key={l.id} value={l.id}>{lessonLabel(l)}</option>)}
          </select>
        </label>
      </div>
      <ul className={p.chips} aria-label="Türe göre süz">
        <li><button type="button" className={p.chip} aria-pressed={kind === null} onClick={() => setKind(null)}>Hepsi</button></li>
        {KINDS.map((k) => (
          <li key={k}><button type="button" className={p.chip} aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{GALLERY_KIND_LABEL[k]}</button></li>
        ))}
      </ul>
      <p className={p.muted} aria-live="polite" style={{ margin: 0 }}>{list.length} devre gösteriliyor (toplam {ALL.length})</p>

      {list.length === 0 ? (
        <div className={p.empty}><p>Bu süzgece uyan devre yok.</p><p><Button size="sm" onClick={() => { setQuery(''); setKind(null); setLessonId(''); }}>Süzgeci temizle</Button></p></div>
      ) : (
        <ul className={s.grid}>
          {list.map((item) => <li key={item.id}><GalleryCard item={item} /></li>)}
        </ul>
      )}
    </div>
  );
}

function GalleryCard({ item }: { item: GalleryItem }) {
  const navigate = useNavigate();
  const save = useProgress((x) => x.saveLabCircuit);
  const hid = `g-${item.id.replace(/[^a-zA-Z0-9-]/g, '-')}`;

  const openInLab = () => {
    const name = labName(item);
    const copy = forLab(item.circuit);
    // Aynı devre daha önce açıldıysa yeni kopya oluşturma
    const existing = Object.entries(useProgress.getState().labCircuits).find(([, c]) => c.name === name && JSON.stringify(c.circuit) === JSON.stringify(copy));
    const id = existing ? existing[0] : save(name, copy);
    navigate(`/lab?devre=${encodeURIComponent(id)}`);
  };

  return (
    <article className={s.card} aria-labelledby={hid}>
      <LazyPreview item={item} />
      <div className={s.body}>
        <div className={s.meta}>
          <span className={s.kind}>{GALLERY_KIND_LABEL[item.kind]}</span>
          <span className={p.muted}>{item.partCount} parça</span>
        </div>
        <h2 id={hid} className={s.title}>{item.title}</h2>
        <p className={s.lesson}>{item.lessonLabel}{item.source ? ` · ${item.source}` : ''}</p>
        {item.caption && <p className={s.caption}>{plain(item.caption)}</p>}
        <div className={s.actions}>
          <Button size="sm" variant="primary" onClick={openInLab} aria-describedby={hid}>Laboratuvarda aç</Button>
          <Link className={p.link} to={item.href}>{item.href.startsWith('/gorev') ? 'Göreve git' : 'Derste gör'} <IconArrowRight /></Link>
        </div>
      </div>
    </article>
  );
}

/** Önizleme yalnızca kart görünür alana yaklaşınca çizilir (her devre motorla çözülür) */
function LazyPreview({ item }: { item: GalleryItem }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (visible || !ref.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setVisible(true); io.disconnect(); }
    }, { rootMargin: '300px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [visible]);
  return (
    <div ref={ref} className={s.preview}>
      {visible ? <CircuitView circuit={item.circuit} ariaLabel={item.ariaLabel} height={180} showVoltages={false} showCurrent={false} /> : <div className={s.placeholder} role="img" aria-label={item.ariaLabel} />}
    </div>
  );
}
