import { Settings2, Wand2 } from 'lucide-react';
import { Button, Field, TextField } from '../ui/index.js';
import { hasBrandMark } from '../../lib/brand.js';
import { autoBadge, formatPrice, priceOptions } from '../../lib/price.js';
import { formatValidity } from '../../lib/validity.js';
import { fieldProps } from './fields.js';

/**
 * Badge input with an "Auto" button that fills in the saving worked out from
 * the price and the was-price.
 */
export function BadgeField({ value, onChange, price, originalPrice }) {
  const suggestion = autoBadge(originalPrice, price);
  return (
    <Field label="Badge" hint="Discount or promo flag. Leave empty to hide.">
      <span className="input-with-button">
        <input
          className="input"
          type="text"
          dir="auto"
          value={value}
          maxLength={32}
          placeholder="e.g. SAVE 20%"
          onChange={(event) => onChange(event.target.value)}
          {...fieldProps('badge')}
        />
        <Button
          icon={<Wand2 size={16} />}
          disabled={!suggestion || suggestion === value}
          title={suggestion ? `Set to “${suggestion}”` : 'Enter a price and a higher was-price first'}
          onClick={() => onChange(suggestion)}
        >
          Auto
        </Button>
      </span>
    </Field>
  );
}

/**
 * Offer validity: a date range, or free text when no date is set.
 *
 * validity   { text, from, to }
 * brand      brand settings (its default validity line is the fallback)
 * onChange   (key: 'text' | 'from' | 'to', value) => void
 * subject    what the line is printed on: "flyer" or "sheet"
 */
export function ValidityPanel({ validity, brand, onChange, subject = 'flyer' }) {
  const line = formatValidity(validity, { fallback: brand.validityText });
  const hasDates = Boolean(validity.from || validity.to);
  const fromBrand = Boolean(line) && !hasDates && !validity.text.trim();
  const outOfOrder = Boolean(validity.from && validity.to && validity.from > validity.to);

  return (
    <section className="panel">
      <h2 className="panel__title">Offer validity</h2>
      <div className="form-row">
        <TextField
          label="Valid from"
          type="date"
          value={validity.from}
          max={validity.to || undefined}
          onChange={(value) => onChange('from', value)}
        />
        <TextField
          label="Valid until"
          type="date"
          value={validity.to}
          min={validity.from || undefined}
          onChange={(value) => onChange('to', value)}
          error={outOfOrder ? 'Ends before it starts' : undefined}
        />
      </div>
      <TextField
        label="Or your own text"
        value={validity.text}
        onChange={(value) => onChange('text', value)}
        placeholder="e.g. This weekend only"
        maxLength={60}
        hint={hasDates ? 'Not printed while a date is set.' : undefined}
        {...fieldProps('validity')}
      />
      <p className="form-note" aria-live="polite">
        {line ? (
          <>On the {subject}: <strong>{line}</strong>{fromBrand ? ' (default from brand settings)' : ''}</>
        ) : `Nothing is printed on the ${subject} until you set a date or text.`}
      </p>
    </section>
  );
}

/** What the shared brand settings contribute, with the button that opens the brand dialog. */
export function BrandPanel({ brand, onEdit }) {
  return (
    <section className="panel">
      <h2 className="panel__title">Brand</h2>
      <dl className="brand-summary">
        <div className="brand-summary__row">
          <dt>Store</dt>
          <dd dir="auto">
            {brand.logo ? <img className="brand-summary__logo" src={brand.logo} alt="" /> : null}
            {brand.storeName.trim() || (brand.logo ? 'Logo' : 'Not set')}
          </dd>
        </div>
        <div className="brand-summary__row">
          <dt>Prices</dt>
          <dd>{formatPrice('9.99', priceOptions(brand))}</dd>
        </div>
        <div className="brand-summary__row">
          <dt>Accent</dt>
          <dd><span className="brand-summary__swatch" style={{ background: brand.accent }} aria-hidden="true" />{brand.accent}</dd>
        </div>
      </dl>
      {hasBrandMark(brand) ? null : <p className="form-note">Add your store name or logo once; every flyer, grid and sheet uses it.</p>}
      <div className="panel__actions">
        <Button icon={<Settings2 size={16} />} onClick={onEdit}>Edit brand</Button>
      </div>
    </section>
  );
}
