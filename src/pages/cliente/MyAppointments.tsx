import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, friendlyError } from '../../lib/api';
import type { MyAppointment } from '../../lib/types';
import { getTokens } from '../../lib/myTokens';
import { formatDateTime } from '../../lib/time';
import { money, waLink } from '../../lib/whatsapp';
import { TabBar } from '../../components/TabBar';
import { IconWhatsApp } from '../../components/Icons';
import { StatusBadge } from '../../components/StatusBadge';

export function MyAppointments() {
  const [list, setList] = useState<MyAppointment[] | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setList(await api.myAppointments(getTokens()));
    } catch (e) {
      setError(friendlyError(e));
      setList([]);
    }
  };
  useEffect(() => { load(); }, []);

  const cancel = async (a: MyAppointment) => {
    if (!window.confirm(`¿Cancelar tu cita en ${a.business_name}?`)) return;
    try {
      await api.cancelMine(a.customer_token);
      await load();
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  const now = Date.now();
  const upcoming = (list ?? []).filter((a) => new Date(a.ends_at).getTime() >= now && a.status !== 'cancelada');
  const past = (list ?? []).filter((a) => !upcoming.includes(a)).reverse();

  const Item = ({ a }: { a: MyAppointment }) => {
    const canCancel = ['pendiente', 'confirmada'].includes(a.status) && new Date(a.starts_at).getTime() > now;
    return (
      <div className="card">
        <div className="row between">
          <Link to={`/c/${a.business_id}`}><h3>{a.business_name}</h3></Link>
          <StatusBadge status={a.status} />
        </div>
        <span>{a.service_name} · {money(a.price)} · con {a.staff_name}</span>
        <b>{formatDateTime(a.starts_at)}</b>
        {a.deposit_status === 'pendiente' && a.status !== 'cancelada' && (
          <div className="notice">Falta el anticipo de {money(a.deposit_amount)}. {a.payment_info}</div>
        )}
        {a.deposit_status === 'recibido' && <span className="badge green">Anticipo recibido</span>}
        {canCancel && (
          <div className="row">
            {a.business_whatsapp && (
              <a className="btn sm ghost" href={waLink(a.business_whatsapp, `Hola, tengo una cita de ${a.service_name} el ${formatDateTime(a.starts_at)}.`)} target="_blank" rel="noreferrer">
                <IconWhatsApp size={18} />Escribir
              </a>
            )}
            <button className="btn sm danger" onClick={() => cancel(a)}>Cancelar</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="app">
        <header className="top"><h1 style={{ color: '#fff' }}>Mis citas</h1></header>
        <main className="page">
          {error && <div className="error">{error}</div>}
          {!list && <div className="spinner" aria-label="Cargando" />}
          {list && list.length === 0 && (
            <div className="empty stack">
              <p>Todavía no tenés citas en este celular.</p>
              <Link className="btn mango" to="/">Buscar un servicio</Link>
            </div>
          )}
          {upcoming.length > 0 && <h2>Próximas</h2>}
          {upcoming.map((a) => <Item key={a.id} a={a} />)}
          {past.length > 0 && <h2>Anteriores</h2>}
          {past.map((a) => <Item key={a.id} a={a} />)}
        </main>
      </div>
      <TabBar />
    </>
  );
}
