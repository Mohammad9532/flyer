// Single source of truth for the font dropdown. Every family here is loaded
// in index.html with the weights listed. Each stack ends with an Arabic-capable
// face so Arabic text never falls back to an unrelated system font.

const AR = "'Cairo', 'Noto Kufi Arabic'";

export const FONTS = [
  { id: 'inter', label: 'Inter — modern', family: `'Inter', ${AR}, sans-serif`, weights: [400, 500, 600, 700, 800, 900] },
  { id: 'montserrat', label: 'Montserrat — clean', family: `'Montserrat', ${AR}, sans-serif`, weights: [400, 700, 900] },
  { id: 'roboto-condensed', label: 'Roboto Condensed — compact', family: `'Roboto Condensed', ${AR}, sans-serif`, weights: [400, 700, 900] },
  { id: 'oswald', label: 'Oswald — bold headline', family: `'Oswald', ${AR}, sans-serif`, weights: [400, 700] },
  { id: 'anton', label: 'Anton — impact', family: `'Anton', ${AR}, sans-serif`, weights: [400] },
  { id: 'archivo-black', label: 'Archivo Black — heavy', family: `'Archivo Black', ${AR}, sans-serif`, weights: [400] },
  { id: 'prompt', label: 'Prompt — rounded', family: `'Prompt', ${AR}, sans-serif`, weights: [400, 700, 900] },
  { id: 'righteous', label: 'Righteous — display', family: `'Righteous', ${AR}, sans-serif`, weights: [400] },
  { id: 'playfair', label: 'Playfair Display — elegant', family: `'Playfair Display', ${AR}, serif`, weights: [400, 700, 900] },
  { id: 'lora', label: 'Lora — classic serif', family: `'Lora', ${AR}, serif`, weights: [400, 700] },
  { id: 'libre-baskerville', label: 'Libre Baskerville — newspaper', family: `'Libre Baskerville', ${AR}, serif`, weights: [400, 700] },
  { id: 'bevan', label: 'Bevan — retro slab', family: `'Bevan', ${AR}, serif`, weights: [400] },
  { id: 'lobster', label: 'Lobster — friendly script', family: `'Lobster', ${AR}, cursive`, weights: [400] },
  { id: 'pacifico', label: 'Pacifico — brush script', family: `'Pacifico', ${AR}, cursive`, weights: [400] },
  { id: 'caveat', label: 'Caveat — handwritten', family: `'Caveat', ${AR}, cursive`, weights: [400, 700] },
  { id: 'cairo', label: 'Cairo — Arabic / Latin', family: `'Cairo', 'Inter', sans-serif`, weights: [400, 700, 900], arabic: true },
  { id: 'noto-kufi', label: 'Noto Kufi Arabic — Arabic display', family: `'Noto Kufi Arabic', 'Inter', sans-serif`, weights: [400, 700, 900], arabic: true },
];

export const DEFAULT_FONT = 'inter';

/** CSS font-family stack for a font id. Unknown ids fall back to the default font. */
export function fontFamily(id) {
  return (FONTS.find((f) => f.id === id) || FONTS[0]).family;
}

const firstFamily = (stack) => stack.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();

/** Map a legacy saved value such as "'Oswald', sans-serif" (or an id) to a font id. */
export function resolveFontId(value) {
  if (typeof value !== 'string' || !value) return DEFAULT_FONT;
  if (FONTS.some((f) => f.id === value)) return value;
  const wanted = firstFamily(value);
  const match = FONTS.find((f) => firstFamily(f.family) === wanted);
  return match ? match.id : DEFAULT_FONT;
}
