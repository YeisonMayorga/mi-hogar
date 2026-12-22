create type public.tipo_movimiento as enum ('INGRESO', 'EGRESO');

create table public.movimiento (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references public.perfil (id) on delete cascade,
  tipo public.tipo_movimiento not null,
  categoria text not null,
  monto bigint not null check (monto > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now()
);
create index movimiento_perfil_fecha_idx on public.movimiento (perfil_id, fecha);

create table public.meta_ahorro (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references public.perfil (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  objetivo bigint not null check (objetivo > 0),
  fecha_limite date,
  creado_en timestamptz not null default now()
);
create index meta_ahorro_perfil_idx on public.meta_ahorro (perfil_id);

create table public.aporte_meta (
  id uuid primary key default gen_random_uuid(),
  meta_id uuid not null references public.meta_ahorro (id) on delete cascade,
  monto bigint not null check (monto > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now()
);
create index aporte_meta_meta_idx on public.aporte_meta (meta_id);

revoke all on public.movimiento, public.meta_ahorro, public.aporte_meta from anon, authenticated;
grant select, insert, update, delete
  on public.movimiento, public.meta_ahorro, public.aporte_meta to authenticated;

alter table public.movimiento enable row level security;
alter table public.meta_ahorro enable row level security;
alter table public.aporte_meta enable row level security;

create policy "mis movimientos" on public.movimiento
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

create policy "mis metas" on public.meta_ahorro
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

create policy "aportes de mis metas" on public.aporte_meta
  for all to authenticated
  using (exists (
    select 1 from public.meta_ahorro m
    where m.id = meta_id and m.perfil_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.meta_ahorro m
    where m.id = meta_id and m.perfil_id = (select auth.uid())
  ));