-- Esquema de la app Mi Casa (Flutter). Es independiente de "public", que usa Mi Hogar:
-- las dos apps comparten solo las cuentas de auth.users.
create schema mi_casa;
grant usage on schema mi_casa to authenticated;

-- Tipos
create type mi_casa.rol_miembro as enum ('ADMIN', 'MIEMBRO');
create type mi_casa.tipo_reparto as enum ('IGUAL', 'PORCENTAJE', 'PROPORCIONAL');

-- Tablas
create table mi_casa.perfil (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  creado_en timestamptz not null default now()
);

create table mi_casa.hogar (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  codigo_invitacion text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  tipo_reparto mi_casa.tipo_reparto not null default 'IGUAL',
  creado_en timestamptz not null default now()
);

create table mi_casa.miembro (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references mi_casa.hogar (id) on delete cascade,
  perfil_id uuid not null references mi_casa.perfil (id) on delete cascade,
  rol mi_casa.rol_miembro not null default 'MIEMBRO',
  ingreso_reparto bigint check (ingreso_reparto >= 0),
  porcentaje numeric(5, 2) check (porcentaje between 0 and 100),
  creado_en timestamptz not null default now(),
  unique (hogar_id, perfil_id)
);
create index miembro_perfil_idx on mi_casa.miembro (perfil_id);

-- Funciones de apoyo para RLS (esquema no expuesto por la API)
create schema mi_casa_privado;
grant usage on schema mi_casa_privado to authenticated;

create function mi_casa_privado.es_miembro(p_hogar uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from mi_casa.miembro
    where hogar_id = p_hogar and perfil_id = (select auth.uid())
  );
$$;

create function mi_casa_privado.es_admin(p_hogar uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from mi_casa.miembro
    where hogar_id = p_hogar and perfil_id = (select auth.uid()) and rol = 'ADMIN'
  );
$$;

create function mi_casa_privado.comparte_hogar(p_perfil uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from mi_casa.miembro yo
    join mi_casa.miembro otro on otro.hogar_id = yo.hogar_id
    where yo.perfil_id = (select auth.uid()) and otro.perfil_id = p_perfil
  );
$$;

-- Crear el perfil al registrarse
create function mi_casa_privado.crear_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into mi_casa.perfil (id, nombre)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), 'Sin nombre'))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger al_crear_usuario_mi_casa
  after insert on auth.users
  for each row execute function mi_casa_privado.crear_perfil();

-- Acciones: crear hogar y unirse con código
create function mi_casa.crear_hogar(p_nombre text)
returns mi_casa.hogar language plpgsql security definer set search_path = '' as $$
declare
  v_hogar mi_casa.hogar;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  insert into mi_casa.hogar (nombre) values (trim(p_nombre)) returning * into v_hogar;
  insert into mi_casa.miembro (hogar_id, perfil_id, rol)
  values (v_hogar.id, auth.uid(), 'ADMIN');
  return v_hogar;
end;
$$;

