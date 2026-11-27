// Project files: save an editor's whole document as "<name>.flyer.json" and
// open it again on any computer. Opened files are validated and normalised, so
// a damaged or foreign file can never put the editor into a broken state.

import { normalizeFlyer, normalizeGrid, normalizeSheet } from '../templates/model.js';
import { normalizeBrand, publicBrand } from './brand.js';
import { buildFilename, downloadText } from './exportImage.js';

const APP = 'flyer-studio';
const VERSION = 1;
const MAX_PROJECT_BYTES = 80 * 1024 * 1024;

const NORMALIZERS = { single: normalizeFlyer, grid: normalizeGrid, grid2x2: normalizeSheet };
const MODE_LABELS = { single: 'single flyer', grid: 'product grid', grid2x2: 'shelf-talker sheet' };

export const PROJECT_MODES = Object.keys(NORMALIZERS);
export const PROJECT_EXTENSION = '.flyer.json';

export class ProjectFileError extends Error {
  /** @param {'read'|'format'|'mode'|'version'} code */
  constructor(code, message) {
    super(message);
    this.name = 'ProjectFileError';
    this.code = code;
  }
}

/**
 * @param {{mode:'single'|'grid'|'grid2x2', data:object, brand?:object}} project
 *   brand is optional; when given it is stored without the remove.bg key.
 * @returns {string} JSON text
 */
export function serializeProject({ mode, data, brand }) {
  if (!NORMALIZERS[mode]) throw new ProjectFileError('mode', `Unknown project type "${mode}".`);
  return JSON.stringify({
    app: APP,
    version: VERSION,
    mode,
    savedAt: new Date().toISOString(),
    data: NORMALIZERS[mode](data),
    brand: brand ? publicBrand(brand) : null,
  });
}

/**
 * Download the project as a file.
 * @param {{mode:'single'|'grid'|'grid2x2', data:object, brand?:object, name?:string}} project
 * @returns {string} the file name used
 */
export function exportProjectJson({ mode, data, brand, name }) {
  const filename = buildFilename(name || MODE_LABELS[mode], 'flyer.json');
  downloadText(serializeProject({ mode, data, brand }), filename, 'application/json');
  return filename;
}

/**
 * Validate project JSON text.
 * @param {string} text
 * @param {{mode?:'single'|'grid'|'grid2x2'}} [options]  when given, the file must be of this type
 * @returns {{mode:string, data:object, brand:object|null}} data is normalised and safe to load
 * @throws {ProjectFileError}
 */
export function parseProject(text, { mode } = {}) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ProjectFileError('format', 'This is not a Flyer Studio project file.');
  }
  if (!parsed || typeof parsed !== 'object' || parsed.app !== APP || !parsed.data || typeof parsed.data !== 'object') {
    throw new ProjectFileError('format', 'This is not a Flyer Studio project file.');
  }
  if (typeof parsed.version !== 'number' || parsed.version > VERSION) {
    throw new ProjectFileError('version', 'This project was saved by a newer version of Flyer Studio.');
  }
  if (!NORMALIZERS[parsed.mode]) {
    throw new ProjectFileError('mode', 'This project file has an unknown type.');
  }
  if (mode && parsed.mode !== mode) {
    throw new ProjectFileError('mode', `This file is a ${MODE_LABELS[parsed.mode]} project. Open it in the matching editor.`);
  }
  return {
    mode: parsed.mode,
    data: NORMALIZERS[parsed.mode](parsed.data),
    brand: parsed.brand && typeof parsed.brand === 'object' ? publicBrand(normalizeBrand(parsed.brand)) : null,
  };
}

/**
 * Read and validate a project file chosen by the user.
 * @param {File} file
 * @param {{mode?:'single'|'grid'|'grid2x2'}} [options]
 * @returns {Promise<{mode:string, data:object, brand:object|null}>}
 * @throws {ProjectFileError}
 */
export async function importProjectJson(file, options) {
  if (!file) throw new ProjectFileError('read', 'No file was chosen.');
  if (file.size > MAX_PROJECT_BYTES) throw new ProjectFileError('read', 'This file is too large to be a project file.');
  let text;
  try {
    text = await file.text();
  } catch {
    throw new ProjectFileError('read', 'The file could not be read.');
  }
  return parseProject(text, options);
}
