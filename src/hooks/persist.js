// Shared plumbing for usePersistentState and useProjectState.

import * as storage from '../lib/storage.js';

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Merge a saved value over the defaults. Keys whose saved type does not match
 * the default's type (array vs object vs primitive) fall back to the default,
 * so data from an older version can never crash a render.
 */
export function mergeSaved(defaults, saved) {
  if (!isPlainObject(defaults)) {
    if (Array.isArray(defaults)) return Array.isArray(saved) ? saved : defaults;
    return saved === undefined || saved === null ? defaults : saved;
  }
  if (!isPlainObject(saved)) return defaults;
  const merged = { ...defaults, ...saved };
  Object.keys(defaults).forEach((key) => {
    const expected = defaults[key];
    const actual = merged[key];
    if (expected === null || expected === undefined) return;
    const sameKind = Array.isArray(expected)
      ? Array.isArray(actual)
      : isPlainObject(expected)
        ? isPlainObject(actual)
        : typeof actual === typeof expected;
    if (!sameKind) merged[key] = expected;
  });
  return merged;
}

/**
 * Load the value for a key: saved value → legacy value → initial → defaults.
 * @param {string} key
 * @param {*} defaults
 * @param {{initial?:*, normalize?:(value:*)=>*, legacy?:()=>*}} options
 */
export async function loadStored(key, defaults, { initial, normalize, legacy } = {}) {
  const finish = (value) => {
    try {
      return normalize ? normalize(value) : value;
    } catch {
      return defaults;
    }
  };
  const saved = await storage.get(key);
  if (saved !== undefined && saved !== null) return finish(mergeSaved(defaults, saved));
  if (legacy) {
    let migrated = null;
    try {
      migrated = legacy();
    } catch {
      migrated = null;
    }
    if (migrated !== undefined && migrated !== null) return finish(mergeSaved(defaults, migrated));
  }
  return initial === undefined ? defaults : initial;
}

/**
 * Debounced writer for one key. flush() writes a pending value immediately
 * (used on unmount and when the page is hidden, so no edit is lost).
 * @param {(persisted:boolean)=>void} onResult  false when the value could only be kept in memory
 */
export function createSaver(key, delay, onResult) {
  let timer = null;
  let pending;
  let hasPending = false;

  const flush = () => {
    if (!hasPending) return;
    clearTimeout(timer);
    hasPending = false;
    const value = pending;
    pending = undefined;
    storage.set(key, value).then(onResult);
  };

  return {
    schedule(value) {
      pending = value;
      hasPending = true;
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
  };
}

export const SAVE_DELAY_MS = 400;
export const STORAGE_WARNING = 'This browser is blocking storage, so changes will be lost when the tab closes. Save a project file to keep your work.';
