/** IndexedDB katmanı. Veri yalnızca cihazda saklanır. */
import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'devre-atolyesi';
const DB_VERSION = 1;
let dbp: Promise<IDBPDatabase> | null = null;

function db() {
  if (!dbp) {
    dbp = openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos');
      },
    });
  }
  return dbp;
}

const hasIDB = () => typeof indexedDB !== 'undefined';

export const kv = {
  async get(key: string): Promise<string | null> {
    if (!hasIDB()) return null;
    return ((await (await db()).get('kv', key)) as string | undefined) ?? null;
  },
  async set(key: string, value: string) {
    if (!hasIDB()) return;
    await (await db()).put('kv', value, key);
  },
  async del(key: string) {
    if (!hasIDB()) return;
    await (await db()).delete('kv', key);
  },
};

/** Fotoğraflar (deney kayıtları) Blob olarak ayrı depoda; dışa aktarımda data URL'e çevrilir. */
export const photos = {
  async put(id: string, blob: Blob) { await (await db()).put('photos', blob, id); },
  async get(id: string): Promise<Blob | undefined> { return (await db()).get('photos', id) as Promise<Blob | undefined>; },
  async del(id: string) { await (await db()).delete('photos', id); },
  async all(): Promise<Record<string, Blob>> {
    const d = await db();
    const keys = (await d.getAllKeys('photos')) as string[];
    const out: Record<string, Blob> = {};
    for (const k of keys) out[k] = (await d.get('photos', k)) as Blob;
    return out;
  },
  async clear() { await (await db()).clear('photos'); },
};
