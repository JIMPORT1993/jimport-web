-- JIMPORT Studio 2.0
-- Migración aditiva: biblioteca en la nube, calendario editorial y métricas de videos.
-- Ejecutar UNA SOLA VEZ en Supabase > SQL Editor. No modifica productos, precios ni aprobaciones existentes.

begin;

create table if not exists public.jimport_studio_assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  asset_type text not null default 'flyer'
    check (asset_type in ('flyer','video_cover','story','reel_cover','other')),
  title text not null,
  caption text not null default '',
  storage_path text not null unique,
  mime_type text not null default 'image/jpeg',
  width integer,
  height integer,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.jimport_studio_assets enable row level security;
drop policy if exists "JIMPORT admins manage studio assets" on public.jimport_studio_assets;
create policy "JIMPORT admins manage studio assets"
on public.jimport_studio_assets for all to authenticated
using (public.jimport_is_admin())
with check (public.jimport_is_admin());
grant select, insert, update, delete on public.jimport_studio_assets to authenticated;

create table if not exists public.jimport_studio_calendar (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  channel text not null check (channel in ('Instagram','Facebook','TikTok','WhatsApp','Telegram','Instagram + Facebook')),
  content_type text not null check (content_type in ('flyer','video','story','reel')),
  title text not null,
  caption text not null default '',
  scheduled_at timestamptz,
  status text not null default 'draft' check (status in ('draft','planned','approved','published','cancelled')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jimport_studio_calendar_scheduled_idx
on public.jimport_studio_calendar (scheduled_at);
alter table public.jimport_studio_calendar enable row level security;
drop policy if exists "JIMPORT admins manage studio calendar" on public.jimport_studio_calendar;
create policy "JIMPORT admins manage studio calendar"
on public.jimport_studio_calendar for all to authenticated
using (public.jimport_is_admin())
with check (public.jimport_is_admin());
grant select, insert, update, delete on public.jimport_studio_calendar to authenticated;

create table if not exists public.jimport_studio_events (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.jimport_studio_videos(id) on delete cascade,
  event_type text not null check (event_type in ('view','product_click')),
  session_key uuid not null,
  created_at timestamptz not null default now(),
  unique (video_id, event_type, session_key)
);
create index if not exists jimport_studio_events_video_idx
on public.jimport_studio_events (video_id, event_type, created_at desc);
alter table public.jimport_studio_events enable row level security;
drop policy if exists "JIMPORT admins read studio events" on public.jimport_studio_events;
create policy "JIMPORT admins read studio events"
on public.jimport_studio_events for select to authenticated
using (public.jimport_is_admin());
drop policy if exists "Public can register published video events" on public.jimport_studio_events;
create policy "Public can register published video events"
on public.jimport_studio_events for insert to anon, authenticated
with check (
  event_type in ('view','product_click')
  and exists (
    select 1 from public.jimport_studio_videos v
    where v.id = video_id and v.is_published = true
  )
);
grant select, insert on public.jimport_studio_events to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jimport-studio-assets','jimport-studio-assets',false,8388608,array['image/jpeg'])
on conflict (id) do update set
  public = false,
  file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg'];

drop policy if exists "JIMPORT admins read studio assets storage" on storage.objects;
create policy "JIMPORT admins read studio assets storage"
on storage.objects for select to authenticated
using (bucket_id = 'jimport-studio-assets' and public.jimport_is_admin());
drop policy if exists "JIMPORT admins upload studio assets storage" on storage.objects;
create policy "JIMPORT admins upload studio assets storage"
on storage.objects for insert to authenticated
with check (bucket_id = 'jimport-studio-assets' and public.jimport_is_admin());
drop policy if exists "JIMPORT admins delete studio assets storage" on storage.objects;
create policy "JIMPORT admins delete studio assets storage"
on storage.objects for delete to authenticated
using (bucket_id = 'jimport-studio-assets' and public.jimport_is_admin());

create or replace function public.jimport_studio_analytics_summary()
returns table(video_id uuid, views bigint, product_clicks bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.jimport_is_admin() then
    raise exception 'No autorizado';
  end if;
  return query
  select v.id,
         count(e.id) filter (where e.event_type = 'view')::bigint as views,
         count(e.id) filter (where e.event_type = 'product_click')::bigint as product_clicks
  from public.jimport_studio_videos v
  left join public.jimport_studio_events e on e.video_id = v.id
  group by v.id;
end;
$$;
revoke all on function public.jimport_studio_analytics_summary() from public;
grant execute on function public.jimport_studio_analytics_summary() to authenticated;

notify pgrst, 'reload schema';
commit;
