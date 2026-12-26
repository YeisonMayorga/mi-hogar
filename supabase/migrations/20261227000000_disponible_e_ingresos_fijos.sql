-- 1. Ingresos fijos: se guardan junto a los gastos fijos y siempre son personales
alter table public.gasto_fijo
  add column tipo public.tipo_movimiento not null default 'EGRESO',
  add constraint gasto_fijo_ingreso_personal check (tipo = 'EGRESO' or hogar_id is null);
grant insert (tipo) on public.gasto_fijo to authenticated;

-- Los mismos parámetros de antes, así que las versiones anteriores de la app la siguen usando
create or replace function public.pagar_gasto_fijo(
  p_fijo uuid,
  p_mes date,
  p_monto bigint,
  p_fecha date,
  p_pagado_por uuid default null,
  p_saldado boolean default false
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_fijo public.gasto_fijo;
  v_movimiento uuid;
  v_gasto uuid;
begin
  -- El bloqueo evita que dos personas paguen el mismo mes a la vez
  select * into v_fijo from public.gasto_fijo
  where id = p_fijo
    and case when hogar_id is null then creado_por = auth.uid()
             else private.es_miembro(hogar_id) end
  for update;
  if v_fijo.id is null then
    raise exception 'Este registro fijo ya no existe';
  end if;
  if p_mes < v_fijo.desde then
    raise exception 'Ese mes es anterior al inicio del registro fijo';
  end if;
  if exists (select 1 from public.pago_fijo where gasto_fijo_id = p_fijo and mes = p_mes) then
    raise exception 'Ese mes ya está registrado';
  end if;

  if v_fijo.hogar_id is null then
    insert into public.movimiento (perfil_id, tipo, categoria, monto, fecha, descripcion)
    values (auth.uid(), v_fijo.tipo, v_fijo.categoria, p_monto, p_fecha, v_fijo.nombre)
    returning id into v_movimiento;
  else
    v_gasto := public.registrar_gasto(
      v_fijo.hogar_id, v_fijo.nombre, p_monto, p_pagado_por, p_fecha, p_saldado);
  end if;

  insert into public.pago_fijo (gasto_fijo_id, mes, movimiento_id, gasto_id)
  values (p_fijo, p_mes, v_movimiento, v_gasto);
end;
$$;

-- 2. Una compra a crédito o una deuda vieja no mueve dinero al registrarla; un préstamo sí
alter table public.deuda add column con_dinero boolean not null default true;
grant insert (con_dinero) on public.deuda to authenticated;

-- 3. Cuánto dinero contó cada persona, y cuándo. Desde ahí la app suma y resta.
create table public.saldo_inicial (
  perfil_id uuid primary key references public.perfil (id) on delete cascade,
  monto bigint not null check (monto >= 0),
  momento timestamptz not null default now()
);
revoke all on public.saldo_inicial from anon, authenticated;
grant select on public.saldo_inicial to authenticated;
alter table public.saldo_inicial enable row level security;
create policy "mi saldo inicial" on public.saldo_inicial
  for select to authenticated using (perfil_id = (select auth.uid()));

create function public.fijar_disponible(p_monto bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  insert into public.saldo_inicial (perfil_id, monto) values (auth.uid(), p_monto)
  on conflict (perfil_id) do update set monto = excluded.monto, momento = now();
end;
$$;
revoke execute on function public.fijar_disponible(bigint) from public, anon;
grant execute on function public.fijar_disponible(bigint) to authenticated;

-- 4. Todo lo que entra (positivo) o sale (negativo) de mi dinero
create view public.flujo_dinero with (security_invoker = true) as
  select fecha, creado_en, tipo::text as clase,
         case tipo when 'INGRESO' then monto else -monto end as monto
  from public.movimiento
  where perfil_id = (select auth.uid())
  union all
  -- Mi parte de los gastos del hogar que pagué yo o que pagamos entre todos
  select fecha, creado_en, 'EGRESO', -mi_parte
  from public.movimiento_hogar
  where pague_yo or saldado
  union all
  -- Lo que puse por los demás; vuelve con sus abonos
  select fecha, creado_en, 'DEUDA', mi_parte - total
  from public.movimiento_hogar
  where pague_yo and not saldado
  union all
  -- Préstamos: entra lo que me prestan y sale lo que presto
  select fecha, creado_en, 'DEUDA',
         case when deudor_id = (select auth.uid()) then monto_total else -monto_total end
  from public.deuda
  where parte_gasto_id is null and con_dinero
    and (select auth.uid()) in (acreedor_id, deudor_id)
  union all
  -- Pagar mi parte de un gasto del hogar es un egreso; los demás abonos, no
  select a.fecha, a.creado_en,
         case when d.deudor_id = (select auth.uid()) and d.parte_gasto_id is not null
              then 'EGRESO' else 'DEUDA' end,
         case when d.deudor_id = (select auth.uid()) then -a.monto else a.monto end
  from public.abono a
  join public.deuda d on d.id = a.deuda_id
  where (select auth.uid()) in (d.acreedor_id, d.deudor_id);
revoke all on public.flujo_dinero from anon, authenticated;
grant select on public.flujo_dinero to authenticated;

-- El disponible al cierre de un mes, o a hoy si es el mes actual.
-- No devuelve filas en meses futuros ni anteriores al día en que se contó el dinero.
create function public.disponible_del_mes(p_mes date)
returns table (
  contado_el date,
  antes bigint,
  ingresos bigint,
  egresos bigint,
  deudas bigint,
  disponible bigint,
  -- Registrado con fecha de los días que faltan del mes
  por_venir bigint
) language sql stable set search_path = '' as $$
  with limites as (
    select date_trunc('month', p_mes)::date as inicio,
           (date_trunc('month', p_mes) + interval '1 month - 1 day')::date as fin,
           (now() at time zone 'America/Bogota')::date as hoy
  ),
  base as (
    select s.monto, s.momento, (s.momento at time zone 'America/Bogota')::date as dia, l.*
    from public.saldo_inicial s, limites l
    where s.perfil_id = (select auth.uid())
  ),
  -- Lo registrado ese mismo día antes de contar el dinero ya está en lo contado
  flujo as (
    select f.* from public.flujo_dinero f, base b
    where f.fecha > b.dia or (f.fecha = b.dia and f.creado_en > b.momento)
  )
  select b.dia,
         (b.monto + coalesce(sum(f.monto) filter (where f.fecha < b.inicio), 0))::bigint,
         coalesce(sum(f.monto) filter (where f.clase = 'INGRESO'
           and f.fecha between b.inicio and least(b.fin, b.hoy)), 0)::bigint,
         coalesce(-sum(f.monto) filter (where f.clase = 'EGRESO'
           and f.fecha between b.inicio and least(b.fin, b.hoy)), 0)::bigint,
         coalesce(sum(f.monto) filter (where f.clase = 'DEUDA'
           and f.fecha between b.inicio and least(b.fin, b.hoy)), 0)::bigint,
         (b.monto + coalesce(sum(f.monto) filter (where f.fecha <= least(b.fin, b.hoy)), 0))::bigint,
         coalesce(sum(f.monto) filter (where f.fecha > b.hoy and f.fecha <= b.fin), 0)::bigint
  from base b left join flujo f on true
  where b.dia <= b.fin and b.inicio <= b.hoy
  group by b.monto, b.dia, b.inicio, b.fin, b.hoy;
$$;
revoke execute on function public.disponible_del_mes(date) from public, anon;
grant execute on function public.disponible_del_mes(date) to authenticated;
