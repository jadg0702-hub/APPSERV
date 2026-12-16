import { useState } from 'react';
import { api, friendlyError } from '../../lib/api';
import type { BusinessFull, Staff, StaffHours } from '../../lib/types';
import { categoryInfo, PLAN_LIMITS } from '../../lib/categories';
import { WEEKDAYS, parseTime } from '../../lib/time';
import { Sheet } from '../../components/Sheet';
import { IconPlus } from '../../components/Icons';

type DayRow = { on: boolean; start: string; end: string };
const ORDER = [1, 2, 3, 4, 5, 6, 0];

function toRows(hours: StaffHours[]): DayRow[] {
  return Array.from({ length: 7 }, (_, wd) => {
    const h = hours.find((x) => x.weekday === wd);
    return { on: !!h, start: h?.start_time.slice(0, 5) ?? '08:00', end: h?.end_time.slice(0, 5) ?? '17:00' };
  });
}

function summary(hours: StaffHours[]) {
  if (!hours.length) return 'Sin horario';
  return ORDER.filter((d) => hours.some((h) => h.weekday === d))
    .map((d) => {
      const h = hours.find((x) => x.weekday === d)!;
      return `${WEEKDAYS[d].slice(0, 3)} ${h.start_time.slice(0, 5)}-${h.end_time.slice(0, 5)}`;
    })
    .join(' · ');
}

export function Team({ biz, onChange }: { biz: BusinessFull; onChange: () => void }) {
  const info = categoryInfo(biz.category);
  const [edit, setEdit] = useState<{ staff: Partial<Staff>; rows: DayRow[] } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const limit = PLAN_LIMITS[biz.plan]?.staff ?? 1;
  const activeCount = biz.staff.filter((s) => s.active).length;

  const save = async () => {
    if (!edit) return;
    const name = edit.staff.name?.trim();
    if (!name) return setError('Escribí un nombre.');
    const hours: StaffHours[] = [];
    for (let wd = 0; wd < 7; wd++) {
      const r = edit.rows[wd];
      if (!r.on) continue;
      if (parseTime(r.end) <= parseTime(r.start)) return setError(`Revisá el horario del ${WEEKDAYS[wd]}: la salida debe ser después de la entrada.`);
      hours.push({ weekday: wd, start_time: r.start, end_time: r.end });
    }
    const willBeActive = edit.staff.active ?? true;
    const wasActive = edit.staff.id ? biz.staff.find((s) => s.id === edit.staff.id)?.active : false;
    if (willBeActive && !wasActive && activeCount >= limit)
      return setError(`Tu plan permite ${limit} ${limit === 1 ? info.agenda.toLowerCase() : info.agendas.toLowerCase()}. Cambiá de plan en Ajustes.`);
    setBusy(true);
    setError('');
    try {
      await api.saveStaff({ id: edit.staff.id, business_id: biz.id, name, active: willBeActive, sort: edit.staff.sort ?? biz.staff.length }, hours);
      setEdit(null);
      onChange();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const setRow = (wd: number, patch: Partial<DayRow>) =>
    edit && setEdit({ ...edit, rows: edit.rows.map((r, i) => (i === wd ? { ...r, ...patch } : r)) });

  return (
    <main className="page" style={{ maxWidth: 640 }}>
      <div className="row between">
        <h2>{info.agendas}</h2>
        <button className="btn sm mango" onClick={() => { setError(''); setEdit({ staff: { active: true }, rows: toRows([1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start_time: '08:00', end_time: '17:00' }))) }); }}>
          <IconPlus size={18} />Agregar
        </button>
      </div>
      <p className="muted">Cada {info.agenda.toLowerCase()} tiene su propia columna en la agenda y su propio horario.</p>
      {biz.staff.map((s) => (
        <button key={s.id} className="option" onClick={() => { setError(''); setEdit({ staff: s, rows: toRows(s.hours) }); }}>
          <div className="grow">
            <b>{s.name}</b>{!s.active && <span className="badge" style={{ marginLeft: 8 }}>Inactivo</span>}
            <div className="muted small">{summary(s.hours)}</div>
          </div>
        </button>
      ))}

      {edit && (
        <Sheet title={edit.staff.id ? `Editar ${info.agenda.toLowerCase()}` : `Nuevo ${info.agenda.toLowerCase()}`} onClose={() => setEdit(null)}>
          <div className="field">
            <label htmlFor="tn">Nombre</label>
            <input id="tn" value={edit.staff.name ?? ''} onChange={(e) => setEdit({ ...edit, staff: { ...edit.staff, name: e.target.value } })} placeholder={info.agenda === 'Bahía' ? 'Ej.: Bahía 1' : 'Ej.: Ana'} />
          </div>
          <span className="label">Horario de trabajo</span>
          {ORDER.map((wd) => {
            const r = edit.rows[wd];
            return (
              <div key={wd} className="row">
                <label className="row" style={{ width: 112, flex: 'none' }}>
                  <input type="checkbox" checked={r.on} onChange={(e) => setRow(wd, { on: e.target.checked })} style={{ width: 22, height: 22 }} />
                  {WEEKDAYS[wd]}
                </label>
                {r.on ? (
                  <div className="row grow field" style={{ flexDirection: 'row', gap: 6 }}>
                    <input type="time" aria-label={`Entrada ${WEEKDAYS[wd]}`} value={r.start} onChange={(e) => setRow(wd, { start: e.target.value })} className="time-input" style={{ flex: 1, minWidth: 0 }} />
                    <input type="time" aria-label={`Salida ${WEEKDAYS[wd]}`} value={r.end} onChange={(e) => setRow(wd, { end: e.target.value })} className="time-input" style={{ flex: 1, minWidth: 0 }} />
                  </div>
                ) : <span className="muted">Cerrado</span>}
              </div>
            );
          })}
          <label className="row">
            <input type="checkbox" checked={edit.staff.active ?? true} onChange={(e) => setEdit({ ...edit, staff: { ...edit.staff, active: e.target.checked } })} style={{ width: 22, height: 22 }} />
            Activo (recibe citas)
          </label>
          {error && <div className="error">{error}</div>}
          <button className="btn mango block" disabled={busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar'}</button>
        </Sheet>
      )}
    </main>
  );
}
