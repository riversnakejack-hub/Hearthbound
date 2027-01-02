import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { askBrowserToKeepSaves } from './ui/keepSaves';
import { applyScreenSettings } from './render/screenSettings';

// Conditionally load modern tooltip/popover polyfills only when native browser support is missing
async function initProgressivePolyfills() {
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    await import('@oddbird/popover-polyfill');
  }
  if (!('interestForElement' in HTMLButtonElement.prototype)) {
    await import('interestfor');
  }
  if (!CSS.supports('anchor-name: --a')) {
    await import('@oddbird/css-anchor-positioning');
  }
}

void initProgressivePolyfills();

window.addEventListener('error', (ev) => {
  const root = document.getElementById('root');
  if (root && !root.innerHTML) {
    root.textContent = `Global Error: ${ev.message} (${ev.filename}:${ev.lineno})`;
  }
});

class RootErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state: { error: string | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error: error.stack || error.message || String(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Hearthbound RootErrorBoundary]', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            padding: 24,
            color: '#ffd9d4',
            background: '#1c1210',
            fontFamily: 'monospace',
            whiteSpace: 'pre-wrap',
            minHeight: '100vh',
          }}
        >
          <h2>Hearthbound Runtime Error</h2>
          <pre>{this.state.error}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

async function start() {
  applyScreenSettings();
  askBrowserToKeepSaves();
  // Ready-made heroes for tests. Has to be in place before the game looks for a save
  if (import.meta.env.DEV && window.location.search.includes('preset=')) (await import('./dev/presetStart')).installPreset();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RootErrorBoundary>
        <App />
      </RootErrorBoundary>
    </StrictMode>,
  );
}

void start();
