-- Run this script manually in the Supabase SQL Editor after
-- 20261112_usuarios_roles_seguridad.sql. It is not executed by the application.
begin;

do $$
declare
    tipo_id_cliente text;
begin
    if to_regclass('public.usuario') is null
       or to_regclass('public.cliente') is null then
        raise exception 'Se requieren las tablas public.usuario y public.cliente.';
    end if;

    select format_type(atttypid, atttypmod)
      into tipo_id_cliente
      from pg_attribute
     where attrelid = 'public.cliente'::regclass
       and attname = 'id_cliente'
       and not attisdropped;

    if tipo_id_cliente is null then
        raise exception 'No se encontró public.cliente.id_cliente.';
    end if;

    execute format(
        'alter table public.usuario add column if not exists id_cliente %s',
        tipo_id_cliente
    );

    alter table public.usuario alter column id_empleado drop not null;

    if not exists (
        select 1
          from pg_constraint
         where conrelid = 'public.usuario'::regclass
           and conname = 'usuario_id_cliente_fkey'
    ) then
        alter table public.usuario
            add constraint usuario_id_cliente_fkey
            foreign key (id_cliente)
            references public.cliente(id_cliente)
            on delete set null;
    end if;
end;
$$;

create unique index if not exists usuario_un_cliente
    on public.usuario (id_cliente)
    where id_cliente is not null;

commit;
