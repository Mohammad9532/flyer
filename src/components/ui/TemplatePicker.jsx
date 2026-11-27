import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { cx } from '../../lib/cx.js';
import { ScaledPreview } from './ScaledPreview.jsx';

const ALL = 'All';
const COLLAPSED_KEY = 'flyer-studio:ui:template-dock-collapsed';
const SHORT_SCREEN = '(max-height: 800px)';
const COMPACT_THUMB = 0.7;

// A per-user interface preference (not a document), so plain localStorage is enough.
function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeCollapsed(collapsed) {
  try {
    window.localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0');
  } catch {
    // Storage is blocked: the choice simply lasts until the page is closed.
  }
}

function subscribeShortScreen(onChange) {
  const query = window.matchMedia(SHORT_SCREEN);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const isShortScreen = () => window.matchMedia(SHORT_SCREEN).matches;

/**
 * One tab stop for a row of buttons: Tab enters on the button with tabIndex 0,
 * the arrow keys (and Home / End) move between the buttons.
 */
function moveFocus(event) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step && event.key !== 'Home' && event.key !== 'End') return;
  const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
  const index = buttons.indexOf(document.activeElement);
  if (index < 0) return;
  event.preventDefault();
  const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : index + step;
  buttons[Math.min(buttons.length - 1, Math.max(0, target))].focus();
}

/**
 * Template / theme chooser with category tabs, search and LIVE thumbnails:
 * each thumbnail is the real canvas component rendered with sample data and
 * scaled down, so the picker can never drift from what the canvas draws.
 *
 * <TemplatePicker
 *   templates={SINGLE_TEMPLATES}
 *   value={flyer.template}
 *   onChange={(id) => set((d) => applyTemplate(d, id))}
 *   previewSize={{ width: 384, height: 576 }}
 *   renderPreview={(template) => <FlyerCanvas data={sampleFlyer(template.id)} brand={previewBrand(brand)} />}
 * />
 *
 * templates: Array<{ id, name, category, description }>   (SINGLE_TEMPLATES or GRID_THEMES)
 * value: string                 selected id
 * onChange: (id) => void
 * renderPreview: (template) => element   the canvas at its natural size, read-only
 * previewSize: { width, height }         that natural size in px
 * thumbWidth?: number           displayed thumbnail width (default 92; smaller on short screens)
 * layout?: 'strip' | 'grid'     one scrolling row (default, for the dock under the preview) or a wrapping grid
 * label?: string                accessible name and heading (default "Templates")
 *
 * The strip can be collapsed to its title bar; the choice is remembered. The
 * tabs and the cards are each a single tab stop with arrow-key navigation.
 */
export function TemplatePicker({ templates, value, onChange, renderPreview, previewSize, thumbWidth = 92, layout = 'strip', label = 'Templates', className }) {
  const [category, setCategory] = useState(ALL);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const shortScreen = useSyncExternalStore(subscribeShortScreen, isShortScreen, () => false);
  const listRef = useRef(null);

  const collapsible = layout === 'strip';
  const open = !collapsible || !collapsed;
  const width = collapsible && shortScreen ? Math.round(thumbWidth * COMPACT_THUMB) : thumbWidth;
  const current = templates.find((template) => template.id === value);

  const categories = useMemo(() => [ALL, ...Array.from(new Set(templates.map((template) => template.category)))], [templates]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return templates.filter((template) => {
      if (category !== ALL && template.category !== category) return false;
      if (!needle) return true;
      return `${template.name} ${template.category} ${template.description || ''}`.toLowerCase().includes(needle);
    });
  }, [templates, category, query]);

  // The card that Tab lands on: the chosen one, or the first when it is filtered out.
  const tabStopId = shown.some((template) => template.id === value) ? value : shown[0]?.id;

  useEffect(() => {
    // Centre the chosen card by scrolling the list itself. scrollIntoView would
    // also scroll the page behind it (the whole editor on a phone).
    const list = listRef.current;
    const card = list?.querySelector('[aria-pressed="true"]');
    if (!card) return;
    const listBox = list.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    list.scrollBy({
      left: cardBox.left - listBox.left - (listBox.width - cardBox.width) / 2,
      top: cardBox.top - listBox.top - (listBox.height - cardBox.height) / 2,
    });
  }, [value, category, open, width]);

  const toggle = () => {
    writeCollapsed(!collapsed);
    setCollapsed(!collapsed);
  };

  return (
    <section
      className={cx('template-picker', `template-picker--${layout}`, !open && 'is-collapsed', className)}
      aria-label={label}
      data-arrow-nav=""
    >
      <header className="template-picker__bar">
        <h2 className="template-picker__title">{label}</h2>
        {open ? (
          <>
            <div className="template-picker__tabs" role="group" aria-label={`${label} categories`} onKeyDown={moveFocus}>
              {categories.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={category === name}
                  tabIndex={category === name ? 0 : -1}
                  className={cx('template-picker__tab', category === name && 'is-active')}
                  onClick={() => setCategory(name)}
                >
                  {name}
                </button>
              ))}
            </div>
            <label className={cx('template-picker__search', query && 'has-value')}>
              <Search size={14} aria-hidden="true" />
              <span className="sr-only">Search {label.toLowerCase()}</span>
              <input type="search" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
          </>
        ) : (
          <span className="template-picker__current">{current?.name}</span>
        )}
        {collapsible ? (
          <button
            type="button"
            className="template-picker__toggle"
            aria-expanded={open}
            aria-label={open ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            title={open ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onClick={toggle}
          >
            {open ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronUp size={16} aria-hidden="true" />}
          </button>
        ) : null}
      </header>
      {!open ? null : shown.length ? (
        <div className="template-picker__list" ref={listRef} role="group" aria-label={`${label}. Use the arrow keys to browse.`} onKeyDown={moveFocus}>
          {shown.map((template) => (
            <button
              key={template.id}
              type="button"
              className={cx('template-card', template.id === value && 'is-active')}
              aria-pressed={template.id === value}
              tabIndex={template.id === tabStopId ? 0 : -1}
              title={template.description}
              style={{ width: width + 14 }}
              onClick={() => onChange(template.id)}
            >
              <ScaledPreview width={previewSize.width} height={previewSize.height} fitWidth={width}>
                {renderPreview(template)}
              </ScaledPreview>
              <span className="template-card__name">{template.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="template-picker__empty">No match for “{query.trim()}”.</p>
      )}
    </section>
  );
}
