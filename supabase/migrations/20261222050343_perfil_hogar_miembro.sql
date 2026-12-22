-- Tipos
create type public.rol_miembro as enum ('ADMIN', 'MIEMBRO');
create type public.tipo_reparto as enum ('IGUAL', 'PORCENTAJE', 'PROPORCIONAL');

-- Tablas
create table public.perfil (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  creado_en timestamptz not null default now()
);

create table public.hogar (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  codigo_invitacion text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  tipo_reparto public.tipo_reparto not null default 'IGUAL',
  creado_en timestamptz not null default now()
);

create table public.miembro (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references public.hogar (id) on delete cascade,
  perfil_id uuid not null references public.perfil (id) on delete cascade,
  rol public.rol_miembro not null default 'MIEMBRO',
  ingreso_reparto bigint check (ingreso_reparto >= 0),
  porcentaje numeric(5, 2) check (porcentaje between 0 and 100),
  creado_en timestamptz not null default now(),
  unique (hogar_id, perfil_id)
);
create index miembro_perfil_idx on public.miembro (perfil_id);

-- Funciones de apoyo para RLS (esquema no expuesto por la API)
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.es_miembro(p_hogar uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembro
    where hogar_id = p_hogar and perfil_id = (select auth.uid())
  );
$$;

create function private.es_admin(p_hogar uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembro
    where hogar_id = p_hogar and perfil_id = (select auth.uid()) and rol = 'ADMIN'
  );
$$;

create function private.comparte_hogar(p_perfil uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.miembro yo
    join public.miembro otro on otro.hogar_id = yo.hogar_id
    where yo.perfil_id = (select auth.uid()) and otro.perfil_id = p_perfil
  );
$$;

-- Crear el perfil al registrarse
create function private.crear_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfil (id, nombre)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), 'Sin nombre'));
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function private.crear_perfil();

-- Acciones: crear hogar y unirse con código
create function public.crear_hogar(p_nombre text)
returns public.hogar language plpgsql security definer set search_path = '' as $$
declare
  v_hogar public.hogar;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  insert into public.hogar (nombre) values (trim(p_nombre)) returning * into v_hogar;
  insert into public.miembro (hogar_id, perfil_id, rol)
  values (v_hogar.id, auth.uid(), 'ADMIN');
  return v_hogar;
end;
$$;

create function public.unirse_a_hogar(p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_hogar_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  select id into v_hogar_id from public.hogar
  where codigo_invitacion = upper(trim(p_codigo));
  if v_hogar_id is null then
    raise exception 'Código de invitación no válido';
  end if;
  insert into public.miembro (hogar_id, perfil_id)
  values (v_hogar_id, auth.uid())
  on conflict (hogar_id, perfil_id) do nothing;
  return v_hogar_id;
end;
$$;

revoke execute on function public.crear_hogar(text) from public, anon;
revoke execute on function public.unirse_a_hogar(text) from public, anon;
grant execute on function public.crear_hogar(text) to authenticated;
grant execute on function public.unirse_a_hogar(text) to authenticated;

-- Permisos: solo lo necesario
revoke all on public.perfil, public.hogar, public.miembro from anon, authenticated;
grant select on public.perfil, public.hogar, public.miembro to authenticated;
grant update (nombre) on public.perfil to authenticated;
grant update (nombre, tipo_reparto) on public.hogar to authenticated;
grant update (ingreso_reparto, porcentaje) on public.miembro to authenticated;

-- RLS
alter table public.perfil enable row level security;
alter table public.hogar enable row level security;
alter table public.miembro enable row level security;

create policy "ver mi perfil y el de mi hogar" on public.perfil
  for select to authenticated
  using (id = (select auth.uid()) or private.comparte_hogar(id));

create policy "editar mi perfil" on public.perfil
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "ver mi hogar" on public.hogar
  for select to authenticated
  using (private.es_miembro(id));

create policy "admin edita el hogar" on public.hogar
  for update to authenticated
  using (private.es_admin(id))
  with check (private.es_admin(id));

create policy "ver miembros de mi hogar" on public.miembro
  for select to authenticated
  using (private.es_miembro(hogar_id));

create policy "admin configura el reparto" on public.miembro
  for update to authenticated
  using (private.es_admin(hogar_id))
  with check (private.es_admin(hogar_id));
  