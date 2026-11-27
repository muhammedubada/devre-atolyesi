/** JSON dışa/içe aktarma. Fotoğraflar data URL olarak gömülür. */
import { photos } from './db';
import { snapshot, useProgress, emptyProgress, type ProgressData } from './progress';

interface Backup { app: 'devre-atolyesi'; exportedAt: string; data: ProgressData; photos: Record<string, string> }

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(b); });

export async function exportBackup(): Promise<Blob> {
  const ph = await photos.all();
  const enc: Record<string, string> = {};
  for (const [k, v] of Object.entries(ph)) enc[k] = await toDataUrl(v);
  const b: Backup = { app: 'devre-atolyesi', exportedAt: new Date().toISOString(), data: snapshot(), photos: enc };
  return new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' });
}

export async function importBackup(text: string): Promise<void> {
  const parsed = JSON.parse(text) as Partial<Backup>;
  if (parsed.app !== 'devre-atolyesi' || !parsed.data || parsed.data.version !== 1) throw new Error('invalid');
  await photos.clear();
  for (const [k, url] of Object.entries(parsed.photos ?? {})) {
    const blob = await (await fetch(url)).blob();
    await photos.put(k, blob);
  }
  useProgress.getState().replaceAll({ ...emptyProgress(), ...parsed.data });
}

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
