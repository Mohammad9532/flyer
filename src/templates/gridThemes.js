// Registry of themes for the product grid (GridFlyerCanvas).
//
// Only themes that render a visibly different sheet are listed. Each theme
// carries its palette, which GridFlyerCanvas applies as CSS custom properties
// (--grid-bg, --grid-card, --grid-text, --grid-muted, --grid-accent,
// --grid-accent-text, --grid-price, --grid-border), so a theme can never exist
// in the picker without its own look.

export const GRID_THEMES = [
  // Everyday
  { id: 'modern', name: 'Modern', category: 'Everyday', description: 'Cool grey sheet, white cards, blue accents.', defaults: { headline: 'This Week’s Offers', footerNote: 'Prices valid while stocks last' }, palette: { bg: '#eef2f7', card: '#ffffff', text: '#111827', muted: '#6b7280', accent: '#2563eb', accentText: '#ffffff', price: '#111827', border: '#dbe2ea' } },
  { id: 'standard', name: 'Classic', category: 'Everyday', description: 'White sheet with red price tags.', defaults: { headline: 'Weekly Specials', footerNote: 'Quality you can trust' }, palette: { bg: '#ffffff', card: '#ffffff', text: '#1a1a1a', muted: '#666666', accent: '#e63946', accentText: '#ffffff', price: '#e63946', border: '#e5e5e5' } },
  { id: 'minimal', name: 'Minimal', category: 'Everyday', description: 'Borderless black-and-white catalogue.', defaults: { headline: '', footerNote: '' }, palette: { bg: '#ffffff', card: '#ffffff', text: '#000000', muted: '#8a8a8a', accent: '#000000', accentText: '#ffffff', price: '#000000', border: 'transparent' } },
  { id: 'fresh', name: 'Fresh Market', category: 'Everyday', description: 'Leafy greens for produce.', defaults: { headline: 'Fresh This Week', footerNote: 'Picked fresh, priced right' }, palette: { bg: '#e9f9ee', card: '#ffffff', text: '#14321f', muted: '#4f7a5e', accent: '#16a34a', accentText: '#ffffff', price: '#15803d', border: '#bfe8cc' } },
  { id: 'organic', name: 'Organic', category: 'Everyday', description: 'Kraft-paper tones.', defaults: { headline: 'Naturally Good', footerNote: 'Fresh from the farm' }, palette: { bg: '#f3ead7', card: '#fbf6ea', text: '#3d2f1b', muted: '#7a6a4f', accent: '#5b7f3a', accentText: '#ffffff', price: '#3d5a22', border: '#dccba6' } },
  { id: 'superstore', name: 'Superstore', category: 'Everyday', description: 'Yellow sheet, red headers: classic hypermarket.', defaults: { headline: 'Super Savers', footerNote: 'More for less, every day' }, palette: { bg: '#ffd60a', card: '#ffffff', text: '#1a1a1a', muted: '#5c5c5c', accent: '#d00000', accentText: '#ffffff', price: '#d00000', border: '#e0b800' } },
  { id: 'elegant', name: 'Elegant', category: 'Everyday', description: 'Ivory with serif type for delicatessen ranges.', defaults: { headline: 'Our Selection', footerNote: '' }, palette: { bg: '#faf6ef', card: '#faf6ef', text: '#2b2118', muted: '#8a7a66', accent: '#8b6f47', accentText: '#ffffff', price: '#2b2118', border: '#d8cbb6' } },
  { id: 'dark', name: 'Midnight', category: 'Everyday', description: 'Dark slate with sky-blue accents.', defaults: { headline: 'Tonight’s Deals', footerNote: '' }, palette: { bg: '#0f172a', card: '#1e293b', text: '#f8fafc', muted: '#94a3b8', accent: '#38bdf8', accentText: '#082f49', price: '#f8fafc', border: '#334155' } },
  { id: 'luxury', name: 'Premium', category: 'Everyday', description: 'Black and gold for premium ranges.', defaults: { headline: 'Premium Selection', footerNote: '' }, palette: { bg: '#111111', card: '#1b1b1b', text: '#f5f0e1', muted: '#a89f8a', accent: '#d4af37', accentText: '#111111', price: '#d4af37', border: '#3a331f' } },

  // Promotions
  { id: 'discount', name: 'Price Drop', category: 'Promotions', description: 'Red sale sheet with large discount flags.', defaults: { headline: 'Big Savings', footerNote: 'Limited stock' }, palette: { bg: '#e63946', card: '#ffffff', text: '#1a1a1a', muted: '#6b6b6b', accent: '#ffd60a', accentText: '#1a1a1a', price: '#e63946', border: '#c92a37' } },
  { id: 'bold', name: 'Hot Deals', category: 'Promotions', description: 'Black sheet, orange headers, heavy type.', defaults: { headline: 'Hot Deals', footerNote: '' }, palette: { bg: '#141414', card: '#ffffff', text: '#141414', muted: '#5f5f5f', accent: '#ff6b00', accentText: '#ffffff', price: '#141414', border: '#141414' } },
  { id: 'flash', name: 'Flash Sale', category: 'Promotions', description: 'Red and yellow urgency.', defaults: { headline: 'Flash Sale', footerNote: 'Hurry — limited time offers' }, palette: { bg: '#fff200', card: '#ffffff', text: '#1a1a1a', muted: '#555555', accent: '#ff0033', accentText: '#ffffff', price: '#ff0033', border: '#1a1a1a' } },
  { id: 'clearance', name: 'Clearance', category: 'Promotions', description: 'Amber warning-tape style.', defaults: { headline: 'Clearance', footerNote: 'While stocks last' }, palette: { bg: '#fff4cc', card: '#ffffff', text: '#1f1a00', muted: '#6b5d1f', accent: '#f59e0b', accentText: '#1f1a00', price: '#b45309', border: '#f0cf6a' } },
  { id: 'bogo', name: 'Multi-buy', category: 'Promotions', description: 'Purple multi-buy sheet.', defaults: { headline: 'Buy 1 Get 1 Free', footerNote: 'Lowest-priced item free' }, palette: { bg: '#f3efff', card: '#ffffff', text: '#24124d', muted: '#6d5a99', accent: '#7c3aed', accentText: '#ffffff', price: '#6d28d9', border: '#d9ccff' } },
  { id: 'neon', name: 'Neon', category: 'Promotions', description: 'Black with neon pink and green.', defaults: { headline: 'Late Night Deals', footerNote: '' }, palette: { bg: '#050505', card: '#0d0d0d', text: '#ffffff', muted: '#a3a3a3', accent: '#ff2bd6', accentText: '#050505', price: '#39ff14', border: '#ff2bd6' } },

  // Seasonal
  { id: 'summer', name: 'Summer', category: 'Seasonal', description: 'Sand and turquoise with a sunny header.', defaults: { headline: 'Summer Savings', footerNote: 'Cool prices all season' }, palette: { bg: '#fff1c2', card: '#ffffff', text: '#0f3d4c', muted: '#4f7480', accent: '#0e9aa7', accentText: '#ffffff', price: '#e8590c', border: '#f5d77a' } },
  { id: 'school', name: 'Back to School', category: 'Seasonal', description: 'Notebook page with highlighter prices.', defaults: { headline: 'Back to School', footerNote: 'Stock up for the new term' }, palette: { bg: '#fdfcf5', card: '#ffffff', text: '#1e293b', muted: '#64748b', accent: '#1d4ed8', accentText: '#ffffff', price: '#1e293b', border: '#cbd5e1' } },
  { id: 'festive', name: 'Festive', category: 'Seasonal', description: 'Deep red and gold for year-end and celebration offers.', defaults: { headline: 'Festive Offers', footerNote: 'Season’s best prices' }, palette: { bg: '#7a1220', card: '#fffaf0', text: '#3b0d14', muted: '#8a5a5f', accent: '#e7c063', accentText: '#3b0d14', price: '#b3121f', border: '#e7c063' } },

  // Ramadan & Eid
  { id: 'ramadan', name: 'Ramadan Night', category: 'Ramadan & Eid', description: 'Navy and gold with a crescent header.', defaults: { headline: 'Ramadan Kareem', footerNote: 'Special Ramadan offers' }, palette: { bg: '#0b1d3a', card: '#132a52', text: '#fdf6e3', muted: '#b9c2d6', accent: '#d4af37', accentText: '#0b1d3a', price: '#f1c40f', border: '#d4af37' } },
  { id: 'ramadan-gold', name: 'Ramadan Gold', category: 'Ramadan & Eid', description: 'Cream and gold daylight version.', defaults: { headline: 'Ramadan Kareem', footerNote: 'Blessed month, blessed prices' }, palette: { bg: '#fbf1d9', card: '#fffaf0', text: '#3b2a0a', muted: '#8a7340', accent: '#b8860b', accentText: '#ffffff', price: '#8a6508', border: '#e6cf94' } },
  { id: 'ramadan-lantern', name: 'Ramadan Lantern', category: 'Ramadan & Eid', description: 'Deep purple with amber lantern glow.', defaults: { headline: 'Ramadan Offers', footerNote: '' }, palette: { bg: '#2e0a45', card: '#431263', text: '#fff7e6', muted: '#cbb3dd', accent: '#f59e0b', accentText: '#2e0a45', price: '#fbbf24', border: '#6b2a94' } },
  { id: 'ramadan-mubarak', name: 'Eid Mubarak', category: 'Ramadan & Eid', description: 'Emerald and gold Eid celebration.', defaults: { headline: 'Eid Mubarak', footerNote: 'Celebrate with special prices' }, palette: { bg: '#0d4a33', card: '#ffffff', text: '#12261d', muted: '#557265', accent: '#d4af37', accentText: '#0d4a33', price: '#0d6b47', border: '#d4af37' } },
];

