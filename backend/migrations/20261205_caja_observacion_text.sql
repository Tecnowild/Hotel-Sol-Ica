-- Run this script manually in the Supabase SQL Editor after
-- 20261114_caja_transacciones.sql.
begin;

do $$
begin
    if to_regclass('public.apertura_caja') is null then
        raise exception 'Se requiere la tabla public.apertura_caja.';
    end if;

    if not exists (
        select 1
          from pg_attribute
         where attrelid = 'public.apertura_caja'::regclass
           and attname = 'observacion'
           and not attisdropped
    ) then
        raise exception 'No se encontro la columna public.apertura_caja.observacion.';
    end if;
end;
$$;

alter table public.apertura_caja
    alter column observacion type text
    using observacion::text;

notify pgrst, 'reload schema';

commit;
