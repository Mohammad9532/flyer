import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Honour "?template=<id>" on an editor route (links from the template gallery).
 * Once the saved document has loaded, a valid id is handed to `onTemplate`
 * exactly once and the parameter is removed from the URL, so a reload does not
 * re-apply it over later edits.
 *
 * useTemplateParam(ready, isSingleTemplate, (id) => set((flyer) => applyTemplate(flyer, id)));
 *
 * @param {boolean} ready  the `ready` flag of useProjectState
 * @param {(id:string)=>boolean} isValid  isSingleTemplate or isGridTheme
 * @param {(id:string)=>void} onTemplate
 */
export function useTemplateParam(ready, isValid, onTemplate) {
  const [params, setParams] = useSearchParams();
  const handlers = useRef({ isValid, onTemplate });
  const handled = useRef(null);

  useEffect(() => {
    handlers.current = { isValid, onTemplate };
  });

  useEffect(() => {
    if (!ready) return;
    const id = params.get('template');
    if (id === null) {
      handled.current = null;
      return;
    }
    if (handled.current !== id && handlers.current.isValid(id)) handlers.current.onTemplate(id);
    handled.current = id;
    const next = new URLSearchParams(params);
    next.delete('template');
    setParams(next, { replace: true });
  }, [ready, params, setParams]);
}
