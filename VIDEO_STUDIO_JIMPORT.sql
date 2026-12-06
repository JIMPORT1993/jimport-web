-- JIMPORT Studio: videos propios vinculados a fichas de producto.
-- Ejecutar UNA SOLA VEZ en Supabase > SQL Editor del proyecto JIMPORT.
begin;

create table if not exists public.jimport_studio_videos (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  caption text not null default '',
  video_path text not null unique,
  video_url text not null check (video_url ~ '^https://'),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jimport_studio_videos enable row level security;

drop policy if exists "Public can view published JIMPORT Studio videos" on public.jimport_studio_videos;
create policy "Public can view published JIMPORT Studio videos"
on public.jimport_studio_videos for select to anon, authenticated
using (is_published or public.jimport_is_admin());

drop policy if exists "Admins insert JIMPORT Studio videos" on public.jimport_studio_videos;
create policy "Admins insert JIMPORT Studio videos"
on public.jimport_studio_videos for insert to authenticated
with check (public.jimport_is_admin());

drop policy if exists "Admins update JIMPORT Studio videos" on public.jimport_studio_videos;
create policy "Admins update JIMPORT Studio videos"
on public.jimport_studio_videos for update to authenticated
using (public.jimport_is_admin()) with check (public.jimport_is_admin());

drop policy if exists "Admins delete JIMPORT Studio videos" on public.jimport_studio_videos;
create policy "Admins delete JIMPORT Studio videos"
on public.jimport_studio_videos for delete to authenticated
using (public.jimport_is_admin());

grant select on public.jimport_studio_videos to anon, authenticated;
grant insert, update, delete on public.jimport_studio_videos to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jimport-studio-videos', 'jimport-studio-videos', true, 41943040, array['video/mp4'])
on conflict (id) do update set
  public = true,
  file_size_limit = 41943040,
  allowed_mime_types = array['video/mp4'];

drop policy if exists "Admins upload JIMPORT Studio videos" on storage.objects;
create policy "Admins upload JIMPORT Studio videos"
on storage.objects for insert to authenticated
with check (bucket_id = 'jimport-studio-videos' and public.jimport_is_admin());

drop policy if exists "Admins delete JIMPORT Studio videos" on storage.objects;
create policy "Admins delete JIMPORT Studio videos"
on storage.objects for delete to authenticated
using (bucket_id = 'jimport-studio-videos' and public.jimport_is_admin());

commit;
