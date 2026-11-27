import { useCallback, useState } from 'react';
import { RemoveBgError, hasRemoveBgKey, removeBackground, resolveRemoveBgKey } from '../lib/removeBg.js';
import { useBrand } from './useBrand.js';
import { useToast } from './useToast.js';

/**
 * Background removal wired to the brand settings and to toasts.
 *
 * const { removeBg, removingId, hasKey } = useRemoveBackground();
 * const cleaned = await removeBg(image.src, image.id);   // data URL, or null on failure
 * if (cleaned) set((d) => ({ ...d, images: d.images.map((i) => (i.id === image.id ? { ...i, src: cleaned } : i)) }));
 *
 * removeBg(src, id?, options?)  resolves to a PNG data URL, or null after showing an error toast.
 *   id       anything identifying the image; exposed as `removingId` while the request runs
 *   options  { signal?: AbortSignal, silent?: boolean }  silent: throw the RemoveBgError instead of
 *            toasting (bulk jobs that report per-row status)
 * removingId  id of the image being processed, or null. Requests while one is running are ignored.
 * hasKey      false when no API key is configured: keep the button enabled and let removeBg
 *             show the "add a key" toast with its "Open settings" action.
 */
export function useRemoveBackground() {
  const { brand, openSettings } = useBrand();
  const toast = useToast();
  const [removingId, setRemovingId] = useState(null);
  const hasKey = hasRemoveBgKey(brand);

  const removeBg = useCallback(async (src, id = 'image', { signal, silent = false } = {}) => {
    const apiKey = resolveRemoveBgKey(brand);
    if (!silent && removingId !== null) return null;
    setRemovingId(id);
    try {
      return await removeBackground(src, { apiKey, signal });
    } catch (error) {
      const failure = error instanceof RemoveBgError ? error : new RemoveBgError('unknown');
      if (silent) throw failure;
      const needsKey = failure.code === 'no-key' || failure.code === 'invalid-key';
      if (failure.code !== 'aborted') {
        toast.error(failure.message, {
          id: 'remove-bg',
          action: needsKey ? { label: 'Open settings', onClick: openSettings } : undefined,
        });
      }
      return null;
    } finally {
      setRemovingId(null);
    }
  }, [brand, openSettings, removingId, toast]);

  return { removeBg, removingId, isRemoving: removingId !== null, hasKey };
}
