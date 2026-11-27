import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, CopyPlus, Eraser, ImagePlus, Plus, Sparkles, SlidersHorizontal, Trash2, Wand2 } from 'lucide-react';
import { BadgeField, fieldProps } from '../../components/editor/index.js';
import { Button, FieldGroup, IconButton, RangeField, SelectField, TextAreaField, TextField } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { FONTS } from '../../lib/fonts.js';
import { IMAGE_SCALE_MAX, IMAGE_SCALE_MIN } from '../../lib/image.js';
import { isDiscounted, parsePrice } from '../../lib/price.js';
import { isProductEmpty } from '../../templates/index.js';

const FONT_OPTIONS = FONTS.map((font) => ({ value: font.id, label: font.label }));
const percent = (value) => `${Math.round(value * 100)}%`;

/**
 * Sheet-wide text and type: headline, footer note and font.
 * children: extra controls for the page (layout, cut guides).
 */
export function SheetPanel({ editor, title = 'Sheet', headlineHint, children }) {
  const { doc, updateDoc } = editor;
  return (
    <section className="panel">
      <h2 className="panel__title">{title}</h2>
      {children}
      <TextField label="Headline" value={doc.headline} onChange={updateDoc('headline')} hint={headlineHint} placeholder="Leave empty to hide" maxLength={48} {...fieldProps('headline')} />
      <TextField label="Footer note" value={doc.footerNote} onChange={updateDoc('footerNote')} placeholder="e.g. While stocks last" maxLength={80} {...fieldProps('footerNote')} />
      <SelectField label="Font" value={doc.font} onChange={updateDoc('font')} options={FONT_OPTIONS} />
    </section>
  );
}

/**
 * A miniature of the sheet: one button per slot, in the sheet's own column
 * count, showing each product's photo or number.
 * title / noun: what a slot is called on this sheet ("Products" / "product").
 */
export function SlotPicker({ editor, columns, title = 'Products', noun = 'product' }) {
  const { doc, count, filledCount, activeIndex, selectProduct } = editor;
  const slotName = noun.charAt(0).toUpperCase() + noun.slice(1);
  return (
    <section className="panel">
      <h2 className="panel__title">
        {title}
        <span className="chip">{filledCount} / {count} filled</span>
      </h2>
      <div className="gf-slots" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} role="group" aria-label={`Choose a ${noun} slot`}>
        {doc.products.slice(0, count).map((item, index) => {
          const empty = isProductEmpty(item);
          const name = item.productName.trim();
          return (
            <button
              key={item.id}
              type="button"
              className={cx('gf-slot', index === activeIndex && 'is-active', empty && 'is-empty')}
              aria-pressed={index === activeIndex}
              aria-label={name ? `${slotName} ${index + 1}: ${name}` : `${slotName} ${index + 1}${empty ? ' (empty)' : ''}`}
              title={name || `${slotName} ${index + 1}`}
              onClick={() => selectProduct(index)}
            >
              {item.images[0] ? <img className="gf-slot__thumb" src={item.images[0].src} alt="" draggable={false} /> : null}
              <span className="gf-slot__number">{index + 1}</span>
            </button>
          );
        })}
      </div>
      <div className="panel__actions">
        <Button size="sm" icon={<Plus size={16} />} onClick={editor.addProduct} disabled={filledCount >= count}>Add {noun}</Button>
        {filledCount === 0 && editor.loadSamples ? (
          <Button size="sm" variant="ghost" icon={<Sparkles size={16} />} onClick={editor.loadSamples}>Fill with examples</Button>
        ) : null}
      </div>
      {filledCount > 0 && filledCount < count ? (
        <p className="form-note">Empty slots stay blank in the download and in print.</p>
      ) : null}
    </section>
  );
}

function PhotoRow({ editor, image, index, total }) {
  const { multiImage, activeImage, removingId, isRemoving } = editor;
  const selected = activeImage?.id === image.id;
  return (
    <li className={cx('gf-photo', selected && 'is-active')}>
      <button
        type="button"
        className="gf-photo__thumb"
        aria-pressed={selected}
        aria-label={`Select photo ${index + 1}`}
        title="Select to move it with the arrow keys"
        onClick={() => editor.selectImage(image.id)}
      >
        <img src={image.src} alt="" draggable={false} />
      </button>
      <span className="gf-photo__name">{total > 1 ? `Photo ${index + 1}` : 'Photo'}<span className="gf-photo__zoom">{percent(image.scale)}</span></span>
      <span className="gf-photo__actions">
        <IconButton size="sm" label="Adjust position and zoom" onClick={() => editor.openAdjuster(image)}><SlidersHorizontal size={16} /></IconButton>
        <IconButton size="sm" label="Remove background" loading={removingId === image.id} disabled={isRemoving} onClick={() => editor.removeImageBackground(image)}><Wand2 size={16} /></IconButton>
        {multiImage && total > 1 ? (
          <>
            <IconButton size="sm" label="Send backward" disabled={index === 0} onClick={() => editor.moveImage(image.id, -1)}><ArrowDown size={16} /></IconButton>
            <IconButton size="sm" label="Bring forward" disabled={index === total - 1} onClick={() => editor.moveImage(image.id, 1)}><ArrowUp size={16} /></IconButton>
          </>
        ) : null}
        <IconButton size="sm" label="Remove photo" onClick={() => editor.removeImage(image.id)}><Trash2 size={16} /></IconButton>
      </span>
    </li>
  );
}

