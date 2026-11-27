import { BrandMark, EmptyImagePlaceholder } from './ui/index.js';
import { SAMPLE_BRAND, hasBrandMark } from '../lib/brand.js';
import { cx } from '../lib/cx.js';
import { fontFamily } from '../lib/fonts.js';
import { imageStyle } from '../lib/image.js';
import { A4_SHEET } from '../lib/paper.js';
import { autoBadge, formatPrice, isDiscounted, priceOptions, splitPrice } from '../lib/price.js';
import { formatValidity } from '../lib/validity.js';
import { SAMPLE_GRID, getGridLayout, gridThemeVars, isProductEmpty, resolveGridLayoutId, resolveGridThemeId } from '../templates/index.js';
import './GridFlyerCanvas.css';

const ORNAMENT_PATHS = {
  leaf: <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Zm-9 1c0-3 1.9-5.4 5.1-6 2.4-.5 4.9-2 5.9-3-2 3.5-5 4.5-7 5.5-1.5.8-2 2-2 3.5Z" />,
  bolt: <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z" />,
  crescent: (
    <>
      <path d="M20.5 14.5A9 9 0 1 1 9.5 3.5a7.2 7.2 0 0 0 11 11Z" />
      <path d="m17 3 .9 2.1 2.3.2-1.75 1.5.55 2.2L17 7.8l-2 1.2.55-2.2L13.8 5.3l2.3-.2Z" />
    </>
  ),
  diamond: <path d="M12 2 22 12 12 22 2 12Zm0 4.2L6.2 12 12 17.8 17.8 12Z" fillRule="evenodd" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  star: <path d="M12 0l2.8 5.2L20.5 3.5l-1.7 5.7L24 12l-5.2 2.8 1.7 5.7-5.7-1.7L12 24l-2.8-5.2-5.7 1.7 1.7-5.7L0 12l5.2-2.8L3.5 3.5l5.7 1.7Z" />,
  lantern: (
    <>
      <path d="M11.4 0h1.2v4h-1.2Z" />
      <path d="M9 4h6l1 2H8Z" />
      <path d="M8 6.5h8c2.2 2.8 2.2 7.2 0 10H8c-2.2-2.8-2.2-7.2 0-10Zm3.2 1.7c-.9 2.2-.9 4.4 0 6.6h1.6c.9-2.2.9-4.4 0-6.6Z" fillRule="evenodd" />
      <path d="M9 17h6l-1 2h-4Z" />
      <path d="M11.4 19.5h1.2V24h-1.2Z" />
    </>
  ),
};

const THEME_ORNAMENT = {
  fresh: 'leaf',
  organic: 'leaf',
  flash: 'bolt',
  luxury: 'diamond',
  summer: 'sun',
  festive: 'star',
  ramadan: 'crescent',
  'ramadan-gold': 'star',
  'ramadan-lantern': 'lantern',
  'ramadan-mubarak': 'crescent',
};

function Ornament({ kind, side }) {
  return (
    <svg className={cx('gc-ornament', `gc-ornament--${side}`)} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {ORNAMENT_PATHS[kind]}
    </svg>
  );
}

// Rough width of a numeric price in ems of the price font: figures are about
// 0.6em wide, separators 0.28em; the currency is set at half size and the
// decimals at 0.62 (see .gc-currency and .gc-fraction). Text-only cards use it
// to fit a long price such as "AED 1,249.50" to a narrow card.
const figureEms = (text) => Array.from(text).reduce((sum, char) => sum + (/\d/.test(char) ? 0.6 : 0.28), 0);
const priceEms = (price) => (price.currency ? price.currency.length * 0.32 + 0.1 : 0)
  + figureEms(price.whole)
  + (price.fraction ? figureEms(`.${price.fraction}`) * 0.62 : 0);

