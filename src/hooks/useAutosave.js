import { useEffect, useRef, useState } from 'react';
import { SAVE_DELAY_MS, STORAGE_WARNING, createSaver } from './persist.js';
import { useToast } from './useToast.js';

let warned = false;

/**
 * Save `value` under `key` (debounced) once `ready` is true. Pending writes are
 * flushed when the component unmounts and when the page is hidden.
 * @returns {boolean} false when the browser refuses storage and the value only lives in memory
 */
export function useAutosave(key, value, ready) {
  const toast = useToast();
  const [persisted, setPersisted] = useState(true);
  const saverRef = useRef(null);

  useEffect(() => {
    const saver = createSaver(key, SAVE_DELAY_MS, (ok) => {
      setPersisted(ok);
      if (!ok && !warned) {
        warned = true;
        toast.error(STORAGE_WARNING, { id: 'storage-warning', duration: 10000 });
      }
    });
    saverRef.current = saver;
    window.addEventListener('pagehide', saver.flush);
    return () => {
      window.removeEventListener('pagehide', saver.flush);
      saver.flush();
      saverRef.current = null;
    };
  }, [key, toast]);

  useEffect(() => {
    if (ready) saverRef.current?.schedule(value);
  }, [key, ready, value]);

  return persisted;
}
