-- Cierre mensual del consumo, con el valor del kWh que llegó en esa factura
create table public.corte_energia (
  id uuid primary key default gen_random_uuid(),
  contador_id uuid not null references public.contador (id) on delete cascade,
  creado_por uuid not null default auth.uid() references public.perfil (id),
  fecha date not null,
  valor_kwh numeric(10, 2) not null check (valor_kwh > 0),
  creado_en timestamptz not null default now(),
  unique (contador_id, fecha)
);

-- Va de la última lectura del corte anterior a la última de este corte.
-- El primer corte empieza en la primera lectura del contador.
create view public.corte_consumo with (security_invoker = true) as
  with corte as (
    select c.*, lag(c.fecha) over (partition by c.contador_id order by c.fecha) as anterior
    from public.corte_energia c
  )
  select c.id, c.contador_id, c.fecha, c.valor_kwh,
         ini.fecha as fecha_inicial, ini.valor as lectura_inicial,
         fin.fecha as fecha_final, fin.valor as lectura_final,
         fin.valor - ini.valor as consumo_kwh,
         round((fin.valor - ini.valor) * c.valor_kwh) as costo
  from corte c
  left join public.lectura ini on ini.contador_id = c.contador_id and ini.fecha = coalesce(
    (select max(l.fecha) from public.lectura l
      where l.contador_id = c.contador_id and l.fecha <= c.anterior),
    (select min(l.fecha) from public.lectura l where l.contador_id = c.contador_id)
  )
  left join public.lectura fin on fin.contador_id = c.contador_id and fin.fecha = (
    select max(l.fecha) from public.lectura l
    where l.contador_id = c.contador_id and l.fecha <= c.fecha
  );

revoke all on public.corte_energia, public.corte_consumo from anon, authenticated;
-- Un corte no se edita: se borra y se registra de nuevo
grant select, insert, delete on public.corte_energia to authenticated;
grant select on public.corte_consumo to authenticated;

alter table public.corte_energia enable row level security;

create policy "ver cortes de mi hogar" on public.corte_energia
  for select to authenticated
  using (exists (select 1 from public.contador c where c.id = contador_id));
create policy "registrar cortes" on public.corte_energia
  for insert to authenticated
  with check (creado_por = (select auth.uid())
    and exists (select 1 from public.contador c where c.id = contador_id));
create policy "borrar cortes" on public.corte_energia
  for delete to authenticated
  using (exists (select 1 from public.contador c where c.id = contador_id));
