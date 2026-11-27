// Image export (bundled html-to-image, works offline) and download helpers.

import { toSvg, getFontEmbedCSS } from 'html-to-image';
import { zip } from 'fflate';

export const EXPORT_FORMATS = [
  { id: 'png', label: 'PNG', hint: 'Sharp, supports transparency', mime: 'image/png' },
  { id: 'jpeg', label: 'JPEG', hint: 'Smaller file', mime: 'image/jpeg' },
];
export const EXPORT_SCALES = [1, 2, 3];
export const DEFAULT_EXPORT = { format: 'png', scale: 2 };

/** Elements carrying this attribute are editor chrome: left out of exports and hidden in print. */
export const EXPORT_IGNORE_ATTR = 'data-export-ignore';

// html-to-image embeds only the @font-face rules of the families the node uses,
// so the result is cached per set of families: a flyer whose font or theme was
// changed since the last export gets its own font CSS, while a bulk run of
// same-looking flyers fetches it once.
const fontCssCache = new Map();

function usedFontFamilies(node) {
  const families = new Set();
  [node, ...node.querySelectorAll('*')].forEach((element) => {
    families.add(getComputedStyle(element).fontFamily);
  });
  return [...families].sort().join('|');
}

function embeddedFontCss(node) {
  const key = usedFontFamilies(node);
  if (!fontCssCache.has(key)) {
    fontCssCache.set(key, getFontEmbedCSS(node).catch(() => {
      fontCssCache.delete(key);
      return undefined;
    }));
  }
  return fontCssCache.get(key);
}

/** Resolve when web fonts are ready and every <img> inside the node has decoded. */
export async function waitForAssets(node) {
  if (document.fonts?.ready) await document.fonts.ready;
  const images = Array.from(node.querySelectorAll('img')).filter((img) => img.getAttribute('src'));
  await Promise.all(images.map((img) => {
    if (img.complete && img.naturalWidth > 0) return img.decode?.().catch(() => {}) ?? null;
    return new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }));
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

const exportFilter = (el) => !(el instanceof Element && el.hasAttribute(EXPORT_IGNORE_ATTR));

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/** While set on the exported node, index.css takes the editor chrome out of layout, exactly as print does. */
const EXPORTING_ATTR = 'data-exporting';
const FONT_SIZE_ATTR = 'data-export-font-size';
const SVG_PREFIX = 'data:image/svg+xml;charset=utf-8,';

/**
 * html-to-image copies every element's computed style, but writes each font
 * size rounded down to a whole pixel minus 0.1. Text then comes out up to a
 * pixel smaller than on screen and long lines break at other words. The real
 * sizes are noted on the elements before the copy and put back into the SVG
 * (a hair smaller, so a line that fits exactly still fits).
 */
function restoreFontSizes(svgUrl) {
  if (!svgUrl.startsWith(SVG_PREFIX)) return svgUrl;
  const svg = new DOMParser().parseFromString(decodeURIComponent(svgUrl.slice(SVG_PREFIX.length)), 'image/svg+xml');
  if (svg.querySelector('parsererror')) return svgUrl;
  svg.querySelectorAll(`[${FONT_SIZE_ATTR}]`).forEach((element) => {
    const size = parseFloat(element.getAttribute(FONT_SIZE_ATTR));
    element.removeAttribute(FONT_SIZE_ATTR);
    element.removeAttribute(EXPORTING_ATTR);
    if (size > 0 && element.style) element.style.setProperty('font-size', `${(size * 0.999).toFixed(4)}px`);
  });
  return SVG_PREFIX + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => image.decode().then(() => requestAnimationFrame(() => resolve(image)), reject);
    image.onerror = () => reject(new Error('The browser could not draw the flyer.'));
    image.decoding = 'async';
    image.src = url;
  });
}

/**
 * Draw a node on a canvas at its layout size × pixelRatio. The picture matches
 * the print-out: editor placeholders take no space (they are hidden while the
 * copy is made, not just left out of it) and text keeps its exact size.
 */
