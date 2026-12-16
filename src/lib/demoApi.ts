// "Modo demo": la app funciona sin base de datos, con comercios ficticios guardados en este navegador.
// Sirve para probar y enseñar la app antes de conectar Supabase.
import type { Api } from './api.ts';
import type {
  Appointment, Block, Business, BusinessFull, Category, Service, SessionUser, Staff, StaffHours,
} from './types.ts';
import { addDays, atLocal, dayKey, localMinutes, parseTime, weekdayOf } from './time.ts';

const KEY = 'cerquita.demo.v1';
const USER_KEY = 'cerquita.demo.user';
export const DEMO_EMAIL = 'demo@cerquita.app';

interface DB {
  businesses: Business[];
  staff: Staff[];
  services: Service[];
  appointments: Appointment[];
  blocks: Block[];
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export function userIdFor(email: string) {
  return 'demo-' + email.trim().toLowerCase().replace(/[^a-z0-9]/g, '-');
}

const week = (start: string, end: string, days = [1, 2, 3, 4, 5, 6]): StaffHours[] =>
  days.map((weekday) => ({ weekday, start_time: start, end_time: end }));

function seed(): DB {
  const db: DB = { businesses: [], staff: [], services: [], appointments: [], blocks: [] };
  const add = (
    b: Partial<Business> & { name: string; category: Category; lat: number; lng: number },
    staff: [string, StaffHours[]][],
    services: [string, number, number][],
  ) => {
    const id = b.id ?? uid();
    db.businesses.push({
      id, owner_id: b.owner_id ?? 'demo-nadie', description: '', address: '', whatsapp: '50370000000',
      deposit_amount: 0, payment_info: '', min_notice_minutes: 60, max_days_ahead: 14, buffer_minutes: 0,
      slot_step_minutes: 30, plan: 'negocio', active: true, ...b,
    });
    staff.forEach(([name, hours], i) =>
      db.staff.push({ id: uid(), business_id: id, name, active: true, sort: i, hours }),
    );
    services.forEach(([name, duration_minutes, price], i) =>
      db.services.push({ id: uid(), business_id: id, name, duration_minutes, price, active: true, sort: i }),
    );
    return id;
  };

  const mine = add(
    {
      id: 'demo-mi-salon', owner_id: userIdFor(DEMO_EMAIL), name: 'Mi Salón (demo)', category: 'salon',
      description: 'Tu comercio de prueba. Entrá al panel para ver la agenda.',
      address: 'Col. Flor Blanca, San Salvador', lat: 13.6935, lng: -89.2165, deposit_amount: 3,
      payment_info: 'Tigo Money 7000-0000 o transferencia Banco Agrícola 000-000000-0', plan: 'pro',
    },
    [['Ana', week('08:00', '17:00')], ['Beatriz', week('09:00', '18:00', [2, 3, 4, 5, 6])]],
    [['Corte de dama', 45, 10], ['Planchado', 60, 12], ['Tinte completo', 120, 35], ['Peinado de evento', 60, 18]],
  );
  add(
    { name: 'Salón Brisa', category: 'salon', address: 'Col. Escalón, San Salvador', lat: 13.7035, lng: -89.237,
      description: 'Cortes, color y peinados.', deposit_amount: 5, payment_info: 'Tigo Money 7000-1111' },
    [['Karla', week('08:00', '17:00')], ['Marisol', week('10:00', '19:00')]],
    [['Corte de dama', 45, 12], ['Tinte', 120, 40], ['Planchado', 60, 15]],
  );
  add(
    { name: 'Barbería El Filo', category: 'barberia', address: 'Centro Histórico, San Salvador', lat: 13.6975, lng: -89.191 },
    [['Josué', week('08:00', '19:00', [0, 1, 2, 3, 4, 5, 6])], ['Rafa', week('10:00', '20:00')]],
    [['Corte clásico', 30, 5], ['Corte y barba', 45, 8], ['Diseño', 45, 7]],
  );
  add(
    { name: 'Uñas Lucero', category: 'unas', address: 'Col. Médica, San Salvador', lat: 13.7085, lng: -89.2065 },
    [['Lucero', week('09:00', '18:00')]],
    [['Manicure', 45, 8], ['Pedicure', 60, 12], ['Uñas acrílicas', 90, 25]],
  );
  add(
    { name: 'Spa Calma', category: 'spa', address: 'Santa Tecla, La Libertad', lat: 13.6769, lng: -89.2797,
      deposit_amount: 10, payment_info: 'Transferencia Banco Cuscatlán 000-000000' },
    [['Gaby', week('09:00', '18:00')]],
    [['Masaje relajante', 60, 30], ['Facial', 60, 28]],
  );
  add(
    { name: 'Taller Hermanos Ayala', category: 'taller', address: 'Soyapango, San Salvador', lat: 13.71, lng: -89.15 },
    [['Bahía 1', week('07:30', '17:00')], ['Bahía 2', week('07:30', '17:00', [1, 2, 3, 4, 5])]],
    [['Cambio de aceite', 60, 25], ['Revisión de frenos', 60, 15], ['Alineado y balanceo', 45, 20]],
  );
  add(
    { name: 'Clínica Dental Sonrisa', category: 'dentista', address: 'Col. San Benito, San Salvador', lat: 13.695, lng: -89.24,
      deposit_amount: 5, payment_info: 'Transferencia Banco Agrícola 000-000000' },
    [['Consultorio 1', week('08:00', '16:00', [1, 2, 3, 4, 5])]],
    [['Consulta', 30, 15], ['Limpieza', 45, 25]],
  );
  add(
    { name: 'Barbería Los Compadres', category: 'barberia', address: 'Mejicanos, San Salvador', lat: 13.74, lng: -89.213 },
    [['Don Chepe', week('08:00', '18:00')]],
    [['Corte', 30, 4], ['Corte y barba', 45, 6]],
  );

  // Algunas citas de ejemplo para hoy y mañana
  const today = dayKey(new Date());
  const names = ['María López', 'Carlos Pérez', 'Daniela Ruiz', 'José Martínez', 'Fátima Hernández', 'Luis Romero'];
  let n = 0;
  for (const b of db.businesses) {
    const st = db.staff.filter((s) => s.business_id === b.id);
    const sv = db.services.filter((s) => s.business_id === b.id);
    for (const day of [today, addDays(today, 1)]) {
      for (const s of st) {
        const h = s.hours.find((x) => x.weekday === weekdayOf(day));
        if (!h) continue;
        for (const offset of [60, 210]) {
          const svc = sv[n % sv.length];
          const start = parseTime(h.start_time) + offset;
          if (start + svc.duration_minutes > parseTime(h.end_time)) continue;
          const st0 = atLocal(day, start);
          db.appointments.push({
            id: uid(), business_id: b.id, staff_id: s.id, service_id: svc.id, service_name: svc.name,
            price: svc.price, customer_name: names[n % names.length], customer_phone: '7000' + String(1000 + n),
            notes: '', starts_at: st0.toISOString(),
            ends_at: new Date(st0.getTime() + svc.duration_minutes * 60000).toISOString(),
            status: n % 3 === 0 ? 'confirmada' : 'pendiente', deposit_status: b.deposit_amount > 0 ? 'pendiente' : 'no_aplica',
            source: n % 2 ? 'telefono' : 'app', customer_token: uid(),
          });
          n++;
        }
      }
    }
  }
  const s0 = db.staff.find((s) => s.business_id === mine)!;
  const lunch = s0.hours.find((x) => x.weekday === weekdayOf(today));
  if (lunch) {
    db.blocks.push({
      id: uid(), business_id: mine, staff_id: s0.id, reason: 'Almuerzo',
      starts_at: atLocal(today, 13 * 60 + 30).toISOString(), ends_at: atLocal(today, 14 * 60 + 30).toISOString(),
    });
  }
  return db;
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* datos dañados: se vuelven a crear */
  }
  const db = seed();
  save(db);
  return db;
}
function save(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

export function resetDemo() {
  localStorage.removeItem(KEY);
}

const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));
const full = (db: DB, b: Business): BusinessFull => ({
  ...b,
  staff: db.staff.filter((s) => s.business_id === b.id).sort((a, z) => a.sort - z.sort),
  services: db.services.filter((s) => s.business_id === b.id).sort((a, z) => a.sort - z.sort),
});
const overlaps = (aS: string, aE: string, bS: string, bE: string) =>
  new Date(aS) < new Date(bE) && new Date(aE) > new Date(bS);
