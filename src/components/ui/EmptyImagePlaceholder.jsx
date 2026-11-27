import { ImagePlus } from 'lucide-react';
import { cx } from '../../lib/cx.js';

/**
 * Shown inside an empty image slot while editing. It fills the slot
 * (.flyer-image-slot), opens the file picker when clicked, and carries
 * data-export-ignore, so it never appears in exports or prints.
 * Render it only when the canvas is `interactive`.
 *
 * <div className="flyer-image-slot">
 *   {images.length ? … : interactive ? <EmptyImagePlaceholder onClick={onRequestImage} /> : null}
 * </div>
 *
 * onClick?: () => void   omitted = a static hint instead of a button
 * label?: string         default "Add product photo"
 * compact?: boolean      icon only, for small grid cells
 */
export function EmptyImagePlaceholder({ onClick, label = 'Add product photo', compact = false, className }) {
  const content = (
    <>
      <ImagePlus size={compact ? 18 : 26} aria-hidden="true" />
      {compact ? <span className="sr-only">{label}</span> : <span>{label}</span>}
    </>
  );
  const classes = cx('flyer-image-empty', compact && 'flyer-image-empty--compact', className);
  if (!onClick) return <div className={classes} data-export-ignore="">{content}</div>;
  return (
    <button
      type="button"
      className={classes}
      data-export-ignore=""
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      {content}
    </button>
  );
}
