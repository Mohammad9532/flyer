import { useRef } from 'react';
import { BrandMark, EmptyImagePlaceholder } from './ui/index.js';
import { SAMPLE_BRAND, hasBrandMark } from '../lib/brand.js';
import { fontFamily } from '../lib/fonts.js';
import { dragToOffset, imageStyle } from '../lib/image.js';
import { getPaperSize } from '../lib/paper.js';
import { autoBadge, formatPrice, isDiscounted, priceOptions, splitPrice } from '../lib/price.js';
import { formatValidity } from '../lib/validity.js';
import { SAMPLE_FLYER, resolveSingleTemplateId } from '../templates/index.js';
import { Bolt, Bunting, Crescent, Flower, Heart, Lantern, Leaf, Palm, Skyline, Star, StarField } from './flyer/ornaments.jsx';
import './FlyerCanvas.css';

/*
 * One design per template id in SINGLE_TEMPLATES. Every design is built from
 * the same blocks (header, image stage, body, footer), so each one shows the
 * brand, headline, badge, name, description, price, was-price, unit, footer
 * note and validity. The entries below choose the arrangement; colours and
 * shapes live in FlyerCanvas.css under [data-template="<id>"].
 *
 *   head      'bar' (full-width band) | 'plain' | 'split' (brand left, badge right)
 *   brand     'top' | 'foot'            where the logo / store name sits
 *   badge     'stage' (sticker on the photo) | 'head' | 'body'
 *   headline  'head' | 'body'           'body' prints it as a kicker over the name
 *   align     'center' | 'start'
 *   price     'plain' | 'box' | 'pill' | 'tag' | 'outline'
 *   icon      ornament beside the headline; iconBoth repeats it after the text
 *   upper     the product name is set in capitals
 *   raised    the cents are set small and raised, with the unit underneath
 *   poster    text-only price poster: no image stage. The body holds the
 *             product text (.fp-info) and the deal (.fp-deal): the old price
 *             crossed out, the new price and the saving.
 */
const DESIGNS = {
  // Price posters
  'poster-sale': { poster: true, head: 'bar', badge: 'body', upper: true, raised: true },
  'poster-clean': { poster: true, head: 'plain', brand: 'top', badge: 'body', align: 'start' },
  'poster-crash': { poster: true, head: 'bar', badge: 'body', upper: true, raised: true },
  'poster-split': { poster: true, head: 'bar', badge: 'body', raised: true },
  'poster-premium': { poster: true, head: 'plain', brand: 'top', badge: 'body' },
  'poster-coupon': { poster: true, head: 'plain', badge: 'body', raised: true },

  // Everyday
  minimal: { head: 'plain', brand: 'top' },
  new: { head: 'bar', align: 'start' },
  organic: { head: 'plain', icon: Leaf },
  healthy: { head: 'plain', icon: Heart },
  manager: { head: 'bar', icon: Star, iconBoth: true },
  member: { head: 'bar' },
  stripe: { head: 'plain', align: 'start' },
  border: { head: 'plain', align: 'start' },

  // Promotions
  discount: { head: 'split', brand: 'top', badge: 'head', headline: 'body', align: 'start', upper: true, raised: true },
  bold: { head: 'plain', brand: 'top', price: 'box', upper: true, raised: true },
  bogo: { head: 'bar', price: 'box', raised: true },
  flash: { head: 'bar', icon: Bolt, iconBoth: true, upper: true, raised: true },
  clearance: { head: 'plain', upper: true, raised: true },
  weekend: { head: 'bar', align: 'start', price: 'pill', raised: true },
  royal: { head: 'plain', price: 'box' },
  midnight: { head: 'plain', price: 'pill' },

  // Seasonal
  spring: { head: 'plain' },
  summer: { head: 'plain' },
  school: { head: 'plain', align: 'start', price: 'tag' },
  national: { head: 'plain', icon: Star, iconBoth: true, price: 'box' },
  festive: { head: 'plain', icon: Star, iconBoth: true, price: 'outline' },

  // Ramadan & Eid
  ramadan: { head: 'bar', icon: Crescent },
  'ramadan-gold': { head: 'plain' },
  'ramadan-night': { head: 'plain', align: 'start', price: 'outline' },
  'ramadan-lantern': { head: 'bar', price: 'pill' },
  'ramadan-classic': { head: 'plain' },
  'ramadan-oasis': { head: 'bar' },
  'ramadan-mosque': { head: 'plain' },
  'ramadan-kareem': { head: 'plain', icon: Crescent },
  'ramadan-mubarak': { head: 'plain' },
  iftar: { head: 'bar', icon: Crescent, price: 'box' },
  suhoor: { head: 'bar', icon: Star, badge: 'body' },
};