export const DEFAULT_GRID_THEME = 'modern';

// Earlier versions listed 16 "ramadan-*" grid themes that all rendered the same
// design. Saved ids that no longer exist map to the closest real theme.
const LEGACY_GRID_THEMES = {
  'ramadan-night': 'ramadan',
  'ramadan-classic': 'ramadan',
  'ramadan-modern': 'ramadan',
  'ramadan-moonlight': 'ramadan',
  'ramadan-mosque': 'ramadan',
  'ramadan-stars': 'ramadan',
  'ramadan-pattern': 'ramadan-gold',
  'ramadan-sunset': 'ramadan-gold',
  'ramadan-kareem': 'ramadan-gold',
  'ramadan-floral': 'ramadan-gold',
  'ramadan-royal': 'ramadan-lantern',
  'ramadan-oasis': 'ramadan-mubarak',
};

export function getGridTheme(id) {
  return GRID_THEMES.find((theme) => theme.id === id) || null;
}

export function isGridTheme(id) {
  return GRID_THEMES.some((theme) => theme.id === id);
}

/** A known theme id: maps retired ids to their replacement and unknown ids to the default. */
export function resolveGridThemeId(id) {
  if (isGridTheme(id)) return id;
  return LEGACY_GRID_THEMES[id] || DEFAULT_GRID_THEME;
}

