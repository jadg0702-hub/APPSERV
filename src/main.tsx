import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import { Home } from './pages/cliente/Home';
import { BusinessPage } from './pages/cliente/BusinessPage';
import { MyAppointments } from './pages/cliente/MyAppointments';
import { Panel } from './pages/panel/Panel';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/c/:id" element={<BusinessPage />} />
        <Route path="/mis-citas" element={<MyAppointments />} />
        <Route path="/panel/*" element={<Panel />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