/**
 * Editor for the selected product: every content-model field, its photos and
 * the slot actions (move, duplicate, clear, delete).
 * descriptionHint: where the description appears on this kind of sheet.
 * title: what a slot is called ("Product"); copyToAll: offer "Copy to all" with this label.
 * photosHidden: the sheet is not showing photos, so a note replaces the photo controls (photos are kept).
 *   Pass a string to print that text as the note instead of the product-grid wording.
 */
export function ProductPanel({ editor, descriptionHint, title = 'Product', copyToAll, photosHidden = false }) {
  const { product, activeIndex, count, multiImage, updateProduct } = editor;
  const empty = isProductEmpty(product);
  const wasIgnored = product.originalPrice.trim() !== '' && !isDiscounted(product.originalPrice, product.price);
  const sliderImage = editor.activeImage || product.images[0] || null;
  const photoNote = typeof photosHidden === 'string' ? photosHidden : product.images.length
    ? 'Photos are hidden on this sheet. This product keeps its photo: set Photos to Show to see it again.'
    : 'Photos are hidden on this sheet. Set Photos to Show to add one.';

  return (
    <section className="panel">
      <h2 className="panel__title">
        {title} {activeIndex + 1}
        <span className="gf-product-actions">
          <IconButton size="sm" label="Move earlier" disabled={activeIndex === 0} onClick={() => editor.moveProduct(-1)}><ArrowLeft size={16} /></IconButton>
          <IconButton size="sm" label="Move later" disabled={activeIndex === count - 1} onClick={() => editor.moveProduct(1)}><ArrowRight size={16} /></IconButton>
          <IconButton size="sm" label="Duplicate into the next free slot" disabled={empty} onClick={editor.duplicateProduct}><Copy size={16} /></IconButton>
          <IconButton size="sm" label="Clear this slot" disabled={empty} onClick={editor.clearProduct}><Eraser size={16} /></IconButton>
          <IconButton size="sm" label="Delete and close the gap" onClick={editor.deleteProduct}><Trash2 size={16} /></IconButton>
        </span>
      </h2>

      {copyToAll ? (
        <div className="panel__actions">
          <Button size="sm" icon={<CopyPlus size={16} />} disabled={empty} onClick={editor.copyProductToAll} title="Repeat this one in every slot of the sheet">{copyToAll}</Button>
        </div>
      ) : null}

      <TextField label="Product name" value={product.productName} onChange={updateProduct('productName')} placeholder="e.g. Fresh Avocados" maxLength={80} {...fieldProps('productName')} />
      <TextAreaField label="Description" value={product.description} onChange={updateProduct('description')} placeholder="Optional short line under the name" maxLength={160} hint={descriptionHint} {...fieldProps('description')} />
      <div className="form-row">
        <TextField
          label="Price"
          value={product.price}
          onChange={updateProduct('price')}
          inputMode="decimal"
          placeholder="2.99"
          maxLength={24}
          hint={product.price.trim() && parsePrice(product.price) === null ? 'Not a number, so it is shown exactly as typed.' : undefined}
          {...fieldProps('price')}
        />
        <TextField
          label="Was price"
          value={product.originalPrice}
          onChange={updateProduct('originalPrice')}
          inputMode="decimal"
          placeholder="4.50"
          maxLength={24}
          hint={wasIgnored ? 'Hidden: it must be a number higher than the price.' : undefined}
          {...fieldProps('originalPrice')}
        />
      </div>
      <TextField label="Unit" value={product.unit} onChange={updateProduct('unit')} placeholder="e.g. / kg, each, 500 g" maxLength={24} {...fieldProps('unit')} />
      <BadgeField value={product.badge} onChange={updateProduct('badge')} price={product.price} originalPrice={product.originalPrice} />

      {photosHidden ? <p className="form-note">{photoNote}</p> : (
        <>
          <FieldGroup label={multiImage ? 'Photos' : 'Photo'}>
        {product.images.length ? (
          <ul className="gf-photos">
            {product.images.map((image, index) => (
              <PhotoRow key={image.id} editor={editor} image={image} index={index} total={product.images.length} />
            ))}
          </ul>
        ) : (
          <div className="empty-state gf-photos-empty">
            <strong>No photo yet</strong>
            <span>PNG, JPEG or WebP. A transparent background looks best.</span>
          </div>
        )}
      </FieldGroup>
      {sliderImage ? (
        <RangeField
          label={product.images.length > 1 ? `Zoom (photo ${product.images.indexOf(sliderImage) + 1})` : 'Zoom'}
          value={sliderImage.scale}
          min={IMAGE_SCALE_MIN}
          max={IMAGE_SCALE_MAX}
          step={0.01}
          format={percent}
          onChange={editor.zoomImage(sliderImage.id)}
        />
      ) : null}
      <div className="panel__actions">
        <Button size="sm" icon={<ImagePlus size={16} />} onClick={() => editor.requestImage()}>
          {multiImage ? 'Add photos' : product.images.length ? 'Replace photo' : 'Add photo'}
        </Button>
      </div>
        </>
      )}
    </section>
  );
}
