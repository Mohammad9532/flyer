// Brand settings shared by every editor (see hooks/useBrand.js).

import { CURRENCIES } from './price.js';
import { LEGACY_KEYS, readLegacy } from './storage.js';

export const DEFAULT_ACCENT = '#e63946';

export const DEFAULT_BRAND = {
  storeName: '',
  logo: null,
  tagline: '',
  accent: DEFAULT_ACCENT,
  currency: CURRENCIES[0],
  currencyPosition: 'before',
  decimals: 2,
  validityText: '',
  direction: 'ltr',
  removeBgKey: '',
};

/** Brand used for thumbnails when the user has not set a store name or logo yet. */
export const SAMPLE_BRAND = {
  ...DEFAULT_BRAND,
  storeName: 'Your Store',
  tagline: 'Fresh every day',
};

const text = (value, fallback = '') => (typeof value === 'string' ? value : fallback);

export function normalizeBrand(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    storeName: text(source.storeName),
    logo: typeof source.logo === 'string' && source.logo ? source.logo : null,
    tagline: text(source.tagline),
    accent: /^#[0-9a-f]{6}$/i.test(source.accent) ? source.accent : DEFAULT_ACCENT,
    currency: text(source.currency, DEFAULT_BRAND.currency).slice(0, 6),
    currencyPosition: source.currencyPosition === 'after' ? 'after' : 'before',
    decimals: [0, 2, 3].includes(source.decimals) ? source.decimals : 2,
    validityText: text(source.validityText),
    direction: source.direction === 'rtl' ? 'rtl' : 'ltr',
    removeBgKey: text(source.removeBgKey).trim(),
  };
}

/** True when the brand has something to show on a flyer. */
export function hasBrandMark(brand) {
  return Boolean(brand?.logo || brand?.storeName?.trim());
}

/** The user's brand, with the sample store name filled in when they have set neither name nor logo. */
export function previewBrand(brand) {
  const normalized = normalizeBrand(brand);
  if (hasBrandMark(normalized)) return normalized;
  return { ...normalized, storeName: SAMPLE_BRAND.storeName, tagline: normalized.tagline || SAMPLE_BRAND.tagline };
}

/** The brand without anything private, for project files. */
export function publicBrand(brand) {
  return { ...normalizeBrand(brand), removeBgKey: '' };
}

const LEGACY_PLACEHOLDER_NAMES = ['NATURAL FRESH EXPRESS', 'SUPERMARKET FLYER HUB', 'SUPERMARKET'];

/** Brand fields saved by earlier versions inside the single-flyer data, or null. */
export function loadLegacyBrand() {
  const legacy = readLegacy(LEGACY_KEYS.singleData);
  if (!legacy || typeof legacy !== 'object') return null;
  const name = text(legacy.branding).trim();
  return normalizeBrand({
    storeName: LEGACY_PLACEHOLDER_NAMES.includes(name.toUpperCase()) ? '' : name,
    logo: legacy.logo,
    currency: text(legacy.currency).trim() || DEFAULT_BRAND.currency,
  });
}