function Price({ value, options, clickProps }) {
  const price = splitPrice(value, options);
  if (!price.text) return null;
  if (!price.numeric) {
    return <span className="gc-price gc-price--text" dir="auto" {...clickProps}>{price.text}</span>;
  }
  const currency = price.currency ? <span className="gc-currency">{price.currency}</span> : null;
  return (
    <span className="gc-price" dir="ltr" style={{ '--price-ems': priceEms(price).toFixed(2) }} {...clickProps}>
      {price.position === 'before' ? currency : null}
      <span className="gc-amount">
        {price.whole}
        {price.fraction ? <span className="gc-fraction">.{price.fraction}</span> : null}
      </span>
      {price.position === 'after' ? currency : null}
    </span>
  );
}

/**
 * The was-price, crossed out. The stroke is an element with a border, not
 * text-decoration, so it is the same in the editor, the exported image and
 * print (borders print even when "background graphics" is off).
 */
function WasPrice({ text, clickProps }) {
  return (
    <span className="gc-was" dir="ltr" {...clickProps}>
      <span className="gc-was__text">
        {text}
        <span className="gc-was__strike" aria-hidden="true" />
      </span>
    </span>
  );
}

const activate = (handler) => (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  event.stopPropagation();
  handler();
};

/**
 * The A4 product grid. Pure: props in, markup out. See CONTRACT 6.2.
 * With no props it draws the sample grid, which is how thumbnails use it.
 */
