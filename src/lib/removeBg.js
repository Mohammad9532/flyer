// Background removal through the remove.bg API.
//
// This is a client-only app, so a key shipped with it can never be secret. The
// key the user enters in Brand settings (kept in this browser only) is the one
// that is used. VITE_REMOVE_BG_API_KEY from .env is a convenience for the
// development server only: production builds never contain it.

import { blobToDataUrl } from './image.js';

const ENDPOINT = 'https://api.remove.bg/v1.0/removebg';

const MESSAGES = {
  'no-key': 'Add a remove.bg API key in Brand settings to remove backgrounds.',
  'invalid-key': 'remove.bg rejected the API key. Check it in Brand settings.',
  'no-credits': 'The remove.bg account has no credits left.',
  'rate-limit': 'remove.bg is rate-limiting requests. Wait a minute and try again.',
  'bad-image': 'remove.bg could not find a subject in this image.',
  network: 'Could not reach remove.bg. Check the internet connection.',
  aborted: 'Background removal was cancelled.',
  unknown: 'Background removal failed.',
};

export class RemoveBgError extends Error {
  /** @param {'no-key'|'invalid-key'|'no-credits'|'rate-limit'|'bad-image'|'network'|'aborted'|'unknown'} code */
  constructor(code, detail) {
    super(detail && code === 'unknown' ? `${MESSAGES.unknown} ${detail}` : MESSAGES[code] || MESSAGES.unknown);
    this.name = 'RemoveBgError';
    this.code = code;
    /** True when retrying other images with the same key is pointless. */
    this.fatal = ['no-key', 'invalid-key', 'no-credits', 'network', 'aborted'].includes(code);
  }
}

// `import.meta.env.DEV` is the literal `false` in a production build, so the
// bundler drops the other branch together with the inlined value.
const DEV_KEY = import.meta.env.DEV ? String(import.meta.env.VITE_REMOVE_BG_API_KEY || '').trim() : '';

/** The key to use: the user's saved key, else (development server only) the .env value, else ''. */
export function resolveRemoveBgKey(brand) {
  const saved = typeof brand?.removeBgKey === 'string' ? brand.removeBgKey.trim() : '';
  return saved || DEV_KEY;
}

export function hasRemoveBgKey(brand) {
  return resolveRemoveBgKey(brand) !== '';
}

const STATUS_CODES = { 400: 'bad-image', 401: 'invalid-key', 402: 'no-credits', 403: 'invalid-key', 429: 'rate-limit' };

/**
 * Remove the background of an image.
 * @param {string} src  data URL (or any fetchable URL) of the image
 * @param {{apiKey:string, signal?:AbortSignal}} options
 * @returns {Promise<string>} PNG data URL with a transparent background
 * @throws {RemoveBgError}
 */
export async function removeBackground(src, { apiKey, signal } = {}) {
  if (!apiKey) throw new RemoveBgError('no-key');
  let response;
  try {
    const source = await (await fetch(src)).blob();
    const body = new FormData();
    body.append('image_file', source, 'image');
    body.append('size', 'auto');
    response = await fetch(ENDPOINT, { method: 'POST', headers: { 'X-Api-Key': apiKey }, body, signal });
  } catch (error) {
    throw new RemoveBgError(error?.name === 'AbortError' ? 'aborted' : 'network');
  }
  if (!response.ok) {
    let detail = '';
    try {
      const payload = await response.json();
      detail = payload?.errors?.[0]?.title || '';
    } catch {
      detail = '';
    }
    throw new RemoveBgError(STATUS_CODES[response.status] || 'unknown', detail);
  }
  return blobToDataUrl(await response.blob());
}
