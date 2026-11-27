// Tiny key-value store on IndexedDB. Flyers hold base64 images, which overflow
// the ~5 MB localStorage quota after one or two photos; IndexedDB does not.
// Every call is guarded: when IndexedDB is unavailable (private mode, blocked
// storage) values live in memory for the session and nothing throws.

const DB_NAME = 'flyer-studio';
const STORE = 'kv';

/** Storage keys used across the app. One key per editor plus the shared brand. */
export const STORAGE_KEYS = {
  brand: 'flyer-studio:brand',
  single: 'flyer-studio:single',
  grid: 'flyer-studio:grid',
  grid2x2: 'flyer-studio:grid2x2',
  bulk: 'flyer-studio:bulk',
};

/** localStorage keys written by earlier versions; read once for migration. */
export const LEGACY_KEYS = {
  singleData: 'flyer-studio-data',
  singleTemplate: 'flyer-studio-template',
  grid: 'grid-flyer-data',
  grid2x2: 'grid2x2-flyer-data',
};

const memory = new Map();
let dbPromise = null;
let persistent = true;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') throw new Error('IndexedDB unavailable');
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  }).then((db) => {
    if (!db) persistent = false;
    return db;
  });
  return dbPromise;
}

function run(mode, action) {
  return openDb().then((db) => {
    if (!db) return { ok: false };
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, mode);
        const request = action(tx.objectStore(STORE));
        tx.oncomplete = () => resolve({ ok: true, value: request?.result });
        tx.onerror = () => resolve({ ok: false, error: tx.error });
        tx.onabort = () => resolve({ ok: false, error: tx.error });
      } catch (error) {
        resolve({ ok: false, error });
      }
    });
  });
}

/** Read a value. Resolves to `undefined` when the key does not exist. Never rejects. */
export async function get(key) {
  if (memory.has(key)) return memory.get(key);
  const result = await run('readonly', (store) => store.get(key));
  return result.ok ? result.value : undefined;
}

/**
 * Write a value (any structured-cloneable object). Never rejects.
 * @returns {Promise<boolean>} true when written to IndexedDB, false when only kept in memory.
 */
export async function set(key, value) {
  const result = await run('readwrite', (store) => store.put(value, key));
  if (result.ok) {
    memory.delete(key);
    return true;
  }
  memory.set(key, value);
  return false;
}

/** Delete a value. Never rejects. */
export async function del(key) {
  memory.delete(key);
  await run('readwrite', (store) => store.delete(key));
}

/** Delete everything the app has saved, including legacy localStorage keys. Never rejects. */
export async function clearAll() {
  memory.clear();
  await run('readwrite', (store) => store.clear());
  Object.values(LEGACY_KEYS).forEach(removeLegacy);
}

/** False once IndexedDB has been found unusable in this session. */
export function isPersistent() {
  return persistent;
}

/** Read and JSON-parse a legacy localStorage key. Returns null on any problem. */
export function readLegacy(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  } catch {
    return null;
  }
}

export function removeLegacy(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}
