// Offer validity line: free text, or a from/to date range rendered as
// "Valid 1–7 Dec", "Valid 28 Nov – 3 Dec", "Valid until 7 Dec", "Valid from 1 Dec".

export const EMPTY_VALIDITY = { text: '', from: '', to: '' };

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeValidity(value) {
  if (!value || typeof value !== 'object') return { ...EMPTY_VALIDITY };
  return {
    text: typeof value.text === 'string' ? value.text : '',
    from: parseDate(value.from) ? value.from : '',
    to: parseDate(value.to) ? value.to : '',
  };
}

/**
 * @param {{text?:string, from?:string, to?:string}} validity  dates are yyyy-mm-dd (input type="date")
 * @param {{fallback?:string, locale?:string}} [options]  fallback is normally brand.validityText
 * @returns {string} '' when nothing is set. Dates win over text; text wins over the fallback.
 */
export function formatValidity(validity, { fallback = '', locale = 'en-GB' } = {}) {
  const { text, from, to } = normalizeValidity(validity);
  const start = parseDate(from);
  const end = parseDate(to);
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric' });
  const dayMonth = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const withYear = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  if (start && end) {
    if (start.getFullYear() !== end.getFullYear()) return `Valid ${withYear.format(start)} – ${withYear.format(end)}`;
    if (start.getMonth() === end.getMonth()) {
      if (start.getDate() === end.getDate()) return `Valid ${dayMonth.format(start)} only`;
      return `Valid ${day.format(start)}–${dayMonth.format(end)}`;
    }
    return `Valid ${dayMonth.format(start)} – ${dayMonth.format(end)}`;
  }
  if (end) return `Valid until ${dayMonth.format(end)}`;
  if (start) return `Valid from ${dayMonth.format(start)}`;
  return text.trim() || String(fallback || '').trim();
}
