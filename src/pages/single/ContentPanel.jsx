import { BadgeField, fieldProps } from '../../components/editor/index.js';
import { TextAreaField, TextField } from '../../components/ui/index.js';
import { formatPrice, isDiscounted, parsePrice, priceOptions } from '../../lib/price.js';

function priceHint(flyer, brand) {
  if (!flyer.price.trim()) return undefined;
  if (parsePrice(flyer.price) === null) return 'Not a number, so it is shown exactly as typed.';
  return `Shown as ${formatPrice(flyer.price, priceOptions(brand))}`;
}

function wasPriceHint(flyer) {
  if (!flyer.originalPrice.trim()) return 'Optional. Shown struck through.';
  if (!isDiscounted(flyer.originalPrice, flyer.price)) return 'Hidden: it must be a number higher than the price.';
  return undefined;
}

/**
 * Sidebar panels for the flyer's text: the product and the offer copy.
 *
 * flyer        the single-flyer document
 * brand        brand settings (currency format)
 * onField      (field, value) => void          text fields of the document
 */
export default function ContentPanel({ flyer, brand, onField }) {
  const field = (name) => (value) => onField(name, value);

  return (
    <>
      <section className="panel">
        <h2 className="panel__title">Product</h2>
        <TextField
          label="Product name"
          value={flyer.productName}
          onChange={field('productName')}
          placeholder="e.g. Fresh Avocados"
          maxLength={80}
          {...fieldProps('productName')}
        />
        <TextAreaField
          label="Description"
          value={flyer.description}
          onChange={field('description')}
          placeholder="Optional short line under the name"
          maxLength={160}
          {...fieldProps('description')}
        />
        <div className="form-row">
          <TextField
            label="Price"
            value={flyer.price}
            onChange={field('price')}
            placeholder="2.99"
            inputMode="decimal"
            maxLength={24}
            hint={priceHint(flyer, brand)}
            {...fieldProps('price')}
          />
          <TextField
            label="Was price"
            value={flyer.originalPrice}
            onChange={field('originalPrice')}
            placeholder="4.50"
            inputMode="decimal"
            maxLength={24}
            hint={wasPriceHint(flyer)}
            {...fieldProps('originalPrice')}
          />
        </div>
        <TextField
          label="Unit"
          value={flyer.unit}
          onChange={field('unit')}
          placeholder="e.g. / kg, each, 500 g"
          maxLength={24}
          {...fieldProps('unit')}
        />
        <p className="form-note">
          Currency and price format come from your brand settings (<strong>{formatPrice('9.99', priceOptions(brand))}</strong>).
        </p>
      </section>

      <section className="panel">
        <h2 className="panel__title">Offer text</h2>
        <TextField
          label="Headline"
          value={flyer.headline}
          onChange={field('headline')}
          placeholder="Leave empty to hide"
          maxLength={48}
          {...fieldProps('headline')}
        />
        <BadgeField value={flyer.badge} onChange={field('badge')} price={flyer.price} originalPrice={flyer.originalPrice} />
        <TextField
          label="Footer note"
          value={flyer.footerNote}
          onChange={field('footerNote')}
          placeholder="e.g. While stocks last"
          maxLength={80}
          {...fieldProps('footerNote')}
        />
      </section>
    </>
  );
}
