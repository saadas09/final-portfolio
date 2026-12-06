import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './studio.css';
import { startStartup } from './features/hero/startup';
startStartup();
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

import './skyfold.css';
import './screen-experience.css';
import './tunnel-portfolio.css';
