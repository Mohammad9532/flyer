import { useCallback, useMemo, useState } from 'react';
import { BrandContext } from '../../hooks/useBrand.js';
import { usePersistentState } from '../../hooks/usePersistentState.js';
import { DEFAULT_BRAND, loadLegacyBrand, normalizeBrand } from '../../lib/brand.js';
import { STORAGE_KEYS } from '../../lib/storage.js';

const OPTIONS = { normalize: normalizeBrand, legacy: loadLegacyBrand };

/** Provides useBrand(). Mount once, inside <ToastProvider>. */
export function BrandProvider({ children }) {
  const [brand, setStored, { ready, reset }] = usePersistentState(STORAGE_KEYS.brand, DEFAULT_BRAND, OPTIONS);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const setBrand = useCallback((patch) => {
    setStored((current) => normalizeBrand({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) }));
  }, [setStored]);

  const resetBrand = useCallback(() => reset(DEFAULT_BRAND), [reset]);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const value = useMemo(() => ({
    brand, setBrand, resetBrand, ready, settingsOpen, openSettings, closeSettings,
  }), [brand, setBrand, resetBrand, ready, settingsOpen, openSettings, closeSettings]);

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}
