/** Attribute that links a sidebar input to the canvas text block of the same name (click-to-edit). */
export const FIELD_ATTR = 'data-edit-field';

/** Props for an input that edits `name`: `<TextField {...fieldProps('price')} />`. */
export const fieldProps = (name) => ({ [FIELD_ATTR]: name });

/** Focus and select the sidebar input that edits `name`. Returns false when there is none. */
export function focusField(container, name) {
  const input = container?.querySelector(`[${FIELD_ATTR}="${name}"]`);
  if (!input) return false;
  input.scrollIntoView({ block: 'center', behavior: 'smooth' });
  input.focus({ preventScroll: true });
  input.select?.();
  return true;
}
