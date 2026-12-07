-- JIMPORT AI IMAGE & SOCIAL CATALOG
-- Migración aditiva. No modifica productos, precios, inventario ni la cola social existente.
-- Ejecutar una sola vez en Supabase > SQL Editor.

begin;

create table if not exists public.jimport_ai_campaigns (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  title text not null,
  caption text not null default '',
  image_path text not null,
  image_sha256 text not null,
  status text not null default 'generated'
    check (status in ('generated','approved','partially_published','published','archived')),
  facebook_status text not null default 'not_started'
    check (facebook_status in ('not_started','ready','publishing','published','failed','uncertain')),
  instagram_status text not null default 'not_started'
    check (instagram_status in ('not_started','ready','publishing','published','failed','uncertain')),
  facebook_post_id text,
  instagram_post_id text,
  facebook_published_at timestamptz,
  instagram_published_at timestamptz,
  approved_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_error text
);
create index if not exists jimport_ai_campaigns_product_created_idx
  on public.jimport_ai_campaigns(product_id, created_at desc);
create index if not exists jimport_ai_campaigns_status_idx
  on public.jimport_ai_campaigns(status, created_at desc);

create table if not exists public.jimport_ai_campaign_items (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.jimport_ai_campaigns(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  position integer not null default 0 check (position between 0 and 8),
  title_snapshot text not null,
  brand_snapshot text not null default '',
  description_snapshot text not null default '',
  image_url text not null,
  product_url text not null,
  created_at timestamptz not null default now(),
  unique(campaign_id, product_id),
  unique(campaign_id, position)
);
create index if not exists jimport_ai_campaign_items_campaign_idx
  on public.jimport_ai_campaign_items(campaign_id, position);

create or replace function public.jimport_ai_campaign_replace_items(
  p_campaign_id uuid,
  p_items jsonb
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.jimport_is_admin() then
    raise exception 'No autorizado';
  end if;
  if not exists (
    select 1 from public.jimport_ai_campaigns
    where id = p_campaign_id and status = 'generated'
  ) then
    raise exception 'Solo se pueden editar los productos de una campaña generada y aún no aprobada';
  end if;
  if coalesce(jsonb_typeof(p_items),'') <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 8 then
    raise exception 'El carrusel debe tener entre 1 y 8 productos';
  end if;
  delete from public.jimport_ai_campaign_items where campaign_id = p_campaign_id;
  insert into public.jimport_ai_campaign_items(
    campaign_id, product_id, position, title_snapshot, brand_snapshot,
    description_snapshot, image_url, product_url
  )
  select p_campaign_id, x.product_id, x.position, x.title_snapshot,
         coalesce(x.brand_snapshot,''), coalesce(x.description_snapshot,''),
         x.image_url, x.product_url
  from jsonb_to_recordset(p_items) as x(
    product_id uuid, position integer, title_snapshot text, brand_snapshot text,
    description_snapshot text, image_url text, product_url text
  );
end;
$$;
revoke all on function public.jimport_ai_campaign_replace_items(uuid,jsonb) from public;
grant execute on function public.jimport_ai_campaign_replace_items(uuid,jsonb) to authenticated;

alter table public.jimport_ai_campaigns enable row level security;
alter table public.jimport_ai_campaign_items enable row level security;

drop policy if exists "JIMPORT admins manage AI campaigns" on public.jimport_ai_campaigns;
create policy "JIMPORT admins manage AI campaigns"
  on public.jimport_ai_campaigns for all to authenticated
  using (public.jimport_is_admin())
  with check (public.jimport_is_admin());

drop policy if exists "Public read approved AI campaigns" on public.jimport_ai_campaigns;
create policy "Public read approved AI campaigns"
  on public.jimport_ai_campaigns for select to anon, authenticated
  using (status in ('approved','partially_published','published'));

drop policy if exists "JIMPORT admins manage AI campaign items" on public.jimport_ai_campaign_items;
create policy "JIMPORT admins manage AI campaign items"
  on public.jimport_ai_campaign_items for all to authenticated
  using (public.jimport_is_admin())
  with check (public.jimport_is_admin());

drop policy if exists "Public read approved AI campaign items" on public.jimport_ai_campaign_items;
create policy "Public read approved AI campaign items"
  on public.jimport_ai_campaign_items for select to anon, authenticated
  using (
    exists (
      select 1 from public.jimport_ai_campaigns c
      where c.id = campaign_id
        and c.status in ('approved','partially_published','published')
    )
  );

grant select on public.jimport_ai_campaigns, public.jimport_ai_campaign_items to anon, authenticated;
grant insert, update, delete on public.jimport_ai_campaigns, public.jimport_ai_campaign_items to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('jimport-ai-campaigns','jimport-ai-campaigns',true,52428800,array['image/jpeg','video/mp4'])
on conflict (id) do update set
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = array['image/jpeg','video/mp4'];

drop policy if exists "JIMPORT admins read AI campaign images" on storage.objects;
create policy "JIMPORT admins read AI campaign images"
  on storage.objects for select to authenticated
  using (bucket_id='jimport-ai-campaigns' and public.jimport_is_admin());

drop policy if exists "JIMPORT admins upload AI campaign images" on storage.objects;
create policy "JIMPORT admins upload AI campaign images"
  on storage.objects for insert to authenticated
  with check (bucket_id='jimport-ai-campaigns' and public.jimport_is_admin());

drop policy if exists "JIMPORT admins update AI campaign images" on storage.objects;
create policy "JIMPORT admins update AI campaign images"
  on storage.objects for update to authenticated
  using (bucket_id='jimport-ai-campaigns' and public.jimport_is_admin())
  with check (bucket_id='jimport-ai-campaigns' and public.jimport_is_admin());

drop policy if exists "JIMPORT admins delete AI campaign images" on storage.objects;
create policy "JIMPORT admins delete AI campaign images"
  on storage.objects for delete to authenticated
  using (bucket_id='jimport-ai-campaigns' and public.jimport_is_admin());

-- Registro de envíos usado por /api/marketing-ai para evitar duplicados.
create table if not exists public.jimport_marketing_posts (
  job uuid not null,
  platform text not null check(platform in ('Facebook','Instagram','Telegram')),
  status text not null check(status in ('pending','published','uncertain')),
  caption text not null,
  external_id text,
  created_at timestamptz not null default now(),
  primary key(job,platform)
);
alter table public.jimport_marketing_posts enable row level security;
grant select,insert,update on public.jimport_marketing_posts to authenticated;
drop policy if exists marketing_admin on public.jimport_marketing_posts;
create policy marketing_admin on public.jimport_marketing_posts for all to authenticated
  using(public.jimport_is_admin()) with check(public.jimport_is_admin());

create table if not exists public.jimport_social_connection (
  id text primary key check(id='meta'),
  encrypted text not null
);
alter table public.jimport_social_connection enable row level security;
revoke all on public.jimport_social_connection from anon, authenticated;
grant select,insert,update,delete on public.jimport_social_connection to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('jimport-marketing','jimport-marketing',true,3000000,array['image/jpeg'])
on conflict(id) do nothing;

notify pgrst, 'reload schema';
commit;
