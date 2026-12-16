import { createClient, type User } from '@supabase/supabase-js';
import type { Api } from './api.ts';
import type { Block, BusinessFull, Staff, StaffHours } from './types.ts';

const toUser = (u: User | null | undefined) => (u ? { id: u.id, email: u.email ?? '' } : null);

function num<T extends Record<string, unknown>>(row: T, keys: string[]): T {
  const r: Record<string, unknown> = { ...row };
  for (const k of keys) if (r[k] != null) r[k] = Number(r[k]);
  return r as T;
}

function shapeBusiness(row: any): BusinessFull {
  const b = num(row, ['deposit_amount']);
  return {
    ...b,
    staff: (row.staff ?? [])
      .map((s: any) => ({ ...s, hours: s.staff_hours ?? [] }))
      .sort((a: Staff, z: Staff) => a.sort - z.sort),
    services: (row.services ?? [])
      .map((s: any) => num(s, ['price']))
      .sort((a: any, z: any) => a.sort - z.sort || a.duration_minutes - z.duration_minutes),
  } as BusinessFull;
}

const FULL = '*, staff(*, staff_hours(*)), services(*)';

export function createSupabaseApi(url: string, key: string): Api {
  const sb = createClient(url, key);

  async function must<T>(p: PromiseLike<{ data: T; error: any }>): Promise<T> {
    const { data, error } = await p;
    if (error) throw error;
    return data;
  }

  const api: Api = {
    mode: 'supabase',

    async listBusinesses() {
      const rows = await must(sb.from('businesses').select(FULL).eq('active', true));
      return (rows as any[]).map(shapeBusiness);
    },

    async getBusiness(id) {
      const row = await must(sb.from('businesses').select(FULL).eq('id', id).maybeSingle());
      return row ? shapeBusiness(row) : null;
    },

    async getBusy(ids, from, to) {
      if (!ids.length) return [];
      return (await must(sb.rpc('get_busy', { p_business_ids: ids, p_from: from.toISOString(), p_to: to.toISOString() }))) ?? [];
    },

    async book(i) {
      const rows = await must(
        sb.rpc('book_appointment', {
          p_business: i.business_id, p_staff: i.staff_id, p_service: i.service_id,
          p_starts_at: i.starts_at, p_name: i.name, p_phone: i.phone, p_notes: i.notes ?? '',
        }),
      );
      return (rows as any[])[0];
    },

    async myAppointments(tokens) {
      if (!tokens.length) return [];
      const rows = await must(sb.rpc('get_my_appointments', { p_tokens: tokens }));
      return (rows as any[]).map((r) => num(r, ['price', 'deposit_amount']));
    },

    async cancelMine(token) {
      await must(sb.rpc('cancel_my_appointment', { p_token: token }));
    },

    async getUser() {
      const { data } = await sb.auth.getSession();
      return toUser(data.session?.user);
    },

    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(toUser(s?.user)));
      return () => data.subscription.unsubscribe();
    },

    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },

    async signUp(email, password) {
      const { data, error } = await sb.auth.signUp({
        email, password, options: { emailRedirectTo: `${location.origin}/panel` },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },

    async signOut() {
      await sb.auth.signOut();
    },

    async myBusiness() {
      const user = await api.getUser();
      if (!user) return null;
      const row = await must(sb.from('businesses').select(FULL).eq('owner_id', user.id).limit(1).maybeSingle());
      return row ? shapeBusiness(row) : null;
    },

    async createBusiness(data) {
      const user = await api.getUser();
      if (!user) throw new Error('Sin sesión');
      const row = await must(sb.from('businesses').insert({ ...data, owner_id: user.id }).select().single());
      return num(row as any, ['deposit_amount']);
    },

    async updateBusiness(id, patch) {
      await must(sb.from('businesses').update(patch).eq('id', id));
    },

    async saveService(s) {
      const { id, ...rest } = s;
      if (id) await must(sb.from('services').update(rest).eq('id', id));
      else await must(sb.from('services').insert(rest));
    },

    async saveStaff(s, hours) {
      const { id, hours: _h, ...rest } = s as Staff;
      void _h;
      let staffId = id;
      if (staffId) await must(sb.from('staff').update(rest).eq('id', staffId));
      else staffId = ((await must(sb.from('staff').insert(rest).select('id').single())) as any).id;
      await must(sb.from('staff_hours').delete().eq('staff_id', staffId));
      if (hours.length) {
        await must(
          sb.from('staff_hours').insert(
            hours.map((h: StaffHours) => ({ staff_id: staffId, weekday: h.weekday, start_time: h.start_time, end_time: h.end_time })),
          ),
        );
      }
    },

    async listAppointments(businessId, from, to) {
      const rows = await must(
        sb.from('appointments').select('*').eq('business_id', businessId)
          .lt('starts_at', to.toISOString()).gt('ends_at', from.toISOString()).order('starts_at'),
      );
      return (rows as any[]).map((r) => num(r, ['price']));
    },

    async createAppointment(a) {
      await must(sb.from('appointments').insert(a));
    },

    async updateAppointment(id, patch) {
      await must(sb.from('appointments').update(patch).eq('id', id));
    },

    async listBlocks(businessId, from, to) {
      const rows = await must(
        sb.from('blocks').select('*').eq('business_id', businessId)
          .lt('starts_at', to.toISOString()).gt('ends_at', from.toISOString()),
      );
      return (rows ?? []) as Block[];
    },

    async createBlock(b) {
      await must(sb.from('blocks').insert(b));
    },

    async deleteBlock(id) {
      await must(sb.from('blocks').delete().eq('id', id));
    },
  };
  return api;
}