const TWO_SHAPES = (
  <>
    <span className="fc-art fc-art--a" />
    <span className="fc-art fc-art--b" />
  </>
);

/** Artwork behind the whole flyer. */
function renderDecor(template) {
  switch (template) {
    case 'organic':
      return (
        <>
          <Leaf className="fc-art fc-art--a" />
          <Leaf className="fc-art fc-art--b" />
        </>
      );
    case 'clearance':
    case 'border':
    case 'school':
    case 'poster-premium':
      return TWO_SHAPES;
    case 'poster-coupon':
      return (
        <>
          {TWO_SHAPES}
          <span className="fc-art fc-art--c" />
          <span className="fc-art fc-art--d" />
        </>
      );
    case 'stripe':
    case 'weekend':
    case 'royal':
    case 'national':
    case 'ramadan-kareem':
      return <span className="fc-art fc-art--a" />;
    case 'ramadan':
    case 'ramadan-night':
      return <Crescent className="fc-art fc-art--a" />;
    case 'spring':
      return (
        <>
          <Flower className="fc-art fc-art--a" />
          <Flower className="fc-art fc-art--b" />
          <Flower className="fc-art fc-art--c" />
          <Flower className="fc-art fc-art--d" />
        </>
      );
    case 'festive':
      return <StarField className="fc-art fc-art--a" />;
    case 'ramadan-mubarak':
      return <Bunting className="fc-art fc-art--a" />;
    default:
      return null;
  }
}

/** Artwork inside the image stage, behind the product photo. */
function renderStageArt(template) {
  switch (template) {
    case 'ramadan-lantern':
      return <Lantern className="fc-stage-art" />;
    case 'ramadan-oasis':
      return (
        <>
          <Palm className="fc-stage-art fc-stage-art--a" />
          <Palm className="fc-stage-art fc-stage-art--b" />
        </>
      );
    case 'healthy':
    case 'midnight':
    case 'summer':
    case 'national':
    case 'ramadan-classic':
      return <span className="fc-stage-art" aria-hidden="true" />;
    default:
      return null;
  }
}

/** Artwork standing on the top edge of the footer. A template that has it always draws its footer strip. */
function renderFootArt(template) {
  return template === 'ramadan-mosque' ? <Skyline className="fc-foot-art" /> : null;
}

// Where each photo sits inside the image slot, by photo count: [left %, top %, size %].
// Every box keeps the slot's own proportions, so a position chosen in the image
// adjuster (whose frame has the slot's shape) looks the same on the flyer.
const IMAGE_BOXES = {
  1: [[0, 0, 100]],
  2: [[0, 4, 64], [36, 32, 64]],
  3: [[0, 0, 58], [42, 0, 58], [21, 42, 58]],
  4: [[0, 0, 54], [46, 0, 54], [0, 46, 54], [46, 46, 54]],
};

function imageBox(index, count) {
  const boxes = IMAGE_BOXES[Math.min(count, 4)] || IMAGE_BOXES[1];
  const [left, top, size] = boxes[index % boxes.length];
  return { left: `${left}%`, top: `${top}%`, width: `${size}%`, height: `${size}%` };
}

const text = (value) => (value == null ? '' : String(value).trim());
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const amountWidth = (digits) => Array.from(digits).reduce((ems, character) => ems + (/[.,]/.test(character) ? 0.32 : 0.64), 0);

/**
 * Estimated width of the price line in ems of the price font, used to shrink long prices.
 * stacked: the cents are raised at half size with the unit underneath them.
 */
