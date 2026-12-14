-- =====================================================
-- SERF - Esquema inicial
-- =====================================================

-- ---------- TABLAS ----------

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (length(name) between 1 and 120),
  default_language text not null default 'es',
  languages text[] not null default array['es','en'],
  currency text not null default 'EUR',
  theme jsonb not null default '{"primary":"#1f6feb","background":"#ffffff","font":"sans-serif","logo_url":null}',
  accepts_cash boolean not null default true,
  accepts_card boolean not null default false,
  accepts_remote_orders boolean not null default false,
  accepts_reservations boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.venue_members (
  venue_id uuid not null references public.venues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner','staff')),
  created_at timestamptz not null default now(),
  primary key (venue_id, user_id)
);
create index on public.venue_members (user_id);

create table public.venue_tables (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  label text not null check (length(label) between 1 and 40),
  code uuid not null unique default gen_random_uuid(),
  active boolean not null default true,
  unique (venue_id, label)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  name_i18n jsonb not null,
  sort_order int not null default 0,
  active boolean not null default true
);
create index on public.categories (venue_id, sort_order);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name_i18n jsonb not null,
  description_i18n jsonb not null default '{}',
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  allergens text[] not null default '{}',
  available boolean not null default true,
  active boolean not null default true,
  sort_order int not null default 0
);
create index on public.products (venue_id, category_id, sort_order);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  name text not null,
  unit text not null default 'ud',
  stock numeric(12,3) not null default 0,
  min_stock numeric(12,3) not null default 0
);
create index on public.inventory_items (venue_id);

