import { useState } from 'react';
import { api, friendlyError } from '../../lib/api';
import type { Business, BusinessInput, Category } from '../../lib/types';
import { CATEGORIES, categoryInfo } from '../../lib/categories';
import { getLocation } from '../../lib/geo';

const EMPTY: BusinessInput = {
  name: '', category: 'salon', description: '', address: '', lat: null, lng: null, whatsapp: '',
  deposit_amount: 0, payment_info: '', min_notice_minutes: 60, max_days_ahead: 14, buffer_minutes: 0, slot_step_minutes: 30,
};

export function BusinessForm({ biz, onSaved }: { biz?: Business; onSaved: () => void }) {
  const [f, setF] = useState<BusinessInput>(() => {
    if (!biz) return EMPTY;
    const { id: _i, owner_id: _o, plan: _p, active: _a, ...rest } = biz as Business & Record<string, unknown>;
    void _i; void _o; void _p; void _a;
    const clean = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, (rest as Record<string, unknown>)[k]]));
    return clean as unknown as BusinessInput;
  });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [locMsg, setLocMsg] = useState('');
  const set = <K extends keyof BusinessInput>(k: K, v: BusinessInput[K]) => setF((x) => ({ ...x, [k]: v }));

  const useMyLocation = async () => {
    setLocMsg('Buscando…');
    const l = await getLocation();
    if (l) {
      setF((x) => ({ ...x, lat: Number(l.lat.toFixed(6)), lng: Number(l.lng.toFixed(6)) }));
      setLocMsg('Listo, guardamos la ubicación.');
    } else setLocMsg('No pudimos leer la ubicación. Revisá el permiso de ubicación del navegador.');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOk('');
    if (f.name.trim().length < 2) return setError('Escribí el nombre del comercio.');
    if (f.whatsapp.replace(/\D/g, '').length < 8) return setError('Escribí el WhatsApp del comercio.');
    setBusy(true);
    try {
      if (biz) {
        await api.updateBusiness(biz.id, f);
        setOk('Cambios guardados.');
      } else {
        const created = await api.createBusiness(f);
        const hours = [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start_time: '08:00', end_time: '17:00' }));
        await api.saveStaff({ business_id: created.id, name: categoryInfo(f.category).agenda + ' 1', active: true, sort: 0 }, hours);
      }
      onSaved();
    } catch (err) {
      console.error(err);
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="stack" onSubmit={submit}>
      <div className="card">
        <h3>Datos del comercio</h3>
        <div className="field">
          <label htmlFor="bn">Nombre</label>
          <input id="bn" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Ej.: Salón Bella" />
        </div>
        <div className="field">
          <label htmlFor="bc">Tipo de comercio</label>
          <select id="bc" value={f.category} onChange={(e) => set('category', e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bw">WhatsApp del comercio</label>
          <input id="bw" inputMode="tel" value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} placeholder="7000 0000" />
        </div>
        <div className="field">
          <label htmlFor="bd">Descripción corta</label>
          <input id="bd" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Ej.: Cortes, tintes y peinados" />
        </div>
        <div className="field">
          <label htmlFor="ba">Dirección</label>
          <input id="ba" value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Ej.: Col. Escalón, San Salvador" />
        </div>
        <div className="stack">
          <span className="label">Ubicación en el mapa</span>
          <span className="hint">
            {f.lat != null ? `Guardada (${f.lat}, ${f.lng}).` : 'Sin ubicación: tus clientes no te verán por cercanía.'} Usá este botón estando en el local.
          </span>
          <button type="button" className="btn ghost sm" onClick={useMyLocation}>Usar mi ubicación actual</button>
          {locMsg && <span className="hint">{locMsg}</span>}
        </div>
      </div>

      <div className="card">
        <h3>Anticipo (opcional)</h3>
        <div className="field">
          <label htmlFor="dep">Monto del anticipo en dólares (0 = no pedir)</label>
          <input id="dep" type="number" min={0} step="0.5" inputMode="decimal" value={f.deposit_amount} onChange={(e) => set('deposit_amount', Number(e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="pi">Cómo te pagan</label>
          <textarea id="pi" value={f.payment_info} onChange={(e) => set('payment_info', e.target.value)} placeholder="Ej.: Tigo Money 7000-0000 a nombre de Ana López, o transferencia Banco Agrícola cuenta 000-000000-0" />
        </div>
      </div>

      <div className="card">
        <h3>Reglas para reservar</h3>
        <div className="grid2">
          <div className="field">
            <label htmlFor="mn">Anticipación mínima</label>
            <select id="mn" value={f.min_notice_minutes} onChange={(e) => set('min_notice_minutes', Number(e.target.value))}>
              {[0, 30, 60, 120, 240, 720, 1440].map((m) => <option key={m} value={m}>{m === 0 ? 'Ninguna' : m < 60 ? `${m} min` : m < 1440 ? `${m / 60} h` : '1 día'}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="md">Días hacia adelante</label>
            <select id="md" value={f.max_days_ahead} onChange={(e) => set('max_days_ahead', Number(e.target.value))}>
              {[3, 7, 14, 21, 30].map((d) => <option key={d} value={d}>{d} días</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="bf">Descanso entre citas</label>
            <select id="bf" value={f.buffer_minutes} onChange={(e) => set('buffer_minutes', Number(e.target.value))}>
              {[0, 5, 10, 15, 30].map((m) => <option key={m} value={m}>{m === 0 ? 'Ninguno' : `${m} min`}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="st">Ofrecer horas cada</label>
            <select id="st" value={f.slot_step_minutes} onChange={(e) => set('slot_step_minutes', Number(e.target.value))}>
              {[15, 30, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {ok && <div className="ok">{ok}</div>}
      <button className="btn mango block" disabled={busy}>{busy ? 'Guardando…' : biz ? 'Guardar cambios' : 'Crear mi comercio'}</button>
    </form>
  );
}