create function mi_casa.unirse_a_hogar(p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_hogar_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  select id into v_hogar_id from mi_casa.hogar
  where codigo_invitacion = upper(trim(p_codigo));
  if v_hogar_id is null then
    raise exception 'Código de invitación no válido';
  end if;
  insert into mi_casa.miembro (hogar_id, perfil_id)
  values (v_hogar_id, auth.uid())
  on conflict (hogar_id, perfil_id) do nothing;
  return v_hogar_id;
end;
$$;

revoke execute on function mi_casa.crear_hogar(text) from public, anon;
revoke execute on function mi_casa.unirse_a_hogar(text) from public, anon;
grant execute on function mi_casa.crear_hogar(text) to authenticated;
grant execute on function mi_casa.unirse_a_hogar(text) to authenticated;

-- Permisos: solo lo necesario
revoke all on mi_casa.perfil, mi_casa.hogar, mi_casa.miembro from anon, authenticated;
grant select on mi_casa.perfil, mi_casa.hogar, mi_casa.miembro to authenticated;
grant update (nombre) on mi_casa.perfil to authenticated;
grant update (nombre, tipo_reparto) on mi_casa.hogar to authenticated;
grant update (ingreso_reparto, porcentaje) on mi_casa.miembro to authenticated;

-- RLS
alter table mi_casa.perfil enable row level security;
alter table mi_casa.hogar enable row level security;
alter table mi_casa.miembro enable row level security;

create policy "ver mi perfil y el de mi hogar" on mi_casa.perfil
  for select to authenticated
  using (id = (select auth.uid()) or mi_casa_privado.comparte_hogar(id));

create policy "editar mi perfil" on mi_casa.perfil
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "ver mi hogar" on mi_casa.hogar
  for select to authenticated
  using (mi_casa_privado.es_miembro(id));

create policy "admin edita el hogar" on mi_casa.hogar
  for update to authenticated
  using (mi_casa_privado.es_admin(id))
  with check (mi_casa_privado.es_admin(id));

create policy "ver miembros de mi hogar" on mi_casa.miembro
  for select to authenticated
  using (mi_casa_privado.es_miembro(hogar_id));

create policy "admin configura el reparto" on mi_casa.miembro
  for update to authenticated
  using (mi_casa_privado.es_admin(hogar_id))
  with check (mi_casa_privado.es_admin(hogar_id));

create type mi_casa.tipo_movimiento as enum ('INGRESO', 'EGRESO');

create table mi_casa.movimiento (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references mi_casa.perfil (id) on delete cascade,
  tipo mi_casa.tipo_movimiento not null,
  categoria text not null,
  monto bigint not null check (monto > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now()
);
create index movimiento_perfil_fecha_idx on mi_casa.movimiento (perfil_id, fecha);

create table mi_casa.meta_ahorro (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references mi_casa.perfil (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  objetivo bigint not null check (objetivo > 0),
  fecha_limite date,
  creado_en timestamptz not null default now()
);
create index meta_ahorro_perfil_idx on mi_casa.meta_ahorro (perfil_id);

create table mi_casa.aporte_meta (
  id uuid primary key default gen_random_uuid(),
  meta_id uuid not null references mi_casa.meta_ahorro (id) on delete cascade,
  monto bigint not null check (monto > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now()
);
create index aporte_meta_meta_idx on mi_casa.aporte_meta (meta_id);

revoke all on mi_casa.movimiento, mi_casa.meta_ahorro, mi_casa.aporte_meta from anon, authenticated;
grant select, insert, update, delete
  on mi_casa.movimiento, mi_casa.meta_ahorro, mi_casa.aporte_meta to authenticated;

alter table mi_casa.movimiento enable row level security;
alter table mi_casa.meta_ahorro enable row level security;
alter table mi_casa.aporte_meta enable row level security;

create policy "mis movimientos" on mi_casa.movimiento
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

create policy "mis metas" on mi_casa.meta_ahorro
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

create policy "aportes de mis metas" on mi_casa.aporte_meta
  for all to authenticated
  using (exists (
    select 1 from mi_casa.meta_ahorro m
    where m.id = meta_id and m.perfil_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from mi_casa.meta_ahorro m
    where m.id = meta_id and m.perfil_id = (select auth.uid())
  ));

-- Gastos compartidos
create table mi_casa.gasto_hogar (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references mi_casa.hogar (id) on delete cascade,
  pagado_por uuid not null references mi_casa.miembro (id),
  creado_por uuid not null references mi_casa.perfil (id),
  descripcion text not null check (length(trim(descripcion)) > 0),
  monto bigint not null check (monto > 0),
  fecha date not null,
  tipo_reparto mi_casa.tipo_reparto not null,
  creado_en timestamptz not null default now()
);
create index gasto_hogar_idx on mi_casa.gasto_hogar (hogar_id, fecha);

create table mi_casa.parte_gasto (
  id uuid primary key default gen_random_uuid(),
  gasto_id uuid not null references mi_casa.gasto_hogar (id) on delete cascade,
  miembro_id uuid not null references mi_casa.miembro (id),
  monto bigint not null check (monto >= 0),
  unique (gasto_id, miembro_id)
);

-- Deudas y préstamos
create table mi_casa.deuda (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid references mi_casa.hogar (id) on delete cascade,
  parte_gasto_id uuid unique references mi_casa.parte_gasto (id) on delete cascade,
  acreedor_id uuid references mi_casa.perfil (id),
  deudor_id uuid references mi_casa.perfil (id),
  nombre_externo text,
  creado_por uuid not null default auth.uid() references mi_casa.perfil (id),
  concepto text not null check (length(trim(concepto)) > 0),
  monto_total bigint not null check (monto_total > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now(),
  check (
    (nombre_externo is null and acreedor_id is not null and deudor_id is not null
      and acreedor_id <> deudor_id)
    or
    (nombre_externo is not null and num_nonnulls(acreedor_id, deudor_id) = 1)
  )
);
create index deuda_acreedor_idx on mi_casa.deuda (acreedor_id);
create index deuda_deudor_idx on mi_casa.deuda (deudor_id);

create table mi_casa.cuota (
  id uuid primary key default gen_random_uuid(),
  deuda_id uuid not null references mi_casa.deuda (id) on delete cascade,
  numero int not null check (numero > 0),
  monto bigint not null check (monto > 0),
  vence date not null,
  unique (deuda_id, numero)
);

create table mi_casa.abono (
  id uuid primary key default gen_random_uuid(),
  deuda_id uuid not null references mi_casa.deuda (id) on delete cascade,
  creado_por uuid not null default auth.uid() references mi_casa.perfil (id),
  monto bigint not null check (monto > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now()
);
create index abono_deuda_idx on mi_casa.abono (deuda_id);

create view mi_casa.deuda_saldo with (security_invoker = true) as
  select d.*,
         d.monto_total - coalesce((select sum(a.monto) from mi_casa.abono a
                                   where a.deuda_id = d.id), 0)::bigint as saldo
  from mi_casa.deuda d;

-- Un abono no puede superar el saldo
create function mi_casa_privado.validar_abono()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_saldo bigint;
begin
  select monto_total into v_saldo from mi_casa.deuda where id = new.deuda_id for update;
  v_saldo := v_saldo - coalesce(
    (select sum(monto) from mi_casa.abono where deuda_id = new.deuda_id), 0);
  if new.monto > v_saldo then
    raise exception 'El abono supera el saldo pendiente (%)', v_saldo;
  end if;
  return new;
end;
$$;
create trigger antes_de_abonar before insert on mi_casa.abono
  for each row execute function mi_casa_privado.validar_abono();

create function mi_casa_privado.gasto_tiene_abonos(p_gasto uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from mi_casa.parte_gasto p
    join mi_casa.deuda d on d.parte_gasto_id = p.id
    join mi_casa.abono a on a.deuda_id = d.id
    where p.gasto_id = p_gasto
  );
$$;

create function mi_casa_privado.deuda_tiene_abonos(p_deuda uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from mi_casa.abono where deuda_id = p_deuda);
$$;

-- Registrar un gasto, repartirlo y generar las deudas
create function mi_casa.registrar_gasto(
  p_hogar uuid,
  p_descripcion text,
  p_monto bigint,
  p_pagado_por uuid,
  p_fecha date default (now() at time zone 'America/Bogota')::date
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_tipo mi_casa.tipo_reparto;
  v_gasto uuid;
  v_pagador uuid;
  v_n int;
  v_sin_dato int;
  v_total numeric;
  v_resto bigint;
begin
  if not mi_casa_privado.es_miembro(p_hogar) then
    raise exception 'No perteneces a este hogar';
  end if;
  select perfil_id into v_pagador from mi_casa.miembro
  where id = p_pagado_por and hogar_id = p_hogar;
  if v_pagador is null then
    raise exception 'Quien paga no pertenece a este hogar';
  end if;

  select tipo_reparto into v_tipo from mi_casa.hogar where id = p_hogar for share;

  select count(*),
         count(*) filter (where case v_tipo
           when 'PORCENTAJE' then porcentaje is null
           when 'PROPORCIONAL' then ingreso_reparto is null
           else false end),
         case v_tipo
           when 'PORCENTAJE' then sum(porcentaje)
           when 'PROPORCIONAL' then sum(ingreso_reparto)
           else count(*) end
  into v_n, v_sin_dato, v_total
  from mi_casa.miembro where hogar_id = p_hogar;

  if v_sin_dato > 0 then
    raise exception 'Faltan datos de reparto en algún miembro';
  end if;
  if v_tipo = 'PORCENTAJE' and v_total <> 100 then
    raise exception 'Los porcentajes deben sumar 100';
  end if;
  if v_total <= 0 then
    raise exception 'Los ingresos del reparto deben ser mayores que cero';
  end if;

  insert into mi_casa.gasto_hogar
    (hogar_id, pagado_por, creado_por, descripcion, monto, fecha, tipo_reparto)
  values
    (p_hogar, p_pagado_por, auth.uid(), trim(p_descripcion), p_monto, p_fecha, v_tipo)
  returning id into v_gasto;

  insert into mi_casa.parte_gasto (gasto_id, miembro_id, monto)
  select v_gasto, id,
         floor(p_monto::numeric * case v_tipo
           when 'PORCENTAJE' then porcentaje
           when 'PROPORCIONAL' then ingreso_reparto
           else 1 end / v_total)::bigint
  from mi_casa.miembro where hogar_id = p_hogar;

  -- Los pesos que sobran se asignan a quien pagó
  select p_monto - sum(monto) into v_resto
  from mi_casa.parte_gasto where gasto_id = v_gasto;
  update mi_casa.parte_gasto set monto = monto + v_resto
  where gasto_id = v_gasto and miembro_id = p_pagado_por;

  insert into mi_casa.deuda
    (hogar_id, parte_gasto_id, acreedor_id, deudor_id, creado_por, concepto, monto_total, fecha)
  select p_hogar, p.id, v_pagador, m.perfil_id, auth.uid(), trim(p_descripcion), p.monto, p_fecha
  from mi_casa.parte_gasto p
  join mi_casa.miembro m on m.id = p.miembro_id
  where p.gasto_id = v_gasto and p.miembro_id <> p_pagado_por and p.monto > 0;

  return v_gasto;
end;
$$;
revoke execute on function mi_casa.registrar_gasto(uuid, text, bigint, uuid, date) from public, anon;
grant execute on function mi_casa.registrar_gasto(uuid, text, bigint, uuid, date) to authenticated;

-- Permisos
revoke all on mi_casa.gasto_hogar, mi_casa.parte_gasto, mi_casa.deuda, mi_casa.cuota,
  mi_casa.abono, mi_casa.deuda_saldo from anon, authenticated;
grant select on mi_casa.gasto_hogar, mi_casa.parte_gasto, mi_casa.deuda, mi_casa.cuota,
  mi_casa.abono, mi_casa.deuda_saldo to authenticated;
grant delete on mi_casa.gasto_hogar, mi_casa.deuda, mi_casa.cuota, mi_casa.abono to authenticated;
grant insert (hogar_id, acreedor_id, deudor_id, nombre_externo, concepto, monto_total, fecha)
  on mi_casa.deuda to authenticated;
grant update (concepto) on mi_casa.deuda to authenticated;
grant insert (deuda_id, numero, monto, vence) on mi_casa.cuota to authenticated;
grant insert (deuda_id, monto, fecha) on mi_casa.abono to authenticated;

-- RLS
alter table mi_casa.gasto_hogar enable row level security;
alter table mi_casa.parte_gasto enable row level security;
alter table mi_casa.deuda enable row level security;
alter table mi_casa.cuota enable row level security;
alter table mi_casa.abono enable row level security;

create policy "ver gastos de mi hogar" on mi_casa.gasto_hogar
  for select to authenticated using (mi_casa_privado.es_miembro(hogar_id));
create policy "borrar mi gasto sin abonos" on mi_casa.gasto_hogar
  for delete to authenticated
  using (creado_por = (select auth.uid()) and mi_casa_privado.es_miembro(hogar_id)
         and not mi_casa_privado.gasto_tiene_abonos(id));

create policy "ver partes de mi hogar" on mi_casa.parte_gasto
  for select to authenticated
  using (exists (select 1 from mi_casa.gasto_hogar g where g.id = gasto_id));

create policy "ver mis deudas" on mi_casa.deuda
  for select to authenticated
  using ((select auth.uid()) in (acreedor_id, deudor_id));
create policy "crear deudas propias" on mi_casa.deuda
  for insert to authenticated
  with check (
    creado_por = (select auth.uid())
    and (select auth.uid()) in (acreedor_id, deudor_id)
    and (acreedor_id is null or acreedor_id = (select auth.uid()) or mi_casa_privado.comparte_hogar(acreedor_id))
    and (deudor_id is null or deudor_id = (select auth.uid()) or mi_casa_privado.comparte_hogar(deudor_id))
    and (hogar_id is null or mi_casa_privado.es_miembro(hogar_id))
  );
create policy "editar mi deuda" on mi_casa.deuda
  for update to authenticated
  using (creado_por = (select auth.uid()) and parte_gasto_id is null)
  with check (creado_por = (select auth.uid()));
create policy "borrar mi deuda sin abonos" on mi_casa.deuda
  for delete to authenticated
  using (creado_por = (select auth.uid()) and parte_gasto_id is null
         and not mi_casa_privado.deuda_tiene_abonos(id));

create policy "ver cuotas de mis deudas" on mi_casa.cuota
  for select to authenticated
  using (exists (select 1 from mi_casa.deuda d where d.id = deuda_id));
create policy "crear cuotas de mi deuda" on mi_casa.cuota
  for insert to authenticated
  with check (exists (select 1 from mi_casa.deuda d
    where d.id = deuda_id and d.creado_por = (select auth.uid())));
create policy "borrar cuotas de mi deuda" on mi_casa.cuota
  for delete to authenticated
  using (exists (select 1 from mi_casa.deuda d
    where d.id = deuda_id and d.creado_por = (select auth.uid())));

create policy "ver abonos de mis deudas" on mi_casa.abono
  for select to authenticated
  using (exists (select 1 from mi_casa.deuda d where d.id = deuda_id));
create policy "abonar a mis deudas" on mi_casa.abono
  for insert to authenticated
  with check (creado_por = (select auth.uid())
    and exists (select 1 from mi_casa.deuda d where d.id = deuda_id));
create policy "borrar mi abono" on mi_casa.abono
  for delete to authenticated
  using (creado_por = (select auth.uid()));

create type mi_casa.frecuencia_recordatorio as enum ('UNA_VEZ', 'SEMANAL', 'MENSUAL', 'ANUAL');

create table mi_casa.recordatorio (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references mi_casa.perfil (id) on delete cascade,
  cuota_id uuid references mi_casa.cuota (id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  proxima_fecha timestamptz not null,
  frecuencia mi_casa.frecuencia_recordatorio not null default 'UNA_VEZ',
  dias_anticipacion int not null default 1 check (dias_anticipacion >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index recordatorio_perfil_idx on mi_casa.recordatorio (perfil_id, proxima_fecha);

create table mi_casa.contador (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references mi_casa.hogar (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  valor_kwh numeric(10, 2) not null check (valor_kwh >= 0),
  creado_en timestamptz not null default now()
);
create index contador_hogar_idx on mi_casa.contador (hogar_id);

create table mi_casa.lectura (
  id uuid primary key default gen_random_uuid(),
  contador_id uuid not null references mi_casa.contador (id) on delete cascade,
  creado_por uuid not null default auth.uid() references mi_casa.perfil (id),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  valor numeric(12, 2) not null check (valor >= 0),
  creado_en timestamptz not null default now(),
  unique (contador_id, fecha)
);

-- Una lectura no puede ser menor que la anterior ni mayor que la siguiente
create function mi_casa_privado.validar_lectura()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from mi_casa.contador where id = new.contador_id for update;
  if exists (
    select 1 from mi_casa.lectura l
    where l.contador_id = new.contador_id and l.id <> new.id
      and ((l.fecha < new.fecha and l.valor > new.valor)
        or (l.fecha > new.fecha and l.valor < new.valor))
  ) then
    raise exception 'La lectura no concuerda con las de otras fechas';
  end if;
  return new;
end;
$$;
create trigger antes_de_guardar_lectura before insert or update on mi_casa.lectura
  for each row execute function mi_casa_privado.validar_lectura();

-- Consumo entre lecturas y costo estimado
create view mi_casa.lectura_consumo with (security_invoker = true) as
  select l.id, l.contador_id, l.fecha, l.valor,
         l.fecha - lag(l.fecha) over w as dias,
         l.valor - lag(l.valor) over w as consumo_kwh,
         round((l.valor - lag(l.valor) over w) * c.valor_kwh) as costo_estimado
  from mi_casa.lectura l
  join mi_casa.contador c on c.id = l.contador_id
  window w as (partition by l.contador_id order by l.fecha);

revoke all on mi_casa.recordatorio, mi_casa.contador, mi_casa.lectura, mi_casa.lectura_consumo
  from anon, authenticated;
grant select, insert, update, delete
  on mi_casa.recordatorio, mi_casa.contador, mi_casa.lectura to authenticated;
grant select on mi_casa.lectura_consumo to authenticated;

alter table mi_casa.recordatorio enable row level security;
alter table mi_casa.contador enable row level security;
alter table mi_casa.lectura enable row level security;

create policy "mis recordatorios" on mi_casa.recordatorio
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (
    perfil_id = (select auth.uid())
    and (cuota_id is null or exists (select 1 from mi_casa.cuota c where c.id = cuota_id))
  );

create policy "contadores de mi hogar" on mi_casa.contador
  for all to authenticated
  using (mi_casa_privado.es_miembro(hogar_id))
  with check (mi_casa_privado.es_miembro(hogar_id));

create policy "ver lecturas de mi hogar" on mi_casa.lectura
  for select to authenticated
  using (exists (select 1 from mi_casa.contador c where c.id = contador_id));
create policy "registrar lecturas" on mi_casa.lectura
  for insert to authenticated
  with check (creado_por = (select auth.uid())
    and exists (select 1 from mi_casa.contador c where c.id = contador_id));
create policy "corregir lecturas" on mi_casa.lectura
  for update to authenticated
  using (exists (select 1 from mi_casa.contador c where c.id = contador_id))
  with check (exists (select 1 from mi_casa.contador c where c.id = contador_id));
create policy "borrar lecturas" on mi_casa.lectura
  for delete to authenticated
  using (exists (select 1 from mi_casa.contador c where c.id = contador_id));

-- Activos personales para el balance general
create type mi_casa.tipo_activo as enum
  ('EFECTIVO', 'CUENTA', 'INVERSION', 'VEHICULO', 'INMUEBLE', 'OTRO');

create table mi_casa.activo (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references mi_casa.perfil (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  tipo mi_casa.tipo_activo not null,
  valor bigint not null check (valor > 0),
  creado_en timestamptz not null default now()
);
create index activo_perfil_idx on mi_casa.activo (perfil_id);

revoke all on mi_casa.activo from anon, authenticated;
grant select, insert, update, delete on mi_casa.activo to authenticated;

alter table mi_casa.activo enable row level security;

create policy "mis activos" on mi_casa.activo
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

-- Cierre mensual del consumo, con el valor del kWh que llegó en esa factura
create table mi_casa.corte_energia (
  id uuid primary key default gen_random_uuid(),
  contador_id uuid not null references mi_casa.contador (id) on delete cascade,
  creado_por uuid not null default auth.uid() references mi_casa.perfil (id),
  fecha date not null,
  valor_kwh numeric(10, 2) not null check (valor_kwh > 0),
  creado_en timestamptz not null default now(),
  unique (contador_id, fecha)
);

-- Va de la última lectura del corte anterior a la última de este corte.
-- El primer corte empieza en la primera lectura del contador.
create view mi_casa.corte_consumo with (security_invoker = true) as
  with corte as (
    select c.*, lag(c.fecha) over (partition by c.contador_id order by c.fecha) as anterior
    from mi_casa.corte_energia c
  )
  select c.id, c.contador_id, c.fecha, c.valor_kwh,
         ini.fecha as fecha_inicial, ini.valor as lectura_inicial,
         fin.fecha as fecha_final, fin.valor as lectura_final,
         fin.valor - ini.valor as consumo_kwh,
         round((fin.valor - ini.valor) * c.valor_kwh) as costo
  from corte c
  left join mi_casa.lectura ini on ini.contador_id = c.contador_id and ini.fecha = coalesce(
    (select max(l.fecha) from mi_casa.lectura l
      where l.contador_id = c.contador_id and l.fecha <= c.anterior),
    (select min(l.fecha) from mi_casa.lectura l where l.contador_id = c.contador_id)
  )
  left join mi_casa.lectura fin on fin.contador_id = c.contador_id and fin.fecha = (
    select max(l.fecha) from mi_casa.lectura l
    where l.contador_id = c.contador_id and l.fecha <= c.fecha
  );

revoke all on mi_casa.corte_energia, mi_casa.corte_consumo from anon, authenticated;
-- Un corte no se edita: se borra y se registra de nuevo
grant select, insert, delete on mi_casa.corte_energia to authenticated;
grant select on mi_casa.corte_consumo to authenticated;

alter table mi_casa.corte_energia enable row level security;

create policy "ver cortes de mi hogar" on mi_casa.corte_energia
  for select to authenticated
  using (exists (select 1 from mi_casa.contador c where c.id = contador_id));
create policy "registrar cortes" on mi_casa.corte_energia
  for insert to authenticated
  with check (creado_por = (select auth.uid())
    and exists (select 1 from mi_casa.contador c where c.id = contador_id));
create policy "borrar cortes" on mi_casa.corte_energia
  for delete to authenticated
  using (exists (select 1 from mi_casa.contador c where c.id = contador_id));

-- Las cuentas que ya existían también pueden entrar a Mi Casa
insert into mi_casa.perfil (id, nombre)
select id, nombre from public.perfil
on conflict (id) do nothing;
