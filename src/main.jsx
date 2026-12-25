import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { applySiteSettings, loadCachedSettings, refreshSiteSettings } from './lib/siteTheme.js';
import './styles/site.css';

// Apply the last-known background colour before first paint, then refresh it in the background.
applySiteSettings(loadCachedSettings());
refreshSiteSettings();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
