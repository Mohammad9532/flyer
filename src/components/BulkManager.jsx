import { useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Download, FileSpreadsheet, ImageOff, ImagePlus, Images, LayoutGrid, LoaderCircle, PencilLine, Trash2, Undo2, Wand2, X } from 'lucide-react';
import FlyerCanvas from './FlyerCanvas.jsx';
import { Button, FileButton, IconButton, Modal } from './ui/index.js';
import { useBrand } from '../hooks/useBrand.js';
import { useRemoveBackground } from '../hooks/useRemoveBackground.js';
import { useToast } from '../hooks/useToast.js';
import { CSV_COLUMNS, downloadSampleCsv, fileKey, matchKey, parseProductsCsv } from '../lib/csv.js';
import { cx } from '../lib/cx.js';
import { DEFAULT_EXPORT, buildFilename, renderNode, safeFilename, zipAndDownload } from '../lib/exportImage.js';
import { IMAGE_ACCEPT, createImage, readImageFiles, uid } from '../lib/image.js';
import { getPaperSize } from '../lib/paper.js';
import { formatPrice, priceOptions } from '../lib/price.js';
import { DEFAULT_FLYER, PRODUCT_FIELDS, createProduct, isNoPhotoTemplate } from '../templates/index.js';
import './BulkManager.css';

const CSV_ACCEPT = '.csv,text/csv';
const COLUMN_LABELS = {
  productName: 'name',
  price: 'price',
  originalPrice: 'was price',
  unit: 'unit',
  badge: 'badge',
  description: 'description',
  image: 'image file name',
};
const EMPTY_CSV = { fileName: '', columns: [], unknownHeaders: [], skipped: 0, error: '' };
const UNUSED_PREVIEW = 5;

