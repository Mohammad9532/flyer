import { useCallback, useRef, useState } from 'react';
import { focusField as focusSidebarField } from '../../components/editor/index.js';
import { useBrand } from '../../hooks/useBrand.js';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts.js';
import { useProjectState } from '../../hooks/useProjectState.js';
import { useRemoveBackground } from '../../hooks/useRemoveBackground.js';
import { useTemplateParam } from '../../hooks/useTemplateParam.js';
import { useToast } from '../../hooks/useToast.js';
import { hasBrandMark } from '../../lib/brand.js';
import { DEFAULT_EXPORT, buildFilename, exportNode } from '../../lib/exportImage.js';
import { clampImage, createImage, measureSlotAspect, readImageFiles, uid } from '../../lib/image.js';
import { printFlyer } from '../../lib/print.js';
import { exportProjectJson, importProjectJson } from '../../lib/project.js';
import { createProduct, isProductEmpty } from '../../templates/index.js';

/** A copy of a product with fresh ids, so two slots never share an id. */
export function cloneProduct(product) {
  const { id: _id, images = [], ...fields } = product;
  return createProduct({ ...fields, images: images.map((image) => ({ ...image, id: uid('img') })) });
}

/**
 * Everything the two product-sheet editors (/grid and /sheet) share: the
 * persisted, undoable document, the selected product and photo, product and
 * photo operations, export, print, project files and keyboard shortcuts.
 *
 * Every document change is a functional update, so results that arrive later
 * (file reads, background removal) never overwrite edits made in the meantime;
 * they find their product or photo by id, not by position.
 *
 * @param {object} config  a module-level constant
 * @param {'grid'|'grid2x2'} config.mode  project-file mode
 * @param {string} config.storageKey  one of STORAGE_KEYS
 * @param {object} config.defaults  DEFAULT_GRID / DEFAULT_SHEET
 * @param {object} config.options  { normalize, legacy } for useProjectState
 * @param {string} config.label  fallback file name, e.g. "Product grid"
 * @param {object[]} config.samples  example products for an empty sheet
 * @param {boolean} config.multiImage  true: a product holds several photos; false: one, replaced on upload
 * @param {(doc:object)=>number} config.visibleCount  how many products the canvas draws
 * @param {(id:string)=>boolean} config.isTemplate  validates a ?template= id
 * @param {(doc:object, id:string)=>object} config.applyTemplate  applyGridTheme / applySheetTemplate
 * @param {(doc:object)=>object} [config.blank]  the document "New" starts from (default: config.defaults)
 * @param {string} [config.noun]  what one slot holds, in messages (default "product"; the talker sheet: "talker")
 * @param {boolean} [config.keepHidden]  true: products the layout does not show are never moved by "delete"
 *   (the talker sheet promises that talker 4 comes back unchanged); false: they move up into the gap
 * @param {{targetRef:object, sidebarRef:object, fileInputRef:object}} refs  owned by the page and also given to
 *   EditorShell: the export / print node, the settings sidebar and the hidden photo input
 */