const live = (a: Appointment) => a.status !== 'cancelada' && a.status !== 'no_vino';

export function createDemoApi(): Api {
  const listeners = new Set<(u: SessionUser | null) => void>();
  const currentUser = (): SessionUser | null => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  };
  const setUser = (u: SessionUser | null) => {
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_KEY);
    listeners.forEach((l) => l(u));
  };
  const owned = (db: DB, businessId: string) => {
    const u = currentUser();
    const b = db.businesses.find((x) => x.id === businessId);
    if (!u || !b || b.owner_id !== u.id) throw new Error('No autorizado');
    return b;
  };

  const api: Api = {
    mode: 'demo',
    async listBusinesses() {
      const db = load();
      return wait(db.businesses.filter((b) => b.active).map((b) => full(db, b)));
    },
    async getBusiness(id) {
      const db = load();
      const b = db.businesses.find((x) => x.id === id);
      return wait(b ? full(db, b) : null);
    },
    async getBusy(ids, from, to) {
      const db = load();
      const f = from.toISOString();
      const t = to.toISOString();
      return wait([
        ...db.appointments.filter((a) => ids.includes(a.business_id) && live(a) && overlaps(a.starts_at, a.ends_at, f, t)),
        ...db.blocks.filter((b) => ids.includes(b.business_id) && overlaps(b.starts_at, b.ends_at, f, t)),
      ].map(({ business_id, staff_id, starts_at, ends_at }) => ({ business_id, staff_id, starts_at, ends_at })));
    },
    async book(i) {
      const db = load();
      const b = db.businesses.find((x) => x.id === i.business_id);
      const s = db.services.find((x) => x.id === i.service_id && x.business_id === i.business_id);
      const st = db.staff.find((x) => x.id === i.staff_id && x.business_id === i.business_id);
      if (!b || !s || !st) throw new Error('COMERCIO_NO_EXISTE');
      if (i.name.trim().length < 2 || i.phone.replace(/\D/g, '').length < 8) throw new Error('DATOS_INCOMPLETOS');
      const start = new Date(i.starts_at);
      if (start.getTime() < Date.now() + b.min_notice_minutes * 60000) throw new Error('MUY_PRONTO');
      const end = new Date(start.getTime() + s.duration_minutes * 60000).toISOString();
      const day = dayKey(start);
      const m = localMinutes(start);
      const fits = st.hours.some(
        (h) => h.weekday === weekdayOf(day) && parseTime(h.start_time) <= m && parseTime(h.end_time) >= m + s.duration_minutes,
      );
      if (!fits) throw new Error('FUERA_DE_HORARIO');
      const buf = b.buffer_minutes * 60000;
      const clash =
        db.appointments.some(
          (a) => a.staff_id === st.id && live(a) &&
            overlaps(i.starts_at, end, new Date(new Date(a.starts_at).getTime() - buf).toISOString(), new Date(new Date(a.ends_at).getTime() + buf).toISOString()),
        ) || db.blocks.some((x) => x.staff_id === st.id && overlaps(i.starts_at, end, x.starts_at, x.ends_at));
      if (clash) throw new Error('HORA_OCUPADA');
      const a: Appointment = {
        id: uid(), business_id: b.id, staff_id: st.id, service_id: s.id, service_name: s.name, price: s.price,
        customer_name: i.name.trim(), customer_phone: i.phone.trim(), notes: i.notes ?? '',
        starts_at: start.toISOString(), ends_at: end, status: 'pendiente',
        deposit_status: b.deposit_amount > 0 ? 'pendiente' : 'no_aplica', source: 'app', customer_token: uid(),
      };
      db.appointments.push(a);
      save(db);
      return wait({ id: a.id, customer_token: a.customer_token! });
    },
    async myAppointments(tokens) {
      const db = load();
      return wait(
        db.appointments
          .filter((a) => a.customer_token && tokens.includes(a.customer_token))
          .map((a) => {
            const b = db.businesses.find((x) => x.id === a.business_id)!;
            const st = db.staff.find((x) => x.id === a.staff_id);
            return {
              id: a.id, customer_token: a.customer_token!, business_id: b.id, business_name: b.name,
              business_whatsapp: b.whatsapp, business_address: b.address, payment_info: b.payment_info,
              deposit_amount: b.deposit_amount, staff_name: st?.name ?? '', service_name: a.service_name,
              price: a.price, starts_at: a.starts_at, ends_at: a.ends_at, status: a.status, deposit_status: a.deposit_status,
            };
          })
          .sort((x, y) => x.starts_at.localeCompare(y.starts_at)),
      );
    },
    async cancelMine(token) {
      const db = load();
      const a = db.appointments.find((x) => x.customer_token === token);
      if (!a || !['pendiente', 'confirmada'].includes(a.status) || new Date(a.starts_at) < new Date())
        throw new Error('NO_SE_PUEDE_CANCELAR');
      a.status = 'cancelada';
      save(db);
    },

    async getUser() {
      return currentUser();
    },
    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async signIn(email, password) {
      if (!email.includes('@')) throw new Error('Invalid login credentials');
      if (password.length < 6) throw new Error('password');
      setUser({ id: userIdFor(email), email: email.trim().toLowerCase() });
    },
    async signUp(email, password) {
      await api.signIn(email, password);
      return { needsConfirmation: false };
    },
    async signOut() {
      setUser(null);
    },

    async myBusiness() {
      const u = currentUser();
      if (!u) return null;
      const db = load();
      const b = db.businesses.find((x) => x.owner_id === u.id);
      return wait(b ? full(db, b) : null);
    },
    async createBusiness(data) {
      const u = currentUser();
      if (!u) throw new Error('Sin sesión');
      const db = load();
      const b: Business = { ...data, id: uid(), owner_id: u.id, plan: 'gratis', active: true };
      db.businesses.push(b);
      save(db);
      return b;
    },
    async updateBusiness(id, patch) {
      const db = load();
      Object.assign(owned(db, id), patch);
      save(db);
    },
    async saveService(s) {
      const db = load();
      owned(db, s.business_id);
      const ex = s.id && db.services.find((x) => x.id === s.id);
      if (ex) Object.assign(ex, s);
      else db.services.push({ id: uid(), name: '', duration_minutes: 30, price: 0, active: true, sort: db.services.length, ...s } as Service);
      save(db);
    },
    async saveStaff(s, hours) {
      const db = load();
      owned(db, s.business_id);
      const clean = hours.map(({ weekday, start_time, end_time }) => ({ weekday, start_time, end_time }));
      const ex = s.id && db.staff.find((x) => x.id === s.id);
      if (ex) Object.assign(ex, s, { hours: clean });
      else db.staff.push({ id: uid(), name: '', active: true, sort: db.staff.length, ...s, hours: clean } as Staff);
      save(db);
    },
    async listAppointments(businessId, from, to) {
      const db = load();
      owned(db, businessId);
      return wait(
        db.appointments
          .filter((a) => a.business_id === businessId && overlaps(a.starts_at, a.ends_at, from.toISOString(), to.toISOString()))
          .sort((x, y) => x.starts_at.localeCompare(y.starts_at)),
      );
    },
    async createAppointment(a) {
      const db = load();
      owned(db, a.business_id);
      if (db.appointments.some((x) => x.staff_id === a.staff_id && live(x) && overlaps(a.starts_at, a.ends_at, x.starts_at, x.ends_at)))
        throw new Error('HORA_OCUPADA');
      db.appointments.push({ ...a, id: uid(), customer_token: uid() });
      save(db);
    },
    async updateAppointment(id, patch) {
      const db = load();
      const a = db.appointments.find((x) => x.id === id);
      if (!a) throw new Error('No existe');
      owned(db, a.business_id);
      Object.assign(a, patch);
      save(db);
    },
    async listBlocks(businessId, from, to) {
      const db = load();
      owned(db, businessId);
      return wait(db.blocks.filter((b) => b.business_id === businessId && overlaps(b.starts_at, b.ends_at, from.toISOString(), to.toISOString())));
    },
    async createBlock(b) {
      const db = load();
      owned(db, b.business_id);
      db.blocks.push({ ...b, id: uid() });
      save(db);
    },
    async deleteBlock(id) {
      const db = load();
      const b = db.blocks.find((x) => x.id === id);
      if (b) owned(db, b.business_id);
      db.blocks = db.blocks.filter((x) => x.id !== id);
      save(db);
    },
  };
  return api;
}
