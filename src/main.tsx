import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { UiIconProvider } from '@/assets/svg';
import { installUiTooltips } from '@/lib/uiTooltips';
import { loadUnderlyings } from './lib/underlyings';
import { dismissBootSplash, settleWithin } from './lib/bootstrap';
import '@/styles/oi-design-tokens.css';
import '@/styles/index.css';
import '@/styles/ui-inputs.css';
import '@/styles/ui-chart-canvas-8k.css';
import '@/styles/ui-theme.css';
import '@/styles/ui-chain-prototype-theme.css';
import '@/styles/ui-prototype-system.css';
import '@/styles/ui-colour-system.css';
import '@/styles/ui-market-semantics.css';
import '@/styles/ui-icons.css';
import '@/styles/ui-brand.css';
import '@/styles/ui-typography.css';
import '@/styles/ui-precision-edge.css';
import '@/styles/ui-accordions.css';
import '@/styles/ui-gaps.css';
import '@/styles/ui-widget-frames.css';
import '@/styles/option-chain-premium.css';
import '@/styles/ui-index-market-strip.css';
import '@/styles/ui-chain-grid-finish.css';
import '@/styles/ui-motion.css';
import '@/styles/ui-apple-finish.css';
import '@/styles/ui-data-surface-finish.css';
import '@/styles/ui-selection-pills.css';
import '@/styles/ui-selection-surfaces.css';
import '@/styles/ui-phone-polish.css';
import '@/styles/ui-wide-screen.css';
import '@/styles/ui-tool-rhythm.css';
import '@/styles/ui-box-system.css';
import '@/styles/ui-tooltip.css';
// Last: the mrchartist.com type and colour (fonts, ink, up/down, borders).
import '@/styles/website-brand.css';

// The theme: the reader's saved choice, else light.
let theme: 'light' | 'dark' = 'light';
try {
  const saved = localStorage.getItem('preferredTheme');
  if (saved === 'light' || saved === 'dark') theme = saved;
} catch { /* storage blocked: the system's theme stands */ }
document.documentElement.dataset.theme = theme;
document.documentElement.style.colorScheme = theme;

// The registry is resolved before mounting, but never holds the page hostage.
settleWithin(loadUnderlyings()).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <UiIconProvider>
        <App />
      </UiIconProvider>
    </StrictMode>,
  );
  dismissBootSplash();
  installUiTooltips();
});
