import { useId } from 'react';
import { cx } from '../../lib/cx.js';

/**
 * Label + control + optional hint / error. The control is passed as children
 * and is associated with the label by nesting, so no ids are needed:
 *
 * <Field label="Product name" hint="Shown as the main title">
 *   <input className="input" dir="auto" value={…} onChange={…} />
 * </Field>
 *
 * Use className "input" on <input>, "textarea" on <textarea>, "select" on <select>.
 * For several controls under one caption use <FieldGroup>.
 */
export function Field({ label, hint, error, className, children }) {
  return (
    <label className={cx('field', error && 'field--error', className)}>
      <span className="field__label">{label}</span>
      {children}
      {error ? <span className="field__error" role="alert">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  );
}

/** A caption over a group of controls (toggle groups, button rows). Renders role="group". */
export function FieldGroup({ label, hint, className, children }) {
  const id = useId();
  return (
    <div className={cx('field', className)} role="group" aria-labelledby={id}>
      <span className="field__label" id={id}>{label}</span>
      {children}
      {hint ? <span className="field__hint">{hint}</span> : null}
    </div>
  );
}

/**
 * Text input with a label. Text is dir="auto" so Arabic is typed right-to-left.
 * <TextField label="Price" value={flyer.price} onChange={(value) => …} inputMode="decimal" />
 * onChange receives the string value. inputRef is forwarded to the <input>.
 */
export function TextField({ label, hint, error, value, onChange, className, inputRef, type = 'text', ...rest }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      <input
        ref={inputRef}
        className="input"
        type={type}
        dir={type === 'text' ? 'auto' : undefined}
        value={value ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
        {...rest}
      />
    </Field>
  );
}

/** Multi-line text with a label. onChange receives the string value. */
export function TextAreaField({ label, hint, error, value, onChange, className, inputRef, rows = 2, ...rest }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      <textarea
        ref={inputRef}
        className="textarea"
        dir="auto"
        rows={rows}
        value={value ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
        {...rest}
      />
    </Field>
  );
}

/**
 * Select with a label.
 * <SelectField label="Font" value={flyer.font} onChange={…} options={FONTS.map((f) => ({ value: f.id, label: f.label }))} />
 * options: Array<{ value: string, label: string }>. onChange receives the value.
 */
export function SelectField({ label, hint, value, onChange, options, className, ...rest }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select className="select" value={value} onChange={(event) => onChange?.(event.target.value)} {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </Field>
  );
}

/**
 * Range slider with a label and a value read-out.
 * <RangeField label="Zoom" value={image.scale} min={IMAGE_SCALE_MIN} max={IMAGE_SCALE_MAX} step={0.01}
 *             format={(v) => `${Math.round(v * 100)}%`} onChange={(value) => …} />
 * onChange receives a number.
 */
export function RangeField({ label, value, onChange, min = 0, max = 100, step = 1, format, className, ...rest }) {
  return (
    <label className={cx('field', 'field--range', className)}>
      <span className="field__label">
        {label}
        <span className="field__value">{format ? format(value) : value}</span>
      </span>
      <input
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange?.(Number(event.target.value))}
        {...rest}
      />
    </label>
  );
}

/**
 * Segmented toggle (single choice).
 * <Segmented label="Orientation" value={flyer.orientation} onChange={…}
 *            options={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]} />
 * label is used as the accessible name; pass hideLabel to hide the caption visually.
 */
export function Segmented({ label, value, onChange, options, hideLabel = false, className }) {
  const id = useId();
  return (
    <div className={cx('field', className)} role="radiogroup" aria-labelledby={id}>
      <span className={cx('field__label', hideLabel && 'sr-only')} id={id}>{label}</span>
      <div className="segmented">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            className={cx('segmented__item', option.value === value && 'is-active')}
            title={option.hint}
            onClick={() => onChange?.(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
