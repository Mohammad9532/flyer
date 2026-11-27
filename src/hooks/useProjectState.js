import { useCallback, useEffect, useRef, useState } from 'react';
import { loadStored } from './persist.js';
import { useAutosave } from './useAutosave.js';
import { useHistory } from './useHistory.js';

/**
 * The state hook for an editor document: persisted (IndexedDB, debounced,
 * shape-checked on load) AND undoable. Use this for the flyer / grid / sheet
 * object of each page; use usePersistentState for anything that needs no undo.
 *
 * @param {string} key  one of STORAGE_KEYS
 * @param {object} defaults  the complete document shape (DEFAULT_FLYER / DEFAULT_GRID / DEFAULT_SHEET)
 * @param {object} [options]
 * @param {object} [options.initial]  document for a first-time visitor (e.g. STARTER_FLYER)
 * @param {(value:object)=>object} [options.normalize]  normalizeFlyer / normalizeGrid / normalizeSheet
 * @param {()=>object|null} [options.legacy]  loadLegacyFlyer / loadLegacyGrid / loadLegacySheet
 * @param {number} [options.limit]  undo steps kept (default 100)
 * @returns {{
 *   state: object,
 *   set: (updater: object|((previous:object)=>object), options?: {coalesce?:string, history?:boolean}) => void,
 *   undo: () => void, redo: () => void, canUndo: boolean, canRedo: boolean,
 *   reset: (value?: object) => void,
 *   ready: boolean, persisted: boolean
 * }}
 *   set      see useHistory for `coalesce` and `history`
 *   reset    replace the document (default: `defaults`) and clear the undo history; use for "New"
 *            (to load a project file and keep it undoable, call set(importedData) instead)
 *   ready    false until the saved document has loaded; show a loading state until then
 *   persisted false when the browser refuses storage (a toast has already told the user)
 */
export function useProjectState(key, defaults, options = {}) {
  const history = useHistory(options.initial === undefined ? defaults : options.initial, { limit: options.limit });
  const { state, reset: resetHistory } = history;
  const [ready, setReady] = useState(false);
  const optionsRef = useRef(options);
  const defaultsRef = useRef(defaults);

  useEffect(() => {
    optionsRef.current = options;
    defaultsRef.current = defaults;
  });

  useEffect(() => {
    let cancelled = false;
    loadStored(key, defaultsRef.current, optionsRef.current).then((value) => {
      if (cancelled) return;
      resetHistory(value);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [key, resetHistory]);

  const persisted = useAutosave(key, state, ready);

  const reset = useCallback((value) => {
    resetHistory(value === undefined ? defaultsRef.current : value);
  }, [resetHistory]);

  return {
    state,
    set: history.set,
    undo: history.undo,
    redo: history.redo,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    reset,
    ready,
    persisted,
  };
}
