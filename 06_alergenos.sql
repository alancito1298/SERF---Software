-- =====================================================
-- SERF - Alergenos de cada producto
-- Ejecutar UNA vez en el SQL Editor de Supabase, ANTES de subir el panel nuevo
-- =====================================================

-- 'allergens' ya existe; se anaden las trazas y la marca "el local ha revisado los alergenos"
alter table public.products
  add column if not exists traces text[] not null default '{}',
  add column if not exists allergen_info boolean not null default false;

-- Solo se admiten las claves de la lista de 14 alergenos
alter table public.products drop constraint if exists products_allergens_valid;
alter table public.products add constraint products_allergens_valid check (
  allergens <@ array['gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs']::text[]
  and traces <@ array['gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs']::text[]
);
