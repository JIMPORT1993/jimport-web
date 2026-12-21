-- JIMPORT: request/response catalog exchange. No writes to products, stock or sales.
begin;
create table if not exists public.jimport_erp_catalog_request (
  singleton boolean primary key default true check (singleton),
  request_id uuid not null,
  requested_at timestamptz not null,
  responded_at timestamptz,
  rows jsonb,
  check (rows is null or jsonb_typeof(rows)='array')
);
alter table public.jimport_erp_catalog_request enable row level security;
revoke all on public.jimport_erp_catalog_request from public, anon, authenticated;
grant select, insert, update on public.jimport_erp_catalog_request to authenticated;
drop policy if exists "ERP request admins" on public.jimport_erp_catalog_request;
create policy "ERP request admins" on public.jimport_erp_catalog_request for all to authenticated
  using ((select public.jimport_is_admin())) with check ((select public.jimport_is_admin()));

create or replace function public.jimport_erp_request_catalog()
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid:=pg_catalog.gen_random_uuid();
begin
  if auth.uid() is null or not coalesce(public.jimport_is_admin(),false) then raise exception 'Solo administrador JIMPORT.' using errcode='42501'; end if;
  insert into public.jimport_erp_catalog_request(singleton,request_id,requested_at)
    values(true,v_id,pg_catalog.now())
    on conflict(singleton) do update set request_id=excluded.request_id,requested_at=excluded.requested_at,responded_at=null,rows=null;
  return v_id;
end;$$;

create or replace function public.jimport_erp_pending_catalog()
returns uuid language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or not coalesce(public.jimport_is_admin(),false) then raise exception 'Solo administrador JIMPORT.' using errcode='42501'; end if;
  return (select request_id from public.jimport_erp_catalog_request where singleton and responded_at is null and requested_at>pg_catalog.now()-interval '5 minutes');
end;$$;

create or replace function public.jimport_erp_publish_catalog(p_request_id uuid,p_rows jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or not coalesce(public.jimport_is_admin(),false) then raise exception 'Solo administrador JIMPORT.' using errcode='42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Lote inválido.'; end if;
  if jsonb_array_length(p_rows)>5000 or pg_catalog.octet_length(p_rows::text)>8000000 then raise exception 'Catálogo demasiado grande.'; end if;
  if exists (select 1 from jsonb_array_elements(p_rows) r where jsonb_typeof(r) is distinct from 'object') then raise exception 'Producto inválido.'; end if;
  if exists (select 1 from jsonb_array_elements(p_rows) r
             cross join lateral jsonb_object_keys(r) k
             where k not in ('sku','barcode','barcode2','barcode3','name','brand','model','category','web_id','stock','min','price','cost','image_url','description'))
  then raise exception 'Campos ajenos al catálogo.'; end if;
  update public.jimport_erp_catalog_request set rows=p_rows,responded_at=pg_catalog.now()
    where singleton and request_id=p_request_id and responded_at is null and requested_at>pg_catalog.now()-interval '5 minutes';
  return found;
end;$$;

create or replace function public.jimport_erp_read_catalog(p_request_id uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_request public.jimport_erp_catalog_request%rowtype;
begin
  if auth.uid() is null or not coalesce(public.jimport_is_admin(),false) then raise exception 'Solo administrador JIMPORT.' using errcode='42501'; end if;
  select * into v_request from public.jimport_erp_catalog_request where singleton and request_id=p_request_id;
  if not found then return jsonb_build_object('status','replaced'); end if;
  if v_request.requested_at<=pg_catalog.now()-interval '5 minutes' then return jsonb_build_object('status','expired'); end if;
  if v_request.responded_at is null then return jsonb_build_object('status','waiting'); end if;
  return jsonb_build_object('status','ready','received_at',v_request.responded_at,'rows',v_request.rows);
end;$$;

revoke execute on function public.jimport_erp_request_catalog(),public.jimport_erp_pending_catalog(),public.jimport_erp_publish_catalog(uuid,jsonb),public.jimport_erp_read_catalog(uuid) from public,anon,authenticated;
grant execute on function public.jimport_erp_request_catalog(),public.jimport_erp_pending_catalog(),public.jimport_erp_publish_catalog(uuid,jsonb),public.jimport_erp_read_catalog(uuid) to authenticated;
commit;
