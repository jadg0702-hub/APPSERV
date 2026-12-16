import { useState } from 'react';
import { api, friendlyError } from '../../lib/api';
import type { BusinessFull, Service } from '../../lib/types';
import { money } from '../../lib/whatsapp';
import { Sheet } from '../../components/Sheet';
import { IconPlus } from '../../components/Icons';

const DURATIONS = [15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240];

export function Services({ biz, onChange }: { biz: BusinessFull; onChange: () => void }) {
  const [edit, setEdit] = useState<Partial<Service> | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!edit) return;
    if (!edit.name?.trim()) return setError('Escribí el nombre del servicio.');
    setBusy(true);
    setError('');
    try {
      await api.saveService({
        id: edit.id, business_id: biz.id, name: edit.name.trim(), duration_minutes: edit.duration_minutes ?? 30,
        price: Number(edit.price) || 0, active: edit.active ?? true, sort: edit.sort ?? biz.services.length,
      });
      setEdit(null);
      onChange();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page" style={{ maxWidth: 640 }}>
      <div className="row between">
        <h2>Servicios</h2>
        <button className="btn sm mango" onClick={() => { setError(''); setEdit({ duration_minutes: 30, price: 0, active: true }); }}>
          <IconPlus size={18} />Agregar
        </button>
      </div>
      <p className="muted">Lo que tus clientes pueden reservar. La duración sirve para apartar el tiempo correcto en tu agenda.</p>
      {biz.services.length === 0 && <div className="empty">Agregá tu primer servicio, por ejemplo "Corte" de 30 minutos.</div>}
      {biz.services.map((s) => (
        <button key={s.id} className="option" onClick={() => { setError(''); setEdit(s); }}>
          <div className="grow">
            <b>{s.name}</b>
            <div className="muted small">{s.duration_minutes} min{!s.active && ' · oculto'}</div>
          </div>
          <b>{money(s.price)}</b>
        </button>
      ))}

      {edit && (
        <Sheet title={edit.id ? 'Editar servicio' : 'Nuevo servicio'} onClose={() => setEdit(null)}>
          <div className="field">
            <label htmlFor="sn">Nombre</label>
            <input id="sn" value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Ej.: Corte de dama" />
          </div>
          <div className="grid2">
            <div className="field">
              <label htmlFor="sd">Duración</label>
              <select id="sd" value={edit.duration_minutes} onChange={(e) => setEdit({ ...edit, duration_minutes: Number(e.target.value) })}>
                {DURATIONS.map((d) => <option key={d} value={d}>{d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60} min` : ''}`}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="sp">Precio ($)</label>
              <input id="sp" type="number" min={0} step="0.25" inputMode="decimal" value={edit.price ?? 0} onChange={(e) => setEdit({ ...edit, price: Number(e.target.value) })} />
            </div>
          </div>
          <label className="row">
            <input type="checkbox" checked={edit.active ?? true} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} style={{ width: 22, height: 22 }} />
            Mostrar a los clientes
          </label>
          {error && <div className="error">{error}</div>}
          <button className="btn mango block" disabled={busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </Sheet>
      )}
    </main>
  );
}
