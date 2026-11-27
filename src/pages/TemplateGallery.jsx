import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FlyerCanvas from '../components/FlyerCanvas.jsx';
import GridFlyerCanvas from '../components/GridFlyerCanvas.jsx';
import { ScaledPreview, Segmented, TextField } from '../components/ui/index.js';
import { useBrand } from '../hooks/useBrand.js';
import { previewBrand } from '../lib/brand.js';
import { A4_SHEET, getPaperSize } from '../lib/paper.js';
import { GRID_THEMES, SINGLE_TEMPLATES, TEMPLATE_CATEGORIES, sampleFlyer, sampleGrid } from '../templates/index.js';

const FLYER_SIZE = getPaperSize('shelf', 'portrait');
const THUMB_WIDTH = 150;

const KINDS = [
  { value: 'all', label: 'All' },
  { value: 'single', label: 'Single flyer' },
  { value: 'grid', label: 'Product grid' },
];

function matches(item, needle) {
  if (!needle) return true;
  return `${item.name} ${item.category} ${item.description}`.toLowerCase().includes(needle);
}

function byCategory(items) {
  return TEMPLATE_CATEGORIES
    .map((category) => ({ category, items: items.filter((item) => item.category === category) }))
    .filter((group) => group.items.length > 0);
}

function Section({ title, groups, renderCard }) {
  if (!groups.length) return null;
  return groups.map((group) => (
    <section key={`${title}-${group.category}`} className="gallery-section" aria-label={`${title}: ${group.category}`}>
      <h2 className="gallery-section__title">
        {title} · {group.category}
        <span className="gallery-section__count">{group.items.length}</span>
      </h2>
      <div className="gallery-grid">{group.items.map(renderCard)}</div>
    </section>
  ));
}

export default function TemplateGallery() {
  const { brand } = useBrand();
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState('');
  const shownBrand = useMemo(() => previewBrand(brand), [brand]);
  const needle = query.trim().toLowerCase();

  const singles = kind === 'grid' ? [] : byCategory(SINGLE_TEMPLATES.filter((item) => matches(item, needle)));
  const grids = kind === 'single' ? [] : byCategory(GRID_THEMES.filter((item) => matches(item, needle)));
  const nothing = !singles.length && !grids.length;

  return (
    <div className="page">
      <div className="page__inner">
        <h1 className="page__title">Templates</h1>
        <p className="page__lead">
          Every design, drawn live with sample products and your brand settings. Pick one to open it
          in the editor; your current text and photos are kept. Single-flyer designs also work on a
          talker sheet: 3 or 4 shelf talkers that fill one A4 page. Price posters are text-only
          designs for A4 with the old price crossed out: picking one switches the paper to A4.
        </p>

        <div className="gallery-toolbar">
          <TextField label="Search" type="search" value={query} onChange={setQuery} placeholder="Name, category or style" />
          <Segmented label="Show" value={kind} onChange={setKind} options={KINDS} />
        </div>

        <Section
          title="Single flyer"
          groups={singles}
          renderCard={(template) => (
            <article key={template.id} className="gallery-card">
              <div className="gallery-card__preview">
                <ScaledPreview width={FLYER_SIZE.width} height={FLYER_SIZE.height} fitWidth={THUMB_WIDTH}>
                  <FlyerCanvas data={sampleFlyer(template.id)} brand={shownBrand} />
                </ScaledPreview>
              </div>
              <h3 className="gallery-card__name">{template.name}</h3>
              <p className="gallery-card__description">{template.description}</p>
              <div className="gallery-card__actions">
                <Link className="btn btn--primary btn--sm" to={`/?template=${template.id}`} aria-label={`Use ${template.name} for a single flyer`}>Use</Link>
                <Link className="btn btn--secondary btn--sm" to={`/sheet?template=${template.id}`} aria-label={`Use ${template.name} on a shelf talker sheet, 3 or 4 per A4 page`} title="3 or 4 shelf talkers on one A4 page">Talker sheet</Link>
              </div>
            </article>
          )}
        />

        <Section
          title="Product grid"
          groups={grids}
          renderCard={(theme) => (
            <article key={theme.id} className="gallery-card">
              <div className="gallery-card__preview">
                <ScaledPreview width={A4_SHEET.width} height={A4_SHEET.height} fitWidth={THUMB_WIDTH}>
                  <GridFlyerCanvas data={sampleGrid(theme.id)} brand={shownBrand} />
                </ScaledPreview>
              </div>
              <h3 className="gallery-card__name">{theme.name}</h3>
              <p className="gallery-card__description">{theme.description}</p>
              <div className="gallery-card__actions">
                <Link className="btn btn--primary btn--sm" to={`/grid?template=${theme.id}`} aria-label={`Use the ${theme.name} theme for a product grid`}>Use</Link>
              </div>
            </article>
          )}
        />

        {nothing ? (
          <div className="empty-state gallery-section">
            <strong>No templates match “{query.trim()}”.</strong>
            <span>Try a shorter word, or clear the search.</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
