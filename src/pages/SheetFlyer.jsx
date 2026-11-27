import { useRef } from 'react';
import FlyerCanvas from '../components/FlyerCanvas.jsx';
import SheetCanvas from '../components/SheetCanvas.jsx';
import { BrandPanel, MorePanel, ValidityPanel } from '../components/editor/index.js';
import { Segmented, TemplatePicker } from '../components/ui/index.js';
import { previewBrand } from '../lib/brand.js';
import { getPaperSize } from '../lib/paper.js';
import { STORAGE_KEYS } from '../lib/storage.js';
import {
  DEFAULT_SHEET, SAMPLE_SHEET, SHEET_LAYOUTS, SINGLE_TEMPLATES,
  applySheetTemplate, getSheetLayout, getSingleTemplate, isProductEmpty, isSingleTemplate, loadLegacySheet, normalizeSheet, sampleFlyer,
} from '../templates/index.js';
import { EditorShell } from './grid/EditorShell.jsx';
import { ProductPanel, SheetPanel, SlotPicker } from './grid/panels.jsx';
import { useProductEditor } from './grid/useProductEditor.js';

const EDITOR = {
  mode: 'grid2x2',
  storageKey: STORAGE_KEYS.grid2x2,
  defaults: DEFAULT_SHEET,
  options: { normalize: normalizeSheet, legacy: loadLegacySheet },
  label: 'Shelf talker sheet',
  noun: 'talker',
  keepHidden: true,
  samples: SAMPLE_SHEET.products,
  multiImage: true,
  visibleCount: (sheet) => getSheetLayout(sheet.perPage).perPage,
  isTemplate: isSingleTemplate,
  applyTemplate: applySheetTemplate,
  // "New" keeps the layout, template and font, like the single editor keeps its paper size.
  blank: (sheet) => applySheetTemplate(
    { ...DEFAULT_SHEET, perPage: sheet.perPage, font: sheet.font, showCutGuides: sheet.showCutGuides, headline: '', footerNote: '' },
    sheet.template,
  ),
};

const PER_PAGE_OPTIONS = SHEET_LAYOUTS.map((layout) => ({
  value: layout.perPage,
  label: layout.name,
  hint: `A4 ${layout.orientation}, ${layout.columns} × ${layout.rows}, each talker ${layout.cellHint}`,
}));

const CUT_GUIDE_OPTIONS = [
  { value: true, label: 'Show', hint: 'Dashed lines between the talkers, also in the download and in print' },
  { value: false, label: 'Hide' },
];

const THUMBNAIL = getPaperSize('shelf', 'portrait');
const PREVIEW_SIZE = { width: THUMBNAIL.width, height: THUMBNAIL.height };

/** The shelf-talker sheet editor: 3 or 4 talkers that fill one A4 page (/sheet). */
export default function SheetFlyer() {
  const targetRef = useRef(null);
  const sidebarRef = useRef(null);
  const fileInputRef = useRef(null);
  const refs = { targetRef, sidebarRef, fileInputRef };
  const editor = useProductEditor(EDITOR, refs);
  const { doc, brand } = editor;
  const layout = getSheetLayout(doc.perPage);
  const template = getSingleTemplate(doc.template);
  const thumbnailBrand = previewBrand(brand);
  const keptCount = doc.products.slice(layout.perPage).filter((product) => !isProductEmpty(product)).length;

  // Only the layout changes: every product stays in the document, so going from 4 to 3 and back loses nothing.
  const setPerPage = (perPage) => editor.set((sheet) => (sheet.perPage === perPage ? sheet : { ...sheet, perPage }));

  return (
    <EditorShell
      editor={editor}
      refs={refs}
      title="Shelf talker sheet"
      subtitle={`${layout.perPage} on A4 ${layout.orientation} · ${template.name}`}
      stageLabel="Shelf talker sheet preview"
      sidebarLabel="Shelf talker sheet settings"
      sheet={layout}
      canvas={(
        <SheetCanvas
          data={doc}
          brand={brand}
          interactive
          activeIndex={editor.activeIndex}
          activeImageIndex={editor.activeImageIndex}
          onSelectProduct={editor.selectProduct}
          onSelectImage={editor.onCanvasSelectImage}
          onImageChange={editor.onCanvasImageChange}
          onRequestImage={editor.requestImage}
          onFieldClick={editor.onCanvasFieldClick}
        />
      )}
      picker={(
        <TemplatePicker
          templates={SINGLE_TEMPLATES}
          value={doc.template}
          onChange={editor.setTemplate}
          previewSize={PREVIEW_SIZE}
          renderPreview={(item) => <FlyerCanvas data={sampleFlyer(item.id)} brand={thumbnailBrand} />}
        />
      )}
    >
      <SheetPanel editor={editor} title="Whole sheet" headlineHint="The banner text on every talker of the sheet.">
        <Segmented label="Talkers per page" value={layout.perPage} onChange={setPerPage} options={PER_PAGE_OPTIONS} />
        <p className="form-note">
          {layout.perPage} talkers fill one A4 {layout.orientation} page, each {layout.cellHint}. Print at 100% and cut along the guides.
          {keptCount ? ' Talker 4 is hidden, not deleted: it comes back at 4 per page.' : ''}
        </p>
        <Segmented label="Cut guides" value={doc.showCutGuides} onChange={editor.updateDoc('showCutGuides')} options={CUT_GUIDE_OPTIONS} />
      </SheetPanel>
      <SlotPicker editor={editor} columns={layout.columns} title="Talkers" noun="talker" />
      <ProductPanel
        editor={editor}
        title="Talker"
        copyToAll={`Copy this talker to all ${layout.perPage}`}
        photosHidden={template.noPhoto ? `${template.name} is a text-only price poster, so it has no photo. Pick another template to add one.` : false}
      />
      <ValidityPanel validity={doc.validity} brand={brand} onChange={editor.updateValidity} subject="talkers" />
      <BrandPanel brand={brand} onEdit={editor.openSettings} />
      <MorePanel actions={editor} />
    </EditorShell>
  );
}
