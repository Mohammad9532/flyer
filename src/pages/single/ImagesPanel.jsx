import { ArrowDown, ArrowUp, Crop, ImagePlus, Sparkles, Trash2 } from 'lucide-react';
import { FileButton, IconButton, RangeField } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { IMAGE_ACCEPT, IMAGE_SCALE_MAX, IMAGE_SCALE_MIN } from '../../lib/image.js';

/**
 * Sidebar panel listing the flyer's photos, in stacking order (last = on top).
 *
 * images        placed images of the document
 * noPhoto       the chosen template is text-only: show a note instead of the photo tools
 * templateName  name of that template, for the note
 * activeId      id of the selected image, or null
 * uploading     files are being read
 * removingId    id of the image whose background is being removed, or null
 * onAddFiles    (File[]) => void
 * onSelect      (id) => void
 * onAdjust      (id) => void      open the position / zoom dialog
 * onRemoveBg    (image) => void
 * onMove        (id, delta) => void   delta −1 = towards the back, +1 = towards the front
 * onRemove      (id) => void
 * onScale       (id, scale) => void
 */
export default function ImagesPanel({ images, noPhoto = false, templateName, activeId, uploading, removingId, onAddFiles, onSelect, onAdjust, onRemoveBg, onMove, onRemove, onScale }) {
  const active = images.find((image) => image.id === activeId) || null;
  const removing = removingId !== null;

  if (noPhoto) {
    return (
      <section className="panel">
        <h2 className="panel__title">Photos</h2>
        <p className="form-note">
          <strong>{templateName || 'This template'}</strong> is a text-only price poster, so it has no photo.
          {images.length
            ? ` Your ${images.length === 1 ? 'photo is' : `${images.length} photos are`} kept and ${images.length === 1 ? 'comes' : 'come'} back when you pick a template with a photo.`
            : ' Pick another template to add one.'}
        </p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        Photos
        {images.length ? <span className="chip">{images.length}</span> : null}
      </h2>

      {images.length ? (
        <ul className="sf-images">
          {images.map((image, index) => (
            <li key={image.id} className={cx('sf-image', image.id === activeId && 'is-active')}>
              <button
                type="button"
                className="sf-image__select"
                aria-pressed={image.id === activeId}
                aria-label={`Select photo ${index + 1}`}
                onClick={() => onSelect(image.id)}
              >
                <span className="sf-image__thumb"><img src={image.src} alt="" draggable={false} /></span>
                <span className="sf-image__name">Photo {index + 1}</span>
              </button>
              <span className="sf-image__actions">
                <IconButton label={`Adjust position of photo ${index + 1}`} size="sm" onClick={() => onAdjust(image.id)}>
                  <Crop size={16} />
                </IconButton>
                <IconButton
                  label={`Remove background of photo ${index + 1}`}
                  size="sm"
                  loading={removingId === image.id}
                  disabled={removing}
                  onClick={() => onRemoveBg(image)}
                >
                  <Sparkles size={16} />
                </IconButton>
                <IconButton label={`Send photo ${index + 1} backward`} size="sm" disabled={index === 0} onClick={() => onMove(image.id, -1)}>
                  <ArrowUp size={16} />
                </IconButton>
                <IconButton label={`Bring photo ${index + 1} forward`} size="sm" disabled={index === images.length - 1} onClick={() => onMove(image.id, 1)}>
                  <ArrowDown size={16} />
                </IconButton>
                <IconButton label={`Delete photo ${index + 1}`} size="sm" variant="danger" onClick={() => onRemove(image.id)}>
                  <Trash2 size={16} />
                </IconButton>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <strong>No photos yet</strong>
          <span>Add a product photo, or drop image files onto the preview.</span>
        </div>
      )}

      {active ? (
        <RangeField
          label={`Zoom of photo ${images.indexOf(active) + 1}`}
          value={active.scale}
          min={IMAGE_SCALE_MIN}
          max={IMAGE_SCALE_MAX}
          step={0.01}
          format={(value) => `${Math.round(value * 100)}%`}
          onChange={(value) => onScale(active.id, value)}
        />
      ) : null}

      <div className="panel__actions">
        <FileButton accept={IMAGE_ACCEPT} multiple loading={uploading} icon={<ImagePlus size={16} />} onFiles={onAddFiles}>
          {images.length ? 'Add more photos' : 'Add photos'}
        </FileButton>
      </div>
      {images.length > 1 ? <p className="form-note">Photos lower in the list sit on top. Drag a selected photo on the preview to move it.</p> : null}
    </section>
  );
}
