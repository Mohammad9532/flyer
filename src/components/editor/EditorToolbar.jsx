import { Download, Printer, Redo2, Table2, Undo2 } from 'lucide-react';
import { Button, ExportMenu, IconButton } from '../ui/index.js';
import { shortcutLabel } from '../../hooks/useKeyboardShortcuts.js';
import { NewButton } from './NewButton.jsx';

/**
 * The toolbar every editor shares: title, undo / redo, New, Bulk import and
 * the export menu. On a phone or tablet the middle group is hidden; the same
 * actions are in <EditorActionBar> and <MorePanel>.
 *
 * actions: { undo, redo, canUndo, canRedo, startNew, openBulk, exportImage, print, saveProject, openProject }
 */
export function EditorToolbar({ title, subtitle, ready, exporting, exportSize, actions }) {
  return (
    <header className="editor-toolbar">
      <h1 className="editor-toolbar__title">
        {title}
        <span className="editor-toolbar__subtitle">{subtitle}</span>
      </h1>
      <div className="editor-toolbar__group">
        <IconButton label={`Undo (${shortcutLabel('mod+z')})`} onClick={actions.undo} disabled={!actions.canUndo}><Undo2 size={16} /></IconButton>
        <IconButton label={`Redo (${shortcutLabel('mod+shift+z')})`} onClick={actions.redo} disabled={!actions.canRedo}><Redo2 size={16} /></IconButton>
      </div>
      <span className="editor-toolbar__divider hide-sm" />
      <div className="editor-toolbar__group hide-sm">
        <NewButton onConfirm={actions.startNew} disabled={!ready} />
        <Button variant="ghost" icon={<Table2 size={16} />} onClick={actions.openBulk} disabled={!ready}>Bulk import</Button>
      </div>
      <ExportMenu
        size={exportSize}
        busy={exporting}
        disabled={!ready}
        onExport={actions.exportImage}
        onPrint={actions.print}
        onSaveProject={actions.saveProject}
        onOpenProject={actions.openProject}
      />
    </header>
  );
}

/** Phone and tablet: the three main actions pinned to the bottom of the screen. */
export function EditorActionBar({ ready, exporting, actions }) {
  return (
    <div className="editor-actionbar">
      <Button variant="primary" icon={<Download size={16} />} loading={exporting} disabled={!ready} onClick={() => actions.exportImage()}>Download</Button>
      <Button icon={<Printer size={16} />} disabled={!ready} onClick={actions.print}>Print</Button>
      <Button icon={<Table2 size={16} />} disabled={!ready} onClick={actions.openBulk}>Import</Button>
    </div>
  );
}

/** Phone and tablet: the toolbar actions that do not fit the action bar, as the last sidebar panel. */
export function MorePanel({ actions }) {
  return (
    <div className="show-sm">
      <section className="panel">
        <h2 className="panel__title">More</h2>
        <div className="panel__actions">
          <NewButton variant="secondary" onConfirm={actions.startNew} />
          <Button icon={<Table2 size={16} />} onClick={actions.openBulk}>Bulk import</Button>
        </div>
      </section>
    </div>
  );
}

/** First tab stop of an editor: jumps over the preview and the template strip to the settings. */
export function SkipToSettings({ sidebarRef }) {
  return (
    <button
      type="button"
      className="skip-link"
      onClick={() => sidebarRef.current?.querySelector('input, select, textarea, button')?.focus()}
    >
      Skip to settings
    </button>
  );
}
