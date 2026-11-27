import { useLayoutEffect, useState } from 'react';

/**
 * Scale at which content of the given size fits inside a container.
 * Recomputed by a ResizeObserver, so it follows window resizes, sidebar
 * changes and layout breakpoints, not just window "resize" events.
 *
 * @param {{current: HTMLElement|null}} containerRef  the element to fit into
 * @param {number} contentWidth   unscaled content width in px
 * @param {number} contentHeight  unscaled content height in px
 * @param {{padding?:number, max?:number, min?:number}} [options]
 *   padding: free space kept on every side (default 24); max: upper bound (default 1, never upscale)
 * @returns {number} scale, always a finite positive number
 */
export function useFitScale(containerRef, contentWidth, contentHeight, { padding = 24, max = 1, min = 0.05 } = {}) {
  const [scale, setScale] = useState(min);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || !contentWidth || !contentHeight) return undefined;

    const measure = () => {
      const width = container.clientWidth - padding * 2;
      const height = container.clientHeight - padding * 2;
      if (width <= 0 || height <= 0) return;
      const next = Math.min(max, Math.max(min, Math.min(width / contentWidth, height / contentHeight)));
      setScale((previous) => (Math.abs(previous - next) < 0.001 ? previous : next));
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, contentWidth, contentHeight, padding, max, min]);

  return scale;
}
