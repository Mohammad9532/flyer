import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { ToastContext } from '../../hooks/useToast.js';
import { cx } from '../../lib/cx.js';

const ICONS = { success: CircleCheck, error: TriangleAlert, info: Info };
const DEFAULT_DURATION = { success: 4000, info: 4000, error: 7000 };
const MAX_VISIBLE = 4;

/** Provides useToast() and renders the toast stack. Mount once, near the root. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((type, message, options = {}) => {
    counter.current += 1;
    const id = options.id || `toast-${counter.current}`;
    const duration = options.duration ?? DEFAULT_DURATION[type];
    const toast = { id, type, message: String(message), action: options.action };
    setToasts((list) => [...list.filter((item) => item.id !== id), toast].slice(-MAX_VISIBLE));
    clearTimeout(timers.current.get(id));
    if (duration > 0) timers.current.set(id, setTimeout(() => dismiss(id), duration));
    return id;
  }, [dismiss]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(() => ({
    success: (message, options) => show('success', message, options),
    error: (message, options) => show('error', message, options),
    info: (message, options) => show('info', message, options),
    dismiss,
  }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className="toaster" role="region" aria-label="Notifications" data-export-ignore="">
          {toasts.map((toast) => {
            const Icon = ICONS[toast.type];
            return (
              <div key={toast.id} className={cx('toast', `toast--${toast.type}`)} role={toast.type === 'error' ? 'alert' : 'status'}>
                <Icon size={18} className="toast__icon" aria-hidden="true" />
                <p className="toast__message">{toast.message}</p>
                {toast.action ? (
                  <button
                    type="button"
                    className="toast__action"
                    onClick={() => {
                      toast.action.onClick?.();
                      dismiss(toast.id);
                    }}
                  >
                    {toast.action.label}
                  </button>
                ) : null}
                <button type="button" className="toast__close" aria-label="Dismiss notification" onClick={() => dismiss(toast.id)}>
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}
