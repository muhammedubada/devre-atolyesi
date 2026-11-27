/**
 * Serbest laboratuvar (/lab): editör, kaydet/aç/sil, JSON (editör araç çubuğunda), temizle, osiloskop (zaman analizi).
 * Adres çubuğundan devre açma: `#/lab?devre=<kayıtlı devre id>` (saveLabCircuit'in döndürdüğü id).
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Eyebrow } from '@/ui';
import { useProgress } from '@/store/progress';
import { CircuitEditor } from './CircuitEditor';
import { Oscilloscope } from './Oscilloscope';
import type { LabCircuit } from './types';
import s from './lab.module.css';

/** Slayt 6: 24 V kaynak, 10 kΩ direnç, GND */
export const SAMPLE_CIRCUIT: LabCircuit = {
  version: 1,
  components: [
    { id: 'V1', kind: 'vsource', x: 0, y: 0, rot: 90, params: { V: 24 }, label: 'V1' },
    { id: 'R1', kind: 'resistor', x: 8, y: 0, rot: 90, params: { R: 10000 }, label: 'R1', pkg: '0805' },
    { id: 'GND', kind: 'ground', x: 4, y: 6, rot: 0, params: {} },
  ],
  wires: [
    { id: 'w1', points: [{ x: 0, y: 0 }, { x: 8, y: 0 }] },
    { id: 'w2', points: [{ x: 0, y: 4 }, { x: 0, y: 6 }, { x: 8, y: 6 }, { x: 8, y: 4 }] },
  ],
};

const EMPTY: LabCircuit = { version: 1, components: [], wires: [] };

const fmtDate = (iso: string) => {
  try { return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)); } catch { return iso; }
};

export function LabScreen() {
  const [circuit, setCircuit] = useState<LabCircuit>(SAMPLE_CIRCUIT);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const saved = useProgress((st) => st.labCircuits);
  const saveLabCircuit = useProgress((st) => st.saveLabCircuit);
  const deleteLabCircuit = useProgress((st) => st.deleteLabCircuit);
  const nameId = useId();
  const scopeId = useId();
  const [scopeOpen, setScopeOpen] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const hydrated = useProgress((st) => st.hydrated);
  const [params] = useSearchParams();
  const wanted = params.get('devre');
  const loadedFor = useRef<string | null>(null);
  // Adresteki kayıtlı devreyi aç (her id için bir kez; depo yüklendikten sonra)
  useEffect(() => {
    if (!wanted || loadedFor.current === wanted) return;
    const item = saved[wanted];
    if (item) {
      loadedFor.current = wanted;
      setCircuit(item.circuit);
      setEditorKey((k) => k + 1); // editör yeniden kurulsun ve devreyi görünüme sığdırsın
      setNote(`“${item.name}” açıldı.`);
    } else if (hydrated) {
      loadedFor.current = wanted;
      setNote('Adresteki kayıtlı devre bulunamadı (silinmiş ya da başka bir tarayıcıda kaydedilmiş olabilir). Örnek devre gösteriliyor.');
    }
  }, [wanted, saved, hydrated]);
  const list = Object.entries(saved).sort((a, b) => b[1].savedAt.localeCompare(a[1].savedAt));

  const doSave = () => {
    const n = name.trim();
    if (!n) return;
    saveLabCircuit(n, circuit);
    setSaving(false);
    setName('');
    setNote(`“${n}” kaydedildi.`);
  };

  return (
    <div className={s.page}>
      <div className={s.head}>
        <div className={s.titleBlock}>
          <Eyebrow>Serbest laboratuvar</Eyebrow>
          <h1 className={s.title}>Devre laboratuvarı</h1>
          <p className={s.lead}>Parçaları yerleştir, tellerle bağla; akım, gerilim ve güç her değişiklikte yeniden hesaplanır.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" onClick={() => { setSaving((x) => !x); setNote(null); }} aria-expanded={saving}>Kaydet</Button>
          <Button onClick={() => { setCircuit(SAMPLE_CIRCUIT); setNote('Örnek devre yüklendi (24 V, 10 kΩ).'); }}>Örnek devre</Button>
          <Button onClick={() => setScopeOpen((x) => !x)} aria-expanded={scopeOpen} aria-controls={scopeId}>{scopeOpen ? 'Osiloskobu kapat' : 'Osiloskop'}</Button>
          <Button variant="danger" onClick={() => { setCircuit(EMPTY); setNote('Tuval temizlendi. Geri almak için Ctrl+Z.'); }} disabled={!circuit.components.length && !circuit.wires.length}>Temizle</Button>
        </div>
      </div>

      {saving && (
        <form className={s.saveForm} onSubmit={(e) => { e.preventDefault(); doSave(); }}>
          <label htmlFor={nameId}>Devrenin adı</label>
          <input id={nameId} className={s.input} value={name} maxLength={60} autoFocus placeholder="ör. LED ön direnci denemesi" onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setSaving(false); }} />
          <Button type="submit" variant="primary" disabled={!name.trim()}>Kaydet</Button>
          <Button onClick={() => setSaving(false)}>Vazgeç</Button>
        </form>
      )}
      {note && <p className={s.note} role="status">{note}</p>}

      <CircuitEditor key={editorKey} value={circuit} onChange={setCircuit} live height="max(520px, calc(100vh - 230px))" />

      {scopeOpen && (
        <section id={scopeId} aria-labelledby={`${scopeId}-h`} className={s.scopeSec}>
          <h2 id={`${scopeId}-h`} className={s.h2}>Zaman analizi / osiloskop</h2>
          <Oscilloscope circuit={circuit} />
        </section>
      )}

      <section aria-labelledby="saved-h" className={s.saved}>
        <h2 id="saved-h" className={s.h2}>Kayıtlı devreler <span className={s.count}>{list.length}</span></h2>
        {list.length === 0 ? (
          <p className={s.muted}>Henüz kayıtlı devre yok. “Kaydet” ile bu tarayıcıya kaydedebilirsin.</p>
        ) : (
          <ul className={s.list}>
            {list.map(([id, item]) => (
              <li key={id} className={s.item}>
                <div className={s.itemText}>
                  <strong className={s.itemName}>{item.name}</strong>
                  <span className={s.muted}>{fmtDate(item.savedAt)} · {item.circuit.components.length} parça · {item.circuit.wires.length} tel</span>
                </div>
                <div className={s.itemActions}>
                  {confirmDel === id ? (
                    <>
                      <span className={s.muted}>Silinsin mi?</span>
                      <Button variant="danger" onClick={() => { deleteLabCircuit(id); setConfirmDel(null); setNote(`“${item.name}” silindi.`); }}>Evet, sil</Button>
                      <Button onClick={() => setConfirmDel(null)}>Hayır</Button>
                    </>
                  ) : (
                    <>
                      <Button onClick={() => { setCircuit(item.circuit); setNote(`“${item.name}” açıldı.`); window.scrollTo({ top: 0 }); }}>Aç</Button>
                      <Button variant="ghost" onClick={() => setConfirmDel(id)} aria-label={`${item.name} devresini sil`}>Sil</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
