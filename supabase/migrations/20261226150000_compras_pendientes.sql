-- Lista de compras del hogar: cualquier miembro anota, marca y borra
create table public.compra_pendiente (
  id uuid primary key default gen_random_uuid(),
  hogar_id uuid not null references public.hogar (id) on delete cascade,
  creado_por uuid not null default auth.uid() references public.perfil (id) on delete cascade,
  descripcion text not null check (length(trim(descripcion)) between 1 and 80),
  -- Vacío mientras esté pendiente
  comprada_por uuid references public.perfil (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index compra_pendiente_hogar_idx on public.compra_pendiente (hogar_id);

revoke all on public.compra_pendiente from anon, authenticated;
grant select, delete on public.compra_pendiente to authenticated;
grant insert (hogar_id, descripcion) on public.compra_pendiente to authenticated;
grant update (comprada_por) on public.compra_pendiente to authenticated;

alter table public.compra_pendiente enable row level security;

create policy "ver compras de mi hogar" on public.compra_pendiente
  for select to authenticated using (private.es_miembro(hogar_id));
create policy "anotar compras en mi hogar" on public.compra_pendiente
  for insert to authenticated
  with check (private.es_miembro(hogar_id) and creado_por = (select auth.uid()));
create policy "marcar compras de mi hogar" on public.compra_pendiente
  for update to authenticated
  using (private.es_miembro(hogar_id))
  with check (private.es_miembro(hogar_id)
    and (comprada_por is null or comprada_por = (select auth.uid())));
create policy "borrar compras de mi hogar" on public.compra_pendiente
  for delete to authenticated using (private.es_miembro(hogar_id));
