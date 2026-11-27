// The flyer content model: default documents, validation of saved data,
// migration of data saved by earlier versions, and template switching.

import { DEFAULT_FONT, resolveFontId } from '../lib/fonts.js';
import { normalizeImage, normalizeImages, uid } from '../lib/image.js';
import { A4_SHEET, A4_SHEET_LANDSCAPE, DEFAULT_PAPER_SIZE, isPaperSize } from '../lib/paper.js';
import { LEGACY_KEYS, readLegacy } from '../lib/storage.js';
import { EMPTY_VALIDITY, normalizeValidity } from '../lib/validity.js';
import { DEFAULT_GRID_LAYOUT, DEFAULT_GRID_THEME, GRID_MAX_PRODUCTS, getGridTheme, resolveGridLayoutId, resolveGridThemeId } from './gridThemes.js';
import { DEFAULT_SINGLE_TEMPLATE, formerHeadline, getSingleTemplate, resolveSingleTemplateId } from './singleTemplates.js';

const text = (value) => (typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '');

/* ---------- product (one item on a grid or a talker sheet) ---------- */

export const PRODUCT_FIELDS = ['productName', 'description', 'price', 'originalPrice', 'unit', 'badge'];

export function createProduct(partial = {}) {
  return {
    id: uid('prod'),
    productName: '',
    description: '',
    price: '',
    originalPrice: '',
    unit: '',
    badge: '',
    images: [],
    ...partial,
  };
}

/** Accepts the current shape and both legacy shapes (grid: name/discount/image…, talker sheet: productName/discount/images[url]). */
export function normalizeProduct(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  let images = normalizeImages(source.images);
  if (!images.length && typeof source.image === 'string' && source.image) {
    const legacy = normalizeImage({ url: source.image, scale: source.imageScale });
    images = legacy ? [legacy] : [];
  }
  return {
    id: typeof source.id === 'string' && source.id ? source.id : uid('prod'),
    productName: text(source.productName ?? source.name),
    description: text(source.description),
    price: text(source.price),
    originalPrice: text(source.originalPrice),
    unit: text(source.unit),
    badge: text(source.badge ?? source.discount),
    images,
  };
}

export function isProductEmpty(product) {
  return !product || (!PRODUCT_FIELDS.some((field) => text(product[field]).trim()) && !product.images?.length);
}

function normalizeProducts(list, count) {
  const source = Array.isArray(list) ? list : [];
  return Array.from({ length: count }, (_, index) => normalizeProduct(source[index]));
}

/* ---------- single flyer ---------- */

/** Blank single flyer: the shape every saved single flyer is merged over. */
export const DEFAULT_FLYER = {
  template: DEFAULT_SINGLE_TEMPLATE,
  paperSize: DEFAULT_PAPER_SIZE,
  orientation: 'portrait',
  font: DEFAULT_FONT,
  headline: getSingleTemplate(DEFAULT_SINGLE_TEMPLATE).defaults.headline,
  productName: '',
  description: '',
  price: '',
  originalPrice: '',
  unit: '',
  badge: '',
  footerNote: getSingleTemplate(DEFAULT_SINGLE_TEMPLATE).defaults.footerNote,
  validity: { ...EMPTY_VALIDITY },
  images: [],
};

export function normalizeFlyer(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    template: resolveSingleTemplateId(source.template),
    paperSize: isPaperSize(source.paperSize) ? source.paperSize : DEFAULT_PAPER_SIZE,
    orientation: source.orientation === 'landscape' ? 'landscape' : 'portrait',
    font: resolveFontId(source.font ?? source.fontFamily),
    headline: text(source.headline),
    productName: text(source.productName),
    description: text(source.description),
    price: text(source.price),
    originalPrice: text(source.originalPrice),
    unit: text(source.unit),
    badge: text(source.badge ?? source.discount),
    footerNote: text(source.footerNote),
    validity: normalizeValidity(source.validity),
    images: normalizeImages(source.images),
  };
}

const TEMPLATE_TEXT_FIELDS = ['headline', 'footerNote', 'badge'];

function swapDefaults(data, fields, previous, next) {
  const result = { ...data };
  fields.forEach((field) => {
    const current = text(data[field]);
    const previousDefault = previous?.defaults?.[field] ?? '';
    if (!current.trim() || current === previousDefault) result[field] = next.defaults[field] ?? '';
  });
  return result;
}

/**
 * Switch a single flyer to another template. Headline, footer note and badge
 * take the new template's default text unless the user has typed their own.
 */
