-- Lo que se paga cada mes. Con hogar es compartido; sin hogar es personal.
create table public.gasto_fijo (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid references public.hogar (id) on delete cascade,
  creado_por uuid not null default auth.uid() references public.perfil (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 80),
  -- Solo la usan los personales; los del hogar entran en finanzas como "Hogar"
  categoria text,
  monto bigint not null check (monto > 0),
  dia int not null check (dia between 1 and 31),
  -- Primer mes que se debe pagar, siempre con día 1
  desde date not null check (extract(day from desde) = 1),
  creado_en timestamptz not null default now(),
  check (hogar_id is not null or categoria is not null)
);
create index gasto_fijo_hogar_idx on public.gasto_fijo (hogar_id);
create index gasto_fijo_creado_por_idx on public.gasto_fijo (creado_por);

-- Un mes pagado. Si se borra el movimiento o el gasto que creó, vuelve a quedar pendiente.
create table public.pago_fijo (
  id uuid primary key default gen_random_uuid(),
  gasto_fijo_id uuid not null references public.gasto_fijo (id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  movimiento_id uuid unique references public.movimiento (id) on delete cascade,
  gasto_id uuid unique references public.gasto_hogar (id) on delete cascade,
  unique (gasto_fijo_id, mes),
  check (num_nonnulls(movimiento_id, gasto_id) = 1)
);

-- Para distinguir, por ejemplo, dos pagos de la misma categoría
alter table public.movimiento add column descripcion text;

create function public.pagar_gasto_fijo(
  p_fijo uuid,
  p_mes date,
  p_monto bigint,
  p_fecha date,
  p_pagado_por uuid default null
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
    raise exception 'Este gasto fijo ya no existe';
  end if;
  if p_mes < v_fijo.desde then
    raise exception 'Ese mes es anterior al inicio del gasto fijo';
  end if;
  if exists (select 1 from public.pago_fijo where gasto_fijo_id = p_fijo and mes = p_mes) then
    raise exception 'Ese mes ya está pagado';
  end if;

  if v_fijo.hogar_id is null then
    insert into public.movimiento (perfil_id, tipo, categoria, monto, fecha, descripcion)
    values (auth.uid(), 'EGRESO', v_fijo.categoria, p_monto, p_fecha, v_fijo.nombre)
    returning id into v_movimiento;
  else
    v_gasto := public.registrar_gasto(
      v_fijo.hogar_id, v_fijo.nombre, p_monto, p_pagado_por, p_fecha);
  end if;

  insert into public.pago_fijo (gasto_fijo_id, mes, movimiento_id, gasto_id)
  values (p_fijo, p_mes, v_movimiento, v_gasto);
end;
$$;
revoke execute on function public.pagar_gasto_fijo(uuid, date, bigint, date, uuid)
  from public, anon;
grant execute on function public.pagar_gasto_fijo(uuid, date, bigint, date, uuid)
  to authenticated;

revoke all on public.gasto_fijo, public.pago_fijo from anon, authenticated;
grant select, delete on public.gasto_fijo to authenticated;
grant insert (hogar_id, nombre, categoria, monto, dia, desde) on public.gasto_fijo to authenticated;
grant update (nombre, categoria, monto, dia) on public.gasto_fijo to authenticated;
grant select on public.pago_fijo to authenticated;

alter table public.gasto_fijo enable row level security;
alter table public.pago_fijo enable row level security;

create policy "gastos fijos propios y de mi hogar" on public.gasto_fijo
  for all to authenticated
  using (case when hogar_id is null then creado_por = (select auth.uid())
              else private.es_miembro(hogar_id) end)
  with check (case when hogar_id is null then creado_por = (select auth.uid())
                   else private.es_miembro(hogar_id) end);

create policy "ver pagos de mis gastos fijos" on public.pago_fijo
  for select to authenticated
  using (exists (select 1 from public.gasto_fijo f where f.id = gasto_fijo_id));
