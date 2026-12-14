-- =====================================================
-- SERF - Datos legales de cada local y supresion RGPD
-- Ejecutar UNA vez en el SQL Editor de Supabase
-- =====================================================

-- Datos legales del local (se muestran en el aviso de privacidad del menu)
alter table public.venues
  add column if not exists legal_name text,
  add column if not exists legal_tax_id text,
  add column if not exists legal_address text,
  add column if not exists legal_email text;

-- Borrar los datos de un cliente a peticion suya (solo personal del local)
create or replace function public.erase_customer_data(p_venue uuid, p_phone text)
returns int
language plpgsql security definer set search_path = public as $$
declare n int; m int;
begin
  if not public.is_venue_member(p_venue) then raise exception 'No autorizado'; end if;
  if coalesce(trim(p_phone), '') = '' then raise exception 'Escribe el telefono'; end if;

  update public.orders set customer_name = null, customer_phone = null
   where venue_id = p_venue and customer_phone = left(trim(p_phone), 30);
  get diagnostics n = row_count;

  delete from public.reservations
   where venue_id = p_venue and customer_phone = left(trim(p_phone), 30);
  get diagnostics m = row_count;

  return n + m;
end;
$$;
revoke execute on function public.erase_customer_data(uuid, text) from public, anon;
grant execute on function public.erase_customer_data(uuid, text) to authenticated;

-- Limpieza automatica diaria: a los 60 dias se anonimizan los pedidos y se borran las reservas
-- (si da error, activa antes la extension pg_cron en Database > Extensions)
create extension if not exists pg_cron;

select cron.schedule('serf-limpieza-rgpd', '30 3 * * *', $$
  update public.orders
     set customer_name = null, customer_phone = null
   where created_at < now() - interval '60 days'
     and (customer_name is not null or customer_phone is not null);
  delete from public.reservations
   where reserved_at < now() - interval '60 days';
$$);
