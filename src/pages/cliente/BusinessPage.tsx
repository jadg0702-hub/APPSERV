import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, friendlyError } from '../../lib/api';
import type { BusinessFull, Busy } from '../../lib/types';
import { categoryInfo } from '../../lib/categories';
import { mapsLink } from '../../lib/geo';
import { computeSlots, rangeForDays, type Slot } from '../../lib/slots';
import { addDays, dayKey, formatDateTime, formatDay, formatDayShort, formatTime } from '../../lib/time';
import { money, waLink } from '../../lib/whatsapp';
import { addToken, getProfile, saveProfile } from '../../lib/myTokens';
import { Avatar } from '../../components/Avatar';
import { IconBack, IconCheck, IconClock, IconPin, IconWhatsApp } from '../../components/Icons';
import { Sheet } from '../../components/Sheet';
import { DemoNotice } from '../../components/DemoNotice';

export function BusinessPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [b, setB] = useState<BusinessFull | null | undefined>(undefined);
  const [busy, setBusy] = useState<Busy[]>([]);
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState<string | null>(null);
  const [day, setDay] = useState(dayKey(new Date()));
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState(getProfile());
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ token: string; slot: Slot } | null>(null);
  const [open, setOpen] = useState(false);

  const loadBusy = useCallback(async (biz: BusinessFull) => {
    const [from, to] = rangeForDays(dayKey(new Date()), biz.max_days_ahead + 1);
    setBusy(await api.getBusy([biz.id], from, to));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const biz = await api.getBusiness(id);
        setB(biz);
        if (biz) {
          const first = biz.services.find((s) => s.active);
          if (first) setServiceId(first.id);
          await loadBusy(biz);
        }
      } catch (e) {
        console.error(e);
        setB(null);
      }
    })();
  }, [id, loadBusy]);

  const service = b?.services.find((s) => s.id === serviceId);
  const activeStaff = b?.staff.filter((s) => s.active) ?? [];
  const days = useMemo(() => {
    if (!b) return [];
    const today = dayKey(new Date());
    return Array.from({ length: Math.min(b.max_days_ahead, 21) + 1 }, (_, i) => addDays(today, i));
  }, [b]);

  const slots = useMemo(
    () => (b && service ? computeSlots({ rules: b, staff: b.staff, service, busy, day, staffId }) : []),
    [b, service, busy, day, staffId],
  );

  useEffect(() => setSlot(null), [serviceId, staffId, day]);

  if (b === undefined) return <div className="app"><div className="spinner" aria-label="Cargando" /></div>;
  if (b === null)
    return (
      <div className="app page">
        <p>No encontramos este comercio.</p>
        <Link className="btn" to="/">Volver al inicio</Link>
      </div>
    );

  const info = categoryInfo(b.category);
  const staffName = (sid: string) => b.staff.find((s) => s.id === sid)?.name ?? '';

  const confirm = async () => {
    if (!slot || !service) return;
    setError('');
    if (form.name.trim().length < 2) return setError('Escribí tu nombre.');
    if (form.phone.replace(/\D/g, '').length < 8) return setError('Escribí tu número de WhatsApp (8 dígitos).');
    setSending(true);
    try {
      const r = await api.book({
        business_id: b.id, staff_id: slot.staff_id, service_id: service.id, starts_at: slot.start.toISOString(),
        name: form.name, phone: form.phone, notes,
      });
      saveProfile(form);
      addToken(r.customer_token);
      setDone({ token: r.customer_token, slot });
    } catch (e) {
      setError(friendlyError(e));
      loadBusy(b);
    } finally {
      setSending(false);
    }
  };

  const waText = done && service
    ? `Hola ${b.name}, soy ${form.name}. Reservé ${service.name} con ${staffName(done.slot.staff_id)} para ${formatDateTime(done.slot.start).replace(/^(Hoy|Mañana)/, (w) => w.toLowerCase())} desde Cerquita.` +
      (b.deposit_amount > 0 ? ` Te mando el comprobante del anticipo de ${money(b.deposit_amount)}.` : '')
    : '';

  return (
    <div className="app" style={{ paddingBottom: 110 }}>
      <header className="top">
        <div className="top-row">
          <button className="icon-btn" onClick={() => (history.length > 1 ? navigate(-1) : navigate('/'))} aria-label="Regresar">
            <IconBack size={24} />
          </button>
          <span className="badge mango">{info.label}</span>
        </div>
        <div className="biz-head">
          <Avatar name={b.name} lg />
          <div className="grow">
            <h1 style={{ color: '#fff', fontSize: 24 }}>{b.name}</h1>
            <p className="muted">{b.address}</p>
          </div>
        </div>
        {b.description && <p className="muted">{b.description}</p>}
        <div className="row">
          {b.whatsapp && (
            <a className="btn sm mango" href={waLink(b.whatsapp, `Hola ${b.name}, te escribo desde Cerquita.`)} target="_blank" rel="noreferrer">
              <IconWhatsApp size={18} />WhatsApp
            </a>
          )}
          <a className="btn sm ghost" href={mapsLink(b.lat, b.lng, b.address)} target="_blank" rel="noreferrer">
            <IconPin size={18} />Cómo llegar
          </a>
        </div>
      </header>

      <main className="page">
        <DemoNotice />
        <section className="stack">
          <h2>1. Elegí el servicio</h2>
          {b.services.filter((s) => s.active).map((s) => (
            <button key={s.id} className={'option' + (s.id === serviceId ? ' on' : '')} onClick={() => setServiceId(s.id)} aria-pressed={s.id === serviceId}>
              <div className="grow">
                <b>{s.name}</b>
                <div className="muted small row"><IconClock size={14} />{s.duration_minutes} min</div>
              </div>
              <b>{money(s.price)}</b>
            </button>
          ))}
          {!b.services.some((s) => s.active) && <p className="muted">Este comercio todavía no tiene servicios.</p>}
        </section>

        {activeStaff.length > 1 && (
          <section className="stack">
            <h2>2. ¿Con quién?</h2>
            <div className="chips">
              <button className={'chip' + (staffId === null ? ' on' : '')} onClick={() => setStaffId(null)}>Cualquiera</button>
              {activeStaff.map((s) => (
                <button key={s.id} className={'chip' + (staffId === s.id ? ' on' : '')} onClick={() => setStaffId(s.id)}>{s.name}</button>
              ))}
            </div>
          </section>
        )}

        <section className="stack">
          <h2>{activeStaff.length > 1 ? '3' : '2'}. Elegí día y hora</h2>
          <div className="days">
            {days.map((d) => {
              const f = formatDayShort(d);
              return (
                <button key={d} className={'day' + (d === day ? ' on' : '')} onClick={() => setDay(d)} aria-pressed={d === day} aria-label={formatDay(d)}>
                  <span>{d === days[0] ? 'Hoy' : f.wd}</span><b>{f.num}</b><span>{f.month}</span>
                </button>
              );
            })}
          </div>
          {slots.length ? (
            <div className="slots">
              {slots.map((s) => (
                <button key={s.start.getTime() + s.staff_id} className={'slot' + (slot?.start.getTime() === s.start.getTime() ? ' on' : '')} onClick={() => setSlot(s)}>
                  {formatTime(s.start)}
                </button>
              ))}
            </div>
          ) : (
            <p className="empty">No hay horas libres {formatDay(day).toLowerCase() === 'hoy' ? 'hoy' : 'ese día'}. Probá otro día.</p>
          )}
        </section>
      </main>

      {slot && service && (
        <div className="tabbar" style={{ padding: 12 }}>
          <div className="tabbar-inner">
            <button className="btn mango block" onClick={() => { setError(''); setOpen(true); }}>
              Reservar {formatDay(day)} {formatTime(slot.start)}
            </button>
          </div>
        </div>
      )}

      {open && slot && service && (
        <Sheet title={done ? '¡Cita reservada!' : 'Confirmá tu cita'} onClose={() => { setOpen(false); if (done) navigate('/mis-citas'); }}>
          <div className="card" style={{ boxShadow: 'none', border: '1px solid var(--line)' }}>
            <b>{service.name} · {money(service.price)}</b>
            <span className="muted">{b.name} · con {staffName(slot.staff_id)}</span>
            <span className="row"><IconClock size={16} />{formatDateTime(slot.start)} ({service.duration_minutes} min)</span>
          </div>

          {!done ? (
            <>
              <div className="field">
                <label htmlFor="nm">Tu nombre</label>
                <input id="nm" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="ph">Tu WhatsApp</label>
                <input id="ph" inputMode="tel" autoComplete="tel" placeholder="7000 0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="nt">Nota para el comercio (opcional)</label>
                <input id="nt" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: tengo el pelo largo" />
              </div>
              {b.deposit_amount > 0 && (
                <div className="notice">
                  Este comercio pide un anticipo de <b>{money(b.deposit_amount)}</b> para apartar la hora. Después de reservar te
                  decimos cómo pagarlo.
                </div>
              )}
              {error && <div className="error">{error}</div>}
              <button className="btn mango block" disabled={sending} onClick={confirm}>{sending ? 'Reservando…' : 'Confirmar reserva'}</button>
            </>
          ) : (
            <>
              <div className="ok row"><IconCheck />Tu hora quedó apartada. El comercio la va a confirmar.</div>
              {b.deposit_amount > 0 && (
                <div className="notice stack">
                  <b>Pagá el anticipo de {money(b.deposit_amount)}</b>
                  <span>{b.payment_info || 'Pedile los datos de pago al comercio por WhatsApp.'}</span>
                  <span>Luego mandá la foto del comprobante por WhatsApp.</span>
                </div>
              )}
              {b.whatsapp && (
                <a className="btn green block" href={waLink(b.whatsapp, waText)} target="_blank" rel="noreferrer">
                  <IconWhatsApp />{b.deposit_amount > 0 ? 'Enviar comprobante por WhatsApp' : 'Avisar por WhatsApp'}
                </a>
              )}
              <Link className="btn ghost block" to="/mis-citas">Ver mis citas</Link>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
