import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Download, FileDown, FolderOpen, Printer } from 'lucide-react';
import { DEFAULT_EXPORT, EXPORT_FORMATS, EXPORT_SCALES } from '../../lib/exportImage.js';
import { PROJECT_EXTENSION } from '../../lib/project.js';
import { Button } from './Button.jsx';
import { Segmented } from './Field.jsx';
import { FileButton } from './FileButton.jsx';

/**
 * "Export" dropdown: image format and resolution, print / PDF, project file.
 *
 * <ExportMenu
 *   size={{ width: paper.width, height: paper.height }}
 *   busy={exporting}
 *   onExport={({ format, scale }) => …exportNode(targetRef.current, { format, scale, filename })}
 *   onPrint={() => printFlyer()}
 *   onSaveProject={() => exportProjectJson({ mode: 'single', data: flyer, brand })}
 *   onOpenProject={(file) => importProjectJson(file, { mode: 'single' }).then(…)}
 * />
 *
 * size: { width, height }   unscaled canvas px; used to show the output pixel size
 * onExport({ format: 'png'|'jpeg', scale: 1|2|3 })   may return a promise
 * onPrint?, onSaveProject?, onOpenProject?(file)      each entry is hidden when its handler is omitted
 * busy?: boolean            disables the trigger and shows a spinner
 * label?: string            trigger text (default "Export")
 * children?                 extra entries rendered at the end of the menu (e.g. a "Download all" button)
 */
export function ExportMenu({ size, onExport, onPrint, onSaveProject, onOpenProject, busy = false, disabled = false, label = 'Export', children }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState(DEFAULT_EXPORT.format);
  const [scale, setScale] = useState(DEFAULT_EXPORT.scale);
  const rootRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector('.export-menu__trigger')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const run = (action) => () => {
    setOpen(false);
    action?.();
  };

  const pixels = size ? `${Math.round(size.width * scale)} × ${Math.round(size.height * scale)} px` : '';

  return (
    <div className="export-menu" ref={rootRef}>
      <Button
        variant="primary"
        className="export-menu__trigger"
        icon={<Download size={16} />}
        loading={busy}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <ChevronDown size={14} className="export-menu__chevron" aria-hidden="true" />
      </Button>
      {open ? (
        <div className="export-menu__panel" id={menuId} role="dialog" aria-label="Export options">
          <Segmented
            label="Format"
            value={format}
            onChange={setFormat}
            options={EXPORT_FORMATS.map((item) => ({ value: item.id, label: item.label, hint: item.hint }))}
          />
          <Segmented
            label="Resolution"
            value={scale}
            onChange={setScale}
            options={EXPORT_SCALES.map((value) => ({ value, label: `${value}×` }))}
          />
          {pixels ? <p className="export-menu__note">{pixels}{scale === 3 ? ' · print quality' : ''}</p> : null}
          <Button variant="primary" block icon={<Download size={16} />} onClick={run(() => onExport?.({ format, scale }))}>
            Download image
          </Button>
          {onPrint ? (
            <Button block icon={<Printer size={16} />} onClick={run(onPrint)}>Print / Save as PDF</Button>
          ) : null}
          {onSaveProject || onOpenProject ? <hr className="export-menu__divider" /> : null}
          {onSaveProject ? (
            <Button variant="ghost" block icon={<FileDown size={16} />} onClick={run(onSaveProject)}>Save project file</Button>
          ) : null}
          {onOpenProject ? (
            <FileButton
              variant="ghost"
              block
              icon={<FolderOpen size={16} />}
              accept={`${PROJECT_EXTENSION},.json,application/json`}
              onFiles={(files) => {
                setOpen(false);
                onOpenProject(files[0]);
              }}
            >
              Open project file
            </FileButton>
          ) : null}
          {children ? (
            <>
              <hr className="export-menu__divider" />
              {children}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