export default function GridFlyerCanvas({
  data = SAMPLE_GRID,
  brand = SAMPLE_BRAND,
  interactive = false,
  activeIndex = -1,
  onSelectProduct,
  onRequestImage,
  onFieldClick,
}) {
  const theme = resolveGridThemeId(data.theme);
  const showPhotos = data.showPhotos !== false;
  const layout = getGridLayout(resolveGridLayoutId(data.layout, showPhotos));
  const list = Boolean(layout.list);
  const products = (data.products || []).slice(0, layout.columns * layout.rows);
  const options = priceOptions(brand);
  const headline = (data.headline || '').trim();
  const footerNote = (data.footerNote || '').trim();
  const validity = formatValidity(data.validity, { fallback: brand.validityText });
  const tagline = (brand.tagline || '').trim();
  const showBrand = hasBrandMark(brand);
  const ornament = THEME_ORNAMENT[theme];

  // Click-to-edit: sheet-level text is keyboard reachable, per-product text is
  // reached through its cell (one tab stop per product).
  const editable = interactive && typeof onFieldClick === 'function';
  const sheetField = (field) => (editable ? {
    'data-field': field,
    role: 'button',
    tabIndex: 0,
    onClick: () => onFieldClick(field, -1),
    onKeyDown: activate(() => onFieldClick(field, -1)),
  } : null);
  const productField = (field, index) => (editable ? {
    'data-field': field,
    onClick: (event) => {
      event.stopPropagation();
      onFieldClick(field, index);
    },
  } : null);

  return (
    <div
      className="grid-canvas"
      data-theme={theme}
      data-layout={layout.id}
      data-photos={showPhotos ? undefined : 'off'}
      data-interactive={interactive ? '' : undefined}
      dir={brand.direction === 'rtl' ? 'rtl' : 'ltr'}
      style={{
        width: A4_SHEET.width,
        height: A4_SHEET.height,
        fontFamily: fontFamily(data.font),
        ...gridThemeVars(theme),
        '--brand-accent': brand.accent,
      }}
    >
      {showBrand || headline ? (
        <header className="gc-header">
          {ornament ? <Ornament kind={ornament} side="start" /> : null}
          {ornament ? <Ornament kind={ornament} side="end" /> : null}
          {showBrand ? (
            <span className="gc-brand-wrap" {...sheetField('brand')}>
              <BrandMark brand={brand} className="gc-brand" />
            </span>
          ) : null}
          {headline ? <h1 className="gc-headline" dir="auto" {...sheetField('headline')}>{headline}</h1> : null}
        </header>
      ) : null}

      <div
        className="gc-grid"
        style={{
          gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
        }}
      >
        {products.map((product, index) => {
          const empty = isProductEmpty(product);
          const image = product.images?.[0];
          const name = (product.productName || '').trim();
          const description = (product.description || '').trim();
          const badge = (product.badge || '').trim();
          const unit = (product.unit || '').trim();
          const was = isDiscounted(product.originalPrice, product.price) ? formatPrice(product.originalPrice, options) : '';
          const hasPrice = Boolean(String(product.price ?? '').trim());
          const select = () => onSelectProduct?.(index);
          const cellProps = interactive ? {
            role: 'button',
            tabIndex: 0,
            'aria-label': name ? `Product ${index + 1}: ${name}` : `Product ${index + 1}`,
            'aria-pressed': index === activeIndex,
            onClick: select,
            onKeyDown: activate(select),
          } : null;

          // Text-only sheets work out the saving themselves when no badge was typed.
          const chip = showPhotos ? badge : badge || autoBadge(product.originalPrice, product.price);
          const badgeNode = chip ? <span className="gc-badge" dir="auto" {...productField('badge', index)}>{chip}</span> : null;
          const nameNode = name ? <h2 className="gc-name" dir="auto" {...productField('productName', index)}>{name}</h2> : null;
          const wasNode = was ? <WasPrice text={was} clickProps={productField('originalPrice', index)} /> : null;
          const priceNode = <Price value={product.price} options={options} clickProps={productField('price', index)} />;
          const unitNode = unit ? <span className="gc-unit" dir="auto" {...productField('unit', index)}>{unit}</span> : null;
          const chrome = (
            <>
              {empty && interactive ? (
                <span className="gc-placeholder" data-export-ignore="">Product {index + 1}</span>
              ) : null}
              {interactive && index === activeIndex ? <span className="gc-selection" data-export-ignore="" /> : null}
            </>
          );
          const cellClass = cx('gc-cell', empty && 'gc-cell--empty', chip && showPhotos && 'gc-cell--badged');

          if (list) {
            return (
              <article key={product.id || index} className={cx(cellClass, 'gc-row')} {...cellProps}>
                {empty ? null : (
                  <div className="gc-row__body">
                    <div className="gc-row__main">
                      {nameNode}
                      {unitNode || badgeNode ? <div className="gc-row__meta">{unitNode}{badgeNode}</div> : null}
                    </div>
                    {hasPrice ? <div className="gc-row__prices">{wasNode}{priceNode}</div> : null}
                  </div>
                )}
                {chrome}
              </article>
            );
          }

          return (
            <article key={product.id || index} className={cellClass} {...cellProps}>
              {showPhotos ? badgeNode : null}
              {showPhotos ? (
                <div className="gc-image flyer-image-slot" data-image-slot="">
                  {image ? <img src={image.src} style={imageStyle(image)} alt="" draggable={false} /> : null}
                  {!image && interactive ? <EmptyImagePlaceholder compact onClick={() => onRequestImage?.(index)} /> : null}
                </div>
              ) : null}
              {empty ? null : (
                <div className="gc-info">
                  {showPhotos ? null : badgeNode}
                  {nameNode}
                  {description ? <p className="gc-desc" dir="auto" {...productField('description', index)}>{description}</p> : null}
                  {hasPrice ? (
                    <div className="gc-pricing">
                      {wasNode}
                      {priceNode}
                      {unitNode}
                    </div>
                  ) : null}
                </div>
              )}
              {chrome}
            </article>
          );
        })}
      </div>

      {footerNote || validity || tagline ? (
        <footer className="gc-footer">
          {footerNote ? <span className="gc-footer__note" dir="auto" {...sheetField('footerNote')}>{footerNote}</span> : null}
          {validity ? <span className="gc-footer__validity" dir="auto" {...sheetField('validity')}>{validity}</span> : null}
          {tagline ? <span className="gc-footer__tagline" dir="auto" {...sheetField('brand')}>{tagline}</span> : null}
        </footer>
      ) : null}
    </div>
  );
}
