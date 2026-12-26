-- Los gastos anteriores no entran en las finanzas: pudieron anotarse a mano. Los nuevos sí.
alter table public.gasto_hogar add column en_finanzas boolean not null default false;
alter table public.gasto_hogar alter column en_finanzas set default true;

-- Mi parte de cada gasto del hogar. Se calcula al consultar, así que siempre
-- coincide con el gasto y sus abonos, y desaparece si el gasto se borra.
create view public.movimiento_hogar with (security_invoker = true) as
  select p.id,
         g.id as gasto_id,
         g.descripcion,
         g.fecha,
         g.creado_en,
         g.monto as total,
         p.monto as mi_parte,
         g.pagado_por = p.miembro_id as pague_yo,
         mia.id as deuda_id,
         -- Lo que me falta pagarle a quien pagó
         coalesce(mia.saldo, 0)::bigint as pendiente,
         -- Lo que me deben los demás si pagué yo
         case when g.pagado_por = p.miembro_id then coalesce((
           select sum(d.saldo)
           from public.parte_gasto otra
           join public.deuda_saldo d on d.parte_gasto_id = otra.id
           where otra.gasto_id = g.id
         ), 0) else 0 end::bigint as te_deben
  from public.parte_gasto p
  join public.gasto_hogar g on g.id = p.gasto_id
  join public.miembro m on m.id = p.miembro_id
  left join public.deuda_saldo mia on mia.parte_gasto_id = p.id
  where m.perfil_id = (select auth.uid())
    and g.en_finanzas
    and (p.monto > 0 or g.pagado_por = p.miembro_id);

revoke all on public.movimiento_hogar from anon, authenticated;
grant select on public.movimiento_hogar to authenticated;
