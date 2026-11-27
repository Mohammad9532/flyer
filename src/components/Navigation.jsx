import { Link, NavLink } from 'react-router-dom';
import { Grid3x3, LayoutTemplate, Megaphone, RectangleVertical, Scissors, Store } from 'lucide-react';
import { useBrand } from '../hooks/useBrand.js';
import { Button } from './ui/Button.jsx';

const LINKS = [
  { to: '/', label: 'Single flyer', icon: RectangleVertical, end: true },
  { to: '/grid', label: 'Product grid', icon: Grid3x3 },
  { to: '/sheet', label: 'Talker sheet', icon: Scissors },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
];

export default function Navigation() {
  const { brand, openSettings } = useBrand();
  const storeName = brand.storeName.trim();

  return (
    <header className="app-header">
      <Link to="/" className="app-brand" aria-label="Flyer Studio home">
        <img src="/favicon.svg" alt="" />
        <span>Flyer Studio</span>
      </Link>
      <nav className="app-nav" aria-label="Editors">
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className="app-nav__link" title={link.label}>
            <link.icon size={16} aria-hidden="true" />
            <span className="app-nav__label">{link.label}</span>
          </NavLink>
        ))}
        {/* Standalone page in public/, outside the router: needs a full page load. */}
        <a href="/grand-opening-single.html" className="app-nav__link" title="Grand opening flyers">
          <Megaphone size={16} aria-hidden="true" />
          <span className="app-nav__label">Grand opening</span>
        </a>
      </nav>
      <div className="app-header__actions">
        <Button icon={<Store size={16} />} onClick={openSettings} aria-label="Brand settings" title="Store name, logo, currency and other brand settings">
          <span className="hide-sm">{storeName || 'Brand settings'}</span>
          <span className="show-sm">Brand</span>
        </Button>
      </div>
    </header>
  );
}
