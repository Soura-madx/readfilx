import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { FxProvider } from './components/Fx.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <FxProvider>
        <App />
      </FxProvider>
    </BrowserRouter>
  </React.StrictMode>
);
