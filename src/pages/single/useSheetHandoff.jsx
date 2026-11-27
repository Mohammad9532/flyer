import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Modal } from '../../components/ui/index.js';
import { loadStored } from '../../hooks/persist.js';
import { useToast } from '../../hooks/useToast.js';
import * as storage from '../../lib/storage.js';
import {
  DEFAULT_SHEET, getSheetLayout, isProductEmpty, isSheetEmpty, loadLegacySheet, normalizeSheet, sheetFromFlyer,
} from '../../templates/index.js';

const SHEET_OPTIONS = { normalize: normalizeSheet, legacy: loadLegacySheet };

/**
 * "Per page: 3 / 4" in the single editor: turn the flyer on screen into a full
 * A4 sheet of shelf talkers and open the sheet editor (/sheet) on it.
 *
 * The sheet editor loads its document from storage, so the new sheet is written
 * there first. A saved sheet that already holds products is never replaced
 * without the user choosing to: a dialog offers to replace it, to open it as it
 * is (in the chosen layout), or to stay.
 *
 * const handoff = useSheetHandoff(flyer);
 * handoff.open(3);            // or 4
 * {handoff.dialog}            // render once, anywhere in the page
 *
 * @param {object} flyer  the single-flyer document
 * @returns {{open:(perPage:3|4)=>void, busy:boolean, dialog:import('react').ReactNode}}
 */
export function useSheetHandoff(flyer) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);

  const openSheet = async (sheet, message) => {
    await storage.set(storage.STORAGE_KEYS.grid2x2, sheet);
    navigate('/sheet');
    toast.success(message);
  };

  const fill = (perPage) => {
    const layout = getSheetLayout(perPage);
    return openSheet(
      sheetFromFlyer(flyer, layout.perPage),
      `${layout.perPage} ${flyer.orientation === 'landscape' ? 'upright talkers' : 'talkers'} now fill one A4 ${layout.orientation} page. Click any of them to change it.`,
    );
  };

  const open = async (perPage) => {
    if (busy) return;
    setBusy(true);
    try {
      const saved = await loadStored(storage.STORAGE_KEYS.grid2x2, DEFAULT_SHEET, SHEET_OPTIONS);
      if (isSheetEmpty(saved)) await fill(perPage);
      else setPending({ perPage, saved });
    } finally {
      setBusy(false);
    }
  };

  const close = () => setPending(null);

  const replace = async () => {
    const { perPage } = pending;
    setPending(null);
    await fill(perPage);
  };

  const keep = async () => {
    const { perPage, saved } = pending;
    setPending(null);
    await openSheet({ ...saved, perPage: getSheetLayout(perPage).perPage }, `Opened your saved sheet, ${perPage} per page.`);
  };

  const savedNames = pending
    ? pending.saved.products.filter((product) => !isProductEmpty(product)).map((product) => product.productName.trim() || 'Untitled')
    : [];

  const dialog = (
    <Modal
      open={Boolean(pending)}
      onClose={close}
      size="sm"
      title="Replace your saved talker sheet?"
      description="The talker sheet already has products on it."
      footer={(
        <>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button onClick={keep}>Open saved sheet</Button>
          <Button variant="danger" onClick={replace}>Replace it</Button>
        </>
      )}
    >
      <p>
        Saved sheet: <strong>{[...new Set(savedNames)].slice(0, 4).join(', ')}</strong>.
      </p>
      <p>
        <strong>Replace it</strong> puts this flyer in all {pending?.perPage} slots and discards the saved sheet.{' '}
        <strong>Open saved sheet</strong> leaves it as it is and shows it {pending?.perPage} per page.
      </p>
    </Modal>
  );

  return { open, busy, dialog };
}
