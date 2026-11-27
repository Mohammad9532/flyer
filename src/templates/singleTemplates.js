// Registry of single-flyer templates. FlyerCanvas implements one design per id;
// the pickers, the gallery and the editors all read this list, so a template
// cannot be offered without being listed here.
//
// defaults: starting text for the editable headline and footer note. They are
// copied into the flyer when the template is chosen (see applyTemplate in
// model.js) and the user can change or clear them. No template prints fixed copy.
// A poster may also give a default badge.
//
// noPhoto: the design is text-only (no image slot). Photos of the flyer are kept
// in the document but not drawn. paperSize: the paper the design is made for;
// choosing the template switches the flyer to it (see chooseTemplate in model.js).

export const TEMPLATE_CATEGORIES = ['Price posters', 'Everyday', 'Promotions', 'Seasonal', 'Ramadan & Eid'];

const POSTER = { category: 'Price posters', noPhoto: true, paperSize: 'a4' };

export const SINGLE_TEMPLATES = [
  // Price posters: text-only A4 designs where the price is the hero and the old price is crossed out
  { id: 'poster-sale', name: 'Sale Poster', ...POSTER, description: 'Classic red and yellow sale poster. No photo: crossed-out old price, big new price.', defaults: { headline: 'Sale', badge: 'Hot Deal', footerNote: 'Offer ends soon' } },
  { id: 'poster-clean', name: 'Big Price', ...POSTER, description: 'Clean white poster with a huge price and the old price crossed out. No photo.', defaults: { headline: 'Special Price', badge: '', footerNote: '' } },
  { id: 'poster-crash', name: 'Price Crash', ...POSTER, description: 'Bold black and yellow poster with warning stripes. No photo.', defaults: { headline: 'Price Crash', badge: 'Lowest Price', footerNote: 'Limited stock' } },
  { id: 'poster-split', name: 'Was / Now', ...POSTER, description: 'Old price and new price in two panels, one above the other. No photo.', defaults: { headline: 'Price Drop', badge: '', footerNote: 'Limited time only' } },
  { id: 'poster-premium', name: 'Premium Dark', ...POSTER, description: 'Elegant dark poster with fine gold lines, for premium ranges. No photo.', defaults: { headline: 'Exclusive Offer', badge: '', footerNote: '' } },
  { id: 'poster-coupon', name: 'Coupon Ticket', ...POSTER, description: 'Ticket with a dashed cut line in your accent colour. No photo.', defaults: { headline: 'Special Deal', badge: 'Limited Offer', footerNote: 'One offer per customer' } },

  // Everyday
  { id: 'minimal', name: 'Clean', category: 'Everyday', description: 'White card with the product, name and price. Works for anything.', defaults: { headline: '', footerNote: 'Quality guaranteed' } },
  { id: 'new', name: 'New Arrival', category: 'Everyday', description: 'Bright launch card for products new to the shelf.', defaults: { headline: 'New Arrival', footerNote: 'Now in store' } },
  { id: 'organic', name: 'Fresh & Natural', category: 'Everyday', description: 'Earthy greens for produce and natural ranges.', defaults: { headline: 'Fresh Pick', footerNote: 'Fresh from the farm' } },
  { id: 'healthy', name: 'Healthy Choice', category: 'Everyday', description: 'Light, calm layout for better-for-you products.', defaults: { headline: 'Healthy Choice', footerNote: '' } },
  { id: 'manager', name: 'Staff Pick', category: 'Everyday', description: 'Recommendation card with room for a short note.', defaults: { headline: "Manager's Choice", footerNote: 'Recommended by our team' } },
  { id: 'member', name: 'Member Price', category: 'Everyday', description: 'Loyalty price beside the regular price.', defaults: { headline: 'Member Price', footerNote: 'Show your loyalty card at checkout' } },
  { id: 'stripe', name: 'Modern Stripe', category: 'Everyday', description: 'Left-aligned layout with a colour stripe in your accent colour.', defaults: { headline: 'Great Value', footerNote: '' } },
  { id: 'border', name: 'Patterned Border', category: 'Everyday', description: 'Cream card with tiled borders, for bakery, deli and speciality ranges.', defaults: { headline: 'Our Selection', footerNote: '' } },

  // Promotions
  { id: 'discount', name: 'Price Drop', category: 'Promotions', description: 'Was / now pricing with a discount badge.', defaults: { headline: 'Special Offer', footerNote: '' } },
  { id: 'bold', name: 'Hot Deal', category: 'Promotions', description: 'Loud, high-contrast deal card.', defaults: { headline: 'Hot Deal', footerNote: '' } },
  { id: 'bogo', name: 'Multi-buy', category: 'Promotions', description: 'Buy-one-get-one and multi-buy offers.', defaults: { headline: 'Buy 1 Get 1 Free', footerNote: 'Lowest-priced item free' } },
  { id: 'flash', name: 'Flash Sale', category: 'Promotions', description: 'Urgent, time-limited offer.', defaults: { headline: 'Flash Sale', footerNote: 'Limited time only' } },
  { id: 'clearance', name: 'Clearance', category: 'Promotions', description: 'End-of-line and stock clearance.', defaults: { headline: 'Clearance', footerNote: 'While stocks last' } },
  { id: 'weekend', name: 'Weekend Offer', category: 'Promotions', description: 'Bright weekend deal with a price medallion in your accent colour.', defaults: { headline: 'Weekend Offer', footerNote: 'This weekend only' } },
  { id: 'royal', name: 'Exclusive Offer', category: 'Promotions', description: 'Purple and gold for premium promotions.', defaults: { headline: 'Exclusive Offer', footerNote: 'Value price' } },
  { id: 'midnight', name: 'Midnight Sale', category: 'Promotions', description: 'Dark blue with the product in a spotlight.', defaults: { headline: 'Midnight Sale', footerNote: '' } },

  // Seasonal
  { id: 'spring', name: 'Spring Blossom', category: 'Seasonal', description: 'Soft pink with blossoms, for spring and gift occasions.', defaults: { headline: 'Spring Savings', footerNote: '' } },
  { id: 'summer', name: 'Summer Sunset', category: 'Seasonal', description: 'Warm sunset gradient for summer offers.', defaults: { headline: 'Summer Sale', footerNote: '' } },
  { id: 'school', name: 'Back to School', category: 'Seasonal', description: 'Notebook paper with a highlighter headline.', defaults: { headline: 'Back to School', footerNote: 'Stock up for the new term' } },
  { id: 'national', name: 'National Day', category: 'Seasonal', description: 'Celebration card with stripes and stars in your accent colour.', defaults: { headline: 'National Day Offers', footerNote: '' } },
  { id: 'festive', name: 'Festive Stars', category: 'Seasonal', description: 'Black and gold with stars, for year-end and celebration offers.', defaults: { headline: 'Festive Offers', footerNote: '' } },

  // Ramadan & Eid
  { id: 'ramadan', name: 'Ramadan Classic Night', category: 'Ramadan & Eid', description: 'Navy and gold with a framed banner.', defaults: { headline: 'Ramadan Kareem', footerNote: '' } },
  { id: 'ramadan-gold', name: 'Ramadan Gold', category: 'Ramadan & Eid', description: 'Black card with a gold price panel.', defaults: { headline: 'Ramadan Kareem', footerNote: '' } },
  { id: 'ramadan-night', name: 'Ramadan Night Sky', category: 'Ramadan & Eid', description: 'Starry sky with a crescent moon, left-aligned.', defaults: { headline: 'Ramadan Nights', footerNote: '' } },
  { id: 'ramadan-lantern', name: 'Ramadan Lantern', category: 'Ramadan & Eid', description: 'Lantern motif with a price medallion.', defaults: { headline: 'Ramadan Offers', footerNote: '' } },
  { id: 'ramadan-classic', name: 'Ramadan Heritage', category: 'Ramadan & Eid', description: 'Traditional green and gold with an arch.', defaults: { headline: 'Ramadan Kareem', footerNote: '' } },
  { id: 'ramadan-oasis', name: 'Ramadan Oasis', category: 'Ramadan & Eid', description: 'Palm greens and sand.', defaults: { headline: 'Ramadan Kareem', footerNote: '' } },
  { id: 'ramadan-mosque', name: 'Ramadan Skyline', category: 'Ramadan & Eid', description: 'Mosque skyline over the footer.', defaults: { headline: 'Ramadan Kareem', footerNote: '' } },
  { id: 'ramadan-kareem', name: 'Ramadan Greeting', category: 'Ramadan & Eid', description: 'Greeting-card style.', defaults: { headline: 'Ramadan Kareem', footerNote: 'Special offer' } },
  { id: 'ramadan-mubarak', name: 'Eid Mubarak', category: 'Ramadan & Eid', description: 'Festive Eid celebration card.', defaults: { headline: 'Eid Mubarak', footerNote: 'Special Eid price' } },
  { id: 'iftar', name: 'Iftar Special', category: 'Ramadan & Eid', description: 'Evening-meal offers.', defaults: { headline: 'Iftar Special', footerNote: 'Break your fast with quality' } },
  { id: 'suhoor', name: 'Suhoor Deal', category: 'Ramadan & Eid', description: 'Pre-dawn meal offers.', defaults: { headline: 'Suhoor Deal', footerNote: '' } },
];

