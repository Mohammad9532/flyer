import FlyerCanvas from './FlyerCanvas.jsx';
import { SAMPLE_BRAND } from '../lib/brand.js';
import { SAMPLE_SHEET, SHEET_GUTTER, SHEET_MARGIN, getSheetLayout, sheetCellFlyer } from '../templates/index.js';
import './SheetCanvas.css';

/** Centre of gutter `index` (1-based) along an axis whose cells are `cell` px long. */
const guideAt = (index, cell) => SHEET_MARGIN + index * (cell + SHEET_GUTTER) - SHEET_GUTTER / 2;

/**
 * Three or four shelf talkers that fill one A4 sheet, ready to cut. Pure:
 * props in, markup out. data.perPage picks the layout (4: A4 portrait, 2 × 2;
 * 3: A4 landscape, three columns). Every talker is a full FlyerCanvas in
 * `embedded` mode, laid out at the slot's real size.
 */
export default function SheetCanvas({
  data = SAMPLE_SHEET,
  brand = SAMPLE_BRAND,
  interactive = false,
  activeIndex = -1,
  activeImageIndex = -1,
  onSelectProduct,
  onSelectImage,
  onImageChange,
  onRequestImage,
  onFieldClick,
}) {
  const layout = getSheetLayout(data.perPage);
  const cells = Array.from({ length: layout.perPage }, (_, index) => index);
  const verticals = Array.from({ length: layout.columns - 1 }, (_, index) => guideAt(index + 1, layout.cellWidth));
  const horizontals = Array.from({ length: layout.rows - 1 }, (_, index) => guideAt(index + 1, layout.cellHeight));

  return (
    <div
      className="sheet-canvas"
      data-per-page={layout.perPage}
      style={{
        width: layout.width,
        height: layout.height,
        padding: SHEET_MARGIN,
        gap: SHEET_GUTTER,
        gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
      }}
    >
      {cells.map((index) => {
        const active = interactive && index === activeIndex;
        const cellHandlers = interactive ? {
          onPointerDownCapture: () => onSelectProduct?.(index),
          onFocusCapture: () => onSelectProduct?.(index),
        } : null;
        const canvasHandlers = interactive ? {
          activeImageIndex: active ? activeImageIndex : -1,
          onSelectImage: (imageIndex) => onSelectImage?.(index, imageIndex),
          onImageChange: (imageIndex, patch, meta) => onImageChange?.(index, imageIndex, patch, meta),
          onRequestImage: () => onRequestImage?.(index),
          onFieldClick: onFieldClick ? (field) => onFieldClick(field, index) : undefined,
        } : null;
        return (
          <div key={index} className="sc-cell" {...cellHandlers}>
            <FlyerCanvas embedded data={sheetCellFlyer(data, index)} brand={brand} interactive={interactive} {...canvasHandlers} />
            {active ? <span className="sc-selection" data-export-ignore="" /> : null}
          </div>
        );
      })}
      {data.showCutGuides ? (
        <>
          {verticals.map((left) => <span key={`v${left}`} className="sc-guide sc-guide--vertical" style={{ left }} aria-hidden="true" />)}
          {horizontals.map((top) => <span key={`h${top}`} className="sc-guide sc-guide--horizontal" style={{ top }} aria-hidden="true" />)}
        </>
      ) : null}
    </div>
  );
}
