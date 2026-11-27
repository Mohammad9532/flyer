import { useRef } from 'react';
import GridFlyerCanvas from '../components/GridFlyerCanvas.jsx';
import { BrandPanel, MorePanel, ValidityPanel } from '../components/editor/index.js';
import { Segmented, TemplatePicker } from '../components/ui/index.js';
import { previewBrand } from '../lib/brand.js';
import { A4_SHEET } from '../lib/paper.js';
import { STORAGE_KEYS } from '../lib/storage.js';
import {
  DEFAULT_GRID, GRID_LAYOUTS, GRID_THEMES, SAMPLE_GRID,
  applyGridTheme, getGridLayout, getGridTheme, isGridTheme, loadLegacyGrid, normalizeGrid, sampleGrid, setGridPhotos,
} from '../templates/index.js';
import { EditorShell } from './grid/EditorShell.jsx';
import { ProductPanel, SheetPanel, SlotPicker } from './grid/panels.jsx';
import { useProductEditor } from './grid/useProductEditor.js';

const slotsOf = (grid) => {
  const layout = getGridLayout(grid.layout);
  return layout.columns * layout.rows;
};

const EDITOR = {
  mode: 'grid',
  storageKey: STORAGE_KEYS.grid,
  defaults: DEFAULT_GRID,
  options: { normalize: normalizeGrid, legacy: loadLegacyGrid },
  label: 'Product grid',
  samples: SAMPLE_GRID.products,
  multiImage: false,
  visibleCount: slotsOf,
  isTemplate: isGridTheme,
  applyTemplate: applyGridTheme,
};

const layoutOptions = (list) => GRID_LAYOUTS.filter((layout) => Boolean(layout.list) === list).map((layout) => ({
  value: layout.id,
  label: layout.label,
  hint: `${layout.columns * layout.rows} products`,
}));
const LAYOUT_OPTIONS = layoutOptions(false);
const LIST_OPTIONS = layoutOptions(true);
const PHOTO_OPTIONS = [
  { value: 'show', label: 'Show' },
  { value: 'hide', label: 'Hide', hint: 'Text-only price cards and price lists' },
];

const PREVIEW_SIZE = { width: A4_SHEET.width, height: A4_SHEET.height };

export default function GridFlyer() {
  const targetRef = useRef(null);
  const sidebarRef = useRef(null);
  const fileInputRef = useRef(null);
  const refs = { targetRef, sidebarRef, fileInputRef };
  const editor = useProductEditor(EDITOR, refs);
  const { doc, brand } = editor;
  const layout = getGridLayout(doc.layout);
  const theme = getGridTheme(doc.theme);
  const thumbnailBrand = previewBrand(brand);
  const showPhotos = doc.showPhotos !== false;
  const setPhotos = (value) => editor.set((current) => setGridPhotos(current, value === 'show'));
  const descriptionHint = layout.list
    ? 'Not printed on price-list layouts.'
    : 'Printed on the 2 × 3 and 3 × 3 layouts, where there is room.';

  return (
    <EditorShell
      editor={editor}
      refs={refs}
      title="Product grid"
      subtitle={`${theme.name} · ${layout.list ? 'Price list ' : ''}${layout.label}${showPhotos ? '' : ' · no photos'} on A4`}
      stageLabel="Product grid preview"
      sidebarLabel="Product grid settings"
      canvas={(
        <GridFlyerCanvas
          data={doc}
          brand={brand}
          interactive
          activeIndex={editor.activeIndex}
          onSelectProduct={editor.selectProduct}
          onRequestImage={editor.requestImage}
          onFieldClick={editor.onCanvasFieldClick}
        />
      )}
      picker={(
        <TemplatePicker
          label="Themes"
          templates={GRID_THEMES}
          value={doc.theme}
          onChange={editor.setTemplate}
          previewSize={PREVIEW_SIZE}
          renderPreview={(item) => <GridFlyerCanvas data={{ ...sampleGrid(item.id), showPhotos }} brand={thumbnailBrand} />}
        />
      )}
    >
      <SheetPanel editor={editor} title="Sheet" headlineHint="Shown in the header, next to your brand.">
        <Segmented label="Photos" value={showPhotos ? 'show' : 'hide'} onChange={setPhotos} options={PHOTO_OPTIONS} />
        <Segmented label="Layout" value={layout.id} onChange={editor.updateDoc('layout')} options={LAYOUT_OPTIONS} />
        {showPhotos ? null : (
          <Segmented label="Price list (name, was, now)" value={layout.id} onChange={editor.updateDoc('layout')} options={LIST_OPTIONS} />
        )}
      </SheetPanel>
      <SlotPicker editor={editor} columns={layout.list ? 4 : layout.columns} />
      <ProductPanel editor={editor} descriptionHint={descriptionHint} photosHidden={!showPhotos} />
      <ValidityPanel validity={doc.validity} brand={brand} onChange={editor.updateValidity} subject="sheet" />
      <BrandPanel brand={brand} onEdit={editor.openSettings} />
      <MorePanel actions={editor} />
    </EditorShell>
  );
}
