import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, friendlyError } from '../../lib/api';
import type { Appointment, AppointmentStatus, Block, BusinessFull } from '../../lib/types';
import { categoryInfo } from '../../lib/categories';
import { addDays, atLocal, dayKey, formatDateTime, formatDay, formatMinutes, localMinutes, minutesToHHMM, parseTime, weekdayOf } from '../../lib/time';
import { money, waLink } from '../../lib/whatsapp';
import { Sheet } from '../../components/Sheet';
import { StatusBadge } from '../../components/StatusBadge';
import { IconBack, IconNext, IconPlus, IconWhatsApp } from '../../components/Icons';

const PPM = 1.4; // pixeles por minuto
const STEP = 30;

type NewState = { staff_id: string; time: string; kind: 'cita' | 'bloqueo' };

export function Agenda({ biz }: { biz: BusinessFull }) {
  const info = categoryInfo(biz.category);
  const [day, setDay] = useState(dayKey(new Date()));
  const [appts, setAppts] = useState<Appointment[] | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [selBlock, setSelBlock] = useState<Block | null>(null);
  const [creating, setCreating] = useState<NewState | null>(null);
  const [error, setError] = useState('');
  const [, tick] = useState(0);

  const staff = biz.staff.filter((s) => s.active);
  const wd = weekdayOf(day);

  const load = useCallback(async () => {
    const from = atLocal(day, 0);
    const to = atLocal(addDays(day, 1), 0);
    try {
      const [a, b] = await Promise.all([api.listAppointments(biz.id, from, to), api.listBlocks(biz.id, from, to)]);
      setAppts(a);
      setBlocks(b);
    } catch (e) {
      setError(friendlyError(e));
      setAppts([]);
    }
  }, [biz.id, day]);

  useEffect(() => { setAppts(null); load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => { tick((x) => x + 1); load(); }, 60000);
    return () => clearInterval(t);
  }, [load]);

  const [startMin, endMin] = useMemo(() => {
    const hrs = staff.flatMap((s) => s.hours.filter((h) => h.weekday === wd));
    if (!hrs.length) return [8 * 60, 18 * 60];
    const s = Math.min(...hrs.map((h) => parseTime(h.start_time)));
    const e = Math.max(...hrs.map((h) => parseTime(h.end_time)));
    return [Math.floor(s / 60) * 60, Math.ceil(e / 60) * 60];
  }, [staff, wd]);

  const live = (appts ?? []).filter((a) => a.status !== 'cancelada');
  const stats = {
    total: live.filter((a) => a.status !== 'no_vino').length,
    pending: live.filter((a) => a.status === 'pendiente').length,
    sales: live.filter((a) => a.status === 'llego').reduce((s, a) => s + Number(a.price), 0),
  };

  const isOpen = (staffId: string, min: number) =>
    !!biz.staff.find((s) => s.id === staffId)?.hours.some((h) => h.weekday === wd && parseTime(h.start_time) <= min && parseTime(h.end_time) > min);

  const height = (endMin - startMin) * PPM;
  const rows: number[] = [];
  for (let m = startMin; m < endMin; m += STEP) rows.push(m);
  const today = dayKey(new Date());
  const nowMin = localMinutes(new Date());

  const openNew = (staffId?: string, min?: number) => {
    let m = min;
    if (m == null) {
      m = day === today ? Math.ceil((nowMin + 1) / STEP) * STEP : startMin;
    }
    setError('');
    setCreating({ staff_id: staffId ?? staff[0]?.id ?? '', time: minutesToHHMM(Math.max(m, 0)), kind: 'cita' });
  };

  return (
    <main className="page">
      <div className="row between wrap">
        <div className="row">
          <button className="icon-btn" aria-label="Día anterior" onClick={() => setDay(addDays(day, -1))}><IconBack /></button>
          <div style={{ minWidth: 150, textAlign: 'center' }}>
            <h2>{formatDay(day)}</h2>
            {day !== today && <button className="link-btn" onClick={() => setDay(today)}>Ir a hoy</button>}
          </div>
          <button className="icon-btn" aria-label="Día siguiente" onClick={() => setDay(addDays(day, 1))}><IconNext /></button>
        </div>
        <button className="btn mango" onClick={() => openNew()} disabled={!staff.length}><IconPlus />Cita</button>
      </div>

      <div className="stats">
        <div className="stat"><span className="muted small">Citas</span><b>{stats.total}</b></div>
        <div className="stat"><span className="muted small">Por confirmar</span><b>{stats.pending}</b></div>
        <div className="stat"><span className="muted small">Ventas</span><b>{money(stats.sales)}</b></div>
      </div>

      {error && <div className="error">{error}</div>}
      {!staff.length && <div className="notice">Agregá al menos un {info.agenda.toLowerCase()} en la pestaña {info.agendas}.</div>}
      {!appts && <div className="spinner" aria-label="Cargando" />}

      {appts && staff.length > 0 && (
        <div className="agenda-wrap">
          <div className="agenda" style={{ gridTemplateColumns: `52px repeat(${staff.length}, minmax(140px, 1fr))` }}>
            <div className="agenda-col-head" />
            {staff.map((s) => <div key={s.id} className="agenda-col-head">{s.name}</div>)}

            <div style={{ position: 'relative', height }}>
              {rows.filter((m) => m % 60 === 0).map((m) => (
                <div key={m} className="agenda-time" style={{ position: 'absolute', top: m === startMin ? 9 : (m - startMin) * PPM, right: 0 }}>{formatMinutes(m).replace(':00', '')}</div>
              ))}
            </div>

            {staff.map((s) => (
              <div key={s.id} className="agenda-col" style={{ height }}>
                {rows.map((m) => {
                  const open = isOpen(s.id, m);
                  return (
                    <button
                      key={m}
                      className={'agenda-cell' + (open ? '' : ' closed')}
                      style={{ top: (m - startMin) * PPM, height: STEP * PPM }}
                      aria-label={open ? `Nueva cita con ${s.name} a las ${formatMinutes(m)}` : `${s.name} no trabaja a las ${formatMinutes(m)}`}
                      onClick={() => open && openNew(s.id, m)}
                      tabIndex={open ? 0 : -1}
                    />
                  );
                })}
                {blocks.filter((b) => b.staff_id === s.id).map((b) => {
                  const st = Math.max(localMinutes(new Date(b.starts_at)), startMin);
                  const en = Math.min(dayKey(new Date(b.ends_at)) !== day ? endMin : localMinutes(new Date(b.ends_at)), endMin);
                  return (
                    <button key={b.id} className="appt block" style={{ top: (st - startMin) * PPM, height: Math.max((en - st) * PPM - 2, 20) }} onClick={() => setSelBlock(b)}>
                      <b>Bloqueado</b>{b.reason}
                    </button>
                  );
                })}
                {live.filter((a) => a.staff_id === s.id).map((a) => {
                  const st = localMinutes(new Date(a.starts_at));
                  const en = localMinutes(new Date(a.ends_at));
                  return (
                    <button key={a.id} className={'appt ' + a.status} style={{ top: (st - startMin) * PPM, height: Math.max((en - st) * PPM - 2, 22) }} onClick={() => setSelected(a)}>
                      <b>{formatMinutes(st)} · {a.customer_name}</b>
                      {a.service_name}{a.source === 'app' ? ' · App' : ''}{a.deposit_status === 'pendiente' ? ' · falta anticipo' : ''}
                    </button>
                  );
                })}
                {day === today && nowMin >= startMin && nowMin <= endMin && (
                  <div className="now-line" style={{ top: (nowMin - startMin) * PPM }} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {appts && live.length === 0 && staff.length > 0 && (
        <p className="muted" style={{ textAlign: 'center' }}>No hay citas este día. Tocá una hora libre para agregar una cita o bloquear.</p>
      )}

      {creating && (
        <NewSheet biz={biz} day={day} state={creating} onClose={() => setCreating(null)} onSaved={() => { setCreating(null); load(); }} />
      )}
      {selected && (
        <ApptSheet biz={biz} appt={selected} onClose={() => setSelected(null)} onSaved={() => { setSelected(null); load(); }} />
      )}
      {selBlock && (
        <Sheet title="Hora bloqueada" onClose={() => setSelBlock(null)}>
          <p>{formatDateTime(selBlock.starts_at)} a {formatMinutes(localMinutes(new Date(selBlock.ends_at)))}</p>
          {selBlock.reason && <p className="muted">{selBlock.reason}</p>}
          <button className="btn danger block" onClick={async () => { await api.deleteBlock(selBlock.id); setSelBlock(null); load(); }}>Quitar bloqueo</button>
        </Sheet>
      )}
    </main>
  );
}

function NewSheet({ biz, day, state, onClose, onSaved }: { biz: BusinessFull; day: string; state: NewState; onClose: () => void; onSaved: () => void }) {
  const info = categoryInfo(biz.category);
  const services = biz.services.filter((s) => s.active);
  const [kind, setKind] = useState(state.kind);
  const [staffId, setStaffId] = useState(state.staff_id);
  const [time, setTime] = useState(state.time);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? '');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [until, setUntil] = useState(minutesToHHMM(parseTime(state.time) + 60));
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError('');
    const start = atLocal(day, parseTime(time));
    setBusy(true);
    try {
      if (kind === 'cita') {
        const svc = biz.services.find((s) => s.id === serviceId);
        if (!svc) throw new Error('Elegí un servicio');
        if (name.trim().length < 2) { setBusy(false); return setError('Escribí el nombre del cliente.'); }
        await api.createAppointment({
          business_id: biz.id, staff_id: staffId, service_id: svc.id, service_name: svc.name, price: svc.price,
          customer_name: name.trim(), customer_phone: phone.trim(), notes, starts_at: start.toISOString(),
          ends_at: new Date(start.getTime() + svc.duration_minutes * 60000).toISOString(),
          status: 'confirmada', deposit_status: 'no_aplica', source: 'telefono',
        });
      } else {
        const end = atLocal(day, parseTime(until));
        if (end <= start) { setBusy(false); return setError('La hora final debe ser después de la inicial.'); }
        await api.createBlock({ business_id: biz.id, staff_id: staffId, starts_at: start.toISOString(), ends_at: end.toISOString(), reason: reason.trim() });
      }
      onSaved();
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <Sheet title={kind === 'cita' ? 'Nueva cita' : 'Bloquear tiempo'} onClose={onClose}>
      <div className="seg" role="group">
        <button className={kind === 'cita' ? 'on' : ''} onClick={() => setKind('cita')}>Cita</button>
        <button className={kind === 'bloqueo' ? 'on' : ''} onClick={() => setKind('bloqueo')}>Bloquear</button>
      </div>
      <p className="muted">{formatDay(day)}</p>
      <div className="grid2">
        <div className="field">
          <label htmlFor="ns">{info.agenda}</label>
          <select id="ns" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            {biz.staff.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nt">{kind === 'cita' ? 'Hora' : 'Desde'}</label>
          <input id="nt" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>
      {kind === 'cita' ? (
        <>
          <div className="field">
            <label htmlFor="nsv">Servicio</label>
            <select id="nsv" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration_minutes} min · {money(s.price)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ncn">Cliente</label>
            <input id="ncn" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" />
          </div>
          <div className="field">
            <label htmlFor="ncp">WhatsApp (opcional)</label>
            <input id="ncp" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="7000 0000" />
          </div>
          <div className="field">
            <label htmlFor="ncx">Nota (opcional)</label>
            <input id="ncx" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </>
      ) : (
        <>
          <div className="field">
            <label htmlFor="nu">Hasta</label>
            <input id="nu" type="time" value={until} onChange={(e) => setUntil(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="nr">Motivo (opcional)</label>
            <input id="nr" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: Almuerzo" />
          </div>
        </>
      )}
      {error && <div className="error">{error}</div>}
      <button className="btn mango block" disabled={busy || (kind === 'cita' && !services.length)} onClick={save}>
        {busy ? 'Guardando…' : kind === 'cita' ? 'Guardar cita' : 'Bloquear'}
      </button>
      {kind === 'cita' && !services.length && <p className="hint">Primero agregá un servicio en la pestaña Servicios.</p>}
    </Sheet>
  );
}

function ApptSheet({ biz, appt, onClose, onSaved }: { biz: BusinessFull; appt: Appointment; onClose: () => void; onSaved: () => void }) {
  const [error, setError] = useState('');
  const staffName = biz.staff.find((s) => s.id === appt.staff_id)?.name ?? '';
  const when = formatDateTime(appt.starts_at);

  const update = async (patch: Partial<Appointment>) => {
    try {
      await api.updateAppointment(appt.id, patch);
      onSaved();
    } catch (e) {
      setError(friendlyError(e));
    }
  };
  const setStatus = (status: AppointmentStatus) => update({ status });

  const confirmMsg = `Hola ${appt.customer_name}, tu cita de ${appt.service_name} en ${biz.name} para ${when} quedó confirmada. ¡Te esperamos!`;
  const reminderMsg = `Hola ${appt.customer_name}, te recordamos tu cita de ${appt.service_name} en ${biz.name}: ${when}. Si no podés venir, avisanos por aquí, por favor.`;
  const active = appt.status === 'pendiente' || appt.status === 'confirmada';

  return (
    <Sheet title={appt.customer_name} onClose={onClose}>
      <div className="row wrap">
        <StatusBadge status={appt.status} />
        <span className="badge">{appt.source === 'app' ? 'Reservó en la app' : 'Agregada a mano'}</span>
        {appt.deposit_status === 'pendiente' && <span className="badge mango">Falta anticipo</span>}
        {appt.deposit_status === 'recibido' && <span className="badge green">Anticipo recibido</span>}
      </div>
      <div className="stack">
        <b>{appt.service_name} · {money(appt.price)}</b>
        <span>{when} · con {staffName}</span>
        {appt.customer_phone && <span className="muted">Tel. {appt.customer_phone}</span>}
        {appt.notes && <span className="muted">Nota: {appt.notes}</span>}
      </div>
      {error && <div className="error">{error}</div>}

      {appt.status === 'pendiente' && (
        <button className="btn blue block" onClick={() => setStatus('confirmada')}>Confirmar cita</button>
      )}
      {appt.deposit_status === 'pendiente' && (
        <button className="btn ghost block" onClick={() => update({ deposit_status: 'recibido' })}>Ya recibí el anticipo de {money(biz.deposit_amount)}</button>
      )}
      {appt.customer_phone && active && (
        <div className="grid2">
          <a className="btn green sm" href={waLink(appt.customer_phone, confirmMsg)} target="_blank" rel="noreferrer"><IconWhatsApp size={18} />Confirmar</a>
          <a className="btn green sm" href={waLink(appt.customer_phone, reminderMsg)} target="_blank" rel="noreferrer"><IconWhatsApp size={18} />Recordatorio</a>
        </div>
      )}
      {active && (
        <div className="grid2">
          <button className="btn ghost" onClick={() => setStatus('llego')}>Llegó</button>
          <button className="btn ghost" onClick={() => setStatus('no_vino')}>No vino</button>
        </div>
      )}
      {active && <button className="btn danger block" onClick={() => setStatus('cancelada')}>Cancelar cita</button>}
      {!active && appt.status !== 'cancelada' && (
        <button className="link-btn" onClick={() => setStatus('confirmada')}>Deshacer (volver a confirmada)</button>
      )}
    </Sheet>
  );
}