function priceWidth(price, unit, stacked) {
  if (!price.numeric) return Math.max(3, price.text.length * 0.58);
  let ems = price.currency ? 0.16 + price.currency.length * 0.29 : 0;
  if (stacked) {
    const cents = (0.32 + amountWidth(price.fraction)) * 0.5;
    ems += amountWidth(price.whole) + Math.max(cents, Math.min(unit.length, 14) * 0.17);
  } else {
    ems += amountWidth(price.amount);
    if (unit) ems += 0.16 + Math.min(unit.length, 8) * 0.17;
  }
  return Math.max(2.6, ems);
}

// The words a price poster prints around the old and the new price.
const POSTER_LABELS = {
  ltr: { was: 'Was', now: 'Now', save: (text) => text },
  rtl: { was: 'قبل', now: 'الآن', save: (text) => text.replace(/^SAVE /, 'خصم ') },
};

/** Black or white, whichever reads better on the brand accent. */
function readableOn(hex) {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  if (!match) return '#ffffff';
  const [red, green, blue] = match.slice(1).map((part) => parseInt(part, 16));
  return (red * 299 + green * 587 + blue * 114) / 1000 > 160 ? '#161616' : '#ffffff';
}

export default function FlyerCanvas({
  data = SAMPLE_FLYER,
  brand = SAMPLE_BRAND,
  interactive = false,
  embedded = false,
  activeImageIndex = -1,
  onSelectImage,
  onImageChange,
  onRequestImage,
  onFieldClick,
}) {
  const dragRef = useRef(null);

  const flyer = data && typeof data === 'object' ? data : SAMPLE_FLYER;
  const shop = brand && typeof brand === 'object' ? brand : SAMPLE_BRAND;
  const template = resolveSingleTemplateId(flyer.template);
  const design = DESIGNS[template] || DESIGNS.discount;
  const paper = getPaperSize(flyer.paperSize, flyer.orientation);
  const images = Array.isArray(flyer.images) ? flyer.images.filter((image) => image && image.src) : [];

  const headline = text(flyer.headline);
  const productName = text(flyer.productName);
  const description = text(flyer.description);
  const badge = text(flyer.badge);
  const unit = text(flyer.unit);
  const footerNote = text(flyer.footerNote);
  const validity = formatValidity(flyer.validity, { fallback: shop.validityText });
  const options = priceOptions(shop);
  const price = splitPrice(flyer.price, options);
  const wasPrice = isDiscounted(flyer.originalPrice, flyer.price) ? formatPrice(flyer.originalPrice, options) : '';
  const branded = hasBrandMark(shop);
  const labels = POSTER_LABELS[shop.direction === 'rtl' ? 'rtl' : 'ltr'];
  const saving = wasPrice ? autoBadge(flyer.originalPrice, flyer.price) : '';

  const editable = interactive && typeof onFieldClick === 'function';
  const field = (name) => {
    if (!editable) return null;
    return {
      'data-field': name,
      role: 'button',
      tabIndex: 0,
      onClick: (event) => {
        event.stopPropagation();
        onFieldClick(name);
      },
      onKeyDown: (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        onFieldClick(name);
      },
    };
  };

  /* ---------- image interaction (editor only) ---------- */

  const startDrag = (index) => (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.stopPropagation();
    onSelectImage?.(index);
    if (!onImageChange) return;
    const box = event.currentTarget.parentElement.getBoundingClientRect();
    dragRef.current = { index, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, image: images[index], box, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const dragPatch = (drag, event) => dragToOffset(drag.image, event.clientX - drag.startX, event.clientY - drag.startY, drag.box);

  const moveDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 3) return;
    drag.moved = true;
    onImageChange(drag.index, dragPatch(drag, event), { live: true });
  };

  const endDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (drag.moved) onImageChange(drag.index, dragPatch(drag, event), { live: false });
  };

  const imageHandlers = (index) => {
    if (!interactive) return null;
    return {
      onPointerDown: startDrag(index),
      onPointerMove: moveDrag,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClick: (event) => event.stopPropagation(),
    };
  };

  /* ---------- blocks ---------- */

  const Icon = design.icon;

  const brandBlock = (place) => {
    if ((design.brand || 'foot') !== place) return null;
    if (branded) {
      return (
        <span className="fc-brand-field" {...field('brand')}>
          <BrandMark brand={shop} showTagline className="fc-brand" />
        </span>
      );
    }
    if (!editable) return null;
    return (
      <span className="fc-brand fc-placeholder" data-export-ignore="" {...field('brand')}>Add your store name</span>
    );
  };

  const headlineBlock = (place) => {
    if ((design.headline || 'head') !== place || !headline) return null;
    const fit = clamp(28 / headline.length, 0.62, 1);
    return (
      <div className={place === 'body' ? 'fc-headline fc-headline--kicker' : 'fc-headline'} style={{ '--fit': fit }} {...field('headline')}>
        {Icon && place === 'head' ? <Icon className="fc-icon" /> : null}
        <span className="fc-headline-text fc-clamp" dir="auto">{headline}</span>
        {Icon && design.iconBoth && place === 'head' ? <Icon className="fc-icon" /> : null}
      </div>
    );
  };

  const badgeBlock = (place) => {
    if ((design.badge || 'stage') !== place || !badge) return null;
    return (
      <div className="fc-badge" style={{ '--fit': clamp(11 / badge.length, 0.6, 1) }} {...field('badge')}>
        <span className="fc-clamp" dir="auto">{badge}</span>
      </div>
    );
  };

  const nameBlock = () => {
    if (productName) {
      const ems = productName.length * (design.upper ? 0.66 : 0.56);
      return (
        <h2 className="fc-name fc-clamp" dir="auto" style={{ '--name-ems': Math.max(ems, 1) }} {...field('productName')}>
          {productName}
        </h2>
      );
    }
    if (!interactive) return null;
    return <div className="fc-name fc-placeholder" data-export-ignore="" {...field('productName')}>Product name</div>;
  };

  const priceBlock = (withWas = true) => {
    if (!price.text) {
      if (!interactive) return null;
      return (
        <div className="fc-pricing" data-export-ignore="">
          <div className="fc-price fc-placeholder" {...field('price')}>Price</div>
        </div>
      );
    }
    const currency = price.currency ? <span className="fc-cur">{price.currency}</span> : null;
    const unitLabel = unit ? <span className="fc-unit" dir="auto" {...field('unit')}>{unit}</span> : null;
    const fraction = price.fraction ? <span className="fc-frac">.{price.fraction}</span> : null;
    // Raised cents carry the unit underneath them; otherwise it follows the price.
    const stacked = Boolean(design.raised && price.numeric && price.fraction);
    return (
      <div className="fc-pricing">
        {wasPrice && withWas ? <div className="fc-was" dir="ltr" {...field('originalPrice')}>{wasPrice}</div> : null}
        <div className={price.numeric ? 'fc-price' : 'fc-price fc-price--text'} style={{ '--price-ems': priceWidth(price, unit, stacked) }}>
          {price.numeric ? (
            <span className="fc-price-main" dir="ltr" {...field('price')}>
              {price.position === 'before' ? currency : null}
              <span className="fc-amt">
                <span className="fc-whole">{price.whole}</span>
                {stacked ? <span className="fc-side">{fraction}{unitLabel}</span> : fraction}
              </span>
              {price.position === 'after' ? currency : null}
            </span>
          ) : (
            <span className="fc-price-main fc-clamp" dir="auto" {...field('price')}>{price.text}</span>
          )}
          {stacked ? null : unitLabel}
        </div>
      </div>
    );
  };

  // Price posters. The old price is crossed out with a drawn line (a bordered
  // element), not text-decoration: it keeps its weight in exported images and in print.
  const dealBlock = () => {
    if (!price.text && !interactive) return null;
    return (
      <div className="fp-deal" data-export-ignore={price.text ? undefined : ''}>
        {wasPrice ? (
          <div className="fp-was" style={{ '--was-ems': wasPrice.length * 0.6 + 2.4 }} {...field('originalPrice')}>
            <span className="fp-label">{labels.was}</span>
            <span className="fp-was-amt" dir="ltr">
              {wasPrice}
              <span className="fp-strike" aria-hidden="true" />
            </span>
          </div>
        ) : null}
        <div className="fp-now">
          {wasPrice ? <span className="fp-label">{labels.now}</span> : null}
          {priceBlock(false)}
        </div>
        {saving ? <div className="fp-save" dir="auto">{labels.save(saving)}</div> : null}
      </div>
    );
  };

  const descriptionBlock = description ? <p className="fc-desc fc-clamp" dir="auto" {...field('description')}>{description}</p> : null;

  // Upright posters: the height a short name, a missing description or badge and a
  // missing old price leave free goes to the price (in design units, see --spare).
  const posterSpare = () => {
    const nameEms = productName.length * (design.upper ? 0.66 : 0.56);
    const used = (bodyBadge ? 32 : 0) + (nameEms > 9 ? 82 : 41) + (description ? (description.length > 38 ? 45 : 26) : 0);
    return clamp(159 - used + (wasPrice ? 0 : 60), 0, 80);
  };

  const top = [brandBlock('top'), headlineBlock('head'), badgeBlock('head')];
  const hasHead = top.some(Boolean);
  const footBrand = brandBlock('foot');
  const footArt = renderFootArt(template);
  const hasFootText = Boolean(footerNote || validity);
  const bodyKicker = headlineBlock('body');
  // A poster prints the saving itself, so a badge that only repeats it is left out.
  const bodyBadge = design.poster && saving && badge.toUpperCase() === saving ? null : badgeBlock('body');
  // A body holding only editor placeholders must not leave an empty panel in the export.
  const bodyHasContent = Boolean(bodyKicker || bodyBadge || productName || description || price.text);

  return (
    <div
      className="flyer-canvas"
      data-template={template}
      data-orientation={paper.orientation}
      data-head={design.head}
      data-align={design.align || 'center'}
      data-price={design.price || 'plain'}
      data-decimals={design.raised ? 'raised' : undefined}
      data-poster={design.poster ? '' : undefined}
      dir={shop.direction === 'rtl' ? 'rtl' : 'ltr'}
      data-embedded={embedded ? '' : undefined}
      data-interactive={interactive ? '' : undefined}
      style={{
        width: embedded ? '100%' : paper.width,
        height: embedded ? '100%' : paper.height,
        fontFamily: fontFamily(flyer.font),
        '--brand-accent': shop.accent,
        '--brand-on-accent': readableOn(shop.accent),
        '--spare': design.poster ? posterSpare() : undefined,
      }}
    >
      <div className="fc-inner">
        <div className="fc-decor" aria-hidden="true">{renderDecor(template)}</div>

        {hasHead ? (
          <header className="fc-head">
            {top[0]}
            {top[1]}
            {top[2]}
          </header>
        ) : null}

        {design.poster ? null : (
        <div className="fc-stage">
          {renderStageArt(template)}
          <div
            className="flyer-image-slot fc-slot"
            data-image-slot=""
            onClick={interactive && onSelectImage ? () => onSelectImage(-1) : undefined}
          >
            {images.map((image, index) => (
              <div key={image.id || index} className="fc-image-box" style={imageBox(index, images.length)}>
                <img src={image.src} alt="" draggable={false} style={imageStyle(image)} {...imageHandlers(index)} />
                {interactive && index === activeImageIndex ? <span className="fc-selection" data-export-ignore="" /> : null}
              </div>
            ))}
            {images.length === 0 && interactive ? <EmptyImagePlaceholder onClick={onRequestImage} /> : null}
          </div>
          {badgeBlock('stage')}
        </div>
        )}

        <div className="fc-body" data-export-ignore={bodyHasContent ? undefined : ''}>
          {design.poster ? (
            <>
              <div className="fp-info">
                {bodyBadge}
                {nameBlock()}
                {descriptionBlock}
              </div>
              {dealBlock()}
            </>
          ) : (
            <>
              {bodyKicker}
              {bodyBadge}
              {nameBlock()}
              {descriptionBlock}
              {priceBlock()}
            </>
          )}
        </div>

        {footBrand || hasFootText || footArt ? (
          <footer className="fc-foot">
            {footArt}
            {footBrand}
            {hasFootText ? (
              <div className="fc-foot-text">
                {footerNote ? <span className="fc-note fc-clamp" dir="auto" {...field('footerNote')}>{footerNote}</span> : null}
                {validity ? <span className="fc-validity" dir="auto" {...field('validity')}>{validity}</span> : null}
              </div>
            ) : null}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
