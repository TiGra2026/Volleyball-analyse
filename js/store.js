import { createState } from './model.js';

export function memoryBackend() {
  let v = null;
  return { async get() { return v; }, async set(str) { v = str; } };
}

/** IndexedDB-Backend: DB "volleyball", Store "state", Schlüssel "main". */
export function idbBackend() {
  const open = () => new Promise((resolve, reject) => {
    const req = indexedDB.open('volleyball', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('state');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('state', mode);
      const req = fn(tx.objectStore('state'));
      tx.oncomplete = () => { db.close(); resolve(req.result ?? null); };
      tx.onerror = () => reject(tx.error);
    });
  };
  return {
    get: () => run('readonly', (s) => s.get('main')),
    set: (str) => run('readwrite', (s) => s.put(str, 'main')).then(() => undefined),
  };
}

export async function loadState(backend) {
  try {
    const raw = await backend.get();
    if (!raw) return createState();
    const s = JSON.parse(raw);
    if (!s || s.version !== 1 || !Array.isArray(s.players) || !Array.isArray(s.matches)) return createState();
    return s;
  } catch {
    return createState();
  }
}

export async function saveState(backend, state) {
  await backend.set(JSON.stringify(state));
}
