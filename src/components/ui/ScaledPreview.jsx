import { useEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx.js';
import { ErrorBoundary } from './ErrorBoundary.jsx';

/**
 * Read-only miniature of a canvas. The child is rendered at its real size
 * (width × height px) and scaled down with a transform inside a box that has
 * the scaled size, so it lays out like an image. It is inert (no focus, no
 * pointer events), hidden from assistive tech, and is only mounted once it
 * scrolls into view.
 *
 * <ScaledPreview width={384} height={576} fitWidth={120}>
 *   <FlyerCanvas data={sampleFlyer(template.id)} brand={brand} />
 * </ScaledPreview>
 *
 * width, height: unscaled size of the child in px
 * fitWidth: displayed width in px (height follows the aspect ratio)
 * lazy?: boolean (default true)
 */
export function ScaledPreview({ width, height, fitWidth, lazy = true, className, children }) {
  const boxRef = useRef(null);
  const [visible, setVisible] = useState(!lazy || typeof IntersectionObserver === 'undefined');
  const scale = fitWidth / width;

  useEffect(() => {
    if (visible) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
    }, { rootMargin: '200px' });
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={boxRef}
      className={cx('scaled-preview', className)}
      style={{ width: fitWidth, height: Math.round(height * scale) }}
      aria-hidden="true"
      inert
    >
      {visible ? (
        <ErrorBoundary compact label="Preview unavailable">
          <div className="scaled-preview__inner" style={{ width, height, transform: `scale(${scale})` }}>
            {children}
          </div>
        </ErrorBoundary>
      ) : null}
    </div>
  );
}
