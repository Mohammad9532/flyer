import { Component } from 'react';
import { RotateCcw, Trash2, TriangleAlert } from 'lucide-react';
import { clearAll } from '../../lib/storage.js';
import { Button } from './Button.jsx';

/**
 * Catches render errors so one broken component cannot blank the app.
 *
 * <ErrorBoundary>…routes…</ErrorBoundary>
 *   Full-page fallback with "Reload" and a two-step "Reset saved data".
 *
 * <ErrorBoundary compact label="Preview unavailable">…thumbnail…</ErrorBoundary>
 *   Small inline placeholder; use around previews and other optional pieces.
 *
 * resetKey: when this value changes the boundary clears its error and renders
 *   its children again (pass the route path or the template id).
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, confirmReset: false, resetting: false };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previousProps) {
    if (this.state.error && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null, confirmReset: false });
    }
  }

  handleReset = async () => {
    if (!this.state.confirmReset) {
      this.setState({ confirmReset: true });
      return;
    }
    this.setState({ resetting: true });
    await clearAll();
    window.location.reload();
  };

  render() {
    const { error, confirmReset, resetting } = this.state;
    if (!error) return this.props.children;

    if (this.props.compact) {
      return (
        <div className="error-compact" role="img" aria-label={this.props.label || 'Could not display this item'}>
          <TriangleAlert size={18} aria-hidden="true" />
          <span>{this.props.label || 'Unavailable'}</span>
        </div>
      );
    }

    return (
      <div className="error-page" role="alert">
        <TriangleAlert size={40} className="error-page__icon" aria-hidden="true" />
        <h1 className="error-page__title">Something went wrong</h1>
        <p className="error-page__text">
          The editor hit an unexpected problem. Reloading usually fixes it. If the page keeps
          failing, the saved data may be damaged: resetting erases every saved flyer and the
          brand settings in this browser.
        </p>
        {error?.message ? <pre className="error-page__detail">{String(error.message)}</pre> : null}
        <div className="error-page__actions">
          <Button variant="primary" icon={<RotateCcw size={16} />} onClick={() => window.location.reload()}>Reload</Button>
          <Button variant="danger" icon={<Trash2 size={16} />} loading={resetting} onClick={this.handleReset}>
            {confirmReset ? 'Click again to erase saved data' : 'Reset saved data'}
          </Button>
        </div>
      </div>
    );
  }
}
