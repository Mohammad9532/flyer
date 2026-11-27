// Sample content for thumbnails, the template gallery and first-run editors.
// Sample images are small inline SVGs, so previews work offline and export cleanly.

import { createImage } from '../lib/image.js';
import { GRID_MAX_PRODUCTS } from './gridThemes.js';
import { DEFAULT_FLYER, DEFAULT_GRID, DEFAULT_SHEET, applyGridTheme, applySheetTemplate, applyTemplate, createProduct } from './model.js';

function produceSvg({ body, shade, leaf = '#3f8f3a' }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<ellipse cx="100" cy="182" rx="56" ry="8" fill="#000" opacity=".12"/>
<circle cx="100" cy="112" r="68" fill="${body}"/>
<path d="M100 44a68 68 0 0 1 0 136 92 68 0 0 0 0-136z" fill="${shade}" opacity=".55"/>
<ellipse cx="74" cy="84" rx="18" ry="11" fill="#fff" opacity=".35" transform="rotate(-32 74 84)"/>
<path d="M100 48c-1-12 3-22 12-30" fill="none" stroke="#5a3b1c" stroke-width="6" stroke-linecap="round"/>
<path d="M110 30c16-14 36-12 46-2-12 14-32 16-46 2z" fill="${leaf}"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SAMPLE_PRODUCE = [
  { productName: 'Fresh Avocados', price: '2.99', originalPrice: '4.50', unit: 'each', badge: 'SAVE 34%', description: 'Ripe, creamy and ready to eat', body: '#6aa84f', shade: '#3d6b2c' },
  { productName: 'Vine Tomatoes', price: '6.50', originalPrice: '8.25', unit: '/ kg', badge: 'SAVE 21%', description: 'Sweet and juicy', body: '#e5483b', shade: '#a82a20' },
  { productName: 'Navel Oranges', price: '4.75', originalPrice: '', unit: '/ kg', badge: '', description: 'Bursting with juice', body: '#f59a23', shade: '#c06c05' },
  { productName: 'Lemons', price: '3.25', originalPrice: '', unit: '/ 500 g', badge: 'NEW', description: 'Zesty and fresh', body: '#f6d32d', shade: '#c9a40c', leaf: '#5b9a3c' },
  { productName: 'Red Apples', price: '7.95', originalPrice: '9.95', unit: '/ kg', badge: 'SAVE 20%', description: 'Crisp and sweet', body: '#c9243f', shade: '#8a1128' },
  { productName: 'Plums', price: '9.50', originalPrice: '', unit: '/ kg', badge: '', description: 'Soft and sweet', body: '#6b3fa0', shade: '#43226b' },
  { productName: 'Green Apples', price: '7.25', originalPrice: '', unit: '/ kg', badge: '', description: 'Tart and crunchy', body: '#9bcb3c', shade: '#6a9320' },
  { productName: 'Peaches', price: '11.00', originalPrice: '13.50', unit: '/ kg', badge: 'SAVE 19%', description: 'Fragrant and ripe', body: '#f7a072', shade: '#d9663a' },
  { productName: 'Limes', price: '2.50', originalPrice: '', unit: '/ 250 g', badge: '', description: 'Sharp and aromatic', body: '#7cc242', shade: '#4d8a1f' },
  { productName: 'Pomegranates', price: '8.75', originalPrice: '', unit: 'each', badge: 'NEW', description: 'Jewel-red seeds', body: '#b0213a', shade: '#741024' },
  { productName: 'Apricots', price: '12.50', originalPrice: '15.00', unit: '/ kg', badge: 'SAVE 17%', description: 'Golden and soft', body: '#f9b54c', shade: '#d98817' },
  { productName: 'Blueberries', price: '14.95', originalPrice: '', unit: '/ pack', badge: '', description: 'Plump and sweet', body: '#3f5fa8', shade: '#27407a' },
];

function sampleProduct(index) {
  const { body, shade, leaf, ...fields } = SAMPLE_PRODUCE[index % SAMPLE_PRODUCE.length];
  return createProduct({
    ...fields,
    id: `sample-${index}`,
    images: [{ ...createImage(produceSvg({ body, shade, leaf })), id: `sample-img-${index}` }],
  });
}

/** Data URL of the sample product picture. */
export const SAMPLE_IMAGE = produceSvg(SAMPLE_PRODUCE[0]);

function productFields(product) {
  const { id: _id, ...fields } = product;
  return fields;
}

/** A fully filled single flyer (default template). */
export const SAMPLE_FLYER = {
  ...DEFAULT_FLYER,
  ...productFields(sampleProduct(0)),
  validity: { text: 'While stocks last', from: '', to: '' },
};

/**
 * SAMPLE_FLYER switched to the given template, with that template's default headline / footer.
 * It keeps the sample was-price (4.50 against 2.99) and the shelf-talker size the thumbnails are drawn at.
 */
export function sampleFlyer(templateId) {
  return applyTemplate({ ...SAMPLE_FLYER, headline: '', footerNote: '' }, templateId);
}

/** The example a first-time visitor starts from: sample text, no photo yet. */
export const STARTER_FLYER = { ...SAMPLE_FLYER, validity: { text: '', from: '', to: '' }, images: [] };

/** A fully filled product grid (default theme, 3 × 4; products beyond 12 repeat the samples). */
export const SAMPLE_GRID = {
  ...DEFAULT_GRID,
  validity: { text: 'While stocks last', from: '', to: '' },
  products: Array.from({ length: GRID_MAX_PRODUCTS }, (_, index) => sampleProduct(index)),
};

/** SAMPLE_GRID switched to the given theme, with that theme's default headline / footer. */
export function sampleGrid(themeId) {
  return applyGridTheme({ ...SAMPLE_GRID, headline: '', footerNote: '' }, themeId);
}

/** A fully filled talker sheet (4 per page). */
export const SAMPLE_SHEET = {
  ...DEFAULT_SHEET,
  products: Array.from({ length: 4 }, (_, index) => sampleProduct(index)),
};

export function sampleSheet(templateId) {
  return applySheetTemplate({ ...SAMPLE_SHEET, headline: '', footerNote: '' }, templateId);
}
