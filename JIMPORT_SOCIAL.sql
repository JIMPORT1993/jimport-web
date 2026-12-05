-- Ejecutar una vez después de la migración de administradores existente.
begin;
create table if not exists public.jimport_social_queue (
 product_id uuid primary key,
 queued_at timestamptz not null default now(),
 facebook_status text not null default 'pending' check (facebook_status in ('pending','publishing','published','review','skipped')),
 instagram_status text not null default 'pending' check (instagram_status in ('pending','publishing','published','review','skipped')),
 facebook_post_id text, instagram_post_id text,
 last_error text, updated_at timestamptz not null default now()
);
alter table public.jimport_social_queue enable row level security;
revoke all on public.jimport_social_queue from anon, authenticated;
grant select on public.jimport_social_queue to authenticated;
grant all on public.jimport_social_queue to service_role;
drop policy if exists jimport_social_read on public.jimport_social_queue;
create policy jimport_social_read on public.jimport_social_queue for select to authenticated using (public.jimport_is_admin());
create or replace function public.jimport_social_on_insert() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.jimport_social_queue(product_id) values (new.id) on conflict do nothing;
 return new;
end; $$;
revoke all on function public.jimport_social_on_insert() from public;
drop trigger if exists jimport_social_new_product on public.products;
create trigger jimport_social_new_product after insert on public.products for each row execute function public.jimport_social_on_insert();
-- Añadir un producto existente a la cola, sin repetir el que ya se publicó.
create or replace function public.jimport_social_enqueue(p_id uuid) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not public.jimport_is_admin() then raise exception 'No autorizado'; end if;
 if not exists (select 1 from public.products where id=p_id and active=true) then raise exception 'Producto no visible'; end if;
 insert into public.jimport_social_queue(product_id) values(p_id) on conflict do nothing;
end; $$;
revoke all on function public.jimport_social_enqueue(uuid) from public;
grant execute on function public.jimport_social_enqueue(uuid) to authenticated;
-- Reintentar exclusivamente tras confirmar manualmente que no existe la publicación.
create or replace function public.jimport_social_retry(p_id uuid,p_channel text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not public.jimport_is_admin() then raise exception 'No autorizado'; end if;
 if p_channel='facebook' then
  update public.jimport_social_queue set facebook_status='pending', updated_at=now() where product_id=p_id and facebook_status in ('review','publishing') and facebook_post_id is null;
 elsif p_channel='instagram' then
  update public.jimport_social_queue set instagram_status='pending', updated_at=now() where product_id=p_id and instagram_status in ('review','publishing') and instagram_post_id is null;
 else raise exception 'Canal no válido'; end if;
end; $$;
revoke all on function public.jimport_social_retry(uuid,text) from public;
grant execute on function public.jimport_social_retry(uuid,text) to authenticated;
-- Solo lectura pública de imágenes generadas; ninguna escritura pública.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('jimport-social','jimport-social',true,8388608,array['image/jpeg'])
on conflict (id) do nothing;
commit;
