import { Segmented, SelectField } from '../../components/ui/index.js';
import { FONTS } from '../../lib/fonts.js';
import { PAPER_SIZES } from '../../lib/paper.js';
import { SHEET_LAYOUTS } from '../../templates/index.js';

const PAPER_OPTIONS = PAPER_SIZES.map((size) => ({ value: size.id, label: `${size.label} (${size.hint})` }));
const FONT_OPTIONS = FONTS.map((font) => ({ value: font.id, label: font.label }));
const ORIENTATION_OPTIONS = [
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
];
const SHEET_OPTIONS = SHEET_LAYOUTS.map((layout) => ({
  value: layout.perPage,
  label: layout.label,
  hint: `${layout.perPage} upright talkers fill one A4 ${layout.orientation} page (each ${layout.cellHint})`,
}));

/**
 * Sidebar panel for the page format: paper size, orientation, font and, for a
 * shelf talker, how many go on one page.
 *
 * flyer        the single-flyer document
 * paper        getPaperSize(flyer.paperSize, flyer.orientation)
 * onChoose     (field: 'paperSize' | 'orientation' | 'font', value) => void
 * onPerPage    (perPage: 3 | 4) => void   open the talker sheet filled with this flyer
 */
export default function LayoutPanel({ flyer, paper, onChoose, onPerPage }) {
  const isSquare = paper.width === paper.height;
  const isShelf = flyer.paperSize === 'shelf';
  const isLandscape = flyer.orientation === 'landscape';
  const perPageOptions = [
    { value: 1, label: '1', hint: `One shelf talker on its own ${paper.widthIn} × ${paper.heightIn} in page` },
    ...SHEET_OPTIONS,
  ];

  return (
    <section className="panel">
      <h2 className="panel__title">Format</h2>
      <SelectField label="Paper size" value={flyer.paperSize} onChange={(value) => onChoose('paperSize', value)} options={PAPER_OPTIONS} />
      {isShelf && onPerPage ? (
        <>
          <Segmented
            label="Per page"
            value={1}
            onChange={(value) => {
              if (value !== 1) onPerPage(value);
            }}
            options={perPageOptions}
          />
          <p className="form-note">
            <strong>3</strong> or <strong>4</strong> fills one A4 page with this talker and opens it as a sheet,
            where every talker can be edited and all are printed together.
            {isLandscape ? ' Talkers on a sheet are always upright (portrait): this landscape talker is rearranged to fit.' : ''}
          </p>
        </>
      ) : null}
      {isSquare ? null : (
        <Segmented label="Orientation" value={flyer.orientation} onChange={(value) => onChoose('orientation', value)} options={ORIENTATION_OPTIONS} />
      )}
      <SelectField label="Font" value={flyer.font} onChange={(value) => onChoose('font', value)} options={FONT_OPTIONS} />
      <p className="form-note">{paper.width} × {paper.height} px on screen. Prints at {paper.widthIn} × {paper.heightIn} in.</p>
    </section>
  );
}