/** Inline style object with the theme palette as CSS custom properties. */
export function gridThemeVars(id) {
  const { palette } = getGridTheme(resolveGridThemeId(id));
  return {
    '--grid-bg': palette.bg,
    '--grid-card': palette.card,
    '--grid-text': palette.text,
    '--grid-muted': palette.muted,
    '--grid-accent': palette.accent,
    '--grid-accent-text': palette.accentText,
    '--grid-price': palette.price,
    '--grid-border': palette.border,
  };
}

export const GRID_LAYOUTS = [
  { id: '2x3', label: '2 × 3', columns: 2, rows: 3 },
  { id: '3x3', label: '3 × 3', columns: 3, rows: 3 },
  { id: '3x4', label: '3 × 4', columns: 3, rows: 4 },
  { id: '4x4', label: '4 × 4', columns: 4, rows: 4 },
  // Price lists: one text row per product. Only offered while photos are hidden.
  { id: 'list-2x8', label: '2 × 8', columns: 2, rows: 8, list: true },
  { id: 'list-1x12', label: '1 × 12', columns: 1, rows: 12, list: true },
];

export const DEFAULT_GRID_LAYOUT = '3x4';
export const GRID_MAX_PRODUCTS = 16;

export function getGridLayout(id) {
  return GRID_LAYOUTS.find((layout) => layout.id === id) || GRID_LAYOUTS.find((layout) => layout.id === DEFAULT_GRID_LAYOUT);
}

/** The layout id a grid may use: a price-list layout needs photos hidden, otherwise the default layout is used. */
export function resolveGridLayoutId(id, showPhotos = true) {
  const layout = getGridLayout(id);
  return layout.list && showPhotos ? DEFAULT_GRID_LAYOUT : layout.id;
}
