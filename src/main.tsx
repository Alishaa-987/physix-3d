import React from 'react';
import ReactDOM from 'react-dom/client';
import { Fieldbook } from './fieldbook/Fieldbook';
import './styles.css';
import './fieldbook/paper.css';
import './fieldbook/discover.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Fieldbook />
  </React.StrictMode>,
);
