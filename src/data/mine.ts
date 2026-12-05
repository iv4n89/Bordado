import type { MyPattern } from '../analyze/suggest';

// Patrones propios en IndexedDB: llevan la imagen y el mapa de zonas, demasiado para Preferences.
const DB = 'puntadas';
const STORE = 'patterns';

let db: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      db = null;
      reject(req.error);
    };
  });
  return db;
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const store = (await open()).transaction(STORE, mode).objectStore(STORE);
  return new Promise((resolve, reject) => {
    const req = run(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const listMine = async () => ((await tx('readonly', (s) => s.getAll())) as MyPattern[]).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export const getMine = async (id: string) => ((await tx('readonly', (s) => s.get(id))) as MyPattern | undefined) ?? null;
export const putMine = (p: MyPattern) => tx('readwrite', (s) => s.put(p)).then(() => undefined);
export const deleteMine = (id: string) => tx('readwrite', (s) => s.delete(id)).then(() => undefined);

export const isMine = (id: string) => id.startsWith('mine-');
export const newMineId = () => `mine-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
