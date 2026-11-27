import { createContext, useContext } from 'react';

const noop = () => '';

/** Used when a component renders outside <ToastProvider> (tests, isolated previews). */
const FALLBACK = { success: noop, error: noop, info: noop, dismiss: noop };

export const ToastContext = createContext(FALLBACK);

/**
 * Non-blocking notifications (replaces alert()).
 *
 * const toast = useToast();
 * toast.success('Flyer downloaded');
 * toast.error('Could not read the file', { duration: 8000 });
 * toast.info('No API key', { action: { label: 'Open settings', onClick: openSettings } });
 *
 * success / error / info (message, options?) → id
 *   options.id        reuse an id to replace an existing toast instead of stacking
 *   options.duration  ms before auto-dismiss (default 4000, errors 7000; 0 = stays until closed)
 *   options.action    { label, onClick } button shown in the toast
 * dismiss(id)
 *
 * The returned object is stable, so it is safe in dependency arrays.
 */
export function useToast() {
  return useContext(ToastContext);
}
