import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { showSeasonalIcon } from '@/app/seasonalIcon';
import { openPortfolioFromLink } from '@/games/island/portfolio';
import '@/app/global.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

showSeasonalIcon();
openPortfolioFromLink(window.location.search);

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
