import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Crosshair, Expand, Minimize, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button, IconButton, Modal } from './ui/index.js';
import { IMAGE_SCALE_MAX, IMAGE_SCALE_MIN, clampImage, dragToOffset, imageStyle } from '../lib/image.js';
import './ImageAdjuster.css';

const DEFAULT_ASPECT = 4 / 3;
const ZOOM_STEP = 1.1;
const WHEEL_STEP = 1.06;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const round = (value) => Math.round(value * 100) / 100;

function framing(image) {
  const { x, y, scale } = clampImage(image || {});
  return { x: round(x), y: round(y), scale: round(scale) };
}

const sameFraming = (a, b) => a.x === b.x && a.y === b.y && a.scale === b.scale;

/**
 * Reposition and zoom one placed image inside a frame shaped like its real slot.
 * The frame is a `.flyer-image-slot` and the image uses `imageStyle`, exactly as
 * on the canvases, so what is framed here is what the flyer shows at any paper size.
 *
 * Render it with `key={image.id}` so the local state starts from the image.
 *
 * open: boolean
 * image: placed image { id, src, x, y, scale } | null
 * aspect: slot width / height (measureSlotAspect)
 * onChange?(patch): live preview while editing; on cancel the opening values are sent back
 * onApply(image): final clamped image; the dialog then calls onClose
 * onClose()
 * title?: string
 */
export default function ImageAdjuster({ open, image, aspect = DEFAULT_ASPECT, onChange, onApply, onClose, title = 'Adjust photo' }) {
  const [original] = useState(() => framing(image));
  const [draft, setDraft] = useState(original);
  const [naturalAspect, setNaturalAspect] = useState(null);
  const [dragging, setDragging] = useState(false);
  const draftRef = useRef(original);
  const frameRef = useRef(null);
  const dragRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const update = useCallback((patch) => {
    const next = framing({ ...draftRef.current, ...patch });
    if (sameFraming(next, draftRef.current)) return;
    draftRef.current = next;
    setDraft(next);
    const applied = {};
    Object.keys(patch).forEach((key) => {
      applied[key] = next[key];
    });
    onChangeRef.current?.(applied);
  }, []);

  const hasImage = Boolean(image?.src);
  const slotAspect = Number.isFinite(aspect) && aspect > 0 ? Math.min(5, Math.max(0.2, aspect)) : DEFAULT_ASPECT;

  // React registers wheel listeners as passive, so the page-scroll default can
  // only be cancelled from a native listener.
  useEffect(() => {
    const frame = frameRef.current;
    if (!open || !hasImage || !frame) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? WHEEL_STEP : 1 / WHEEL_STEP;
      update({ scale: draftRef.current.scale * factor });
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [open, hasImage, update]);

  if (!hasImage) return null;

  const fillScale = naturalAspect ? Math.max(naturalAspect / slotAspect, slotAspect / naturalAspect) : 1;
  const changed = !sameFraming(draft, original);

  const zoomBy = (factor) => update({ scale: draftRef.current.scale * factor });

  const cancel = () => {
    if (changed) onChangeRef.current?.(original);
    onClose?.();
  };

  const apply = () => {
    onApply?.(clampImage({ ...image, ...draftRef.current }));
    onClose?.();
  };

  const onPointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, start: draftRef.current };
    setDragging(true);
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    update(dragToOffset(drag.start, event.clientX - drag.startX, event.clientY - drag.startY, rect));
  };

  const endDrag = (event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  };

  const onKeyDown = (event) => {
    const tag = event.target.tagName;
    if (event.key === 'Enter') {
      if (tag === 'BUTTON') return;
      event.preventDefault();
      apply();
      return;
    }
    if (tag === 'INPUT') return;
    if (event.key in ARROWS) {
      event.preventDefault();
      const step = event.shiftKey ? 5 : 1;
      const [dx, dy] = ARROWS[event.key];
      update({ x: draftRef.current.x + dx * step, y: draftRef.current.y + dy * step });
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(ZOOM_STEP);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(1 / ZOOM_STEP);
    }
  };

  return (
    <Modal
      open={open}
      onClose={cancel}
      title={title}
      description="Drag the photo to move it. Scroll or use the slider to zoom."
      size="md"
      initialFocusRef={frameRef}
      footer={(
        <>
          <Button variant="ghost" icon={<Undo2 size={16} />} onClick={() => update(original)} disabled={!changed}>Undo changes</Button>
          <Button onClick={cancel}>Cancel</Button>
          <Button variant="primary" icon={<Check size={16} />} onClick={apply}>Apply</Button>
        </>
      )}
    >
      <div className="adjuster" onKeyDown={onKeyDown}>
        <div className="adjuster-stage">
          <div
            ref={frameRef}
            className={dragging ? 'adjuster-frame flyer-image-slot is-dragging' : 'adjuster-frame flyer-image-slot'}
            style={{ aspectRatio: String(slotAspect), '--adjuster-aspect': slotAspect }}
            role="group"
            tabIndex={0}
            aria-label="Photo position. Arrow keys move the photo, Shift moves it further, plus and minus zoom, Enter applies."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <img
              className="adjuster-image"
              src={image.src}
              alt=""
              draggable={false}
              style={imageStyle(draft)}
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalWidth && naturalHeight) setNaturalAspect(naturalWidth / naturalHeight);
              }}
            />
            <div className="adjuster-guides" aria-hidden="true" />
          </div>
        </div>

        <div className="adjuster-zoom">
          <IconButton label="Zoom out" size="sm" onClick={() => zoomBy(1 / ZOOM_STEP)} disabled={draft.scale <= IMAGE_SCALE_MIN}>
            <ZoomOut size={16} />
          </IconButton>
          <input
            className="range adjuster-zoom__slider"
            type="range"
            aria-label="Zoom"
            min={IMAGE_SCALE_MIN}
            max={IMAGE_SCALE_MAX}
            step={0.01}
            value={draft.scale}
            onChange={(event) => update({ scale: Number(event.target.value) })}
          />
          <IconButton label="Zoom in" size="sm" onClick={() => zoomBy(ZOOM_STEP)} disabled={draft.scale >= IMAGE_SCALE_MAX}>
            <ZoomIn size={16} />
          </IconButton>
          <output className="adjuster-zoom__value">{Math.round(draft.scale * 100)}%</output>
        </div>

        <div className="adjuster-actions">
          <Button size="sm" icon={<Minimize size={16} />} onClick={() => update({ x: 0, y: 0, scale: 1 })} title="Show the whole photo, centred">Fit</Button>
          <Button size="sm" icon={<Expand size={16} />} onClick={() => update({ x: 0, y: 0, scale: fillScale })} title="Cover the whole photo area">Fill</Button>
          <Button size="sm" icon={<Crosshair size={16} />} onClick={() => update({ x: 0, y: 0 })} disabled={draft.x === 0 && draft.y === 0} title="Centre without changing the zoom">Centre</Button>
          <span className="adjuster-readout" aria-hidden="true">
            X {Math.round(draft.x)}% · Y {Math.round(draft.y)}%
          </span>
        </div>
      </div>
    </Modal>
  );
}
