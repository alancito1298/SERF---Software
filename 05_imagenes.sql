-- =====================================================
-- SERF - Imagenes: fotos de productos y portada del menu
-- Ejecutar UNA vez en el SQL Editor de Supabase
-- =====================================================

-- Carpeta publica de imagenes (maximo 2 MB por archivo, solo imagenes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('venue-media', 'venue-media', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Cada local solo puede tocar los archivos de SU carpeta (la primera parte de la ruta es el id del local)
create or replace function public.venue_media_ok(p_name text)
returns boolean
language sql stable security definer set search_path = public as $$
  select case
           when split_part(p_name, '/', 1) ~ '^[0-9a-fA-F-]{36}$'
             then public.is_venue_member(split_part(p_name, '/', 1)::uuid)
           else false
         end;
$$;
revoke execute on function public.venue_media_ok(text) from public, anon;
grant execute on function public.venue_media_ok(text) to authenticated;

drop policy if exists "venue_media_staff_select" on storage.objects;
drop policy if exists "venue_media_staff_insert" on storage.objects;
drop policy if exists "venue_media_staff_update" on storage.objects;
drop policy if exists "venue_media_staff_delete" on storage.objects;

create policy "venue_media_staff_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'venue-media' and public.venue_media_ok(name));

create policy "venue_media_staff_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'venue-media' and public.venue_media_ok(name));

create policy "venue_media_staff_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'venue-media' and public.venue_media_ok(name))
  with check (bucket_id = 'venue-media' and public.venue_media_ok(name));

create policy "venue_media_staff_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'venue-media' and public.venue_media_ok(name));
