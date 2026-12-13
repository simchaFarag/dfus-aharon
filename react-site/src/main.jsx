import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StoreProvider } from './store.jsx';
import { loadCatalogPatch } from './catalog.js';
import App from './App.jsx';
import './styles.css';

// קודם טוענים את המוצרים והמחירים שעודכנו בעמוד הניהול
loadCatalogPatch().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <StoreProvider>
        <App />
      </StoreProvider>
    </StrictMode>,
  );
});
