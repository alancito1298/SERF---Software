-- =====================================================
-- SERF - Protecciones anti-abuso y registro de locales
-- Ejecutar UNA vez en el SQL Editor de Supabase
-- =====================================================

-- Aforo maximo de reservas por hora (vacio = sin limite)
alter table public.venues
  add column if not exists reservation_capacity int
  check (reservation_capacity is null or reservation_capacity > 0);

-- ---------- Pedidos: con limites ----------
create or replace function public.create_order(
  p_venue_id uuid,
  p_table_code uuid,
  p_order_type text,
  p_items jsonb,
  p_payment_method text,
  p_customer_name text default null,
  p_customer_phone text default null,
  p_notes text default null,
  p_language text default 'es'
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v public.venues%rowtype;
  v_table_id uuid;
  v_table_label text;
  v_order_id uuid;
  v_item jsonb;
  v_prod public.products%rowtype;
  v_qty int;
  v_total numeric(10,2) := 0;
  v_lang text;
begin
  select * into v from public.venues where id = p_venue_id and active;
  if not found then raise exception 'Local no disponible'; end if;

  if p_order_type not in ('dine_in','pickup','delivery') then
    raise exception 'Tipo de pedido no valido';
  end if;
  if p_payment_method not in ('cash','card') then
    raise exception 'Metodo de pago no valido';
  end if;
  if p_payment_method = 'cash' and not v.accepts_cash then
    raise exception 'Este local no acepta efectivo';
  end if;
  if p_payment_method = 'card' and not v.accepts_card then
    raise exception 'Este local no acepta pago con tarjeta';
  end if;

  if p_order_type = 'dine_in' then
    select id, label into v_table_id, v_table_label
    from public.venue_tables
    where code = p_table_code and venue_id = p_venue_id and active;
    if not found then raise exception 'Mesa no valida'; end if;

    if (select count(*) from public.orders
         where table_id = v_table_id and created_at > now() - interval '2 minutes') >= 5 then
      raise exception 'Demasiados pedidos seguidos desde esta mesa. Espera un momento o avisa al camarero.';
    end if;
  else
    if not v.accepts_remote_orders then
      raise exception 'Este local no acepta pedidos a distancia';
    end if;
    if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
      raise exception 'Nombre y telefono obligatorios';
    end if;
    if (select count(*) from public.orders
         where venue_id = p_venue_id and customer_phone = left(trim(p_customer_phone), 30)
           and created_at > now() - interval '1 hour') >= 3 then
      raise exception 'Has hecho varios pedidos seguidos. Espera un poco o llama al local.';
    end if;
  end if;

  if (select count(*) from public.orders
       where venue_id = p_venue_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'El local esta recibiendo muchos pedidos. Intentalo de nuevo en un minuto.';
  end if;

  if jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 50 then
    raise exception 'Pedido vacio o demasiado grande';
  end if;

  v_lang := case when p_language = any (v.languages) then p_language else v.default_language end;

  insert into public.orders (venue_id, table_id, table_label, order_type, payment_method,
                             customer_name, customer_phone, notes, language)
  values (p_venue_id, v_table_id, v_table_label, p_order_type, p_payment_method,
          left(trim(p_customer_name), 80), left(trim(p_customer_phone), 30),
          left(p_notes, 500), v_lang)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 50 then
      raise exception 'Cantidad no valida';
    end if;

    select * into v_prod from public.products
    where id = (v_item->>'product_id')::uuid
      and venue_id = p_venue_id and active and available;
    if not found then raise exception 'Producto no disponible'; end if;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, notes)
    values (v_order_id, v_prod.id,
            coalesce(v_prod.name_i18n->>v.default_language, 'Producto'),
            v_prod.price, v_qty, left(v_item->>'notes', 200));

    v_total := v_total + v_prod.price * v_qty;
  end loop;

  if v_total > 1000 then
    raise exception 'El importe del pedido es demasiado alto. Avisa al camarero.';
  end if;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

-- ---------- Reservas: con limites y aforo ----------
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

  select reservation_capacity into v_cap from public.venues where id = p_venue_id;
  if v_cap is not null then
    select coalesce(sum(party_size), 0) into v_used
      from public.reservations
     where venue_id = p_venue_id and status in ('pending','confirmed')
       and date_trunc('hour', reserved_at at time zone 'Europe/Madrid')
         = date_trunc('hour', p_reserved_at at time zone 'Europe/Madrid');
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

-- ---------- Registro de locales: maximo 3 por cuenta ----------
create or replace function public.create_venue(p_name text, p_slug text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesion primero'; end if;
  if (select count(*) from public.venue_members
       where user_id = auth.uid() and role = 'owner') >= 3 then
    raise exception 'Has alcanzado el maximo de locales por cuenta.';
  end if;
  insert into public.venues (name, slug)
  values (trim(p_name), lower(trim(p_slug)))
  returning id into v_id;
  insert into public.venue_members (venue_id, user_id, role)
  values (v_id, auth.uid(), 'owner');
  return v_id;
end;
$$;
