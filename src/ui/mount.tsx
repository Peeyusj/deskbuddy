import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { Tooltip } from 'radix-ui';
import { bootTheme } from './theme';

/** Shared page bootstrap: theme first (no flash), then React with the tooltip provider. */
export function mount(App: ComponentType) {
  bootTheme();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Tooltip.Provider delayDuration={300} skipDelayDuration={200}>
        <App />
      </Tooltip.Provider>
    </StrictMode>,
  );
}
