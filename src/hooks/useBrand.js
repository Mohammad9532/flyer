import { createContext, useContext } from 'react';
import { DEFAULT_BRAND } from '../lib/brand.js';

const noop = () => {};

export const BrandContext = createContext({
  brand: DEFAULT_BRAND,
  setBrand: noop,
  resetBrand: noop,
  ready: true,
  settingsOpen: false,
  openSettings: noop,
  closeSettings: noop,
});

/**
 * Brand settings shared by every page and saved once for the whole app.
 *
 * const { brand, setBrand, ready, openSettings } = useBrand();
 *
 * brand: {
 *   storeName: string, logo: string|null (data URL), tagline: string (contact / slogan line),
 *   accent: '#rrggbb', currency: string, currencyPosition: 'before'|'after', decimals: 0|2|3,
 *   validityText: string (default validity line), direction: 'ltr'|'rtl' (layout direction of the flyers),
 *   removeBgKey: string
 * }
 * setBrand(patch | (brand) => patch)   merges the patch and saves
 * resetBrand()                         back to DEFAULT_BRAND
 * ready                                false until the saved brand has loaded
 * openSettings() / closeSettings()     the Brand settings dialog (rendered once in App)
 * settingsOpen                         whether that dialog is open
 */
export function useBrand() {
  return useContext(BrandContext);
}
