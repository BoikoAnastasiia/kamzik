import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@fontsource/playfair-display/latin-900.css';
import './index.css';
import { initAuth } from './sync/sync';
import './theme';

// The path scrolls to the next lesson itself; the browser must not put the old position back after a reload.
history.scrollRestoration = 'manual';

void initAuth();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