async function nodeToCanvas(node, { pixelRatio, backgroundColor, fontEmbedCSS }) {
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  const elements = [node, ...node.querySelectorAll('*')];
  let svgUrl;
  node.setAttribute(EXPORTING_ATTR, '');
  try {
    await nextFrame();
    elements.forEach((element) => {
      const size = getComputedStyle(element).fontSize;
      if (size.endsWith('px')) element.setAttribute(FONT_SIZE_ATTR, size);
    });
    svgUrl = await toSvg(node, {
      width,
      height,
      filter: exportFilter,
      fontEmbedCSS,
      style: { transform: 'none', boxShadow: 'none', margin: '0' },
    });
  } finally {
    elements.forEach((element) => element.removeAttribute(FONT_SIZE_ATTR));
    node.removeAttribute(EXPORTING_ATTR);
  }
  const image = await loadImage(restoreFontSizes(svgUrl));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext('2d');
  if (backgroundColor) {
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Render a DOM node to an image Blob at its layout size × scale.
 * The node itself must not be transformed (ancestors may be): pass the element
 * CanvasStage exposes through `targetRef`.
 * @param {HTMLElement} node
 * @param {{format?:'png'|'jpeg', scale?:1|2|3, background?:string, quality?:number}} [options]
 *   background: CSS colour painted behind the node. Defaults to white for JPEG and to
 *   none (transparent where the flyer is transparent) for PNG.
 * @returns {Promise<Blob>}
 */
export async function renderNode(node, { format = 'png', scale = 2, background, quality = 0.92 } = {}) {
  if (!node) throw new Error('Nothing to export yet.');
  await waitForAssets(node);
  const jpeg = format === 'jpeg';
  const canvas = await nodeToCanvas(node, {
    pixelRatio: scale,
    backgroundColor: background ?? (jpeg ? '#ffffff' : undefined),
    fontEmbedCSS: await embeddedFontCss(node),
  });
  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, jpeg ? 'image/jpeg' : 'image/png', jpeg ? quality : undefined);
  });
  if (!blob) throw new Error('The browser could not create the image. Try a lower scale.');
  return blob;
}

/** Turn free text into a safe file-name fragment. */
export function safeFilename(text, fallback = 'flyer') {
  const cleaned = String(text ?? '')
    .normalize('NFKC')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\p{Cc}+/gu, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

/** buildFilename(['Fresh Mart', 'Avocados'], 'png') → "Fresh-Mart_Avocados_2026-11-26.png" */
export function buildFilename(parts, extension) {
  const names = (Array.isArray(parts) ? parts : [parts]).filter(Boolean).map((part) => safeFilename(part, ''));
  const stem = names.filter(Boolean).join('_') || 'flyer';
  const date = new Date();
  const stamp = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  return `${stem}_${stamp}.${extension}`;
}

/** Save a Blob as a file download. */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Save text (JSON, CSV…) as a file download. */
export function downloadText(text, filename, mime = 'text/plain') {
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), filename);
}

/**
 * Render a node and download it.
 * @param {HTMLElement} node
 * @param {{format?:'png'|'jpeg', scale?:1|2|3, filename?:string, background?:string, quality?:number}} [options]
 *   filename may be given with or without an extension.
 * @returns {Promise<{blob:Blob, filename:string}>}
 */
export async function exportNode(node, options = {}) {
  const format = options.format === 'jpeg' ? 'jpeg' : 'png';
  const extension = format === 'jpeg' ? 'jpg' : 'png';
  const blob = await renderNode(node, { ...options, format });
  const base = options.filename ? String(options.filename).replace(/\.(png|jpe?g)$/i, '') : '';
  const filename = base ? `${safeFilename(base)}.${extension}` : buildFilename('flyer', extension);
  downloadBlob(blob, filename);
  return { blob, filename };
}

/**
 * Bundle files into one zip and download it (used for bulk export, so the browser
 * shows one download instead of blocking dozens).
 * @param {Array<{name:string, blob?:Blob, data?:Uint8Array|string}>} files  duplicate names get "-2", "-3"…
 * @param {string} [zipName]
 * @returns {Promise<string>} the zip file name
 */
export async function zipAndDownload(files, zipName = buildFilename('flyers', 'zip')) {
  if (!files?.length) throw new Error('There are no files to download.');
  const entries = {};
  const used = new Map();
  for (const file of files) {
    const dot = file.name.lastIndexOf('.');
    const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
    const ext = dot > 0 ? file.name.slice(dot) : '';
    const count = (used.get(file.name) || 0) + 1;
    used.set(file.name, count);
    const name = count > 1 ? `${stem}-${count}${ext}` : file.name;
    let bytes = file.data;
    if (file.blob) bytes = new Uint8Array(await file.blob.arrayBuffer());
    else if (typeof bytes === 'string') bytes = new TextEncoder().encode(bytes);
    // Images are already compressed, so store them without deflating again.
    entries[name] = [bytes, { level: 0 }];
  }
  const zipped = await new Promise((resolve, reject) => {
    zip(entries, (error, data) => (error ? reject(error) : resolve(data)));
  });
  const filename = zipName.toLowerCase().endsWith('.zip') ? zipName : `${zipName}.zip`;
  downloadBlob(new Blob([zipped], { type: 'application/zip' }), filename);
  return filename;
}