export function applyTemplate(flyer, templateId) {
  const next = getSingleTemplate(resolveSingleTemplateId(templateId));
  const result = swapDefaults(flyer, TEMPLATE_TEXT_FIELDS, getSingleTemplate(flyer.template), next);
  result.template = next.id;
  return result;
}

/**
 * What picking a template in the editor does: applyTemplate, and a template
 * made for one paper size (the A4 price posters) also switches the flyer to
 * that size, in the same undo step. Picking the template that is already in
 * use changes nothing, so a size chosen by hand afterwards is kept.
 */
export function chooseTemplate(flyer, templateId) {
  const next = getSingleTemplate(resolveSingleTemplateId(templateId));
  if (next.id === flyer.template) return flyer;
  const result = applyTemplate(flyer, next.id);
  if (isPaperSize(next.paperSize)) result.paperSize = next.paperSize;
  return result;
}

/* ---------- product grid (/grid) ---------- */

export const DEFAULT_GRID = {
  theme: DEFAULT_GRID_THEME,
  layout: DEFAULT_GRID_LAYOUT,
  showPhotos: true,
  font: DEFAULT_FONT,
  headline: getGridTheme(DEFAULT_GRID_THEME).defaults.headline,
  footerNote: getGridTheme(DEFAULT_GRID_THEME).defaults.footerNote,
  validity: { ...EMPTY_VALIDITY },
  products: Array.from({ length: GRID_MAX_PRODUCTS }, () => createProduct()),
};

/** The products array always has GRID_MAX_PRODUCTS entries; the canvas shows the first columns × rows. */
export function normalizeGrid(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  // Grids saved before the option existed show their photos.
  const showPhotos = source.showPhotos !== false;
  return {
    theme: resolveGridThemeId(source.theme ?? source.template),
    layout: resolveGridLayoutId(source.layout, showPhotos),
    showPhotos,
    font: resolveFontId(source.font ?? source.fontFamily),
    headline: text(source.headline),
    footerNote: text(source.footerNote),
    validity: normalizeValidity(source.validity),
    products: normalizeProducts(source.products, GRID_MAX_PRODUCTS),
  };
}

/** Show or hide the photos of a grid. Price-list layouts need them hidden, so showing them falls back to a standard layout. */
export function setGridPhotos(grid, showPhotos) {
  const show = Boolean(showPhotos);
  return { ...grid, showPhotos: show, layout: resolveGridLayoutId(grid.layout, show) };
}

/** Switch a grid to another theme, carrying over custom headline / footer text. */
export function applyGridTheme(grid, themeId) {
  const next = getGridTheme(resolveGridThemeId(themeId));
  const result = swapDefaults(grid, ['headline', 'footerNote'], getGridTheme(grid.theme), next);
  result.theme = next.id;
  return result;
}

/* ---------- shelf-talker sheet (/sheet): 3 or 4 talkers that fill one A4 page ---------- */

/** Products a sheet stores. A 3-per-page sheet shows the first three and keeps the fourth. */
export const SHEET_PRODUCT_COUNT = 4;

/** Blank edge of the sheet and the gap between talkers, in px (96 px = 1 in). */
export const SHEET_MARGIN = 19;
export const SHEET_GUTTER = 20;

function sheetLayout(perPage, columns, rows, paper, name) {
  const cellWidth = (paper.width - 2 * SHEET_MARGIN - (columns - 1) * SHEET_GUTTER) / columns;
  const cellHeight = (paper.height - 2 * SHEET_MARGIN - (rows - 1) * SHEET_GUTTER) / rows;
  const mm = (px) => Math.round((px / 96) * 25.4);
  return {
    perPage,
    columns,
    rows,
    label: String(perPage),
    name,
    orientation: paper.orientation,
    width: paper.width,
    height: paper.height,
    page: paper.page,
    cellWidth,
    cellHeight,
    cellHint: `${mm(cellWidth)} × ${mm(cellHeight)} mm`,
  };
}

/**
 * How the talkers share the A4 page.
 *   4: A4 portrait, 2 × 2, each talker about A6.
 *   3: A4 landscape, three portrait columns.
 * width / height / page describe the whole sheet (for the stage, export and @page).
 */
export const SHEET_LAYOUTS = [
  sheetLayout(3, 3, 1, A4_SHEET_LANDSCAPE, '3 per page'),
  sheetLayout(4, 2, 2, A4_SHEET, '4 per page'),
];

export const DEFAULT_SHEET_PER_PAGE = 4;