export function useProductEditor(config, { targetRef, sidebarRef, fileInputRef }) {
  const { mode, storageKey, defaults, options, label, samples, multiImage, visibleCount, isTemplate, applyTemplate, blank, noun = 'product', keepHidden = false } = config;
  const { brand, setBrand, openSettings } = useBrand();
  const toast = useToast();
  const { state: doc, set, undo, redo, canUndo, canRedo, reset, ready } = useProjectState(storageKey, defaults, options);
  const { removeBg, removingId, isRemoving } = useRemoveBackground();

  const uploadTargetRef = useRef(null);

  const [zoom, setZoom] = useState('fit');
  const [scale, setScale] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [adjusting, setAdjusting] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const count = visibleCount(doc);
  const activeIndex = Math.min(selectedIndex, count - 1);
  const product = doc.products[activeIndex];
  const activeImageIndex = product.images.findIndex((image) => image.id === selectedImageId);
  const activeImage = product.images[activeImageIndex] || null;
  const filledCount = doc.products.slice(0, count).filter((item) => !isProductEmpty(item)).length;
  // Counts products the layout does not show as well: a sheet holding only those is not a blank sheet.
  const hasContent = doc.products.some((item) => !isProductEmpty(item));

  useTemplateParam(ready, isTemplate, (id) => set((current) => applyTemplate(current, id)));

  /* ---------- document ---------- */

  const setTemplate = (id) => set((current) => applyTemplate(current, id));
  const updateDoc = (field) => (value) => set((current) => ({ ...current, [field]: value }), { coalesce: field });
  const updateValidity = (field, value) => set(
    (current) => ({ ...current, validity: { ...current.validity, [field]: value } }),
    { coalesce: `validity-${field}` },
  );
  const setProducts = (change, historyOptions) => set((current) => ({ ...current, products: change(current.products) }), historyOptions);

  /* ---------- products ---------- */

  const selectProduct = (index) => {
    setSelectedIndex(index);
    setSelectedImageId(null);
  };

  const updateProduct = (field) => (value) => {
    const { id } = product;
    setProducts((list) => list.map((item) => (item.id === id ? { ...item, [field]: value } : item)), { coalesce: `${id}-${field}` });
  };

  const clearProduct = () => {
    setProducts((list) => list.map((item, index) => (index === activeIndex ? createProduct() : item)));
    setSelectedImageId(null);
  };

  /**
   * Remove the product and close the gap; a blank slot is added at the end:
   * the end of the slots on show with keepHidden, of the whole list without.
   */
  const deleteProduct = () => {
    const end = keepHidden ? count : doc.products.length;
    setProducts((list) => [...list.slice(0, activeIndex), ...list.slice(activeIndex + 1, end), createProduct(), ...list.slice(end)]);
    setSelectedImageId(null);
  };

  const moveProduct = (delta) => {
    const target = activeIndex + delta;
    if (target < 0 || target >= count) return;
    setProducts((list) => {
      const next = [...list];
      [next[activeIndex], next[target]] = [next[target], next[activeIndex]];
      return next;
    });
    setSelectedIndex(target);
  };

  const firstFreeSlot = () => doc.products.findIndex((item, index) => index < count && isProductEmpty(item));

  const duplicateProduct = () => {
    const free = firstFreeSlot();
    if (free < 0) {
      toast.info(`Every slot is in use. Clear a ${noun} first to make room for the copy.`);
      return;
    }
    const sourceId = product.id;
    setProducts((list) => {
      const source = list.find((item) => item.id === sourceId);
      const slot = list.findIndex((item, index) => index < count && isProductEmpty(item));
      if (!source || slot < 0) return list;
      return list.map((item, index) => (index === slot ? cloneProduct(source) : item));
    });
    selectProduct(free);
  };

  /** Repeat the selected product in every slot on show. One undo step. */
  const copyProductToAll = () => {
    if (isProductEmpty(product)) return;
    const sourceId = product.id;
    setProducts((list) => {
      const source = list.find((item) => item.id === sourceId);
      if (!source) return list;
      return list.map((item, index) => (index < count && item.id !== sourceId ? cloneProduct(source) : item));
    });
    toast.success(`Copied to all ${count} ${noun}s`, { action: { label: 'Undo', onClick: undo } });
  };

  const focusField = useCallback((field) => {
    // After the next paint: the sidebar may first have to switch to another product.
    requestAnimationFrame(() => focusSidebarField(sidebarRef.current, field));
  }, [sidebarRef]);

  const addProduct = () => {
    const free = firstFreeSlot();
    if (free < 0) {
      toast.info('Every slot is in use.');
      return;
    }
    selectProduct(free);
    focusField('productName');
  };

  /** Put a list of products (bulk import, samples) into the sheet from the first slot. */
  const fillProducts = (incoming, message) => {
    const fresh = (incoming || []).slice(0, count).map(cloneProduct);
    if (!fresh.length) return;
    setProducts((list) => list.map((item, index) => fresh[index] || item));
    selectProduct(0);
    toast.success(message || `${fresh.length} ${fresh.length === 1 ? noun : `${noun}s`} added to the sheet`);
  };

  /* ---------- photos ---------- */

  const patchImage = (imageId, patch, historyOptions) => setProducts(
    (list) => list.map((item) => (item.images.some((image) => image.id === imageId)
      ? { ...item, images: item.images.map((image) => (image.id === imageId ? clampImage({ ...image, ...patch }) : image)) }
      : item)),
    historyOptions,
  );

  const addImages = async (productId, files) => {
    const { images, errors } = await readImageFiles(multiImage ? files : files.slice(0, 1));
    errors.forEach((error) => toast.error(error.message));
    if (!images.length) return;
    const placed = images.map((image) => createImage(image.src));
    setProducts((list) => list.map((item) => (item.id === productId
      ? { ...item, images: multiImage ? [...item.images, ...placed] : [placed[0]] }
      : item)));
    setSelectedImageId(placed[placed.length - 1].id);
  };

  /** Open the file picker for a product (default: the selected one). */
  const requestImage = (index = activeIndex) => {
    uploadTargetRef.current = doc.products[index].id;
    if (index !== activeIndex) selectProduct(index);
    fileInputRef.current?.click();
  };

  const onFilesChosen = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length && uploadTargetRef.current) addImages(uploadTargetRef.current, files);
  };

  const removeImage = (imageId) => {
    setProducts((list) => list.map((item) => (item.images.some((image) => image.id === imageId)
      ? { ...item, images: item.images.filter((image) => image.id !== imageId) }
      : item)));
    if (imageId === selectedImageId) setSelectedImageId(null);
  };

  /** Change the stacking order of a photo inside its product (later = on top). */
  const moveImage = (imageId, delta) => setProducts((list) => list.map((item) => {
    const from = item.images.findIndex((image) => image.id === imageId);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= item.images.length) return item;
    const images = [...item.images];
    [images[from], images[to]] = [images[to], images[from]];
    return { ...item, images };
  }));

  const zoomImage = (imageId) => (value) => patchImage(imageId, { scale: value }, { coalesce: `${imageId}-scale` });

  const removeImageBackground = async (image) => {
    const cleaned = await removeBg(image.src, image.id);
    if (!cleaned) return;
    patchImage(image.id, { src: cleaned });
    toast.success('Background removed');
  };

  const openAdjuster = (image) => {
    setSelectedImageId(image.id);
    setAdjusting({ imageId: image.id, aspect: measureSlotAspect(targetRef.current, activeIndex) });
  };

  const closeAdjuster = () => setAdjusting(null);

  const applyAdjustment = (image) => {
    patchImage(image.id, { x: image.x, y: image.y, scale: image.scale });
    setAdjusting(null);
  };

  const adjustingImage = adjusting
    ? doc.products.flatMap((item) => item.images).find((image) => image.id === adjusting.imageId) || null
    : null;

  /* ---------- canvas callbacks ---------- */

  const onCanvasSelectImage = (productIndex, imageIndex) => {
    setSelectedIndex(productIndex);
    setSelectedImageId(doc.products[productIndex]?.images[imageIndex]?.id ?? null);
  };

  // Frames of a drag in progress are not recorded; the final position is one undo step.
  const onCanvasImageChange = (productIndex, imageIndex, patch, meta) => {
    const image = doc.products[productIndex]?.images[imageIndex];
    if (image) patchImage(image.id, patch, meta?.live ? { history: false } : undefined);
  };

  const onCanvasFieldClick = (field, productIndex = -1) => {
    if (field === 'brand') {
      openSettings();
      return;
    }
    if (productIndex >= 0 && productIndex !== activeIndex) selectProduct(productIndex);
    focusField(field);
  };

  /* ---------- export, print, project files ---------- */

  const exportImage = async ({ format, scale: pixelRatio } = DEFAULT_EXPORT) => {
    if (exporting || !ready || !targetRef.current) return;
    setExporting(true);
    try {
      const { filename } = await exportNode(targetRef.current, {
        format,
        scale: pixelRatio,
        filename: buildFilename([brand.storeName, doc.headline || label], format === 'jpeg' ? 'jpg' : 'png'),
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
      const filename = exportProjectJson({ mode, data: doc, brand, name: doc.headline || label });
      toast.success(`Saved ${filename}`);
    } catch (error) {
      toast.error(error.message || 'The project file could not be saved.');
    }
  };

  const openProject = async (file) => {
    try {
      const project = await importProjectJson(file, { mode });
      set(project.data);
      selectProduct(0);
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

  const startNew = () => {
    reset(blank ? blank(doc) : undefined);
    selectProduct(0);
    toast.info('Started a new sheet');
  };

  /* ---------- keyboard ---------- */

  const nudge = (dx, dy) => () => {
    if (!activeImage) return false;
    patchImage(activeImage.id, { x: activeImage.x + dx, y: activeImage.y + dy }, { coalesce: `${activeImage.id}-place` });
    return true;
  };

  const deleteSelectedImage = () => {
    if (!activeImage) return false;
    removeImage(activeImage.id);
    return true;
  };

  useKeyboardShortcuts({
    'mod+z': undo,
    'mod+shift+z': redo,
    'mod+y': redo,
    'mod+s': saveProject,
    'mod+e': () => { exportImage(); },
    'mod+p': () => { print(); },
    delete: deleteSelectedImage,
    backspace: deleteSelectedImage,
    arrowleft: nudge(-1, 0),
    arrowright: nudge(1, 0),
    arrowup: nudge(0, -1),
    arrowdown: nudge(0, 1),
    'shift+arrowleft': nudge(-10, 0),
    'shift+arrowright': nudge(10, 0),
    'shift+arrowup': nudge(0, -10),
    'shift+arrowdown': nudge(0, 10),
  }, { enabled: ready });

  return {
    // document
    doc, set, ready, brand, openSettings, multiImage, noun,
    undo, redo, canUndo, canRedo, startNew,
    setTemplate, updateDoc, updateValidity,
    // selection
    count, filledCount, hasContent, activeIndex, product, activeImage, activeImageIndex,
    selectProduct, selectImage: setSelectedImageId,
    // products
    updateProduct, clearProduct, deleteProduct, moveProduct, duplicateProduct, copyProductToAll, addProduct, fillProducts,
    loadSamples: () => fillProducts(samples, 'Example products added. Replace them with your own.'),
    // photos
    requestImage, onFilesChosen, removeImage, moveImage, zoomImage, removeImageBackground, removingId, isRemoving,
    openAdjuster, closeAdjuster, applyAdjustment, adjusting, adjustingImage,
    // canvas
    onCanvasSelectImage, onCanvasImageChange, onCanvasFieldClick,
    // stage and output
    zoom, setZoom, scale, setScale,
    exporting, exportImage, print, saveProject, openProject,
    bulkOpen, openBulk: () => setBulkOpen(true), closeBulk: () => setBulkOpen(false),
  };
}
