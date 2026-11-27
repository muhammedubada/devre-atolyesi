import { useRef, useState } from 'react';
import s from './screens.module.css';
import { Card, Button, Callout, Eyebrow } from '@/ui';
import { useProgress, type ThemePref } from '@/store/progress';
import { exportBackup, importBackup, downloadBlob } from '@/store/backup';
import { t } from '@/i18n';

export function SettingsScreen() {
  const settings = useProgress((x) => x.settings);
  const setSettings = useProgress((x) => x.setSettings);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className={s.page}>
      <div className={s.head}><div><Eyebrow>Ayarlar</Eyebrow><h1>Ayarlar ve yedek</h1></div></div>
      <Card title="Görünüm">
        <fieldset className={s.fieldset}>
          <legend className={s.legend}>{t('settings.theme')}</legend>
          <div className={s.segmented}>
            {(['system', 'light', 'dark'] as ThemePref[]).map((th) => (
              <label key={th} className={s.choice}>
                <input type="radio" name="theme" checked={settings.theme === th} onChange={() => setSettings({ theme: th })} />
                <span className={s.swatch} data-theme-swatch={th} aria-hidden="true" />
                {t(`settings.theme.${th}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={s.check}>
          <input type="checkbox" checked={settings.reducedMotion} onChange={(e) => setSettings({ reducedMotion: e.target.checked })} />
          <span>{t('settings.motion')} <span className={s.muted}>(akım noktaları durur, değerler metin olarak kalır)</span></span>
        </label>
      </Card>
      <Card title="Veriler">
        <p className={s.muted}>Bütün ilerlemen yalnızca bu cihazda (tarayıcının IndexedDB deposunda) durur. Başka cihaza taşımak ya da yedeklemek için dışa aktar.</p>
        <div className={s.row}>
          <Button variant="primary" onClick={async () => downloadBlob(await exportBackup(), `devre-atolyesi-yedek-${new Date().toISOString().slice(0, 10)}.json`)}>{t('settings.export')}</Button>
          <Button onClick={() => fileRef.current?.click()}>{t('settings.import')}</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { await importBackup(await f.text()); setMsg({ ok: true, text: t('settings.import.ok') }); }
            catch { setMsg({ ok: false, text: t('settings.import.fail') }); }
            e.target.value = '';
          }} />
        </div>
        {msg && <div style={{ marginTop: 12 }}><Callout tone={msg.ok ? 'ok' : 'danger'}>{msg.text}</Callout></div>}
      </Card>
    </div>
  );
}
