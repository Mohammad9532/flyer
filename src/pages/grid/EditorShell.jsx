import { useState } from 'react';
import { Sparkles, Table2, X } from 'lucide-react';
import BulkManager from '../../components/BulkManager.jsx';
import ImageAdjuster from '../../components/ImageAdjuster.jsx';
import { EditorActionBar, EditorToolbar, SkipToSettings } from '../../components/editor/index.js';
import { Button, CanvasStage, IconButton, ZoomControls } from '../../components/ui/index.js';
import { IMAGE_ACCEPT } from '../../lib/image.js';
import { A4_SHEET } from '../../lib/paper.js';
import './grid-editor.css';

/** Shown over a sheet that has no products yet, so the first screen is not a page of blank slots. */
function EmptySheetCard({ editor, onDismiss }) {
  return (
    <div className="editor-empty" role="group" aria-label="Empty sheet">
      <IconButton className="gf-empty__close" size="sm" label="Close and start from scratch" onClick={onDismiss}><X size={16} /></IconButton>
      <strong className="editor-empty__title">This sheet is empty</strong>
      <p className="editor-empty__text">
        Start from example products, import your product list, or close this and click any slot to add products one by one.
      </p>
      <div className="editor-empty__actions">
        <Button variant="primary" icon={<Sparkles size={16} />} onClick={editor.loadSamples}>Fill with examples</Button>
        <Button icon={<Table2 size={16} />} onClick={editor.openBulk}>Bulk import</Button>
      </div>
    </div>
  );
}

/**
 * Page frame shared by the product grid and the shelf-talker sheet: toolbar, A4
 * preview with zoom, template dock, settings sidebar, mobile action bar and
 * the dialogs (photo adjuster, bulk import).
 *
 * editor     the object returned by useProductEditor
 * refs       the same { targetRef, sidebarRef, fileInputRef } the page gave to useProductEditor
 * title      page name; subtitle: e.g. "Modern · 3 × 4"
 * sheet      { width, height, page } of the canvas (default: A4 portrait)
 * canvas     the canvas element (rendered inside the stage)
 * picker     the TemplatePicker element (docked under the stage)
 * children   the sidebar panels
 */
export function EditorShell({ editor, refs, title, subtitle, stageLabel, sidebarLabel, sheet = A4_SHEET, canvas, picker, children }) {
  const { ready, exporting } = editor;
  const { targetRef, sidebarRef, fileInputRef } = refs;
  const [emptyDismissed, setEmptyDismissed] = useState(false);
  // hasContent, not filledCount: a 3-per-page sheet whose only talker is the hidden fourth is not empty.
  const showEmptyCard = ready && !editor.hasContent && !emptyDismissed && !editor.bulkOpen;

  return (
    <div className="editor">
      <SkipToSettings sidebarRef={sidebarRef} />
      <EditorToolbar title={title} subtitle={subtitle} ready={ready} exporting={exporting} exportSize={{ width: sheet.width, height: sheet.height }} actions={editor} />

      <div className="editor-body">
        <section className="editor-preview">
          <div className="editor-preview__canvas">
            <CanvasStage
              width={sheet.width}
              height={sheet.height}
              page={sheet.page}
              zoom={editor.zoom}
              onZoomChange={editor.setZoom}
              onScaleChange={editor.setScale}
              targetRef={targetRef}
              label={stageLabel}
              busy={!ready || exporting}
            >
              {canvas}
            </CanvasStage>
            {showEmptyCard ? <EmptySheetCard editor={editor} onDismiss={() => setEmptyDismissed(true)} /> : null}
          </div>
          <div className="editor-preview__zoom">
            <ZoomControls zoom={editor.zoom} scale={editor.scale} onChange={editor.setZoom} />
          </div>
          {picker}
        </section>

        <aside className="editor-sidebar" aria-label={sidebarLabel} ref={sidebarRef}>
          {ready ? children : (
            <div className="loading-state" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading your sheet…</span>
            </div>
          )}
        </aside>
      </div>

      <EditorActionBar ready={ready} exporting={exporting} actions={editor} />

      <input
        ref={fileInputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept={IMAGE_ACCEPT}
        multiple={editor.multiImage}
        onChange={editor.onFilesChosen}
      />

      <ImageAdjuster
        key={editor.adjustingImage?.id || 'none'}
        open={Boolean(editor.adjustingImage)}
        image={editor.adjustingImage}
        aspect={editor.adjusting?.aspect}
        onApply={editor.applyAdjustment}
        onClose={editor.closeAdjuster}
      />

      <BulkManager
        open={editor.bulkOpen}
        onClose={editor.closeBulk}
        mode="fill"
        slots={editor.count}
        noun={editor.noun}
        brand={editor.brand}
        onFill={(products) => {
          editor.fillProducts(products);
          editor.closeBulk();
        }}
      />
    </div>
  );
}
