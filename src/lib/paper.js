// Paper sizes shared by the canvases, the preview stage, export and print.
// Pixel sizes are CSS pixels at 96 dpi, so a canvas rendered at these
// dimensions prints at its true physical size.

const PX_PER_IN = 96;

export const PAPER_SIZES = [
  { id: 'shelf', label: 'Shelf talker', hint: '4 × 6 in', widthIn: 4, heightIn: 6 },
  { id: 'a5', label: 'A5', hint: '148 × 210 mm', widthIn: 5.83, heightIn: 8.27, page: 'A5' },
  { id: 'a4', label: 'A4', hint: '210 × 297 mm', widthIn: 8.27, heightIn: 11.69, page: 'A4' },
  { id: 'square', label: 'Square post', hint: '1:1', widthIn: 6, heightIn: 6 },
  { id: 'story', label: 'Story', hint: '9:16', widthIn: 4.5, heightIn: 8 },
];

export const DEFAULT_PAPER_SIZE = 'shelf';
export const ORIENTATIONS = ['portrait', 'landscape'];

/** Width of the design grid every single-flyer template is drawn on (shelf talker, portrait). */
export const DESIGN_WIDTH = 384;

export function isPaperSize(id) {
  return PAPER_SIZES.some((p) => p.id === id);
}

/**
 * Resolve a paper size + orientation to concrete dimensions.
 * width/height are CSS px; page is the value for `@page { size: … }`;
 * unit is shortEdge / DESIGN_WIDTH, the multiplier templates use to scale type and spacing.
 * @returns {{id:string,label:string,orientation:string,width:number,height:number,widthIn:number,heightIn:number,page:string,unit:number}}
 */
export function getPaperSize(paperSize = DEFAULT_PAPER_SIZE, orientation = 'portrait') {
  const base = PAPER_SIZES.find((p) => p.id === paperSize) || PAPER_SIZES[0];
  const landscape = orientation === 'landscape' && base.widthIn !== base.heightIn;
  const widthIn = landscape ? base.heightIn : base.widthIn;
  const heightIn = landscape ? base.widthIn : base.heightIn;
  const width = Math.round(widthIn * PX_PER_IN);
  const height = Math.round(heightIn * PX_PER_IN);
  const page = base.page
    ? `${base.page} ${landscape ? 'landscape' : 'portrait'}`
    : `${widthIn}in ${heightIn}in`;
  return {
    id: base.id,
    label: base.label,
    orientation: landscape ? 'landscape' : 'portrait',
    width,
    height,
    widthIn,
    heightIn,
    page,
    unit: Math.min(width, height) / DESIGN_WIDTH,
  };
}

/** The A4 portrait sheet used by the product grid and the 4-per-page talker sheet (794 × 1122 px). */
export const A4_SHEET = getPaperSize('a4', 'portrait');

/** A4 turned sideways (1122 × 794 px): the 3-per-page talker sheet. */
export const A4_SHEET_LANDSCAPE = getPaperSize('a4', 'landscape');