/** The layout for a perPage value; anything but 3 is the 4-per-page layout (sheets saved before the choice existed). */
export function getSheetLayout(perPage) {
  return SHEET_LAYOUTS.find((layout) => layout.perPage === Number(perPage))
    || SHEET_LAYOUTS.find((layout) => layout.perPage === DEFAULT_SHEET_PER_PAGE);
}

export const DEFAULT_SHEET = {
  perPage: DEFAULT_SHEET_PER_PAGE,
  template: DEFAULT_SINGLE_TEMPLATE,
  font: DEFAULT_FONT,
  headline: getSingleTemplate(DEFAULT_SINGLE_TEMPLATE).defaults.headline,
  footerNote: getSingleTemplate(DEFAULT_SINGLE_TEMPLATE).defaults.footerNote,
  validity: { ...EMPTY_VALIDITY },
  showCutGuides: true,
  products: Array.from({ length: SHEET_PRODUCT_COUNT }, () => createProduct()),
};

export function normalizeSheet(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    perPage: getSheetLayout(source.perPage).perPage,
    template: resolveSingleTemplateId(source.template),
    font: resolveFontId(source.font ?? source.fontFamily),
    headline: text(source.headline),
    footerNote: text(source.footerNote),
    validity: normalizeValidity(source.validity),
    showCutGuides: source.showCutGuides !== false,
    products: normalizeProducts(source.products, SHEET_PRODUCT_COUNT),
  };
}

/** Switch a talker sheet to another single-flyer template. */
export function applySheetTemplate(sheet, templateId) {
  const next = getSingleTemplate(resolveSingleTemplateId(templateId));
  const result = swapDefaults(sheet, ['headline', 'footerNote'], getSingleTemplate(sheet.template), next);
  result.template = next.id;
  return result;
}

/** The single-flyer data FlyerCanvas needs to draw one talker of a sheet. */
export function sheetCellFlyer(sheet, index) {
  const product = sheet.products[index] || createProduct();
  return {
    template: sheet.template,
    paperSize: DEFAULT_PAPER_SIZE,
    orientation: 'portrait',
    font: sheet.font,
    headline: sheet.headline,
    productName: product.productName,
    description: product.description,
    price: product.price,
    originalPrice: product.originalPrice,
    unit: product.unit,
    badge: product.badge,
    footerNote: sheet.footerNote,
    validity: sheet.validity,
    images: product.images,
  };
}

/**
 * A sheet made from a single flyer: same template, font, headline, footer and
 * validity, with the flyer's product (and its photos, with their position)
 * repeated in every slot, so the page is full and ready to print.
 */
export function sheetFromFlyer(flyer, perPage) {
  const source = normalizeFlyer(flyer);
  const product = () => createProduct({
    ...Object.fromEntries(PRODUCT_FIELDS.map((field) => [field, source[field]])),
    images: source.images.map((image) => ({ ...image, id: uid('img') })),
  });
  return normalizeSheet({
    perPage,
    template: source.template,
    font: source.font,
    headline: source.headline,
    footerNote: source.footerNote,
    validity: { ...source.validity },
    showCutGuides: true,
    products: Array.from({ length: SHEET_PRODUCT_COUNT }, product),
  });
}

/** True when no slot of the sheet (shown or kept) holds anything. */
export function isSheetEmpty(sheet) {
  return !sheet?.products?.some((product) => !isProductEmpty(product));
}

/* ---------- migration from the localStorage keys of earlier versions ---------- */

/** @returns {object|null} a normalised single flyer, or null when nothing was saved */
export function loadLegacyFlyer() {
  const data = readLegacy(LEGACY_KEYS.singleData);
  if (!data || typeof data !== 'object') return null;
  const template = readLegacy(LEGACY_KEYS.singleTemplate);
  const flyer = applyTemplate(normalizeFlyer({ ...data, headline: '', footerNote: '' }), typeof template === 'string' ? template : DEFAULT_SINGLE_TEMPLATE);
  const headline = formerHeadline(template);
  return headline ? { ...flyer, headline } : flyer;
}

/** @returns {object|null} a normalised grid, or null when nothing was saved */
export function loadLegacyGrid() {
  const products = readLegacy(LEGACY_KEYS.grid);
  if (!Array.isArray(products)) return null;
  return normalizeGrid({ ...DEFAULT_GRID, products });
}

/** @returns {object|null} a normalised talker sheet (4 per page), or null when nothing was saved */
export function loadLegacySheet() {
  const products = readLegacy(LEGACY_KEYS.grid2x2);
  if (!Array.isArray(products)) return null;
  return normalizeSheet({ ...DEFAULT_SHEET, products });
}
