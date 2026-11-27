/** Join class names, skipping falsy values: cx('btn', active && 'is-active'). */
export function cx(...names) {
  return names.filter(Boolean).join(' ');
}
