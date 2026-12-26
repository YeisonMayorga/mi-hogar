-- 1. Gastos en los que cada uno ya puso su parte: se reparten, pero no crean deudas
alter table public.gasto_hogar add column saldado boolean not null default false;

create or replace view public.movimiento_hogar with (security_invoker = true) as
  select p.id,
         g.id as gasto_id,
         g.descripcion,
         g.fecha,
         g.creado_en,
         g.monto as total,
         p.monto as mi_parte,
         g.pagado_por = p.miembro_id as pague_yo,
         mia.id as deuda_id,
         coalesce(mia.saldo, 0)::bigint as pendiente,
         case when g.pagado_por = p.miembro_id then coalesce((
           select sum(d.saldo)
           from public.parte_gasto otra
           join public.deuda_saldo d on d.parte_gasto_id = otra.id
           where otra.gasto_id = g.id
         ), 0) else 0 end::bigint as te_deben,
         g.saldado
  from public.parte_gasto p
  join public.gasto_hogar g on g.id = p.gasto_id
  join public.miembro m on m.id = p.miembro_id
  left join public.deuda_saldo mia on mia.parte_gasto_id = p.id
  where m.perfil_id = (select auth.uid())
    and g.en_finanzas
    and (p.monto > 0 or g.pagado_por = p.miembro_id);

-- 2. Celulares que reciben avisos. Solo se escriben con las funciones de abajo.
create extension if not exists pg_net with schema extensions;

create table public.dispositivo (
  -- Identificador que entrega Expo a cada instalación de la app
  token text primary key check (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  perfil_id uuid not null references public.perfil (id) on delete cascade,
  -- En Android el sonido depende del canal, y cada celular elige el suyo
  canal text not null check (canal ~ '^hogar(-[a-z]+)?$'),
  actualizado_en timestamptz not null default now()
);
create index dispositivo_perfil_idx on public.dispositivo (perfil_id);
revoke all on public.dispositivo from anon, authenticated;
alter table public.dispositivo enable row level security;

-- Si otra cuenta entra en el mismo celular, el celular pasa a ser suyo
create function public.registrar_dispositivo(p_token text, p_canal text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  insert into public.dispositivo (token, perfil_id, canal)
  values (p_token, auth.uid(), p_canal)
  on conflict (token) do update
    set perfil_id = excluded.perfil_id, canal = excluded.canal, actualizado_en = now();
end;
$$;

create function public.borrar_dispositivo(p_token text)
returns void language sql security definer set search_path = '' as $$
  delete from public.dispositivo where token = p_token and perfil_id = auth.uid();
$$;

revoke execute on function public.registrar_dispositivo(text, text) from public, anon;
revoke execute on function public.borrar_dispositivo(text) from public, anon;
grant execute on function public.registrar_dispositivo(text, text) to authenticated;
grant execute on function public.borrar_dispositivo(text) to authenticated;

-- 3. Avisar a los demás miembros de un gasto nuevo, con lo que le toca a cada uno
create function private.pesos(p_monto bigint)
returns text language sql immutable set search_path = '' as $$
  select '$ ' || replace(to_char(p_monto, 'FM999,999,999,999,999'), ',', '.');
$$;

create function private.avisar_gasto(p_gasto uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_mensajes jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', d.token,
    'channelId', d.canal,
    'priority', 'high',
    'title', 'Nuevo gasto: ' || g.descripcion,
    'body', autor.nombre || ' registró ' || private.pesos(g.monto) || '. ' || case
      when g.saldado then
        'Ya está pagado entre todos; tu parte fue ' || private.pesos(p.monto) || '.'
      when g.pagado_por = m.id then
        'Lo pagaste tú y te deben ' || private.pesos(g.monto - p.monto) || '.'
      when p.monto > 0 then
        'Le debes ' || private.pesos(p.monto) || ' a ' || pagador.nombre || '.'
      else 'No te corresponde parte.' end
  ))
  into v_mensajes
  from public.gasto_hogar g
  join public.perfil autor on autor.id = g.creado_por
  join public.miembro mp on mp.id = g.pagado_por
  join public.perfil pagador on pagador.id = mp.perfil_id
  join public.parte_gasto p on p.gasto_id = g.id
  join public.miembro m on m.id = p.miembro_id
  join public.dispositivo d on d.perfil_id = m.perfil_id
  where g.id = p_gasto
    and m.perfil_id <> g.creado_por
    -- La app se registra cada vez que se abre: uno muy viejo ya no la tiene
    and d.actualizado_en > now() - interval '90 days';

  if v_mensajes is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_mensajes
    );
  end if;
exception when others then
  -- Un aviso que falla no debe impedir que se guarde el gasto
  raise warning 'No se pudo avisar del gasto %: %', p_gasto, sqlerrm;
end;
$$;
revoke execute on function private.avisar_gasto(uuid) from public;

-- 4. Las funciones reciben un parámetro más, así que se crean de nuevo
drop function public.registrar_gasto(uuid, text, bigint, uuid, date);
create function public.registrar_gasto(
  p_hogar uuid,
  p_descripcion text,
  p_monto bigint,
  p_pagado_por uuid,
  p_fecha date default (now() at time zone 'America/Bogota')::date,
  p_saldado boolean default false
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
    (hogar_id, pagado_por, creado_por, descripcion, monto, fecha, tipo_reparto, saldado)
  values
    (p_hogar, p_pagado_por, auth.uid(), trim(p_descripcion), p_monto, p_fecha, v_tipo,
     coalesce(p_saldado, false))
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

  -- Si cada uno ya puso su parte, nadie queda debiendo
  insert into public.deuda
    (hogar_id, parte_gasto_id, acreedor_id, deudor_id, creado_por, concepto, monto_total, fecha)
  select p_hogar, p.id, v_pagador, m.perfil_id, auth.uid(), trim(p_descripcion), p.monto, p_fecha
  from public.parte_gasto p
  join public.miembro m on m.id = p.miembro_id
  where p.gasto_id = v_gasto and p.miembro_id <> p_pagado_por and p.monto > 0
    and p_saldado is not true;

  perform private.avisar_gasto(v_gasto);

  return v_gasto;
end;
$$;
revoke execute on function public.registrar_gasto(uuid, text, bigint, uuid, date, boolean)
  from public, anon;
grant execute on function public.registrar_gasto(uuid, text, bigint, uuid, date, boolean)
  to authenticated;

drop function public.pagar_gasto_fijo(uuid, date, bigint, date, uuid);
create function public.pagar_gasto_fijo(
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
      v_fijo.hogar_id, v_fijo.nombre, p_monto, p_pagado_por, p_fecha, p_saldado);
  end if;

  insert into public.pago_fijo (gasto_fijo_id, mes, movimiento_id, gasto_id)
  values (p_fijo, p_mes, v_movimiento, v_gasto);
end;
$$;
revoke execute on function public.pagar_gasto_fijo(uuid, date, bigint, date, uuid, boolean)
  from public, anon;
grant execute on function public.pagar_gasto_fijo(uuid, date, bigint, date, uuid, boolean)
  to authenticated;
