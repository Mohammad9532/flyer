import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cx } from '../../lib/cx.js';
import { IconButton } from './Button.jsx';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible dialog: role="dialog", aria-modal, labelled by its title, focus
 * moved in and trapped, Escape and backdrop click close it, focus returns to
 * the opener, and it fits small screens.
 *
 * <Modal open={open} onClose={close} title="Bulk import" size="lg"
 *        footer={<><Button onClick={close}>Cancel</Button><Button variant="primary">Apply</Button></>}>
 *   …
 * </Modal>
 *
 * open: boolean                 renders nothing when false
 * onClose: () => void
 * title: string                 required (accessible name)
 * description?: string          one line under the title
 * size?: 'sm' | 'md' | 'lg' | 'xl'   (420 / 560 / 820 / 1040 px max width; default 'md')
 * footer?: node                 right-aligned action row
 * dismissible?: boolean         false disables Escape / backdrop / close button (while a job runs)
 * initialFocusRef?: ref         element to focus on open (default: first focusable in the body)
 * className?: string            added to the dialog panel
 */
export function Modal({ open, onClose, title, description, size = 'md', footer, dismissible = true, initialFocusRef, className, children }) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const panel = panelRef.current;
    const first = initialFocusRef?.current
      || panel?.querySelector('.modal__body')?.querySelector(FOCUSABLE)
      || panel;
    first?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const onKeyDown = (event) => {
    if (event.key === 'Escape' && dismissible) {
      event.stopPropagation();
      closeRef.current?.();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(panelRef.current?.querySelectorAll(FOCUSABLE) || []).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget) closeRef.current?.();
      }}
    >
      <div
        ref={panelRef}
        className={cx('modal', `modal--${size}`, className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <header className="modal__header">
          <div className="modal__heading">
            <h2 className="modal__title" id={titleId}>{title}</h2>
            {description ? <p className="modal__description" id={descriptionId}>{description}</p> : null}
          </div>
          {dismissible ? (
            <IconButton label="Close" onClick={() => closeRef.current?.()}><X size={18} /></IconButton>
          ) : null}
        </header>
        <div className="modal__body">{children}</div>
        {footer ? <footer className="modal__footer">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
