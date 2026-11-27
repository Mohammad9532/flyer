import { useEffect, useRef } from 'react';

const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');

function comboOf(event) {
  const parts = [];
  if (event.ctrlKey || event.metaKey) parts.push('mod');
  if (event.shiftKey) parts.push('shift');
  if (event.altKey) parts.push('alt');
  const key = event.key === ' ' ? 'space' : event.key.toLowerCase();
  parts.push(key);
  return parts.join('+');
}

function isTyping(target) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target.tagName !== 'INPUT') return false;
  return !['checkbox', 'radio', 'range', 'button', 'file', 'color'].includes(target.type);
}

// Controls that use plain keys themselves: arrows move a slider, a radio group
// or a roving list ([data-arrow-nav]); Delete and Backspace belong to the field.
const OWN_KEYS = 'input, select, textarea, [role="radio"], [role="slider"], [data-arrow-nav]';

function usesPlainKeys(target) {
  return target instanceof Element && target.closest(OWN_KEYS) !== null;
}

/**
 * Page-level keyboard shortcuts.
 *
 * useKeyboardShortcuts({
 *   'mod+z': undo,                 // mod = Ctrl on Windows/Linux, Cmd on macOS
 *   'mod+shift+z': redo,
 *   'mod+y': redo,
 *   'mod+s': saveProject,
 *   'mod+e': exportImage,
 *   'mod+p': print,
 *   'delete': removeActiveImage,
 *   'arrowleft': nudgeLeft,        // 'shift+arrowleft' for the Shift variant
 * });
 *
 * Keys are lower-case KeyboardEvent.key values joined with '+', modifiers in
 * the order mod, shift, alt. Handlers receive the event; the default action is
 * prevented unless the handler returns false.
 *
 * While the user is typing in a field, only shortcuts with `mod` fire, except
 * mod+z / mod+shift+z / mod+y, which are left to the field's own text undo.
 * Shortcuts without `mod` (arrows, Delete, Escape…) also stay out of the way
 * of any control that uses those keys itself: sliders, selects, radio groups
 * and lists marked with `data-arrow-nav`.
 * Nothing fires while a modal dialog is open, unless the hook is called with
 * { allowInModal: true } (the dialog's own shortcuts).
 *
 * @param {Record<string, (event: KeyboardEvent) => (void|boolean)>} shortcuts
 * @param {{enabled?: boolean, allowInModal?: boolean}} [options]
 */
export function useKeyboardShortcuts(shortcuts, { enabled = true, allowInModal = false } = {}) {
  const shortcutsRef = useRef(shortcuts);

  useEffect(() => {
    shortcutsRef.current = shortcuts;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing) return;
      const combo = comboOf(event);
      const handler = shortcutsRef.current?.[combo];
      if (!handler) return;
      if (!allowInModal && document.querySelector('[aria-modal="true"]')) return;
      const withMod = combo.startsWith('mod+');
      if (!withMod && usesPlainKeys(event.target)) return;
      if (isTyping(event.target)) {
        const textUndo = ['mod+z', 'mod+shift+z', 'mod+y'].includes(combo);
        if (!withMod || textUndo) return;
      }
      if (handler(event) !== false) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, allowInModal]);
}

/** Display label for a combo: shortcutLabel('mod+shift+z') → "Ctrl+Shift+Z" (or "⌘⇧Z" on macOS). */
export function shortcutLabel(combo) {
  const names = isMac
    ? { mod: '⌘', shift: '⇧', alt: '⌥' }
    : { mod: 'Ctrl', shift: 'Shift', alt: 'Alt' };
  const parts = combo.split('+').map((part) => names[part] || (part.length === 1 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1)));
  return parts.join(isMac ? '' : '+');
}
