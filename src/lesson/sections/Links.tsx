/** Devre görevi ve gerçek uygulama kartları: içerikten okunur, ayrıntı sayfasına bağlanır. */
import { Link } from 'react-router-dom';
import { Badge, RichText } from '@/ui';
import { taskById, experimentById } from '@/content';
import { useProgress } from '@/store/progress';
import s from '../lesson.module.css';
import type { SectionProps } from '../types';

export const TASK_KIND: Record<string, string> = { build: 'Kur', design: 'Tasarla', fix: 'Hata bul', pick: 'Parça seç' };

export function CircuitTaskSection({ section }: SectionProps<'circuit-task'>) {
  const tasks = useProgress((p) => p.tasks);
  return (
    <div className={s.linkCards}>
      {section.taskIds.map((id) => {
        const t = taskById(id);
        const st = tasks[id];
        if (!t) return <Missing key={id} what="Görev" id={id} />;
        return (
          <Link key={id} to={`/gorev/${id}`} className={s.linkCard}>
            <div className={s.linkCardHead}>
              <Badge>{TASK_KIND[t.type] ?? t.type}</Badge>
              {st?.done ? <Badge tone="ok">✓ Tamamlandı</Badge> : st?.attempts ? <Badge tone="warn">Sürüyor · {st.attempts} deneme</Badge> : <Badge>Başlanmadı</Badge>}
            </div>
            <div className={s.linkCardTitle}>{t.title}</div>
            <div className={s.linkCardBody}><RichText text={t.brief} /></div>
            <span className={s.linkCardGo}>{st?.done ? 'Görevi aç' : 'Göreve git'} →</span>
          </Link>
        );
      })}
    </div>
  );
}

export function RealworldSection({ section }: SectionProps<'realworld'>) {
  const measurements = useProgress((p) => p.measurements);
  return (
    <div className={s.linkCards}>
      {section.experimentIds.map((id) => {
        const e = experimentById(id);
        if (!e) return <Missing key={id} what="Deney" id={id} />;
        const recs = measurements.filter((m) => m.experimentId === id);
        return (
          <Link key={id} to={`/uygulama/${id}`} className={s.linkCard}>
            <div className={s.linkCardHead}>
              <Badge>Masada deney</Badge>
              {recs.length ? <Badge tone="ok">✓ {recs.length} kayıt</Badge> : <Badge>Ölçüm kaydı yok</Badge>}
            </div>
            <div className={s.linkCardTitle}>{e.title}</div>
            <div className={s.linkCardBody}><RichText text={e.summary} /></div>
            <div className={s.muted}>{e.materials.length} malzeme · {e.steps.length} adım · {e.measurements.length} ölçüm</div>
            <span className={s.linkCardGo}>{recs.length ? 'Kayıtları aç' : 'Deneye git'} →</span>
          </Link>
        );
      })}
    </div>
  );
}

function Missing({ what, id }: { what: string; id: string }) {
  return (
    <div className={s.linkCard} data-missing>
      <div className={s.linkCardHead}><Badge tone="warn">Bulunamadı</Badge></div>
      <div className={s.linkCardTitle}>{what} içeriği henüz yok</div>
      <div className={s.muted}>Kimlik: <code>{id}</code></div>
    </div>
  );
}
