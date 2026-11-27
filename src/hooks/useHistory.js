import { useCallback, useMemo, useReducer } from 'react';

const DEFAULT_LIMIT = 100;
const COALESCE_MS = 1000;

function reducer(history, action) {
  switch (action.type) {
    case 'set': {
      const next = typeof action.updater === 'function' ? action.updater(history.present) : action.updater;
      if (Object.is(next, history.present)) return history;
      // Unrecorded frames (a drag in progress) remember where the gesture began,
      // so the set that commits it makes the pre-gesture value the undo step.
      if (action.record === false) return { ...history, present: next, base: 'base' in history ? history.base : history.present };
      const previous = 'base' in history ? history.base : history.present;
      const coalesce = action.key != null
        && action.key === history.key
        && action.time - history.time < COALESCE_MS
        && history.past.length > 0;
      return {
        past: coalesce ? history.past : [...history.past, previous].slice(-action.limit),
        present: next,
        future: [],
        key: action.key ?? null,
        time: action.time,
      };
    }
    case 'undo': {
      // Undo during an uncommitted gesture just abandons the gesture.
      if ('base' in history) return { past: history.past, present: history.base, future: history.future, key: null, time: 0 };
      if (!history.past.length) return history;
      return {
        past: history.past.slice(0, -1),
        present: history.past[history.past.length - 1],
        future: [history.present, ...history.future],
        key: null,
        time: 0,
      };
    }
    case 'redo': {
      if (!history.future.length || 'base' in history) return history;
      return {
        past: [...history.past, history.present],
        present: history.future[0],
        future: history.future.slice(1),
        key: null,
        time: 0,
      };
    }
    case 'reset':
      return { past: [], present: action.value, future: [], key: null, time: 0 };
    default:
      return history;
  }
}

/**
 * State with undo / redo.
 *
 * set(updater, options?)
 *   updater            next value or (previous) => next (must be pure)
 *   options.coalesce   string key; consecutive sets with the same key less than a
 *                      second apart become ONE undo step (pass the field name while
 *                      typing, or e.g. "image-3-zoom" while a slider moves)
 *   options.history    false = change the value without an undo step (live drag
 *                      frames). The next normal set commits the gesture: undo then
 *                      returns to the value from before the first live frame.
 *
 * @param {*} initial
 * @param {{limit?:number}} [options]  maximum undo steps kept (default 100)
 * @returns {{state:*, set:Function, undo:()=>void, redo:()=>void, canUndo:boolean, canRedo:boolean, reset:(value:*)=>void}}
 *   reset(value) replaces the value and clears the history.
 */
export function useHistory(initial, { limit = DEFAULT_LIMIT } = {}) {
  const [history, dispatch] = useReducer(reducer, initial, (value) => ({ past: [], present: value, future: [], key: null, time: 0 }));

  const set = useCallback((updater, options = {}) => {
    dispatch({ type: 'set', updater, key: options.coalesce, record: options.history, time: Date.now(), limit });
  }, [limit]);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const reset = useCallback((value) => dispatch({ type: 'reset', value }), []);

  return useMemo(() => ({
    state: history.present,
    set,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  }), [history, set, undo, redo, reset]);
}
