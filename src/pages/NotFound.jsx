import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="not-found">
      <p className="not-found__code" aria-hidden="true">404</p>
      <h1 className="page__title">Page not found</h1>
      <p className="not-found__text">This address does not match any part of Flyer Studio. Your saved flyers are safe.</p>
      <div className="panel__actions">
        <Link to="/" className="btn btn--primary">Open the flyer editor</Link>
        <Link to="/templates" className="btn btn--secondary">Browse templates</Link>
      </div>
    </div>
  );
}
