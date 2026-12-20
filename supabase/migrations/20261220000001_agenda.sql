-- Rocca: pedidos e agenda sem conflitos.
-- Um banco serve os dois sites: 'br' (Rocca Reparos, Piraquara) e 'es' (Rocca Energía, Zaragoza).
-- Clientes anônimos só usam as funções available_slots, book_slot e site_public.
-- Quem está na tabela admins (o Fernando) vê e muda tudo pelo painel.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------- tabelas
create table public.sites (
  id text primary key check (id in ('br', 'es')),
  name text not null,
  timezone text not null,
  slot_step_minutes int not null default 60 check (slot_step_minutes between 15 and 240),
  buffer_minutes int not null default 30 check (buffer_minutes between 0 and 180),
  min_notice_hours int not null default 12 check (min_notice_hours between 0 and 168),
  max_days_ahead int not null default 45 check (max_days_ahead between 1 and 180),
  opens_on date,
  whatsapp text,
  accepting boolean not null default true
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  site_id text not null references public.sites(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  price_label text not null default '',
  duration_minutes int not null check (duration_minutes between 30 and 600),
  sort int not null default 0,
  active boolean not null default true,
  unique (site_id, code)
);

-- Janelas de trabalho por dia da semana (1 = segunda ... 7 = domingo), no fuso do site.
create table public.work_hours (
  id uuid primary key default gen_random_uuid(),
  site_id text not null references public.sites(id) on delete cascade,
  dow int not null check (dow between 1 and 7),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);

-- Horários que o Fernando bloqueia (folga, viagem, compromisso pessoal).
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  site_id text not null references public.sites(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  site_id text not null references public.sites(id),
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,           -- fim do serviço
  busy_until timestamptz not null,        -- fim + deslocamento; é o que ocupa a agenda
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (char_length(phone) between 8 and 25),
  address text not null check (char_length(address) between 3 and 160),
  details text not null default '' check (char_length(details) <= 1500),
  status text not null default 'pendente' check (status in ('pendente', 'confirmado', 'concluido', 'cancelado')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and busy_until >= ends_at),
  -- A regra que impede dois agendamentos no mesmo horário, mesmo com dois clientes ao mesmo tempo.
  constraint bookings_no_overlap exclude using gist (
    site_id with =,
    tstzrange(starts_at, busy_until, '[)') with &&
  ) where (status <> 'cancelado')
);
create index bookings_site_start on public.bookings (site_id, starts_at);

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Segredo do link da agenda (feed .ics). Só o painel e a função do servidor leem.
create table public.site_secrets (
  site_id text primary key references public.sites(id) on delete cascade,
  ics_token text not null default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
);

-- Limite de uso do chat (por visitante e total do dia), contado pela função do servidor.
create table public.chat_usage (
  bucket text not null,
  day date not null,
  hits int not null default 0,
  primary key (bucket, day)
);

-- ---------------------------------------------------------------- segurança
alter table public.sites enable row level security;
alter table public.services enable row level security;
alter table public.work_hours enable row level security;
alter table public.blocks enable row level security;
alter table public.bookings enable row level security;
alter table public.admins enable row level security;
alter table public.site_secrets enable row level security;
alter table public.chat_usage enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create policy "admin le sites" on public.sites for select to authenticated using (public.is_admin());
create policy "admin muda sites" on public.sites for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "todos leem servicos ativos" on public.services for select to anon, authenticated using (active or public.is_admin());
create policy "admin muda servicos" on public.services for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin le horarios" on public.work_hours for select to authenticated using (public.is_admin());
create policy "admin muda horarios" on public.work_hours for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin bloqueios" on public.blocks for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin le pedidos" on public.bookings for select to authenticated using (public.is_admin());
create policy "admin muda pedidos" on public.bookings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin cria pedidos" on public.bookings for insert to authenticated with check (public.is_admin());
create policy "admin se ve" on public.admins for select to authenticated using (user_id = auth.uid());
create policy "admin le segredo" on public.site_secrets for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- funções públicas
-- Dados públicos do site (sem segredos).
create or replace function public.site_public(p_site text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', s.id, 'name', s.name, 'timezone', s.timezone, 'opens_on', s.opens_on,
    'whatsapp', s.whatsapp, 'accepting', s.accepting, 'max_days_ahead', s.max_days_ahead
  ) from public.sites s where s.id = p_site;
$$;

-- Horários livres para um serviço entre duas datas (no fuso do site).
create or replace function public.available_slots(p_site text, p_service uuid, p_from date, p_to date)
returns table (starts_at timestamptz, ends_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare
  s public.sites;
  dur int;
  first_day date;
  last_day date;
  earliest timestamptz;
begin
  select * into s from public.sites where id = p_site;
  if not found or not s.accepting then return; end if;
  select duration_minutes into dur from public.services where id = p_service and site_id = p_site and active;
  if dur is null then return; end if;

  earliest := now() + make_interval(hours => s.min_notice_hours);
  first_day := greatest(p_from, (now() at time zone s.timezone)::date, coalesce(s.opens_on, p_from));
  last_day := least(p_to, (now() at time zone s.timezone)::date + s.max_days_ahead, first_day + 62);

  return query
  with days as (
    select d::date as day from generate_series(first_day, last_day, interval '1 day') d
  ),
  candidates as (
    select
      ((dd.day + w.start_time + make_interval(mins => m)) at time zone s.timezone) as c_start,
      ((dd.day + w.start_time + make_interval(mins => m + dur)) at time zone s.timezone) as c_end,
      ((dd.day + w.start_time + make_interval(mins => m + dur + s.buffer_minutes)) at time zone s.timezone) as c_busy,
      ((dd.day + w.end_time) at time zone s.timezone) as w_end
    from days dd
    join public.work_hours w on w.site_id = p_site and w.dow = extract(isodow from dd.day)
    cross join lateral generate_series(
      0, (extract(epoch from (w.end_time - w.start_time)) / 60)::int - dur, s.slot_step_minutes
    ) as m
  )
  select c.c_start, c.c_end
  from candidates c
  where c.c_start >= earliest
    and c.c_end <= c.w_end
    and not exists (
      select 1 from public.bookings b
      where b.site_id = p_site and b.status <> 'cancelado'
        and tstzrange(b.starts_at, b.busy_until, '[)') && tstzrange(c.c_start, c.c_busy, '[)')
    )
    and not exists (
      select 1 from public.blocks k
      where k.site_id = p_site
        and tstzrange(k.starts_at, k.ends_at, '[)') && tstzrange(c.c_start, c.c_busy, '[)')
    )
  order by c.c_start;
end;
$$;

-- Cria o pedido só se o horário ainda estiver livre. Devolve o código do pedido.
create or replace function public.book_slot(
  p_site text, p_service uuid, p_starts_at timestamptz,
  p_name text, p_phone text, p_address text, p_details text
) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  s public.sites;
  svc public.services;
  v_end timestamptz;
  v_code text;
  digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  open_count int;
begin
  select * into s from public.sites where id = p_site;
  if not found or not s.accepting then
    return json_build_object('ok', false, 'error', 'fechado');
  end if;
  select * into svc from public.services where id = p_service and site_id = p_site and active;
  if not found then return json_build_object('ok', false, 'error', 'servico'); end if;

  if char_length(trim(coalesce(p_name, ''))) < 2 or char_length(digits) < 8
     or char_length(trim(coalesce(p_address, ''))) < 3 then
    return json_build_object('ok', false, 'error', 'dados');
  end if;

  -- O horário tem que ser um dos horários livres oferecidos agora.
  if not exists (
    select 1 from public.available_slots(p_site, p_service, (p_starts_at at time zone s.timezone)::date,
                                         (p_starts_at at time zone s.timezone)::date) a
    where a.starts_at = p_starts_at
  ) then
    return json_build_object('ok', false, 'error', 'ocupado');
  end if;

  -- Evita abuso: no máximo 3 pedidos futuros em aberto por telefone.
  select count(*) into open_count from public.bookings
  where site_id = p_site and regexp_replace(phone, '\D', '', 'g') = digits
    and status in ('pendente', 'confirmado') and starts_at > now();
  if open_count >= 3 then return json_build_object('ok', false, 'error', 'limite'); end if;

  v_end := p_starts_at + make_interval(mins => svc.duration_minutes);
  begin
    insert into public.bookings (site_id, service_id, service_name, starts_at, ends_at, busy_until,
                                 customer_name, phone, address, details)
    values (p_site, svc.id, svc.name, p_starts_at, v_end, v_end + make_interval(mins => s.buffer_minutes),
            left(trim(p_name), 80), left(trim(p_phone), 25), left(trim(p_address), 160),
            left(coalesce(trim(p_details), ''), 1500))
    returning code into v_code;
  exception when exclusion_violation then
    return json_build_object('ok', false, 'error', 'ocupado');
  end;

  return json_build_object('ok', true, 'code', v_code, 'starts_at', p_starts_at, 'ends_at', v_end,
                           'service', svc.name);
end;
$$;

-- Usado pela tarefa do GitHub que mantém o projeto grátis acordado.
create or replace function public.keepalive() returns boolean
language sql stable security definer set search_path = public as $$ select true $$;

-- Usado só pela função do chat (chave de servidor): conta e limita mensagens.
create or replace function public.chat_hit(p_bucket text, p_limit int) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  insert into public.chat_usage (bucket, day, hits) values (p_bucket, current_date, 1)
  on conflict (bucket, day) do update set hits = chat_usage.hits + 1
  returning hits into n;
  delete from public.chat_usage where day < current_date - 2;
  return n <= p_limit;
end;
$$;

revoke all on function public.chat_hit(text, int) from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.site_public(text) to anon, authenticated;
grant execute on function public.available_slots(text, uuid, date, date) to anon, authenticated;
grant execute on function public.book_slot(text, uuid, timestamptz, text, text, text, text) to anon, authenticated;
grant execute on function public.keepalive() to anon, authenticated;

-- Painel: bloqueia um período informado em data e hora locais do site.
-- Com p_day_end, bloqueia direto do primeiro dia até o último (viagem, férias).
create or replace function public.add_block(
  p_site text, p_day date, p_from time, p_to time, p_reason text, p_day_end date default null
) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare tz text; v_id uuid; v_start timestamptz; v_end timestamptz;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  select timezone into tz from public.sites where id = p_site;
  v_start := (p_day + p_from) at time zone tz;
  v_end := (coalesce(p_day_end, p_day) + p_to) at time zone tz;
  if v_end <= v_start then raise exception 'intervalo'; end if;
  insert into public.blocks (site_id, starts_at, ends_at, reason)
  values (p_site, v_start, v_end, left(coalesce(p_reason, ''), 120)) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.add_block(text, date, time, time, text, date) from public, anon;
grant execute on function public.add_block(text, date, time, time, text, date) to authenticated;
