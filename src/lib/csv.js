// CSV import for product lists. Handles quoted fields, embedded delimiters and
// newlines, escaped quotes, a UTF-8 BOM, CRLF, and comma / semicolon / tab files.

import { downloadText } from './exportImage.js';

function detectDelimiter(text) {
  let inQuotes = false;
  const counts = { ',': 0, ';': 0, '\t': 0 };
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (char === '\n' || char === '\r')) break;
    else if (!inQuotes && char in counts) counts[char] += 1;
  }
  const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return count > 0 ? best : ',';
}

/**
 * Parse CSV text into rows of trimmed strings. Blank lines are skipped.
 * @param {string} text
 * @param {{delimiter?:string}} [options]  detected from the first line when omitted
 * @returns {string[][]} [] for empty input
 */
export function parseCsv(text, { delimiter } = {}) {
  if (typeof text !== 'string') return [];
  const source = (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  if (!source.trim()) return [];
  const separator = delimiter || detectDelimiter(source);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let quoted = false;

  const endField = () => {
    row.push(quoted ? field : field.trim());
    field = '';
    quoted = false;
  };
  const endRow = () => {
    endField();
    if (row.some((cell) => cell !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field.trim() === '') {
      inQuotes = true;
      quoted = true;
      field = '';
    } else if (char === separator) {
      endField();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      endRow();
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length) endRow();
  return rows;
}

/** Lower-case a header and collapse punctuation: " Original-Price " → "original price". */
export function normalizeHeader(header) {
  return String(header ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** Product field → accepted column names (after normalizeHeader). */
export const CSV_COLUMNS = {
  productName: ['name', 'product', 'product name', 'title', 'item'],
  price: ['price', 'now', 'now price', 'sale price', 'offer price'],
  originalPrice: ['was', 'was price', 'original price', 'old price', 'regular price', 'originalprice'],
  unit: ['unit', 'size', 'pack', 'per'],
  badge: ['badge', 'discount', 'offer', 'promo', 'label'],
  description: ['description', 'details', 'desc'],
  image: ['image', 'photo', 'picture', 'file', 'filename', 'image file'],
};

/** Normalise a product name for photo matching: "Milk 1.5L" → "milk 1 5l". A dot is part of the name. */
export function matchKey(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const IMAGE_EXTENSION = /\.(png|jpe?g|webp|gif|svg|avif|bmp)$/i;

/**
 * Normalise a file name (or the CSV "image" cell) for photo matching. Only a
 * real image extension is removed, so the result pairs with matchKey of the
 * product name: "Fresh_Avocado.PNG" → "fresh avocado", "Milk 1.5L.jpg" → "milk 1 5l".
 */
export function fileKey(name) {
  return matchKey(String(name ?? '').trim().replace(IMAGE_EXTENSION, ''));
}

/**
 * Parse a product CSV with a header row.
 * @param {string} text
 * @returns {{
 *   products: Array<{productName:string, price:string, originalPrice:string, unit:string, badge:string, description:string, image:string}>,
 *   columns: string[],        product fields found in the header
 *   unknownHeaders: string[], header cells that matched no field
 *   skipped: number,          rows dropped because they had neither a name nor a price
 *   error: string             '' when usable; otherwise a message to show the user
 * }}
 */
export function parseProductsCsv(text) {
  const result = { products: [], columns: [], unknownHeaders: [], skipped: 0, error: '' };
  const rows = parseCsv(text);
  if (!rows.length) return { ...result, error: 'The file is empty.' };
  const headers = rows[0].map(normalizeHeader);
  const indexByField = {};
  headers.forEach((header, index) => {
    const field = Object.keys(CSV_COLUMNS).find((key) => CSV_COLUMNS[key].includes(header));
    if (field && !(field in indexByField)) indexByField[field] = index;
    else if (header) result.unknownHeaders.push(rows[0][index]);
  });
  result.columns = Object.keys(indexByField);
  if (!('productName' in indexByField)) {
    return { ...result, error: 'No "name" column found. The first row must contain column names such as name, price, was, unit, badge, description, image.' };
  }
  rows.slice(1).forEach((cells) => {
    const read = (field) => (field in indexByField ? cells[indexByField[field]] || '' : '');
    const product = {
      productName: read('productName'),
      price: read('price'),
      originalPrice: read('originalPrice'),
      unit: read('unit'),
      badge: read('badge'),
      description: read('description'),
      image: read('image'),
    };
    if (!product.productName && !product.price) result.skipped += 1;
    else result.products.push(product);
  });
  if (!result.products.length) return { ...result, error: 'The file has a header row but no products.' };
  return result;
}

export const SAMPLE_CSV = [
  'name,price,was,unit,badge,description,image',
  'Fresh Avocados,2.99,4.50,each,SAVE 34%,"Ripe, creamy and ready to eat",avocado.png',
  '"Basmati Rice, 5 kg",24.95,29.95,per bag,,Extra-long grain,basmati-rice.jpg',
  'Full Cream Milk 1L,5.25,,per bottle,NEW,,milk.png',
  '',
].join('\r\n');

export function downloadSampleCsv() {
  downloadText(`${String.fromCharCode(0xfeff)}${SAMPLE_CSV}`, 'flyer-products-sample.csv', 'text/csv');
}
