// One price formatter for every template, so "AED 2.99" never appears as
// "AED2.99" in one design and "2.99 AED" in another.

export const CURRENCIES = ['AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR', 'EGP', 'USD', 'EUR', 'GBP', 'INR', 'PKR'];
export const DEFAULT_PRICE_OPTIONS = { currency: 'AED', position: 'before', decimals: 2 };

/**
 * Parse user-typed price text to a number. Accepts "2.99", "1,299.00", "2,50".
 * @returns {number|null} null when the text is empty or not a plain number.
 */
export function parsePrice(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  let text = value.trim().replace(/\s/g, '');
  if (!text) return null;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) text = text.replace(/,/g, '');
  else if (/^\d+,\d{1,2}$/.test(text)) text = text.replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function withOptions(options) {
  const merged = { ...DEFAULT_PRICE_OPTIONS, ...options };
  const decimals = Number.isInteger(merged.decimals) ? Math.min(3, Math.max(0, merged.decimals)) : 2;
  return {
    currency: typeof merged.currency === 'string' ? merged.currency.trim() : '',
    position: merged.position === 'after' ? 'after' : 'before',
    decimals,
  };
}

/**
 * Split a price into parts so templates can style currency and decimals separately.
 * Non-numeric text such as "2 for 10" is passed through unchanged with `numeric: false`
 * and an empty currency. An empty value gives `text: ''`.
 * @returns {{text:string, amount:string, whole:string, fraction:string, currency:string, position:'before'|'after', numeric:boolean}}
 */
export function splitPrice(value, options) {
  const { currency, position, decimals } = withOptions(options);
  const raw = value == null ? '' : String(value).trim();
  const empty = { text: '', amount: '', whole: '', fraction: '', currency: '', position, numeric: false };
  if (!raw) return empty;
  const number = parsePrice(raw);
  if (number == null) return { ...empty, text: raw, amount: raw, whole: raw };
  const [intPart, fraction = ''] = number.toFixed(decimals).split('.');
  const whole = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const amount = fraction ? `${whole}.${fraction}` : whole;
  let text = amount;
  if (currency) text = position === 'after' ? `${amount} ${currency}` : `${currency} ${amount}`;
  return { text, amount, whole, fraction, currency, position, numeric: true };
}

/** Format a price as one string: formatPrice('2.5', { currency: 'AED' }) → "AED 2.50". */
export function formatPrice(value, options) {
  return splitPrice(value, options).text;
}

/** Price options taken from the shared brand settings (see useBrand). */
export function priceOptions(brand) {
  return withOptions({
    currency: brand?.currency,
    position: brand?.currencyPosition,
    decimals: brand?.decimals,
  });
}

/** True when both values are numbers and the was-price is greater than the current price. */
export function isDiscounted(was, now) {
  const a = parsePrice(was);
  const b = parsePrice(now);
  return a != null && b != null && a > b;
}

/** Whole-number percentage saved, or null when there is no discount. */
export function percentOff(was, now) {
  if (!isDiscounted(was, now)) return null;
  const a = parsePrice(was);
  const b = parsePrice(now);
  const percent = Math.round(((a - b) / a) * 100);
  return percent > 0 ? percent : null;
}

/** Suggested badge text ("SAVE 34%"), or '' when there is no discount. */
export function autoBadge(was, now) {
  const percent = percentOff(was, now);
  return percent ? `SAVE ${percent}%` : '';
}
