-- Para crear una cuenta hay que tener un código: el maestro o el de invitación de un hogar.
-- El maestro se genera aquí y nunca se escribe en el repositorio, que es público.
--   Verlo:     select codigo from private.codigo_acceso;
--   Cambiarlo: update private.codigo_acceso set codigo = 'NUEVO-CODIGO';
create table private.codigo_acceso (
  -- Una sola fila
  unico boolean primary key default true check (unico),
  codigo text not null check (codigo = upper(trim(codigo)) and length(codigo) between 6 and 40)
);
alter table private.codigo_acceso enable row level security;
revoke all on private.codigo_acceso from public, anon, authenticated;
insert into private.codigo_acceso (codigo)
values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)));

-- Deja que la app avise antes de enviar el registro; quien lo exige es el trigger de abajo
create function public.codigo_acceso_valido(p_codigo text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.codigo_acceso where codigo = upper(trim(p_codigo))
  ) or exists (
    select 1 from public.hogar where codigo_invitacion = upper(trim(p_codigo))
  );
$$;
revoke execute on function public.codigo_acceso_valido(text) from public;
grant execute on function public.codigo_acceso_valido(text) to anon, authenticated;

create function private.exigir_codigo_acceso()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.codigo_acceso_valido(new.raw_user_meta_data ->> 'codigo_acceso') then
    raise exception 'Código de acceso no válido';
  end if;
  -- Ya cumplió su función: no queda guardado con la cuenta
  new.raw_user_meta_data := new.raw_user_meta_data - 'codigo_acceso';
  return new;
end;
$$;

create trigger antes_de_crear_usuario
  before insert on auth.users
  for each row execute function private.exigir_codigo_acceso();