export const DEFAULT_SINGLE_TEMPLATE = 'discount';

// Designs that were first listed as Ramadan templates although they carry no
// Ramadan motif. They were renamed and re-filed; flyers saved with the old id
// open with the same design.
const RENAMED_TEMPLATES = {
  'ramadan-modern': { id: 'stripe', headline: 'Ramadan Deals' },
  'ramadan-pattern': { id: 'border', headline: 'Ramadan Kareem' },
  'ramadan-royal': { id: 'royal', headline: 'Ramadan Kareem' },
  'ramadan-moonlight': { id: 'midnight', headline: 'Blessed Ramadan' },
  'ramadan-floral': { id: 'spring', headline: 'Ramadan Kareem' },
  'ramadan-sunset': { id: 'summer', headline: 'Ramadan Kareem' },
  'ramadan-stars': { id: 'festive', headline: 'Ramadan Kareem' },
};

const renamed = (id) => (typeof id === 'string' && Object.hasOwn(RENAMED_TEMPLATES, id) ? RENAMED_TEMPLATES[id] : null);

export function getSingleTemplate(id) {
  return SINGLE_TEMPLATES.find((template) => template.id === id) || null;
}

/** True when the template is text-only: it draws no photo and needs none. Accepts renamed ids. */
export function isNoPhotoTemplate(id) {
  return Boolean(getSingleTemplate(renamed(id)?.id || id)?.noPhoto);
}

/** True for a listed id and for an id that was renamed (old links and saved flyers keep working). */
export function isSingleTemplate(id) {
  return SINGLE_TEMPLATES.some((template) => template.id === id) || renamed(id) !== null;
}

/** A listed template id: maps renamed ids to their new name and unknown ids to the default. */
export function resolveSingleTemplateId(id) {
  if (SINGLE_TEMPLATES.some((template) => template.id === id)) return id;
  return renamed(id)?.id || DEFAULT_SINGLE_TEMPLATE;
}

/**
 * The headline a template printed under its old id, or '' when the id was never
 * renamed. Flyers from before headlines were editable keep their wording.
 */
export function formerHeadline(id) {
  return renamed(id)?.headline || '';
}
