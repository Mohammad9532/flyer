import { useEffect, useRef } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';
import { useFitScale } from '../../hooks/useFitScale.js';
import { cx } from '../../lib/cx.js';
import { IconButton } from './Button.jsx';

export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 3;
const ZOOM_STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3];

const clampZoom = (value) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value));

/**
 * The preview area of an editor. It shows the canvas scaled to fit (or at a
 * chosen zoom), scrolls when zoomed in, and wraps the canvas in the element
 * that is exported and printed.
 *
 * const targetRef = useRef(null);
 * const [zoom, setZoom] = useState('fit');
 * const [scale, setScale] = useState(1);
 * const paper = getPaperSize(flyer.paperSize, flyer.orientation);
 *
 * <CanvasStage width={paper.width} height={paper.height} page={paper.page}
 *              zoom={zoom} onZoomChange={setZoom} onScaleChange={setScale} targetRef={targetRef}>
 *   <FlyerCanvas data={flyer} brand={brand} interactive scale={scale} … />
 * </CanvasStage>
 * <ZoomControls zoom={zoom} scale={scale} onChange={setZoom} />
 *
 * width, height   unscaled canvas size in px (getPaperSize(...) or A4_SHEET)
 * page?           `@page size` value for printing (paper.page); derived from width/height when omitted
 * zoom            'fit' or a number (1 = 100%)
 * onZoomChange?   (zoom) => void; enables Ctrl/Cmd + mouse-wheel zoom
 * onScaleChange?  (scale) => void; the scale actually applied (pass it to the canvas for drag maths)
 * targetRef       ref that receives the unscaled wrapper around the canvas:
 *                 exportNode(targetRef.current, …) exports it, and it carries the
 *                 "print-target" class that printFlyer() prints
 * label?          accessible name of the preview region (default "Flyer preview")
 * busy?           shows a loading veil (while the saved flyer loads or an export runs)
 */
export function CanvasStage({ width, height, page, zoom = 'fit', onZoomChange, onScaleChange, targetRef, label = 'Flyer preview', busy = false, className, children }) {
  const viewportRef = useRef(null);
  const fit = useFitScale(viewportRef, width, height, { padding: 24, max: 1 });
  const scale = zoom === 'fit' ? fit : clampZoom(zoom);
  const zoomHandler = useRef(onZoomChange);

  useEffect(() => {
    zoomHandler.current = onZoomChange;
  });

  useEffect(() => {
    onScaleChange?.(scale);
  }, [scale, onScaleChange]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const onWheel = (event) => {
      if (!(event.ctrlKey || event.metaKey) || !zoomHandler.current) return;
      event.preventDefault();
      zoomHandler.current(clampZoom(Number((scale * (event.deltaY < 0 ? 1.1 : 1 / 1.1)).toFixed(3))));
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [scale]);

  return (
    <div ref={viewportRef} className={cx('stage', className)} role="region" aria-label={label} aria-busy={busy || undefined}>
      <div className="stage__sizer" style={{ width: Math.ceil(width * scale), height: Math.ceil(height * scale) }}>
        <div className="stage__scaler" style={{ width, height, transform: `scale(${scale})` }}>
          <div ref={targetRef} className="stage__target print-target" style={{ width, height }} data-print-page={page}>
            {children}
          </div>
        </div>
      </div>
      {busy ? <div className="stage__veil" data-export-ignore=""><span className="spinner" aria-label="Working" role="status" /></div> : null}
    </div>
  );
}

/**
 * Zoom toolbar for CanvasStage: zoom out, current percentage (click for 100%), zoom in, fit.
 *
 * zoom: 'fit' | number      the same value given to CanvasStage
 * scale: number             the applied scale reported by CanvasStage's onScaleChange
 * onChange: (zoom) => void
 */
export function ZoomControls({ zoom, scale, onChange, className }) {
  const stepOut = () => onChange([...ZOOM_STEPS].reverse().find((step) => step < scale - 0.005) ?? ZOOM_MIN);
  const stepIn = () => onChange(ZOOM_STEPS.find((step) => step > scale + 0.005) ?? ZOOM_MAX);
  return (
    <div className={cx('zoom-controls', className)} role="group" aria-label="Zoom" data-export-ignore="">
      <IconButton label="Zoom out" size="sm" onClick={stepOut} disabled={scale <= ZOOM_MIN + 0.005}><Minus size={16} /></IconButton>
      <button type="button" className="zoom-controls__value" title="Zoom to 100%" aria-label={`Zoom ${Math.round(scale * 100)} percent. Set to 100 percent`} onClick={() => onChange(1)}>
        {Math.round(scale * 100)}%
      </button>
      <IconButton label="Zoom in" size="sm" onClick={stepIn} disabled={scale >= ZOOM_MAX - 0.005}><Plus size={16} /></IconButton>
      <IconButton label="Fit to screen" size="sm" active={zoom === 'fit'} onClick={() => onChange('fit')}><Scan size={16} /></IconButton>
    </div>
  );
}
