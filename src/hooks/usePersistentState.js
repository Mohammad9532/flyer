import { useCallback, useEffect, useRef, useState } from 'react';
import { loadStored } from './persist.js';
import { useAutosave } from './useAutosave.js';

/**
 * useState that survives reloads. The value is loaded asynchronously from
 * IndexedDB (lib/storage.js), merged over `defaults` with shape checks, and
 * saved back with a debounce. Nothing here can throw into a render.
 *
 * @param {string} key  one of STORAGE_KEYS
 * @param {*} defaults  the complete shape; keep it a module-level constant
 * @param {object} [options]
 * @param {*} [options.initial]  value for a first-time visitor (defaults to `defaults`)
 * @param {(value:*)=>*} [options.normalize]  validates / migrates a loaded value
 * @param {()=>*} [options.legacy]  returns data saved by an earlier version, or null
 * @returns {[*, Function, {ready:boolean, persisted:boolean, reset:(value?:*)=>void}]}
 *   ready: false until the saved value has loaded (render a loading state, do not save over it)
 *   persisted: false when the browser refuses storage and the value lives in memory only
 *   reset(value = defaults): replace the value
 */
export function usePersistentState(key, defaults, options = {}) {
  const [state, setState] = useState(() => (options.initial === undefined ? defaults : options.initial));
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
      setState(value);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const persisted = useAutosave(key, state, ready);

  const reset = useCallback((value) => {
    setState(value === undefined ? defaultsRef.current : value);
  }, []);

  return [state, setState, { ready, persisted, reset }];
}
