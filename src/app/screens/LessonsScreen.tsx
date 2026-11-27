import { Link } from 'react-router-dom';
import s from './screens.module.css';
import { Card, Eyebrow, Badge, ProgressBar } from '@/ui';
import { useProgress } from '@/store/progress';
import { lessonStatus } from '@/store/selectors';
import { roadmap, lessonsOfStage } from '@/content';

export function LessonsScreen() {
  const p = useProgress();
  return (
    <div className={s.page}>
      <div className={s.head}>
        <div>
          <Eyebrow>Dersler</Eyebrow>
          <h1>Her ders aynı sırayla ilerler</h1>
          <p className={s.lead}>Kavram, hareketli devre, formül, çözümlü örnek, deneme, sorular, devre görevi ve masadaki deney. Ders; sorular, görevler ve deney tamamlanınca biter.</p>
        </div>
      </div>
      {roadmap.stages.map((st) => {
        const ls = lessonsOfStage(st.id);
        return (
          <Card key={st.id} className={!st.available || ls.length === 0 ? s.cardLocked : undefined} eyebrow={`Aşama ${st.order}`} title={st.title} actions={!st.available || ls.length === 0 ? <Badge>Yakında</Badge> : undefined}>
            {ls.length === 0 ? (
              <p className={s.muted} style={{ margin: 0 }}>Bu aşamanın dersleri yakında eklenecek. Hedef listesini yol haritasında işaretleyebilirsin.</p>
            ) : (
              <div className={s.lessonList}>
                {ls.map((l) => {
                  const st2 = lessonStatus(l, p);
                  return (
                    <Link key={l.id} to={`/ders/${l.id}`} className={`${s.lessonRow} ${st2.complete ? s.lessonDone : st2.started ? s.lessonActive : ''}`}>
                      <div className={s.lessonNo}>{String(l.order).padStart(2, '0')}</div>
                      <div>
                        <div className={s.lessonTitle}>{l.title}</div>
                        <div className={s.muted}>{l.subtitle} · {l.duration}</div>
                        {st2.started && <div className={s.lessonBar}><ProgressBar value={Math.round(st2.ratio * 100)} max={100} showValue={false} label="" /></div>}
                      </div>
                      {st2.complete ? <Badge tone="ok">Bitti</Badge> : st2.started ? <Badge tone="warn">Sürüyor</Badge> : <Badge>Başlanmadı</Badge>}
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
