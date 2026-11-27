// Image intake and the shared image-position model.
//
// A placed image is { id, src, x, y, scale }:
//   src    data URL
//   x, y   offset of the image centre from the slot centre, in PERCENT of the
//          slot's width / height (0, 0 = centred; x: 50 = half a slot to the right)
//   scale  multiplier on the "contain" fit (1 = whole image visible inside the slot)
// Because offsets are percentages of the slot, the adjuster, every canvas and
// every paper size show the same framing.

export const IMAGE_SCALE_MIN = 0.2;
export const IMAGE_SCALE_MAX = 4;
export const IMAGE_OFFSET_LIMIT = 150;
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 1600;

const ACCEPTED_TYPES = IMAGE_ACCEPT.split(',');
const KEEP_ORIGINAL_BELOW = 400 * 1024;

export class ImageFileError extends Error {
  /** @param {'type'|'size'|'decode'} code */
  constructor(code, message) {
    super(message);
    this.name = 'ImageFileError';
    this.code = code;
  }
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = (value, fallback) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

/** New placed image, centred at contain-fit. */
export function createImage(src) {
  return { id: uid('img'), src, x: 0, y: 0, scale: 1 };
}

/** Clamp a placed image (or a patch merged into one) to the allowed ranges. */
export function clampImage(image) {
  return {
    ...image,
    x: clamp(finite(image.x, 0), -IMAGE_OFFSET_LIMIT, IMAGE_OFFSET_LIMIT),
    y: clamp(finite(image.y, 0), -IMAGE_OFFSET_LIMIT, IMAGE_OFFSET_LIMIT),
    scale: clamp(finite(image.scale, 1), IMAGE_SCALE_MIN, IMAGE_SCALE_MAX),
  };
}

/**
 * Validate anything loaded from storage or a project file into a placed image.
 * Accepts the legacy shape { url, x, y, scale } whose offsets were screen pixels;
 * those cannot be converted, so legacy images are re-centred and keep their zoom.
 * @returns {object|null} null when there is no usable source.
 */
export function normalizeImage(raw) {
  if (typeof raw === 'string') return raw ? createImage(raw) : null;
  if (!raw || typeof raw !== 'object') return null;
  const legacy = typeof raw.src !== 'string' && typeof raw.url === 'string';
  const src = legacy ? raw.url : raw.src;
  if (typeof src !== 'string' || !src) return null;
  return clampImage({
    id: typeof raw.id === 'string' ? raw.id : uid('img'),
    src,
    x: legacy ? 0 : raw.x,
    y: legacy ? 0 : raw.y,
    scale: raw.scale,
  });
}

export function normalizeImages(list) {
  return Array.isArray(list) ? list.map(normalizeImage).filter(Boolean) : [];
}

/**
 * Inline style for an <img> inside an image slot. The slot must be
 * `position: relative; overflow: hidden` (class "flyer-image-slot" provides this).
 * The same style is used by the canvases and by the image adjuster.
 */
export function imageStyle(image) {
  const { x, y, scale } = clampImage(image || {});
  return {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    transform: `translate(${x}%, ${y}%) scale(${scale})`,
    transformOrigin: 'center center',
  };
}

/**
 * Convert a pointer drag measured in screen pixels into a percentage offset patch.
 * @param {DOMRect|{width:number,height:number}} slotRect  on-screen size of the slot (getBoundingClientRect)
 */
export function dragToOffset(image, dxPx, dyPx, slotRect) {
  if (!slotRect?.width || !slotRect?.height) return { x: image.x, y: image.y };
  const next = clampImage({
    ...image,
    x: image.x + (dxPx / slotRect.width) * 100,
    y: image.y + (dyPx / slotRect.height) * 100,
  });
  return { x: next.x, y: next.y };
}

/** Attribute every canvas puts on its image slots, so pages can find and measure them. */
export const IMAGE_SLOT_ATTR = 'data-image-slot';

/**
 * Width / height ratio of an image slot inside a rendered canvas, so the image
 * adjuster can show a frame of the same shape. Layout sizes are used, so the
 * result is not affected by preview zoom.
 * @param {HTMLElement|null} root  element containing the canvas (e.g. CanvasStage's targetRef.current)
 * @param {number} [slotIndex]  which slot, in document order (grid: the product index)
 * @returns {number} aspect ratio; 4 / 3 when the slot cannot be found
 */
export function measureSlotAspect(root, slotIndex = 0) {
  const slot = root?.querySelectorAll(`[${IMAGE_SLOT_ATTR}]`)[slotIndex];
  if (!slot || !slot.offsetWidth || !slot.offsetHeight) return 4 / 3;
  return slot.offsetWidth / slot.offsetHeight;
}

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new ImageFileError('decode', 'The file could not be read.'));
    reader.readAsDataURL(blob);
  });
}

/** Convert a Blob to a data URL. */
export function blobToDataUrl(blob) {
  return readAsDataUrl(blob);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ImageFileError('decode', 'This file is not a readable image.'));
    img.src = src;
  });
}

/**
 * Downscale a data URL so its longest edge is at most `maxEdge`, keeping transparency.
 * Output is WebP where the browser can encode it, otherwise PNG.
 */
export async function downscaleDataUrl(dataUrl, maxEdge = MAX_IMAGE_EDGE) {
  const img = await loadImage(dataUrl);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) throw new ImageFileError('decode', 'This image has no size information.');
  const ratio = Math.min(1, maxEdge / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const context = canvas.getContext('2d');
  if (!context) throw new ImageFileError('decode', 'The image could not be processed.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL('image/webp', 0.9);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png');
}

/**
 * Read an uploaded file into a storage-friendly data URL.
 * Validates type and size, then downscales to at most `maxEdge` px.
 * @param {File} file
 * @param {{maxEdge?:number, maxBytes?:number}} [options]
 * @returns {Promise<string>} data URL
 * @throws {ImageFileError} code 'type' | 'size' | 'decode'
 */
export async function readImageFile(file, { maxEdge = MAX_IMAGE_EDGE, maxBytes = MAX_IMAGE_BYTES } = {}) {
  if (!file || !ACCEPTED_TYPES.includes(file.type)) {
    throw new ImageFileError('type', `${file?.name || 'This file'} is not a supported image. Use PNG, JPEG, WebP, GIF or SVG.`);
  }
  if (file.size > maxBytes) {
    throw new ImageFileError('size', `${file.name} is larger than ${Math.round(maxBytes / 1024 / 1024)} MB.`);
  }
  const original = await readAsDataUrl(file);
  const img = await loadImage(original);
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  const small = longest > 0 && longest <= maxEdge && file.size <= KEEP_ORIGINAL_BELOW;
  if (small && file.type !== 'image/svg+xml') return original;
  return downscaleDataUrl(original, maxEdge);
}

/**
 * Read several files, collecting failures instead of stopping at the first.
 * @param {FileList|File[]} files
 * @returns {Promise<{images: Array<{name:string, src:string}>, errors: Array<{name:string, message:string}>}>}
 */
export async function readImageFiles(files, options) {
  const images = [];
  const errors = [];
  for (const file of Array.from(files || [])) {
    try {
      images.push({ name: file.name, src: await readImageFile(file, options) });
    } catch (error) {
      errors.push({ name: file.name, message: error.message });
    }
  }
  return { images, errors };
}
