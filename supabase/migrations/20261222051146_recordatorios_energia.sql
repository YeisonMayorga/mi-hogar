create type public.frecuencia_recordatorio as enum ('UNA_VEZ', 'SEMANAL', 'MENSUAL', 'ANUAL');

create table public.recordatorio (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references public.perfil (id) on delete cascade,
  cuota_id uuid references public.cuota (id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  proxima_fecha timestamptz not null,
  frecuencia public.frecuencia_recordatorio not null default 'UNA_VEZ',
  dias_anticipacion int not null default 1 check (dias_anticipacion >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index recordatorio_perfil_idx on public.recordatorio (perfil_id, proxima_fecha);

create table public.contador (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references public.hogar (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  valor_kwh numeric(10, 2) not null check (valor_kwh >= 0),
  creado_en timestamptz not null default now()
);
create index contador_hogar_idx on public.contador (hogar_id);

create table public.lectura (
  id uuid primary key default gen_random_uuid(),
  contador_id uuid not null references public.contador (id) on delete cascade,
  creado_por uuid not null default auth.uid() references public.perfil (id),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  valor numeric(12, 2) not null check (valor >= 0),
  creado_en timestamptz not null default now(),
  unique (contador_id, fecha)
);

-- Una lectura no puede ser menor que la anterior ni mayor que la siguiente
create function private.validar_lectura()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.contador where id = new.contador_id for update;
  if exists (
    select 1 from public.lectura l
    where l.contador_id = new.contador_id and l.id <> new.id
      and ((l.fecha < new.fecha and l.valor > new.valor)
        or (l.fecha > new.fecha and l.valor < new.valor))
  ) then
    raise exception 'La lectura no concuerda con las de otras fechas';
  end if;
  return new;
end;
$$;
create trigger antes_de_guardar_lectura before insert or update on public.lectura
  for each row execute function private.validar_lectura();

-- Consumo entre lecturas y costo estimado
create view public.lectura_consumo with (security_invoker = true) as
  select l.id, l.contador_id, l.fecha, l.valor,
         l.fecha - lag(l.fecha) over w as dias,
         l.valor - lag(l.valor) over w as consumo_kwh,
         round((l.valor - lag(l.valor) over w) * c.valor_kwh) as costo_estimado
  from public.lectura l
  join public.contador c on c.id = l.contador_id
  window w as (partition by l.contador_id order by l.fecha);

revoke all on public.recordatorio, public.contador, public.lectura, public.lectura_consumo
  from anon, authenticated;
grant select, insert, update, delete
  on public.recordatorio, public.contador, public.lectura to authenticated;
grant select on public.lectura_consumo to authenticated;

alter table public.recordatorio enable row level security;
alter table public.contador enable row level security;
alter table public.lectura enable row level security;

create policy "mis recordatorios" on public.recordatorio
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (
    perfil_id = (select auth.uid())
    and (cuota_id is null or exists (select 1 from public.cuota c where c.id = cuota_id))
  );

create policy "contadores de mi hogar" on public.contador
  for all to authenticated
  using (private.es_miembro(hogar_id))
  with check (private.es_miembro(hogar_id));

create policy "ver lecturas de mi hogar" on public.lectura
  for select to authenticated
  using (exists (select 1 from public.contador c where c.id = contador_id));
create policy "registrar lecturas" on public.lectura
  for insert to authenticated
  with check (creado_por = (select auth.uid())
    and exists (select 1 from public.contador c where c.id = contador_id));
create policy "corregir lecturas" on public.lectura
  for update to authenticated
  using (exists (select 1 from public.contador c where c.id = contador_id))
  with check (exists (select 1 from public.contador c where c.id = contador_id));
create policy "borrar lecturas" on public.lectura
  for delete to authenticated
  using (exists (select 1 from public.contador c where c.id = contador_id));