-- Gastos compartidos
create table public.gasto_hogar (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references public.hogar (id) on delete cascade,
  pagado_por uuid not null references public.miembro (id),
  creado_por uuid not null references public.perfil (id),
  descripcion text not null check (length(trim(descripcion)) > 0),
  monto bigint not null check (monto > 0),
  fecha date not null,
  tipo_reparto public.tipo_reparto not null,
  creado_en timestamptz not null default now()
);
create index gasto_hogar_idx on public.gasto_hogar (hogar_id, fecha);

create table public.parte_gasto (
  id uuid primary key default gen_random_uuid(),
  gasto_id uuid not null references public.gasto_hogar (id) on delete cascade,
  miembro_id uuid not null references public.miembro (id),
  monto bigint not null check (monto >= 0),
  unique (gasto_id, miembro_id)
);

-- Deudas y préstamos
create table public.deuda (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid references public.hogar (id) on delete cascade,
  parte_gasto_id uuid unique references public.parte_gasto (id) on delete cascade,
  acreedor_id uuid references public.perfil (id),
  deudor_id uuid references public.perfil (id),
  nombre_externo text,
  creado_por uuid not null default auth.uid() references public.perfil (id),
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
create index deuda_acreedor_idx on public.deuda (acreedor_id);
create index deuda_deudor_idx on public.deuda (deudor_id);

create table public.cuota (
  id uuid primary key default gen_random_uuid(),
  deuda_id uuid not null references public.deuda (id) on delete cascade,
  numero int not null check (numero > 0),
  monto bigint not null check (monto > 0),
  vence date not null,
  unique (deuda_id, numero)
);

create table public.abono (
  id uuid primary key default gen_random_uuid(),
  deuda_id uuid not null references public.deuda (id) on delete cascade,
  creado_por uuid not null default auth.uid() references public.perfil (id),
  monto bigint not null check (monto > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  creado_en timestamptz not null default now()
);
create index abono_deuda_idx on public.abono (deuda_id);

create view public.deuda_saldo with (security_invoker = true) as
  select d.*,
         d.monto_total - coalesce((select sum(a.monto) from public.abono a
                                   where a.deuda_id = d.id), 0)::bigint as saldo
  from public.deuda d;

-- Un abono no puede superar el saldo
create function private.validar_abono()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_saldo bigint;
begin
  select monto_total into v_saldo from public.deuda where id = new.deuda_id for update;
  v_saldo := v_saldo - coalesce(
    (select sum(monto) from public.abono where deuda_id = new.deuda_id), 0);
  if new.monto > v_saldo then
    raise exception 'El abono supera el saldo pendiente (%)', v_saldo;
  end if;
  return new;
end;
$$;
create trigger antes_de_abonar before insert on public.abono
  for each row execute function private.validar_abono();

create function private.gasto_tiene_abonos(p_gasto uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.parte_gasto p
    join public.deuda d on d.parte_gasto_id = p.id
    join public.abono a on a.deuda_id = d.id
    where p.gasto_id = p_gasto
  );
$$;

-- Registrar un gasto, repartirlo y generar las deudas
create function public.registrar_gasto(
  p_hogar uuid,
  p_descripcion text,
  p_monto bigint,
  p_pagado_por uuid,
  p_fecha date default (now() at time zone 'America/Bogota')::date
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_tipo public.tipo_reparto;
  v_gasto uuid;
  v_pagador uuid;
  v_n int;
  v_sin_dato int;
  v_total numeric;
  v_resto bigint;
begin
  if not private.es_miembro(p_hogar) then
    raise exception 'No perteneces a este hogar';
  end if;
  select perfil_id into v_pagador from public.miembro
  where id = p_pagado_por and hogar_id = p_hogar;
  if v_pagador is null then
    raise exception 'Quien paga no pertenece a este hogar';
  end if;

  select tipo_reparto into v_tipo from public.hogar where id = p_hogar for share;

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
  from public.miembro where hogar_id = p_hogar;

  if v_sin_dato > 0 then
    raise exception 'Faltan datos de reparto en algún miembro';
  end if;
  if v_tipo = 'PORCENTAJE' and v_total <> 100 then
    raise exception 'Los porcentajes deben sumar 100';
  end if;
  if v_total <= 0 then
    raise exception 'Los ingresos del reparto deben ser mayores que cero';
  end if;

  insert into public.gasto_hogar
    (hogar_id, pagado_por, creado_por, descripcion, monto, fecha, tipo_reparto)
  values
    (p_hogar, p_pagado_por, auth.uid(), trim(p_descripcion), p_monto, p_fecha, v_tipo)
  returning id into v_gasto;

  insert into public.parte_gasto (gasto_id, miembro_id, monto)
  select v_gasto, id,
         floor(p_monto::numeric * case v_tipo
           when 'PORCENTAJE' then porcentaje
           when 'PROPORCIONAL' then ingreso_reparto
           else 1 end / v_total)::bigint
  from public.miembro where hogar_id = p_hogar;

  -- Los pesos que sobran se asignan a quien pagó
  select p_monto - sum(monto) into v_resto
  from public.parte_gasto where gasto_id = v_gasto;
  update public.parte_gasto set monto = monto + v_resto
  where gasto_id = v_gasto and miembro_id = p_pagado_por;

  insert into public.deuda
    (hogar_id, parte_gasto_id, acreedor_id, deudor_id, creado_por, concepto, monto_total, fecha)
  select p_hogar, p.id, v_pagador, m.perfil_id, auth.uid(), trim(p_descripcion), p.monto, p_fecha
  from public.parte_gasto p
  join public.miembro m on m.id = p.miembro_id
  where p.gasto_id = v_gasto and p.miembro_id <> p_pagado_por and p.monto > 0;

  return v_gasto;
end;
$$;
revoke execute on function public.registrar_gasto(uuid, text, bigint, uuid, date) from public, anon;
grant execute on function public.registrar_gasto(uuid, text, bigint, uuid, date) to authenticated;

-- Permisos
revoke all on public.gasto_hogar, public.parte_gasto, public.deuda, public.cuota,
  public.abono, public.deuda_saldo from anon, authenticated;
grant select on public.gasto_hogar, public.parte_gasto, public.deuda, public.cuota,
  public.abono, public.deuda_saldo to authenticated;
grant delete on public.gasto_hogar, public.deuda, public.cuota, public.abono to authenticated;
grant insert (hogar_id, acreedor_id, deudor_id, nombre_externo, concepto, monto_total, fecha)
  on public.deuda to authenticated;
grant update (concepto) on public.deuda to authenticated;
grant insert (deuda_id, numero, monto, vence) on public.cuota to authenticated;
grant insert (deuda_id, monto, fecha) on public.abono to authenticated;

-- RLS
alter table public.gasto_hogar enable row level security;
alter table public.parte_gasto enable row level security;
alter table public.deuda enable row level security;
alter table public.cuota enable row level security;
alter table public.abono enable row level security;

create policy "ver gastos de mi hogar" on public.gasto_hogar
  for select to authenticated using (private.es_miembro(hogar_id));
create policy "borrar mi gasto sin abonos" on public.gasto_hogar
  for delete to authenticated
  using (creado_por = (select auth.uid()) and private.es_miembro(hogar_id)
         and not private.gasto_tiene_abonos(id));

create policy "ver partes de mi hogar" on public.parte_gasto
  for select to authenticated
  using (exists (select 1 from public.gasto_hogar g where g.id = gasto_id));

create policy "ver mis deudas" on public.deuda
  for select to authenticated
  using ((select auth.uid()) in (acreedor_id, deudor_id));
create policy "crear deudas propias" on public.deuda
  for insert to authenticated
  with check (
    creado_por = (select auth.uid())
    and (select auth.uid()) in (acreedor_id, deudor_id)
    and (acreedor_id is null or acreedor_id = (select auth.uid()) or private.comparte_hogar(acreedor_id))
    and (deudor_id is null or deudor_id = (select auth.uid()) or private.comparte_hogar(deudor_id))
    and (hogar_id is null or private.es_miembro(hogar_id))
  );
create policy "editar mi deuda" on public.deuda
  for update to authenticated
  using (creado_por = (select auth.uid()) and parte_gasto_id is null)
  with check (creado_por = (select auth.uid()));
create policy "borrar mi deuda sin abonos" on public.deuda
  for delete to authenticated
  using (creado_por = (select auth.uid()) and parte_gasto_id is null
         and not exists (select 1 from public.abono a where a.deuda_id = deuda.id));

create policy "ver cuotas de mis deudas" on public.cuota
  for select to authenticated
  using (exists (select 1 from public.deuda d where d.id = deuda_id));
create policy "crear cuotas de mi deuda" on public.cuota
  for insert to authenticated
  with check (exists (select 1 from public.deuda d
    where d.id = deuda_id and d.creado_por = (select auth.uid())));
create policy "borrar cuotas de mi deuda" on public.cuota
  for delete to authenticated
  using (exists (select 1 from public.deuda d
    where d.id = deuda_id and d.creado_por = (select auth.uid())));

create policy "ver abonos de mis deudas" on public.abono
  for select to authenticated
  using (exists (select 1 from public.deuda d where d.id = deuda_id));
create policy "abonar a mis deudas" on public.abono
  for insert to authenticated
  with check (creado_por = (select auth.uid())
    and exists (select 1 from public.deuda d where d.id = deuda_id));
create policy "borrar mi abono" on public.abono
  for delete to authenticated
  using (creado_por = (select auth.uid()));