create table public.product_ingredients (
  product_id uuid not null references public.products(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete cascade,
  quantity numeric(12,3) not null check (quantity > 0),
  primary key (product_id, inventory_item_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  table_id uuid references public.venue_tables(id) on delete set null,
  table_label text,
  order_type text not null check (order_type in ('dine_in','pickup','delivery')),
  status text not null default 'new' check (status in ('new','preparing','ready','served','cancelled')),
  payment_method text not null check (payment_method in ('cash','card')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','refunded')),
  customer_name text,
  customer_phone text,
  notes text,
  language text not null default 'es',
  total numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);
create index on public.orders (venue_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity between 1 and 50),
  notes text
);
create index on public.order_items (order_id);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  party_size int not null check (party_size between 1 and 30),
  reserved_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','completed')),
  notes text,
  created_at timestamptz not null default now()
);
create index on public.reservations (venue_id, reserved_at);

-- ---------- FUNCIONES AUXILIARES DE SEGURIDAD ----------

create or replace function public.is_venue_member(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.venue_members m
    where m.venue_id = p_venue_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_venue_owner(p_venue_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.venue_members m
    where m.venue_id = p_venue_id and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

-- ---------- RLS ----------

alter table public.venues enable row level security;
alter table public.venue_members enable row level security;
alter table public.venue_tables enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.inventory_items enable row level security;
alter table public.product_ingredients enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reservations enable row level security;

-- venues
create policy "venues_public_read" on public.venues
  for select to anon, authenticated using (active);
create policy "venues_member_read" on public.venues
  for select to authenticated using (public.is_venue_member(id));
create policy "venues_owner_update" on public.venues
  for update to authenticated
  using (public.is_venue_owner(id)) with check (public.is_venue_owner(id));
create policy "venues_owner_delete" on public.venues
  for delete to authenticated using (public.is_venue_owner(id));

-- venue_members
create policy "members_read" on public.venue_members
  for select to authenticated using (public.is_venue_member(venue_id));
create policy "members_owner_insert" on public.venue_members
  for insert to authenticated with check (public.is_venue_owner(venue_id));
create policy "members_owner_update" on public.venue_members
  for update to authenticated
  using (public.is_venue_owner(venue_id)) with check (public.is_venue_owner(venue_id));
create policy "members_owner_delete" on public.venue_members
  for delete to authenticated using (public.is_venue_owner(venue_id));

-- tablas gestionadas por el personal del local
create policy "tables_staff_all" on public.venue_tables
  for all to authenticated
  using (public.is_venue_member(venue_id)) with check (public.is_venue_member(venue_id));

create policy "categories_public_read" on public.categories
  for select to anon, authenticated using (active);
create policy "categories_staff_all" on public.categories
  for all to authenticated
  using (public.is_venue_member(venue_id)) with check (public.is_venue_member(venue_id));

create policy "products_public_read" on public.products
  for select to anon, authenticated using (active);
create policy "products_staff_all" on public.products
  for all to authenticated
  using (public.is_venue_member(venue_id)) with check (public.is_venue_member(venue_id));

create policy "inventory_staff_all" on public.inventory_items
  for all to authenticated
  using (public.is_venue_member(venue_id)) with check (public.is_venue_member(venue_id));

create policy "ingredients_staff_all" on public.product_ingredients
  for all to authenticated
  using (exists (select 1 from public.products p
                 where p.id = product_id and public.is_venue_member(p.venue_id)))
  with check (exists (select 1 from public.products p
                      where p.id = product_id and public.is_venue_member(p.venue_id)));

create policy "orders_staff_all" on public.orders
  for all to authenticated
  using (public.is_venue_member(venue_id)) with check (public.is_venue_member(venue_id));

create policy "order_items_staff_all" on public.order_items
  for all to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and public.is_venue_member(o.venue_id)))
  with check (exists (select 1 from public.orders o
                      where o.id = order_id and public.is_venue_member(o.venue_id)));

create policy "reservations_staff_all" on public.reservations
  for all to authenticated
  using (public.is_venue_member(venue_id)) with check (public.is_venue_member(venue_id));

-- ---------- FUNCIONES PUBLICAS (las usan los clientes) ----------

-- Crear pedido: el servidor valida todo y calcula los precios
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
  else
    if not v.accepts_remote_orders then
      raise exception 'Este local no acepta pedidos a distancia';
    end if;
    if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
      raise exception 'Nombre y telefono obligatorios';
    end if;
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

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

-- Consultar estado de un pedido (el id es un UUID imposible de adivinar)
create or replace function public.get_order_status(p_order_id uuid)
returns table(status text, payment_status text)
language sql stable security definer set search_path = public as $$
  select o.status, o.payment_status from public.orders o where o.id = p_order_id;
$$;

-- Saber el nombre de la mesa a partir del codigo del QR
create or replace function public.get_table_label(p_venue_id uuid, p_code uuid)
returns text
language sql stable security definer set search_path = public as $$
  select t.label from public.venue_tables t
  where t.venue_id = p_venue_id and t.code = p_code and t.active;
$$;

-- Crear reserva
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

  insert into public.reservations (venue_id, customer_name, customer_phone,
                                   party_size, reserved_at, notes)
  values (p_venue_id, left(trim(p_name), 80), left(trim(p_phone), 30),
          p_party_size, p_reserved_at, left(p_notes, 500))
  returning id into v_id;
  return v_id;
end;
$$;

-- Crear un local nuevo (lo usa el hostelero al registrarse)
create or replace function public.create_venue(p_name text, p_slug text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesion primero'; end if;
  insert into public.venues (name, slug)
  values (trim(p_name), lower(trim(p_slug)))
  returning id into v_id;
  insert into public.venue_members (venue_id, user_id, role)
  values (v_id, auth.uid(), 'owner');
  return v_id;
end;
$$;

-- ---------- PERMISOS (el acceso automatico a la API esta desactivado) ----------

grant usage on schema public to anon, authenticated;

grant select on public.venues, public.categories, public.products to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_venue_member(uuid) to authenticated;
grant execute on function public.is_venue_owner(uuid) to authenticated;
grant execute on function public.create_venue(text, text) to authenticated;
grant execute on function public.create_order(uuid, uuid, text, jsonb, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_order_status(uuid) to anon, authenticated;
grant execute on function public.get_table_label(uuid, uuid) to anon, authenticated;
grant execute on function public.create_reservation(uuid, text, text, int, timestamptz, text) to anon, authenticated;

-- ---------- TIEMPO REAL: avisar al panel cuando llega un pedido ----------

alter publication supabase_realtime add table public.orders;