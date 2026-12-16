import { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import type { BusinessFull, SessionUser } from '../../lib/types';
import { TabBar } from '../../components/TabBar';
import { Login } from './Login';
import { BusinessForm } from './BusinessForm';
import { Agenda } from './Agenda';
import { Services } from './Services';
import { Team } from './Team';
import { Settings } from './Settings';
import { categoryInfo } from '../../lib/categories';

export function Panel() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  const [biz, setBiz] = useState<BusinessFull | null | undefined>(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    api.getUser().then(setUser);
    return api.onAuthChange(setUser);
  }, []);

  const reload = useCallback(async () => {
    setBiz(await api.myBusiness());
  }, []);

  useEffect(() => {
    if (user) reload();
    else if (user === null) setBiz(undefined);
  }, [user, reload]);

  let body;
  if (user === undefined || (user && biz === undefined)) body = <div className="spinner" aria-label="Cargando" />;
  else if (!user) body = <Login />;
  else if (!biz)
    body = (
      <div className="page">
        <h1>Registrá tu comercio</h1>
        <p className="muted">Llená estos datos y en 5 minutos tus clientes ya pueden reservar.</p>
        <BusinessForm onSaved={() => { reload(); navigate('/panel'); }} />
        <button className="link-btn" onClick={() => api.signOut()}>Salir</button>
      </div>
    );
  else {
    const info = categoryInfo(biz.category);
    const cls = ({ isActive }: { isActive: boolean }) => 'chip' + (isActive ? ' on' : '');
    body = (
      <>
        <header className="top">
          <div className="top-row">
            <div>
              <small>Mi comercio</small>
              <h1 style={{ color: '#fff', fontSize: 22 }}>{biz.name}</h1>
            </div>
            <span className="badge mango">Plan {biz.plan === 'gratis' ? 'Gratis' : biz.plan === 'negocio' ? 'Negocio' : 'Pro'}</span>
          </div>
          <nav className="panel-nav chips" aria-label="Secciones del panel">
            <NavLink to="/panel" end className={cls}>Agenda</NavLink>
            <NavLink to="/panel/servicios" className={cls}>Servicios</NavLink>
            <NavLink to="/panel/equipo" className={cls}>{info.agendas}</NavLink>
            <NavLink to="/panel/ajustes" className={cls}>Ajustes</NavLink>
          </nav>
        </header>
        <Routes>
          <Route index element={<Agenda biz={biz} />} />
          <Route path="servicios" element={<Services biz={biz} onChange={reload} />} />
          <Route path="equipo" element={<Team biz={biz} onChange={reload} />} />
          <Route path="ajustes" element={<Settings biz={biz} user={user} onChange={reload} />} />
        </Routes>
      </>
    );
  }

  return (
    <>
      <div className="app wide">{body}</div>
      <TabBar />
    </>
  );
}
