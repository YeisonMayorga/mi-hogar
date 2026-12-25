-- La regla para borrar deudas consultaba abono, cuya regla consulta deuda:
-- Postgres lo rechazaba por recursión infinita y no se podía borrar ninguna deuda.
create function private.deuda_tiene_abonos(p_deuda uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.abono where deuda_id = p_deuda);
$$;

alter policy "borrar mi deuda sin abonos" on public.deuda
  using (creado_por = (select auth.uid()) and parte_gasto_id is null
         and not private.deuda_tiene_abonos(id));