const isCsvFile = (file) => /\.(csv|tsv|txt)$/i.test(file.name) || file.type === 'text/csv';
const isImageFile = (file) => file.type.startsWith('image/');
const isSpreadsheet = (file) => /\.(xlsx?|ods|numbers)$/i.test(file.name);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function nameFromFile(fileName) {
  return fileName.replace(/\.[^.\\/]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function rowFields(row) {
  const fields = {};
  PRODUCT_FIELDS.forEach((field) => {
    fields[field] = row[field] || '';
  });
  return fields;
}

function withoutKey(map, key) {
  if (!(key in map)) return map;
  const next = { ...map };
  delete next[key];
  return next;
}

/** Pair every row with its photo and work out what is missing. */
function buildQueue(rows, photos, assigned, cleaned, photoState) {
  const byId = new Map(photos.map((photo) => [photo.id, photo]));
  const byKey = new Map();
  photos.forEach((photo) => {
    if (photo.key && !byKey.has(photo.key)) byKey.set(photo.key, photo);
  });
  return rows.map((row) => {
    const photo = byId.get(assigned[row.id])
      || byKey.get(fileKey(row.image))
      || byKey.get(matchKey(row.productName))
      || null;
    const isCleaned = Boolean(photo && cleaned[photo.id]);
    const state = photo ? photoState[photo.id] : null;
    const issues = [];
    if (!row.productName) issues.push('No name');
    if (!row.price) issues.push('No price');
    const missingFile = !photo && row.image ? row.image : '';
    return {
      row,
      photo,
      src: photo ? cleaned[photo.id] || photo.src : '',
      isCleaned,
      cleaning: state?.status === 'cleaning',
      error: state?.status === 'error' ? state.message : '',
      issues,
      missingFile,
    };
  });
}

/**
 * Bulk import: a product CSV plus a set of photos, matched by file name.
 *
 * open, onClose
 * mode: 'single' (per-row "Use in editor" and "Download all" as one zip) | 'fill' ("Fill the sheet")
 * slots: 'fill' mode, how many products the target takes
 * noun: 'fill' mode, what the target calls one of them (default "product"; the talker sheet: "talker")
 * flyer: 'single' mode, the current document; each row is rendered as { ...flyer, ...rowFields, images }
 * brand: defaults to the saved brand
 * onUseProduct(product): 'single' mode, put one row into the editor
 * onFill(products): 'fill' mode, at most `slots` products
 */
export default function BulkManager({ open, onClose, mode = 'single', slots = 16, noun = 'product', flyer, brand: brandProp, onUseProduct, onFill }) {
  const { brand: savedBrand, openSettings } = useBrand();
  const brand = brandProp || savedBrand;
  const toast = useToast();
  const { removeBg, hasKey } = useRemoveBackground();

  const [rows, setRows] = useState([]);
  const [csv, setCsv] = useState(EMPTY_CSV);
  const [photos, setPhotos] = useState([]);
  const [assigned, setAssigned] = useState({});
  const [cleaned, setCleaned] = useState({});
  const [photoState, setPhotoState] = useState({});
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [job, setJob] = useState(null);
  const [renderData, setRenderData] = useState(null);
  const abortRef = useRef(null);
  const renderRef = useRef(null);

  const queue = useMemo(() => buildQueue(rows, photos, assigned, cleaned, photoState), [rows, photos, assigned, cleaned, photoState]);

  const fill = mode === 'fill';
  const busy = job !== null || reading;
  const baseFlyer = flyer || DEFAULT_FLYER;
  // A text-only template (price poster) draws no photo, so a product without one is complete.
  const noPhoto = !fill && isNoPhotoTemplate(baseFlyer.template);
  const paper = getPaperSize(baseFlyer.paperSize, baseFlyer.orientation);
  const options = priceOptions(brand);

  const usedPhotoIds = new Set(queue.filter((entry) => entry.photo).map((entry) => entry.photo.id));
  const unusedPhotos = photos.filter((photo) => !usedPhotoIds.has(photo.id));
  const cleanTargets = photos.filter((photo) => usedPhotoIds.has(photo.id) && !cleaned[photo.id]);
  const withPhoto = queue.filter((entry) => entry.photo).length;
  const needAttention = queue.filter((entry) => entry.issues.length || (entry.missingFile && !noPhoto) || entry.error).length;
  const fillCount = Math.min(queue.length, slots);

  const toProduct = (entry) => createProduct({ ...rowFields(entry.row), images: entry.src ? [createImage(entry.src)] : [] });

  const loadCsv = async (file) => {
    if (!isCsvFile(file)) {
      setCsv({ ...EMPTY_CSV, fileName: file.name, error: `${file.name} is not a CSV file.` });
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch {
      setCsv({ ...EMPTY_CSV, fileName: file.name, error: `${file.name} could not be read.` });
      return;
    }
    const parsed = parseProductsCsv(text);
    setCsv({ fileName: file.name, columns: parsed.columns, unknownHeaders: parsed.unknownHeaders, skipped: parsed.skipped, error: parsed.error });
    if (parsed.error) return;
    setRows(parsed.products.map((product) => ({ ...product, id: uid('row') })));
    setAssigned({});
    setConfirm(null);
    toast.success(`${plural(parsed.products.length, 'product')} loaded from ${file.name}`);
  };

  const addPhotos = async (files, rowId) => {
    setReading(true);
    try {
      const { images, errors } = await readImageFiles(files);
      errors.forEach((error) => toast.error(error.message));
      if (!images.length) return;
      const incoming = images.map((image) => ({ id: uid('photo'), name: image.name, key: fileKey(image.name), src: image.src }));
      if (rowId) {
        // A photo picked for one row is always kept, whatever its file name.
        setPhotos((current) => [...current, incoming[0]]);
        setAssigned((current) => ({ ...current, [rowId]: incoming[0].id }));
        return;
      }
      // Existing photos (and their cleaned versions) are never replaced.
      const known = new Set(photos.map((photo) => photo.key));
      const fresh = [];
      incoming.forEach((photo) => {
        if (known.has(photo.key)) return;
        known.add(photo.key);
        fresh.push(photo);
      });
      const duplicates = incoming.length - fresh.length;
      if (fresh.length) setPhotos((current) => [...current, ...fresh]);
      if (duplicates) toast.info(`${plural(duplicates, 'photo')} skipped: a photo with the same name is already in the batch.`);
    } finally {
      setReading(false);
    }
  };

  const handleFiles = (files) => {
    if (busy) return;
    const csvFile = files.find(isCsvFile);
    const images = files.filter(isImageFile);
    const others = files.filter((file) => file !== csvFile && !isImageFile(file));
    if (others.some(isSpreadsheet)) {
      toast.error('Excel workbooks cannot be read directly. Save the sheet as CSV and upload that file.');
    } else if (others.length) {
      toast.error(`${others[0].name} is not supported. Add a CSV file and product photos.`);
    }
    if (csvFile) loadCsv(csvFile);
    if (images.length) addPhotos(images);
  };

  const rowsFromPhotos = () => {
    setRows(photos.map((photo) => ({
      id: uid('row'),
      productName: nameFromFile(photo.name),
      price: '',
      originalPrice: '',
      unit: '',
      badge: '',
      description: '',
      image: photo.name,
    })));
    setCsv(EMPTY_CSV);
    setAssigned({});
  };

  const removeRow = (rowId) => {
    setRows((current) => current.filter((row) => row.id !== rowId));
    setAssigned((current) => withoutKey(current, rowId));
  };

  const clearBatch = () => {
    setRows([]);
    setCsv(EMPTY_CSV);
    setPhotos([]);
    setAssigned({});
    setCleaned({});
    setPhotoState({});
    setConfirm(null);
  };

  const openKeySettings = () => {
    onClose?.();
    openSettings();
  };

  const requestClean = () => {
    if (!hasKey) {
      toast.error('Add a remove.bg API key in Brand settings to remove backgrounds.', {
        id: 'remove-bg',
        action: { label: 'Open settings', onClick: openKeySettings },
      });
      return;
    }
    setConfirm('clean');
  };

  const runClean = async () => {
    const targets = cleanTargets;
    const controller = new AbortController();
    abortRef.current = controller;
    setConfirm(null);
    setJob({ type: 'clean', current: 0, total: targets.length });
    let done = 0;
    let failed = 0;
    let fatal = null;
    try {
      for (const photo of targets) {
        if (controller.signal.aborted) break;
        setPhotoState((current) => ({ ...current, [photo.id]: { status: 'cleaning' } }));
        try {
          const result = await removeBg(photo.src, photo.id, { silent: true, signal: controller.signal });
          setCleaned((current) => ({ ...current, [photo.id]: result }));
          setPhotoState((current) => withoutKey(current, photo.id));
          done += 1;
        } catch (error) {
          if (error.code === 'aborted') {
            setPhotoState((current) => withoutKey(current, photo.id));
            break;
          }
          setPhotoState((current) => ({ ...current, [photo.id]: { status: 'error', message: error.message } }));
          failed += 1;
          if (error.fatal) {
            fatal = error;
            break;
          }
        }
        setJob((current) => (current ? { ...current, current: current.current + 1 } : current));
      }
    } finally {
      abortRef.current = null;
      setJob(null);
    }
    const summary = `${done} of ${targets.length} backgrounds removed`;
    if (fatal) {
      const needsKey = fatal.code === 'no-key' || fatal.code === 'invalid-key';
      toast.error(`${fatal.message} ${summary}.`, {
        id: 'remove-bg',
        action: needsKey ? { label: 'Open settings', onClick: openKeySettings } : undefined,
      });
    } else if (controller.signal.aborted) {
      toast.info(`Cancelled. ${summary}.`);
    } else if (failed) {
      toast.error(`${summary}. ${plural(failed, 'photo')} failed: see the list for details.`);
    } else {
      toast.success(`${summary}.`);
    }
  };

  const restoreOriginal = (photoId) => setCleaned((current) => withoutKey(current, photoId));

  const downloadAll = async () => {
    const entries = queue;
    const controller = new AbortController();
    abortRef.current = controller;
    setConfirm(null);
    setJob({ type: 'export', current: 0, total: entries.length });
    const extension = DEFAULT_EXPORT.format === 'jpeg' ? 'jpg' : 'png';
    const files = [];
    let failed = 0;
    try {
      for (let index = 0; index < entries.length; index += 1) {
        if (controller.signal.aborted) break;
        const entry = entries[index];
        // Each row is rendered off-screen; the editor's own document is never touched.
        flushSync(() => {
          setRenderData({ ...baseFlyer, ...rowFields(entry.row), images: entry.src ? [createImage(entry.src)] : [] });
        });
        try {
          const blob = await renderNode(renderRef.current, DEFAULT_EXPORT);
          const stem = safeFilename(entry.row.productName, 'flyer');
          files.push({ name: `${String(index + 1).padStart(2, '0')}_${stem}.${extension}`, blob });
        } catch {
          failed += 1;
        }
        setJob((current) => (current ? { ...current, current: index + 1 } : current));
      }
      if (controller.signal.aborted) {
        toast.info('Download cancelled.');
      } else if (!files.length) {
        toast.error('The flyers could not be created.');
      } else {
        const zipName = await zipAndDownload(files, buildFilename([brand?.storeName, 'flyers'], 'zip'));
        if (failed) toast.error(`Saved ${plural(files.length, 'flyer')} to ${zipName}. ${plural(failed, 'row')} could not be rendered.`);
        else toast.success(`Saved ${plural(files.length, 'flyer')} to ${zipName}`);
      }
    } catch (error) {
      toast.error(error.message || 'The flyers could not be created.');
    } finally {
      abortRef.current = null;
      setRenderData(null);
      setJob(null);
    }
  };

  const applyRow = (entry) => {
    onUseProduct?.(toProduct(entry));
    onClose?.();
  };

  const fillSheet = () => {
    onFill?.(queue.slice(0, slots).map(toProduct));
    onClose?.();
  };

  const onDragOver = (event) => {
    if (busy || !Array.from(event.dataTransfer?.types || []).includes('Files')) return;
    event.preventDefault();
    if (!dragging) setDragging(true);
  };

  const onDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
  };

  const onDrop = (event) => {
    if (!Array.from(event.dataTransfer?.types || []).includes('Files')) return;
    event.preventDefault();
    setDragging(false);
    handleFiles(Array.from(event.dataTransfer.files || []));
  };

  const jobLabel = job?.type === 'clean' ? 'Removing backgrounds' : 'Creating flyers';

  const footer = job ? (
    <>
      <div className="bulk-progress" role="status">
        <span className="bulk-progress__label">{jobLabel} {job.current} / {job.total}</span>
        <progress className="bulk-progress__bar" value={job.current} max={job.total || 1} aria-label={jobLabel} />
      </div>
      <Button icon={<X size={16} />} onClick={() => abortRef.current?.abort()}>Cancel</Button>
    </>
  ) : (
    <>
      <p className="form-note bulk-footnote">
        {fill && queue.length > slots
          ? `This layout holds ${plural(slots, noun)}: the first ${slots} of ${queue.length} products will be used.`
          : noPhoto
            ? 'The chosen template is text-only: photos are not needed and are not printed.'
            : 'Products without a photo are included. Photos stay in this browser.'}
      </p>
      <Button onClick={onClose}>Close</Button>
      {fill ? (
        <Button variant="primary" icon={<LayoutGrid size={16} />} onClick={fillSheet} disabled={!queue.length || reading}>
          {queue.length ? `Fill the sheet (${fillCount})` : 'Fill the sheet'}
        </Button>
      ) : (
        <Button variant="primary" icon={<Download size={16} />} onClick={downloadAll} disabled={!queue.length || reading}>
          {queue.length ? `Download all (${queue.length}) as zip` : 'Download all as zip'}
        </Button>
      )}
    </>
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Bulk import"
        description={fill
          ? 'Fill the sheet from a product list and a set of photos.'
          : 'Make one flyer per product from a product list and a set of photos.'}
        size="xl"
        dismissible={!busy}
        footer={footer}
      >
        <div className={cx('bulk', dragging && 'is-dragging')} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
          <section className="bulk-section" aria-labelledby="bulk-step-sources">
            <h3 className="bulk-section__title" id="bulk-step-sources">1. Add your products and photos</h3>
            <div className="bulk-sources">
              <div className="bulk-source">
                <FileSpreadsheet size={22} className="bulk-source__icon" aria-hidden="true" />
                <div className="bulk-source__text">
                  <strong>Product list (CSV)</strong>
                  <span>
                    {csv.fileName && !csv.error
                      ? `${csv.fileName}: ${plural(rows.length, 'product')}`
                      : 'One row per product. The first row holds the column names.'}
                  </span>
                </div>
                <div className="bulk-source__actions">
                  <FileButton size="sm" accept={CSV_ACCEPT} onFiles={(files) => loadCsv(files[0])} disabled={busy}>
                    {rows.length ? 'Replace CSV' : 'Choose CSV'}
                  </FileButton>
                  <Button size="sm" variant="ghost" icon={<Download size={16} />} onClick={downloadSampleCsv}>Download sample CSV</Button>
                </div>
              </div>

              <div className="bulk-source">
                <Images size={22} className="bulk-source__icon" aria-hidden="true" />
                <div className="bulk-source__text">
                  <strong>Product photos</strong>
                  <span>
                    {photos.length
                      ? `${photos.length} uploaded, ${usedPhotoIds.size} matched`
                      : 'Name each file after its product, or list the file name in the image column.'}
                  </span>
                </div>
                <div className="bulk-source__actions">
                  <FileButton size="sm" accept={IMAGE_ACCEPT} multiple onFiles={(files) => addPhotos(files)} loading={reading} disabled={busy} icon={<ImagePlus size={16} />}>
                    {photos.length ? 'Add more photos' : 'Choose photos'}
                  </FileButton>
                </div>
              </div>
            </div>

            <p className="form-note">You can also drop a CSV file and photos anywhere in this window.</p>

            {csv.error ? (
              <p className="bulk-alert" role="alert">
                <strong>{csv.fileName || 'CSV'}:</strong> {csv.error}
              </p>
            ) : null}

            {csv.fileName && !csv.error ? (
              <p className="form-note">
                Columns used: {csv.columns.map((column) => COLUMN_LABELS[column] || column).join(', ')}.
                {csv.unknownHeaders.length ? ` Ignored: ${csv.unknownHeaders.join(', ')}.` : ''}
                {csv.skipped ? ` ${plural(csv.skipped, 'row')} skipped (no name and no price).` : ''}
              </p>
            ) : null}

            {unusedPhotos.length && rows.length ? (
              <p className="form-note">
                Not matched to a product: {unusedPhotos.slice(0, UNUSED_PREVIEW).map((photo) => photo.name).join(', ')}
                {unusedPhotos.length > UNUSED_PREVIEW ? ` and ${unusedPhotos.length - UNUSED_PREVIEW} more` : ''}.
              </p>
            ) : null}

            <details className="bulk-help">
              <summary>Supported columns and photo matching</summary>
              <dl className="bulk-help__list">
                {Object.keys(CSV_COLUMNS).map((field) => (
                  <div key={field} className="bulk-help__row">
                    <dt>{COLUMN_LABELS[field]}{field === 'productName' ? ' (required)' : ''}</dt>
                    <dd>{CSV_COLUMNS[field].join(', ')}</dd>
                  </div>
                ))}
              </dl>
              <p className="form-note">
                A photo is matched by the image column first, then by the product name. Capital letters, spaces, dashes,
                underscores and the file extension are ignored, so “Fresh_Avocado.PNG” matches “fresh avocado”.
              </p>
            </details>
          </section>

          <section className="bulk-section" aria-labelledby="bulk-step-review">
            <div className="bulk-review-head">
              <h3 className="bulk-section__title" id="bulk-step-review">2. Review</h3>
              {queue.length ? (
                <span className="bulk-summary">
                  {plural(queue.length, 'product')}{noPhoto ? ' · text-only template, no photos needed' : ` · ${withPhoto} with a photo`}
                  {needAttention ? ` · ${needAttention} to check` : ''}
                </span>
              ) : null}
              <div className="bulk-review-head__actions">
                {cleanTargets.length ? (
                  <Button size="sm" icon={<Wand2 size={16} />} onClick={requestClean} disabled={busy}>Remove backgrounds</Button>
                ) : null}
                {rows.length || photos.length ? (
                  <Button size="sm" variant="ghost" icon={<Trash2 size={16} />} onClick={() => setConfirm('clear')} disabled={busy}>Clear batch</Button>
                ) : null}
              </div>
            </div>

            {confirm === 'clean' ? (
              <div className="bulk-confirm" role="alertdialog" aria-label="Confirm background removal">
                <span>
                  Remove the background from {plural(cleanTargets.length, 'photo')}? This uses {plural(cleanTargets.length, 'remove.bg credit')}.
                </span>
                <Button size="sm" variant="primary" onClick={runClean}>Use {plural(cleanTargets.length, 'credit')}</Button>
                <Button size="sm" onClick={() => setConfirm(null)}>Not now</Button>
              </div>
            ) : null}

            {confirm === 'clear' ? (
              <div className="bulk-confirm" role="alertdialog" aria-label="Confirm clearing the batch">
                <span>Remove every product and photo from this batch? Cleaned photos are lost.</span>
                <Button size="sm" variant="danger" onClick={clearBatch}>Clear batch</Button>
                <Button size="sm" onClick={() => setConfirm(null)}>Keep</Button>
              </div>
            ) : null}

            {queue.length ? (
              <ul className="bulk-queue">
                {queue.map((entry) => {
                  const { row } = entry;
                  const details = [
                    formatPrice(row.price, options),
                    row.originalPrice ? `was ${formatPrice(row.originalPrice, options)}` : '',
                    row.unit,
                    row.badge,
                  ].filter(Boolean).join(' · ');
                  return (
                    <li key={row.id} className="bulk-row">
                      <div className="bulk-row__thumb">
                        {entry.src ? <img src={entry.src} alt="" /> : <ImageOff size={18} aria-hidden="true" />}
                      </div>
                      <div className="bulk-row__info">
                        <span className={cx('bulk-row__name', !row.productName && 'is-empty')} dir="auto">{row.productName || 'Unnamed product'}</span>
                        {details ? <span className="bulk-row__details" dir="auto">{details}</span> : null}
                        {row.description ? <span className="bulk-row__details" dir="auto">{row.description}</span> : null}
                        <div className="bulk-row__chips">
                          {entry.cleaning ? (
                            <span className="chip"><LoaderCircle size={12} className="spin" aria-hidden="true" />Removing background</span>
                          ) : null}
                          {!entry.cleaning && entry.isCleaned ? <span className="chip chip--success">Background removed</span> : null}
                          {!entry.cleaning && entry.photo && !entry.isCleaned ? <span className="chip chip--success" title={entry.photo.name}>Photo matched</span> : null}
                          {entry.missingFile && !noPhoto ? <span className="chip chip--danger">Photo “{entry.missingFile}” not found</span> : null}
                          {!entry.photo && !entry.missingFile && !noPhoto ? <span className="chip">No photo</span> : null}
                          {entry.issues.map((issue) => <span key={issue} className="chip chip--warning">{issue}</span>)}
                          {entry.error ? <span className="chip chip--danger">Background removal failed</span> : null}
                        </div>
                        {entry.error ? <span className="bulk-row__error">{entry.error}</span> : null}
                      </div>
                      <div className="bulk-row__actions">
                        {entry.isCleaned ? (
                          <IconButton label="Restore the original photo" size="sm" onClick={() => restoreOriginal(entry.photo.id)} disabled={busy}>
                            <Undo2 size={16} />
                          </IconButton>
                        ) : null}
                        <FileButton size="sm" variant="ghost" accept={IMAGE_ACCEPT} onFiles={(files) => addPhotos(files, row.id)} disabled={busy} icon={<ImagePlus size={16} />}>
                          {entry.photo ? 'Change photo' : 'Choose photo'}
                        </FileButton>
                        {fill ? null : (
                          <Button size="sm" icon={<PencilLine size={16} />} onClick={() => applyRow(entry)} disabled={busy}>Use in editor</Button>
                        )}
                        <IconButton label={`Remove ${row.productName || 'this product'} from the batch`} size="sm" onClick={() => removeRow(row.id)} disabled={busy}>
                          <X size={16} />
                        </IconButton>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="empty-state bulk-empty">
                <strong>No products yet</strong>
                {photos.length ? (
                  <>
                    <span>{plural(photos.length, 'photo')} uploaded. Add a CSV, or start from the photo names and fill in prices later.</span>
                    <Button size="sm" onClick={rowsFromPhotos} disabled={busy}>Create products from photo names</Button>
                  </>
                ) : (
                  <span>Choose a CSV file to list your products here. Not sure about the format? Download the sample CSV.</span>
                )}
              </div>
            )}
          </section>

          {dragging ? <div className="bulk-dropzone" aria-hidden="true">Drop a CSV file and photos to add them</div> : null}
        </div>
      </Modal>

      {renderData ? createPortal(
        <div className="bulk-render-host" aria-hidden="true">
          <div ref={renderRef} style={{ width: paper.width, height: paper.height }}>
            <FlyerCanvas data={renderData} brand={brand} />
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
