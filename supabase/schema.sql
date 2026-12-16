-- =====================================================================
-- Cerquita: base de datos (Supabase / PostgreSQL)
-- Cómo usarlo: en Supabase abrí "SQL Editor" > "New query", pegá TODO
-- este archivo y presioná "Run". Se puede correr de nuevo sin problema.
-- =====================================================================

create extension if not exists btree_gist;

-- ---------- Comercios ----------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(name) between 2 and 80),
  category text not null check (category in ('salon','barberia','unas','taller','dentista','spa')),
  description text not null default '',
  address text not null default '',
  lat double precision,
  lng double precision,
  whatsapp text not null default '',            -- número con código de país, ej. 50370001234
  deposit_amount numeric(10,2) not null default 0, -- anticipo para reservar (0 = no pide)
  payment_info text not null default '',         -- ej. "Tigo Money 7000-1234 a nombre de ..."
  min_notice_minutes int not null default 60,    -- con cuánta anticipación se puede reservar
  max_days_ahead int not null default 14,        -- hasta cuántos días adelante
  buffer_minutes int not null default 0,         -- descanso entre citas
  slot_step_minutes int not null default 30,     -- cada cuánto se ofrecen horas
  plan text not null default 'gratis' check (plan in ('gratis','negocio','pro')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists businesses_owner_idx on public.businesses (owner_id);

-- ---------- Agendas (persona, bahía o consultorio) ----------
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  active boolean not null default true,
  sort int not null default 0
);
create index if not exists staff_business_idx on public.staff (business_id);

-- Horario semanal de cada agenda. weekday: 0=domingo ... 6=sábado
create table if not exists public.staff_hours (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff (id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time)
);
create index if not exists staff_hours_staff_idx on public.staff_hours (staff_id);

-- ---------- Servicios ----------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  duration_minutes int not null check (duration_minutes between 5 and 600),
  price numeric(10,2) not null default 0,
  active boolean not null default true,
  sort int not null default 0
);
create index if not exists services_business_idx on public.services (business_id);

-- ---------- Citas ----------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  staff_id uuid not null references public.staff (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  service_name text not null default '',
  price numeric(10,2) not null default 0,
  customer_name text not null,
  customer_phone text not null default '',
  notes text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status text not null default 'pendiente'
    check (status in ('pendiente','confirmada','llego','no_vino','cancelada')),
  deposit_status text not null default 'no_aplica'
    check (deposit_status in ('no_aplica','pendiente','recibido')),
  source text not null default 'app' check (source in ('app','telefono')),
  customer_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Nunca dos citas a la misma hora en la misma agenda
  constraint appointments_no_overlap exclude using gist (
    staff_id with =, tstzrange(starts_at, ends_at) with &&
  ) where (status not in ('cancelada','no_vino'))
);
create index if not exists appointments_business_time_idx on public.appointments (business_id, starts_at);
create unique index if not exists appointments_token_idx on public.appointments (customer_token);

-- ---------- Bloqueos (almuerzo, permiso, etc.) ----------
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  staff_id uuid not null references public.staff (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  reason text not null default ''
);
create index if not exists blocks_business_time_idx on public.blocks (business_id, starts_at);

-- =====================================================================
-- Seguridad (Row Level Security)
-- Todos pueden VER comercios, agendas, horarios y servicios activos.
-- Solo el dueño puede cambiarlos y ver las citas de su comercio.
-- Los clientes reservan y ven sus citas solo por las funciones de abajo.
-- =====================================================================
alter table public.businesses enable row level security;
alter table public.staff enable row level security;
alter table public.staff_hours enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.blocks enable row level security;

create or replace function public.owns_business(p_business uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from businesses where id = p_business and owner_id = auth.uid());
$$;

