import { hasBrandMark } from '../../lib/brand.js';
import { cx } from '../../lib/cx.js';

/**
 * The store identity on a flyer: the logo when one is uploaded, otherwise the
 * store name, and nothing at all when both are empty. Every template uses this
 * in place of printing the store name by hand.
 *
 * <BrandMark brand={brand} className="discount-brand" showTagline />
 *
 * brand: the object from useBrand()
 * showTagline?: also render brand.tagline (contact / slogan line) under the mark
 * className?: added to the wrapper (.flyer-brandmark)
 *
 * Sizing: the logo height is the CSS variable --flyer-logo-height (default 40px)
 * and its width is capped by --flyer-logo-max-width (default 180px); set them on
 * the wrapper class. The store name inherits font and colour from its container.
 */
export function BrandMark({ brand, showTagline = false, className }) {
  if (!hasBrandMark(brand)) return null;
  const name = brand.storeName?.trim();
  const tagline = showTagline ? brand.tagline?.trim() : '';
  return (
    <span className={cx('flyer-brandmark', className)}>
      {brand.logo
        ? <img className="flyer-logo" src={brand.logo} alt={name || 'Store logo'} draggable={false} />
        : <span className="flyer-brand-name" dir="auto">{name}</span>}
      {tagline ? <span className="flyer-brand-tagline" dir="auto">{tagline}</span> : null}
    </span>
  );
}
