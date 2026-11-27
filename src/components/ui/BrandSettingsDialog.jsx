import { useState } from 'react';
import { Eye, EyeOff, Trash2, Upload } from 'lucide-react';
import { useBrand } from '../../hooks/useBrand.js';
import { useToast } from '../../hooks/useToast.js';
import { DEFAULT_ACCENT } from '../../lib/brand.js';
import { IMAGE_ACCEPT, readImageFile } from '../../lib/image.js';
import { CURRENCIES, formatPrice, priceOptions } from '../../lib/price.js';
import { resolveRemoveBgKey } from '../../lib/removeBg.js';
import { Button, IconButton } from './Button.jsx';
import { Field, FieldGroup, Segmented, TextField } from './Field.jsx';
import { FileButton } from './FileButton.jsx';
import { Modal } from './Modal.jsx';

const ACCENTS = [DEFAULT_ACCENT, '#f97316', '#eab308', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777', '#111827'];
const CUSTOM = 'custom';

/**
 * The Brand settings dialog. It edits the shared brand (useBrand) live; every
 * open editor updates as the user types. Rendered once in App; open it from
 * anywhere with useBrand().openSettings().
 */
export function BrandSettingsDialog() {
  const { brand, setBrand, resetBrand, settingsOpen, closeSettings } = useBrand();
  const toast = useToast();
  const [showKey, setShowKey] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [customCurrency, setCustomCurrency] = useState(false);

  const listed = CURRENCIES.includes(brand.currency);
  const currencyChoice = customCurrency || !listed ? CUSTOM : brand.currency;
  const usingEnvKey = !brand.removeBgKey && resolveRemoveBgKey(brand) !== '';

  const close = () => {
    setConfirmReset(false);
    setShowKey(false);
    closeSettings();
  };

  const uploadLogo = async ([file]) => {
    try {
      setBrand({ logo: await readImageFile(file, { maxEdge: 800 }) });
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <Modal
      open={settingsOpen}
      onClose={close}
      title="Brand settings"
      description="Used by every flyer, grid and sheet. Saved in this browser."
      size="md"
      footer={(
        <>
          <Button
            variant="ghost"
            onClick={() => {
              if (!confirmReset) {
                setConfirmReset(true);
                return;
              }
              resetBrand();
              setCustomCurrency(false);
              setConfirmReset(false);
            }}
          >
            {confirmReset ? 'Click again to clear brand' : 'Clear brand'}
          </Button>
          <Button variant="primary" onClick={close}>Done</Button>
        </>
      )}
    >
      <div className="form-stack">
        <TextField
          label="Store name"
          value={brand.storeName}
          onChange={(storeName) => setBrand({ storeName })}
          placeholder="Shown when no logo is uploaded"
          maxLength={60}
        />

        <FieldGroup label="Logo" hint="PNG or SVG with a transparent background works best.">
          <div className="brand-logo-row">
            <div className="brand-logo-preview">
              {brand.logo ? <img src={brand.logo} alt="Current logo" /> : <span>No logo</span>}
            </div>
            <FileButton accept={IMAGE_ACCEPT} icon={<Upload size={16} />} onFiles={uploadLogo}>
              {brand.logo ? 'Replace' : 'Upload logo'}
            </FileButton>
            {brand.logo ? (
              <IconButton label="Remove logo" variant="secondary" onClick={() => setBrand({ logo: null })}><Trash2 size={16} /></IconButton>
            ) : null}
          </div>
        </FieldGroup>

        <TextField
          label="Tagline or contact line"
          value={brand.tagline}
          onChange={(tagline) => setBrand({ tagline })}
          placeholder="Phone, address or slogan"
          maxLength={90}
        />

        <FieldGroup label="Accent colour" hint="Colours the price, badge or banner of the Everyday and Promotions flyer templates and of the Classic grid theme. Themed designs keep their own palette.">
          <div className="swatch-row">
            {ACCENTS.map((colour) => (
              <button
                key={colour}
                type="button"
                className="swatch"
                style={{ background: colour }}
                aria-label={`Accent ${colour}`}
                aria-pressed={brand.accent.toLowerCase() === colour}
                onClick={() => setBrand({ accent: colour })}
              />
            ))}
            <input
              type="color"
              className="swatch swatch--custom"
              aria-label="Custom accent colour"
              value={brand.accent}
              onChange={(event) => setBrand({ accent: event.target.value })}
            />
          </div>
        </FieldGroup>

        <div className="form-row">
          <Field label="Currency">
            <select
              className="select"
              value={currencyChoice}
              onChange={(event) => {
                const custom = event.target.value === CUSTOM;
                setCustomCurrency(custom);
                if (!custom) setBrand({ currency: event.target.value });
              }}
            >
              {CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
              <option value={CUSTOM}>Other…</option>
            </select>
          </Field>
          {currencyChoice === CUSTOM ? (
            <TextField
              label="Symbol or code"
              value={brand.currency}
              onChange={(currency) => setBrand({ currency })}
              maxLength={6}
              placeholder="e.g. Rs"
            />
          ) : null}
        </div>

        <div className="form-row">
          <Segmented
            label="Currency position"
            value={brand.currencyPosition}
            onChange={(currencyPosition) => setBrand({ currencyPosition })}
            options={[{ value: 'before', label: 'Before' }, { value: 'after', label: 'After' }]}
          />
          <Segmented
            label="Decimals"
            value={brand.decimals}
            onChange={(decimals) => setBrand({ decimals })}
            options={[{ value: 0, label: '0' }, { value: 2, label: '2' }, { value: 3, label: '3' }]}
          />
        </div>
        <p className="form-note">Prices will look like <strong>{formatPrice('12.5', priceOptions(brand))}</strong>.</p>

        <TextField
          label="Default validity line"
          value={brand.validityText}
          onChange={(validityText) => setBrand({ validityText })}
          placeholder="e.g. While stocks last"
          hint="Printed when a flyer has no validity dates or text of its own."
          maxLength={80}
        />

        <Segmented
          label="Layout direction"
          value={brand.direction}
          onChange={(direction) => setBrand({ direction })}
          options={[
            { value: 'ltr', label: 'Left to right' },
            { value: 'rtl', label: 'Right to left', hint: 'For Arabic flyers: the layout is mirrored. Text is always written in its own direction.' },
          ]}
        />

        <Field
          label="remove.bg API key"
          hint={usingEnvKey
            ? 'Background removal is already set up on this computer. Add your own key only if you want to use your own credits.'
            : 'Needed for one-click background removal. Stored only in this browser and sent only to remove.bg.'}
        >
          <div className="input-with-button">
            <input
              className="input"
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={brand.removeBgKey}
              onChange={(event) => setBrand({ removeBgKey: event.target.value })}
              placeholder="Paste your key"
            />
            <IconButton label={showKey ? 'Hide key' : 'Show key'} variant="secondary" onClick={() => setShowKey((value) => !value)}>
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </IconButton>
          </div>
        </Field>
        <p className="form-note">
          Get a key at <a href="https://www.remove.bg/api" target="_blank" rel="noreferrer">remove.bg/api</a>. Each removal uses one credit.
        </p>
      </div>
    </Modal>
  );
}