drop policy if exists "ver comercios" on public.businesses;
create policy "ver comercios" on public.businesses for select using (active or owner_id = auth.uid());
drop policy if exists "crear mi comercio" on public.businesses;
create policy "crear mi comercio" on public.businesses for insert with check (owner_id = auth.uid());
drop policy if exists "editar mi comercio" on public.businesses;
create policy "editar mi comercio" on public.businesses for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "ver agendas" on public.staff;
create policy "ver agendas" on public.staff for select using (true);
drop policy if exists "manejar agendas" on public.staff;
create policy "manejar agendas" on public.staff for all using (owns_business(business_id)) with check (owns_business(business_id));

drop policy if exists "ver horarios" on public.staff_hours;
create policy "ver horarios" on public.staff_hours for select using (true);
drop policy if exists "manejar horarios" on public.staff_hours;
create policy "manejar horarios" on public.staff_hours for all
  using (owns_business((select business_id from public.staff s where s.id = staff_id)))
  with check (owns_business((select business_id from public.staff s where s.id = staff_id)));

drop policy if exists "ver servicios" on public.services;
create policy "ver servicios" on public.services for select using (true);
drop policy if exists "manejar servicios" on public.services;
create policy "manejar servicios" on public.services for all using (owns_business(business_id)) with check (owns_business(business_id));

drop policy if exists "dueño maneja citas" on public.appointments;
create policy "dueño maneja citas" on public.appointments for all using (owns_business(business_id)) with check (owns_business(business_id));

drop policy if exists "dueño maneja bloqueos" on public.blocks;
create policy "dueño maneja bloqueos" on public.blocks for all using (owns_business(business_id)) with check (owns_business(business_id));

-- No dejar que el dueño se cambie a un plan pagado él solo
create or replace function public.protect_plan() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.plan := 'gratis';
  elsif new.plan is distinct from old.plan and current_user in ('anon','authenticated') then
    new.plan := old.plan;
  end if;
  return new;
end $$;
drop trigger if exists businesses_protect_plan on public.businesses;
create trigger businesses_protect_plan before insert or update on public.businesses
  for each row execute function public.protect_plan();

-- =====================================================================
-- Funciones públicas
-- =====================================================================

