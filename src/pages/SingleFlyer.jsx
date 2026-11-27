import { useCallback, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import BulkManager from '../components/BulkManager.jsx';
import FlyerCanvas from '../components/FlyerCanvas.jsx';
import ImageAdjuster from '../components/ImageAdjuster.jsx';
import { BrandPanel, EditorActionBar, EditorToolbar, MorePanel, SkipToSettings, ValidityPanel, focusField } from '../components/editor/index.js';
import { CanvasStage, TemplatePicker, ZoomControls } from '../components/ui/index.js';
import { useBrand } from '../hooks/useBrand.js';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts.js';
import { useProjectState } from '../hooks/useProjectState.js';
import { useRemoveBackground } from '../hooks/useRemoveBackground.js';
import { useTemplateParam } from '../hooks/useTemplateParam.js';
import { useToast } from '../hooks/useToast.js';
import { hasBrandMark, previewBrand } from '../lib/brand.js';
import { DEFAULT_EXPORT, buildFilename, exportNode } from '../lib/exportImage.js';
import { IMAGE_ACCEPT, clampImage, createImage, measureSlotAspect, normalizeImages, readImageFiles } from '../lib/image.js';
import { getPaperSize } from '../lib/paper.js';
import { printFlyer } from '../lib/print.js';
import { exportProjectJson, importProjectJson } from '../lib/project.js';
import { STORAGE_KEYS } from '../lib/storage.js';
import {
  DEFAULT_FLYER,
  PRODUCT_FIELDS,
  SINGLE_TEMPLATES,
  STARTER_FLYER,
  applyTemplate,
  chooseTemplate,
  getSingleTemplate,
  isNoPhotoTemplate,
  isSingleTemplate,
  loadLegacyFlyer,
  normalizeFlyer,
  sampleFlyer,
} from '../templates/index.js';
import ContentPanel from './single/ContentPanel.jsx';
import ImagesPanel from './single/ImagesPanel.jsx';
import LayoutPanel from './single/LayoutPanel.jsx';
import { useSheetHandoff } from './single/useSheetHandoff.jsx';
import './SingleFlyer.css';

const PROJECT_OPTIONS = { initial: STARTER_FLYER, normalize: normalizeFlyer, legacy: loadLegacyFlyer };
const THUMBNAIL_SIZE = getPaperSize(DEFAULT_FLYER.paperSize, 'portrait');
const NUDGE = 1;
const NUDGE_LARGE = 5;

const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');

export default function SingleFlyer() {
  const { brand, setBrand, openSettings } = useBrand();
  const toast = useToast();
  const { state: flyer, set, undo, redo, canUndo, canRedo, reset, ready } = useProjectState(STORAGE_KEYS.single, DEFAULT_FLYER, PROJECT_OPTIONS);
  const { removeBg, removingId } = useRemoveBackground();

  const targetRef = useRef(null);
  const sidebarRef = useRef(null);
  const filePickerRef = useRef(null);
  const [zoom, setZoom] = useState('fit');
  const [scale, setScale] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [activeImageId, setActiveImageId] = useState(null);
  const [adjuster, setAdjuster] = useState(null);

  const paper = getPaperSize(flyer.paperSize, flyer.orientation);
  const template = getSingleTemplate(flyer.template);
  const thumbnailBrand = previewBrand(brand);
  // A text-only template draws no photo: the photos stay in the document, but nothing can be selected, moved or dropped.
  const noPhoto = isNoPhotoTemplate(flyer.template);
  const activeImageIndex = noPhoto ? -1 : flyer.images.findIndex((image) => image.id === activeImageId);
  const adjusting = adjuster ? flyer.images.find((image) => image.id === adjuster.id) || null : null;
  const sheetHandoff = useSheetHandoff(flyer);

  useTemplateParam(ready, isSingleTemplate, (id) => set((d) => chooseTemplate(d, id)));

  /* ---------- document edits ---------- */

  const updateField = (field, value) => set((d) => ({ ...d, [field]: value }), { coalesce: field });
  const updateValidity = (key, value) => set((d) => ({ ...d, validity: { ...d.validity, [key]: value } }), { coalesce: `validity-${key}` });
  const chooseOption = (field, value) => set((d) => (d[field] === value ? d : { ...d, [field]: value }));

  const patchImage = useCallback((id, patch, historyOptions) => {
    set((d) => ({ ...d, images: d.images.map((image) => (image.id === id ? clampImage({ ...image, ...patch }) : image)) }), historyOptions);
  }, [set]);

  const addFiles = async (files) => {
    if (!ready || uploading) return;
    setUploading(true);
    try {
      const { images, errors } = await readImageFiles(files);
      errors.forEach((error) => toast.error(error.message));
      if (!images.length) return;
      const placed = images.map((image) => createImage(image.src));
      set((d) => ({ ...d, images: [...d.images, ...placed] }));
      setActiveImageId(placed[placed.length - 1].id);
      if (images.length > 1) toast.success(`${images.length} photos added`);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (id) => {
    set((d) => ({ ...d, images: d.images.filter((image) => image.id !== id) }));
    if (id === activeImageId) setActiveImageId(null);
  };

  const moveImage = (id, delta) => {
    set((d) => {
      const from = d.images.findIndex((image) => image.id === id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= d.images.length) return d;
      const images = [...d.images];
      images.splice(to, 0, images.splice(from, 1)[0]);
      return { ...d, images };
    });
  };

  const removeImageBackground = async (image) => {
    const cleaned = await removeBg(image.src, image.id);
    if (!cleaned) return;
    set((d) => ({ ...d, images: d.images.map((item) => (item.id === image.id ? { ...item, src: cleaned } : item)) }));
    toast.success('Background removed');
  };

  const openAdjuster = (id) => {
    setActiveImageId(id);
    setAdjuster({ id, aspect: measureSlotAspect(targetRef.current, 0) });
  };

  const nudgeActiveImage = (dx, dy) => {
    const image = flyer.images[activeImageIndex];
    if (!image) return false;
    patchImage(image.id, { x: image.x + dx, y: image.y + dy }, { coalesce: `image-${image.id}-move` });
    return true;
  };

  const removeActiveImage = () => {
    if (activeImageIndex < 0) return false;
    removeImage(activeImageId);
    return true;
  };

  /* ---------- canvas callbacks ---------- */

  // Frames of a drag in progress are not recorded; the final position is one undo step.
  const handleCanvasImageChange = (index, patch, meta) => {
    const image = flyer.images[index];
    if (image) patchImage(image.id, patch, meta?.live ? { history: false } : undefined);
  };

  const handleFieldClick = (field) => {
    if (field === 'brand') {
      openSettings();
      return;
    }
    focusField(sidebarRef.current, field);
  };

  /* ---------- export, print, project files ---------- */

  const exportImage = async ({ format, scale: pixelRatio } = DEFAULT_EXPORT) => {
    if (exporting || !ready || !targetRef.current) return;
    setExporting(true);
    try {
      const { filename } = await exportNode(targetRef.current, {
        format,
        scale: pixelRatio,
        filename: buildFilename([brand.storeName, flyer.productName], format === 'jpeg' ? 'jpg' : 'png'),
      });
      toast.success(`Saved ${filename}`);
    } catch (error) {
      toast.error(error.message || 'The image could not be created.');
    } finally {
      setExporting(false);
    }
  };

  const print = async () => {
    if (!ready) return;
    const started = await printFlyer();
    if (!started) toast.error('There is nothing to print yet.');
  };

  const saveProject = () => {
    try {
      const filename = exportProjectJson({ mode: 'single', data: flyer, brand, name: flyer.productName.trim() || undefined });
      toast.success(`Saved ${filename}`);
    } catch (error) {
      toast.error(error.message || 'The project file could not be saved.');
    }
  };

  const openProject = async (file) => {
    try {
      const project = await importProjectJson(file, { mode: 'single' });
      set(project.data);
      setActiveImageId(null);
      toast.success('Project opened');
      if (project.brand) {
        const applyBrand = () => setBrand((current) => ({ ...project.brand, removeBgKey: current.removeBgKey }));
        if (hasBrandMark(brand)) {
          // Stays until answered: once it is gone the project's brand cannot be applied any more.
          toast.info('This project has its own brand settings (store, logo, currency).', {
            duration: 0,
            action: { label: 'Use them', onClick: applyBrand },
          });
        } else {
          applyBrand();
          toast.info('Brand settings from the project were applied.');
        }
      }
    } catch (error) {
      toast.error(error.message || 'The project file could not be opened.');
    }
  };

  const startNewFlyer = () => {
    const blank = { ...DEFAULT_FLYER, paperSize: flyer.paperSize, orientation: flyer.orientation, font: flyer.font };
    reset(applyTemplate(blank, flyer.template));
    setActiveImageId(null);
    toast.info('Started a new flyer');
  };

  const loadBulkProduct = (product) => {
    const fields = Object.fromEntries(PRODUCT_FIELDS.map((field) => [field, typeof product[field] === 'string' ? product[field] : '']));
    const images = normalizeImages(product.images);
    set((d) => ({ ...d, ...fields, images }));
    setActiveImageId(null);
    setBulkOpen(false);
    toast.success(fields.productName ? `“${fields.productName}” is now in the editor` : 'Product loaded into the editor');
  };

  const actions = {
    undo, redo, canUndo, canRedo,
    startNew: startNewFlyer,
    openBulk: () => setBulkOpen(true),
    exportImage, print, saveProject, openProject,
  };

  /* ---------- shortcuts ---------- */

  useKeyboardShortcuts({
    'mod+z': undo,
    'mod+shift+z': redo,
    'mod+y': redo,
    'mod+s': saveProject,
    'mod+e': () => { exportImage(); },
    'mod+p': () => { print(); },
    delete: removeActiveImage,
    backspace: removeActiveImage,
    escape: () => {
      if (activeImageIndex < 0) return false;
      setActiveImageId(null);
      return true;
    },
    arrowleft: () => nudgeActiveImage(-NUDGE, 0),
    arrowright: () => nudgeActiveImage(NUDGE, 0),
    arrowup: () => nudgeActiveImage(0, -NUDGE),
    arrowdown: () => nudgeActiveImage(0, NUDGE),
    'shift+arrowleft': () => nudgeActiveImage(-NUDGE_LARGE, 0),
    'shift+arrowright': () => nudgeActiveImage(NUDGE_LARGE, 0),
    'shift+arrowup': () => nudgeActiveImage(0, -NUDGE_LARGE),
    'shift+arrowdown': () => nudgeActiveImage(0, NUDGE_LARGE),
  });

  /* ---------- drag and drop onto the preview ---------- */

  const dropHandlers = {
    onDragEnter: (event) => {
      if (hasFiles(event) && !noPhoto) setDropping(true);
    },
    onDragOver: (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = noPhoto ? 'none' : 'copy';
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDropping(false);
    },
    onDrop: (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDropping(false);
      if (noPhoto) {
        toast.info(`${template?.name || 'This template'} is text-only and has no photo. Pick another template to add one.`);
        return;
      }
      addFiles(Array.from(event.dataTransfer.files));
    },
  };

  return (
    <div className="editor">
      <SkipToSettings sidebarRef={sidebarRef} />
      <EditorToolbar
        title="Single flyer"
        subtitle={`${template?.name || 'Template'} · ${paper.label}`}
        ready={ready}
        exporting={exporting}
        exportSize={{ width: paper.width, height: paper.height }}
        actions={actions}
      />

      <div className="editor-body">
        <section className="editor-preview" aria-label="Preview" {...dropHandlers}>
          <CanvasStage
            width={paper.width}
            height={paper.height}
            page={paper.page}
            zoom={zoom}
            onZoomChange={setZoom}
            onScaleChange={setScale}
            targetRef={targetRef}
            busy={!ready || exporting}
          >
            {ready ? (
              <FlyerCanvas
                data={flyer}
                brand={brand}
                interactive
                activeImageIndex={activeImageIndex}
                onSelectImage={(index) => setActiveImageId(flyer.images[index]?.id ?? null)}
                onImageChange={handleCanvasImageChange}
                onRequestImage={() => filePickerRef.current?.click()}
                onFieldClick={handleFieldClick}
              />
            ) : null}
          </CanvasStage>
          <div className="editor-preview__zoom">
            <ZoomControls zoom={zoom} scale={scale} onChange={setZoom} />
          </div>
          {dropping ? (
            <div className="sf-drop" aria-hidden="true">
              <ImagePlus size={28} />
              <span>Drop photos to add them to the flyer</span>
            </div>
          ) : null}
          <TemplatePicker
            templates={SINGLE_TEMPLATES}
            value={flyer.template}
            onChange={(id) => set((d) => chooseTemplate(d, id))}
            previewSize={{ width: THUMBNAIL_SIZE.width, height: THUMBNAIL_SIZE.height }}
            renderPreview={(item) => <FlyerCanvas data={sampleFlyer(item.id)} brand={thumbnailBrand} />}
          />
        </section>

        <aside className="editor-sidebar" aria-label="Flyer settings" ref={sidebarRef}>
          {ready ? (
            <>
              <ContentPanel flyer={flyer} brand={brand} onField={updateField} />
              <ValidityPanel validity={flyer.validity} brand={brand} onChange={updateValidity} />
              <ImagesPanel
                images={flyer.images}
                noPhoto={noPhoto}
                templateName={template?.name}
                activeId={activeImageIndex < 0 ? null : activeImageId}
                uploading={uploading}
                removingId={removingId}
                onAddFiles={addFiles}
                onSelect={setActiveImageId}
                onAdjust={openAdjuster}
                onRemoveBg={removeImageBackground}
                onMove={moveImage}
                onRemove={removeImage}
                onScale={(id, value) => patchImage(id, { scale: value }, { coalesce: `image-${id}-scale` })}
              />
              <LayoutPanel flyer={flyer} paper={paper} onChoose={chooseOption} onPerPage={sheetHandoff.open} />
              <BrandPanel brand={brand} onEdit={openSettings} />
              <MorePanel actions={actions} />
            </>
          ) : (
            <div className="loading-state" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading your flyer…</span>
            </div>
          )}
        </aside>
      </div>

      <EditorActionBar ready={ready} exporting={exporting} actions={actions} />

      <input
        ref={filePickerRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept={IMAGE_ACCEPT}
        multiple
        onChange={(event) => {
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          if (files.length) addFiles(files);
        }}
      />

      <BulkManager
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        mode="single"
        flyer={flyer}
        brand={brand}
        onUseProduct={loadBulkProduct}
      />

      {sheetHandoff.dialog}

      {adjusting ? (
        <ImageAdjuster
          key={adjusting.id}
          open
          image={adjusting}
          aspect={adjuster.aspect}
          onApply={(image) => {
            patchImage(adjusting.id, { x: image.x, y: image.y, scale: image.scale });
            setAdjuster(null);
          }}
          onClose={() => setAdjuster(null)}
        />
      ) : null}
    </div>
  );
}
