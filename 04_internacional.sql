-- =====================================================
-- SERF - Base internacional: pais, zona horaria y formato
-- Ejecutar UNA vez en el SQL Editor de Supabase
-- =====================================================

alter table public.venues
  add column if not exists country text check (country is null or country ~ '^[A-Z]{2}$'),
  add column if not exists timezone text not null default 'Europe/Madrid',
  add column if not exists locale text;

-- Reservas: el aforo por hora ahora usa la zona horaria de CADA local
create or replace function public.create_reservation(
  p_venue_id uuid,
  p_name text,
  p_phone text,
  p_party_size int,
  p_reserved_at timestamptz,
  p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_cap int;
  v_tz text;
  v_used bigint;
begin
  if not exists (select 1 from public.venues
                 where id = p_venue_id and active and accepts_reservations) then
    raise exception 'Este local no acepta reservas';
  end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'Nombre y telefono obligatorios';
  end if;
  if p_party_size < 1 or p_party_size > 30 then
    raise exception 'Numero de personas no valido';
  end if;
  if p_reserved_at <= now() then
    raise exception 'La fecha debe ser futura';
  end if;
  if p_reserved_at > now() + interval '90 days' then
    raise exception 'No se admiten reservas con tanta antelacion';
  end if;

  if (select count(*) from public.reservations
       where venue_id = p_venue_id and customer_phone = left(trim(p_phone), 30)
         and status in ('pending','confirmed') and reserved_at > now()) >= 3 then
    raise exception 'Ya tienes varias reservas activas con este telefono. Llama al local para cambiarlas.';
  end if;
  if (select count(*) from public.reservations
       where venue_id = p_venue_id and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Hay muchas reservas ahora mismo. Intentalo mas tarde o llama al local.';
  end if;

  select reservation_capacity, timezone into v_cap, v_tz
    from public.venues where id = p_venue_id;
  if v_cap is not null then
    select coalesce(sum(party_size), 0) into v_used
      from public.reservations
     where venue_id = p_venue_id and status in ('pending','confirmed')
       and date_trunc('hour', reserved_at at time zone v_tz)
         = date_trunc('hour', p_reserved_at at time zone v_tz);
    if v_used + p_party_size > v_cap then
      raise exception 'No quedan plazas a esa hora. Prueba con otra hora.';
    end if;
  end if;

  insert into public.reservations (venue_id, customer_name, customer_phone,
                                   party_size, reserved_at, notes)
  values (p_venue_id, left(trim(p_name), 80), left(trim(p_phone), 30),
          p_party_size, p_reserved_at, left(p_notes, 500))
  returning id into v_id;
  return v_id;
end;
$$;
