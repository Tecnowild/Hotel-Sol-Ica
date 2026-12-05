-- Run this script manually in the Supabase SQL Editor after
-- 20261204_usuarios_clientes.sql. The public portal requests can reference
-- customer accounts without requiring a personal/customer profile.
begin;

do $$
begin
    if to_regclass('public.usuario') is null then
        raise exception 'Se requiere la tabla public.usuario.';
    end if;

    if not exists (
        select 1
          from pg_attribute
         where attrelid = 'public.usuario'::regclass
           and attname = 'id_cliente'
           and not attisdropped
    ) then
        raise exception 'Ejecute primero 20261204_usuarios_clientes.sql.';
    end if;
end;
$$;

alter table public.usuario
    add column if not exists email text;

create unique index if not exists usuario_email_unico
    on public.usuario (lower(email))
    where email is not null;

commit;
