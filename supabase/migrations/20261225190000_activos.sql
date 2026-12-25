-- Activos personales para el balance general
create type public.tipo_activo as enum
  ('EFECTIVO', 'CUENTA', 'INVERSION', 'VEHICULO', 'INMUEBLE', 'OTRO');

create table public.activo (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references public.perfil (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  tipo public.tipo_activo not null,
  valor bigint not null check (valor > 0),
  creado_en timestamptz not null default now()
);
create index activo_perfil_idx on public.activo (perfil_id);

revoke all on public.activo from anon, authenticated;
grant select, insert, update, delete on public.activo to authenticated;

alter table public.activo enable row level security;

create policy "mis activos" on public.activo
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));