-- Horas ocupadas (sin datos del cliente) para calcular horas libres
create or replace function public.get_busy(p_business_ids uuid[], p_from timestamptz, p_to timestamptz)
returns table (business_id uuid, staff_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.business_id, a.staff_id, a.starts_at, a.ends_at from appointments a
   where a.business_id = any(p_business_ids) and a.status not in ('cancelada','no_vino')
     and a.starts_at < p_to and a.ends_at > p_from
  union all
  select b.business_id, b.staff_id, b.starts_at, b.ends_at from blocks b
   where b.business_id = any(p_business_ids) and b.starts_at < p_to and b.ends_at > p_from;
$$;

-- Reservar una cita desde la app (cliente sin cuenta)
create or replace function public.book_appointment(
  p_business uuid, p_staff uuid, p_service uuid, p_starts_at timestamptz,
  p_name text, p_phone text, p_notes text default ''
) returns table (id uuid, customer_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  b businesses; s services; v_end timestamptz; v_count int;
  v_local time; v_dow int; v_ok boolean;
begin
  select * into b from businesses where businesses.id = p_business and active;
  if not found then raise exception 'COMERCIO_NO_EXISTE'; end if;
  select * into s from services where services.id = p_service and business_id = p_business and active;
  if not found then raise exception 'SERVICIO_NO_EXISTE'; end if;
  if not exists (select 1 from staff where staff.id = p_staff and business_id = p_business and active) then
    raise exception 'AGENDA_NO_EXISTE';
  end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) < 8 then
    raise exception 'DATOS_INCOMPLETOS';
  end if;
  if p_starts_at < now() + make_interval(mins => b.min_notice_minutes) then raise exception 'MUY_PRONTO'; end if;
  if p_starts_at > now() + make_interval(days => b.max_days_ahead + 1) then raise exception 'MUY_LEJOS'; end if;

  v_end := p_starts_at + make_interval(mins => s.duration_minutes);

  -- Debe caber dentro del horario de la agenda (hora de El Salvador)
  v_local := (p_starts_at at time zone 'America/El_Salvador')::time;
  v_dow := extract(dow from (p_starts_at at time zone 'America/El_Salvador'))::int;
  select exists (
    select 1 from staff_hours h where h.staff_id = p_staff and h.weekday = v_dow
      and h.start_time <= v_local
      and h.end_time >= v_local + make_interval(mins => s.duration_minutes)
      and v_local + make_interval(mins => s.duration_minutes) > v_local -- no pasar de medianoche
  ) into v_ok;
  if not v_ok then raise exception 'FUERA_DE_HORARIO'; end if;

  if exists (select 1 from blocks bl where bl.staff_id = p_staff and bl.starts_at < v_end and bl.ends_at > p_starts_at) then
    raise exception 'HORA_OCUPADA';
  end if;
  if b.buffer_minutes > 0 and exists (
    select 1 from appointments a where a.staff_id = p_staff and a.status not in ('cancelada','no_vino')
      and a.starts_at < v_end + make_interval(mins => b.buffer_minutes)
      and a.ends_at + make_interval(mins => b.buffer_minutes) > p_starts_at) then
    raise exception 'HORA_OCUPADA';
  end if;

  if b.plan = 'gratis' then
    select count(*) into v_count from appointments a
     where a.business_id = p_business and a.status <> 'cancelada'
       and date_trunc('month', a.starts_at at time zone 'America/El_Salvador')
         = date_trunc('month', p_starts_at at time zone 'America/El_Salvador');
    if v_count >= 30 then raise exception 'LIMITE_PLAN'; end if;
  end if;

  begin
    return query
    insert into appointments (business_id, staff_id, service_id, service_name, price, customer_name,
      customer_phone, notes, starts_at, ends_at, status, deposit_status, source)
    values (p_business, p_staff, p_service, s.name, s.price, trim(p_name), trim(p_phone),
      left(coalesce(p_notes,''), 300), p_starts_at, v_end, 'pendiente',
      case when b.deposit_amount > 0 then 'pendiente' else 'no_aplica' end, 'app')
    returning appointments.id, appointments.customer_token;
  exception when exclusion_violation then
    raise exception 'HORA_OCUPADA';
  end;
end $$;

-- "Mis citas": el celular del cliente guarda los códigos de sus citas
create or replace function public.get_my_appointments(p_tokens uuid[])
returns table (
  id uuid, customer_token uuid, business_id uuid, business_name text, business_whatsapp text,
  business_address text, payment_info text, deposit_amount numeric, staff_name text,
  service_name text, price numeric, starts_at timestamptz, ends_at timestamptz,
  status text, deposit_status text
) language sql stable security definer set search_path = public as $$
  select a.id, a.customer_token, a.business_id, b.name, b.whatsapp, b.address, b.payment_info,
         b.deposit_amount, st.name, a.service_name, a.price, a.starts_at, a.ends_at,
         a.status, a.deposit_status
    from appointments a
    join businesses b on b.id = a.business_id
    join staff st on st.id = a.staff_id
   where a.customer_token = any(p_tokens)
   order by a.starts_at;
$$;

create or replace function public.cancel_my_appointment(p_token uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update appointments set status = 'cancelada'
   where customer_token = p_token and status in ('pendiente','confirmada') and starts_at > now();
  if not found then raise exception 'NO_SE_PUEDE_CANCELAR'; end if;
end $$;

grant execute on function public.get_busy(uuid[], timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.book_appointment(uuid, uuid, uuid, timestamptz, text, text, text) to anon, authenticated;
grant execute on function public.get_my_appointments(uuid[]) to anon, authenticated;
grant execute on function public.cancel_my_appointment(uuid) to anon, authenticated;
