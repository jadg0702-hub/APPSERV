import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import type { BusinessFull, SessionUser } from '../../lib/types';
import { PLANS } from '../../lib/categories';
import { resetDemo } from '../../lib/demoApi';
import { waLink } from '../../lib/whatsapp';
import { BusinessForm } from './BusinessForm';

// Número de WhatsApp de Cerquita para vender planes (cambialo por el tuyo).
const CERQUITA_WHATSAPP = '50370000000';

export function Settings({ biz, user, onChange }: { biz: BusinessFull; user: SessionUser; onChange: () => void }) {
  return (
    <main className="page" style={{ maxWidth: 640 }}>
      <div className="card">
        <h3>Tu enlace para clientes</h3>
        <p className="muted">Compartilo en Instagram, Facebook o WhatsApp para que te reserven directo.</p>
        <Link to={`/c/${biz.id}`} className="ellipsis">{location.origin}/c/{biz.id}</Link>
        <button className="btn ghost sm" onClick={() => navigator.clipboard?.writeText(`${location.origin}/c/${biz.id}`)}>Copiar enlace</button>
      </div>

      <BusinessForm biz={biz} onSaved={onChange} />

      <div className="card">
        <h3>Planes</h3>
        {PLANS.map((p) => (
          <div key={p.id} className="option" style={{ cursor: 'default' }}>
            <div className="grow">
              <b>{p.name} · {p.price}</b>
              <div className="muted small">{p.features.join(' · ')}</div>
            </div>
            {biz.plan === p.id ? <span className="badge green">Tu plan</span> : (
              <a className="btn sm ghost" target="_blank" rel="noreferrer" href={waLink(CERQUITA_WHATSAPP, `Hola, quiero el plan ${p.name} para ${biz.name}.`)}>Pedir</a>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <span className="muted">Sesión: {user.email}</span>
        <button className="btn ghost" onClick={() => api.signOut()}>Salir</button>
        {api.mode === 'demo' && (
          <button className="btn danger" onClick={() => { resetDemo(); location.reload(); }}>Reiniciar datos de demo</button>
        )}
      </div>
    </main>
  );
}
