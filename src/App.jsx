import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navigation from './components/Navigation.jsx';
import { BrandProvider, BrandSettingsDialog, ErrorBoundary, ToastProvider } from './components/ui/index.js';
import './App.css';

const SingleFlyer = lazy(() => import('./pages/SingleFlyer.jsx'));
const GridFlyer = lazy(() => import('./pages/GridFlyer.jsx'));
const SheetFlyer = lazy(() => import('./pages/SheetFlyer.jsx'));
const TemplateGallery = lazy(() => import('./pages/TemplateGallery.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function PageLoading() {
  return (
    <div className="loading-state" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>Loading…</span>
    </div>
  );
}

/** /grid2x2 was the sheet's first address; old links keep working, query string included. */
function SheetRedirect() {
  const location = useLocation();
  return <Navigate to={{ pathname: '/sheet', search: location.search }} replace />;
}

function Shell() {
  const location = useLocation();
  return (
    <div className="app-shell">
      <Navigation />
      <main className="app-main">
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/" element={<SingleFlyer />} />
              <Route path="/grid" element={<GridFlyer />} />
              <Route path="/sheet" element={<SheetFlyer />} />
              <Route path="/grid2x2" element={<SheetRedirect />} />
              <Route path="/templates" element={<TemplateGallery />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <BrandSettingsDialog />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrandProvider>
          <BrowserRouter>
            <Shell />
          </BrowserRouter>
        </BrandProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
