import { LoaderCircle } from 'lucide-react';
import { cx } from '../../lib/cx.js';

/**
 * <Button variant="primary" icon={<Download size={16} />} loading={busy} onClick={…}>Download</Button>
 *
 * variant: 'primary' | 'secondary' (default) | 'ghost' | 'danger'
 * size:    'sm' | 'md' (default)
 * icon:    element shown before the label
 * loading: shows a spinner and disables the button
 * block:   full width
 * Any other prop goes to the <button> (type defaults to "button").
 */
export function Button({ variant = 'secondary', size = 'md', icon, loading = false, block = false, className, children, disabled, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      className={cx('btn', `btn--${variant}`, size === 'sm' && 'btn--sm', block && 'btn--block', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : icon}
      {children != null && <span className="btn__label">{children}</span>}
    </button>
  );
}

/**
 * Icon-only button with an accessible name.
 * <IconButton label="Undo" onClick={undo} disabled={!canUndo}><Undo2 size={16} /></IconButton>
 *
 * label:   required; becomes aria-label and the tooltip
 * variant: 'ghost' (default) | 'secondary' | 'primary' | 'danger'
 * size:    'sm' | 'md' (default)
 * active:  pressed state (sets aria-pressed)
 */
export function IconButton({ label, variant = 'ghost', size = 'md', active, loading = false, className, children, disabled, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      className={cx('btn', 'btn--icon', `btn--${variant}`, size === 'sm' && 'btn--sm', active && 'is-active', className)}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : children}
    </button>
  );
}
