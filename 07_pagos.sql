-- =====================================================
-- SERF - Pago con tarjeta (Stripe Connect)
-- Ejecutar UNA vez en el SQL Editor de Supabase, ANTES de subir el panel y el menu nuevos
-- =====================================================

-- 1) Datos de Stripe de cada local y referencia del pago en el pedido
alter table public.venues
  add column if not exists stripe_account_id text,
  add column if not exists stripe_charges_enabled boolean not null default false;
alter table public.orders add column if not exists payment_ref text;

-- 2) Nuevos estados: "esperando pago" y pago "fallido"
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('awaiting_payment','new','preparing','ready','served','cancelled'));
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('pending','paid','refunded','failed'));

-- 3) Solo el servidor (las funciones de Stripe) puede cambiar los datos de Stripe de un local
create or replace function public.protect_stripe_columns()
returns trigger language plpgsql as $$
begin
  if (new.stripe_account_id is distinct from old.stripe_account_id
      or new.stripe_charges_enabled is distinct from old.stripe_charges_enabled)
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'No autorizado';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_protect_stripe on public.venues;
create trigger trg_protect_stripe before update on public.venues
  for each row execute function public.protect_stripe_columns();

-- 4) Crear pedido: el pago con tarjeta solo se admite si el local tiene Stripe activo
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
  if p_payment_method = 'card' and not (v.accepts_card and v.stripe_charges_enabled) then
    raise exception 'Este local no acepta pago con tarjeta';
  end if;

  if p_order_type = 'dine_in' then
    select id, label into v_table_id, v_table_label
    from public.venue_tables
    where code = p_table_code and venue_id = p_venue_id and active;
    if not found then raise exception 'Mesa no valida'; end if;

    if (select count(*) from public.orders
         where table_id = v_table_id and created_at > now() - interval '2 minutes') >= 5 then
      raise exception 'Demasiados pedidos seguidos desde esta mesa. Espera un momento o avisa al personal.';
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

  -- un pedido con tarjeta queda "esperando pago" y NO llega al panel hasta que Stripe confirma el cobro
  insert into public.orders (venue_id, table_id, table_label, order_type, payment_method,
                             customer_name, customer_phone, notes, language, status)
  values (p_venue_id, v_table_id, v_table_label, p_order_type, p_payment_method,
          left(trim(p_customer_name), 80), left(trim(p_customer_phone), 30),
          left(p_notes, 500), v_lang,
          case when p_payment_method = 'card' then 'awaiting_payment' else 'new' end)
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
    raise exception 'El importe del pedido es demasiado alto. Avisa al personal.';
  end if;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

-- 5) Los pedidos con tarjeta que nadie paga se cancelan solos a las 2 horas
create extension if not exists pg_cron;
select cron.schedule('serf-pedidos-sin-pagar', '*/15 * * * *', $$
  update public.orders
     set status = 'cancelled', payment_status = 'failed'
   where status = 'awaiting_payment'
     and created_at < now() - interval '2 hours';
$$);
