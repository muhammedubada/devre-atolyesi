/** Kavram ve formül bölümleri (etkileşimsiz). */
import { RichText, Table, Callout } from '@/ui';
import s from '../lesson.module.css';
import type { SectionProps } from '../types';

export function Note({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p className={s.note}><span className={s.noteTag}>Not</span> {text}</p>
  );
}

export function ConceptSection({ section }: SectionProps<'concept'>) {
  return (
    <>
      <div className={s.prose}><RichText text={section.body} /></div>
      {section.cards && section.cards.length > 0 && (
        <div className={s.cards}>
          {section.cards.map((c, i) => (
            <div key={i} className={s.miniCard}>
              <h3 className={s.miniTitle}>{c.title}</h3>
              <div className={s.prose}><RichText text={c.body} /></div>
            </div>
          ))}
        </div>
      )}
      <Note text={section.note} />
    </>
  );
}

export function FormulaSection({ section }: SectionProps<'formula'>) {
  return (
    <>
      {section.body && <div className={s.prose}><RichText text={section.body} /></div>}
      <div className={s.formulas}>
        {section.formulas.map((f, i) => (
          <div key={i} className={s.formula}>
            <div className={s.formulaLabel}>{f.label}</div>
            <div className={s.formulaExpr}>{f.expr}</div>
            {f.desc && <div className={s.formulaDesc}>{f.desc}</div>}
          </div>
        ))}
      </div>
      {section.shortcut && (
        <Callout title="Birim kısayolu">
          <span className={s.shortcut}>{section.shortcut}</span>
        </Callout>
      )}
      {section.table && (
        <div className={s.tableBlock}>
          {section.table.caption && <div className={s.tableCaption}>{section.table.caption}</div>}
          <Table caption={section.table.caption} headers={section.table.headers} rows={section.table.rows.map((r) => r.map((c, j) => (j === 0 ? c : <span className="num">{c}</span>)))} />
        </div>
      )}
      <Note text={section.note} />
    </>
  );
}
