-- JIMPORT V11.2: additive, existing primary codes and stock remain unchanged.
alter table public.jimport_erp_links add column if not exists barcode2 text, add column if not exists barcode3 text;
create unique index if not exists jimport_erp_links_barcode2_uq on public.jimport_erp_links(lower(barcode2)) where barcode2 is not null;
create unique index if not exists jimport_erp_links_barcode3_uq on public.jimport_erp_links(lower(barcode3)) where barcode3 is not null;
create or replace function public.jimport_erp_validate_barcodes()
returns trigger language plpgsql security invoker set search_path='' as $$
declare c text; a text[];
begin
  perform pg_catalog.pg_advisory_xact_lock(184731150);
  a:=array_remove(array[new.barcode,new.barcode2,new.barcode3],null);
  if (new.barcode is null and (new.barcode2 is not null or new.barcode3 is not null)) or (new.barcode2 is null and new.barcode3 is not null) then
    raise exception 'Registra primero el código principal y luego los alternativos.';
  end if;
  foreach c in array a loop
    if length(c) not between 1 and 80 or c !~ '^[!-~]+$' then raise exception 'Código inválido: usa texto visible sin espacios.'; end if;
  end loop;
  if (select count(distinct lower(v)) from unnest(a) as v)<>cardinality(a) then raise exception 'Código repetido en el mismo producto.'; end if;
  if exists(
    select 1 from public.jimport_erp_links l
    where l.product_id<>new.product_id and
      exists(select 1 from unnest(array[new.sku,new.barcode,new.barcode2,new.barcode3]) n(v)
             where lower(n.v)=any(array[lower(l.sku),lower(l.barcode),lower(l.barcode2),lower(l.barcode3)]))
  ) then raise exception 'El código ya pertenece a otro producto o coincide con su SKU.'; end if;
  return new;
end;
$$;
create trigger jimport_erp_validate_barcodes_trg before insert or update of sku,barcode,barcode2,barcode3
on public.jimport_erp_links for each row execute function public.jimport_erp_validate_barcodes();
create or replace function public.jimport_erp_import(p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  r jsonb; v_id uuid; v_link uuid; v_sku text; v_bar text; v_existing_bar text; v_bar2 text; v_bar3 text; v_old2 text; v_old3 text; v_replace boolean; v_new boolean;
  v_product public.products%rowtype; v_inv public.jimport_inventory_private%rowtype;
  v_qty integer; v_min integer; v_cost numeric; v_price numeric;
  v_name text; v_brand text; v_model text; v_category text; v_image text; v_desc text;
  v_added integer:=0; v_updated integer:=0; v_has_inv boolean;
  v_stock boolean; v_prices boolean; v_costs boolean; v_link_sku text;
begin
  if auth.uid() is null or not coalesce(public.jimport_is_admin(),false) then raise exception 'Solo administrador JIMPORT.' using errcode='42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Lote inválido.'; end if;
  if jsonb_array_length(p_rows)<1 or jsonb_array_length(p_rows)>500 then raise exception 'Máximo 500 productos por lote.'; end if;
  -- Serialize imports, and lock individual existing records while validating previews.
  perform pg_catalog.pg_advisory_xact_lock(184731150);
  for r in select value from jsonb_array_elements(p_rows)
  loop
    v_id:=nullif(r->>'id','')::uuid; v_new:=v_id is null;
    v_sku:=btrim(coalesce(r->>'sku','')); v_bar:=nullif(btrim(coalesce(r->>'barcode','')),'');
    v_bar2:=nullif(btrim(coalesce(r->>'barcode2','')),''); v_bar3:=nullif(btrim(coalesce(r->>'barcode3','')),'');
    v_replace:=coalesce((r->>'replace_barcodes')::boolean,false);
    if length(v_sku) not between 1 and 80 or v_sku ~ '[[:cntrl:]]' or length(coalesce(v_bar,''))>80 or coalesce(v_bar,'') ~ '[[:cntrl:]]' then raise exception 'SKU o barras inválidos.'; end if;
    v_stock:=coalesce((r->>'update_stock')::boolean,false);
    v_prices:=coalesce((r->>'update_price')::boolean,false);
    v_costs:=coalesce((r->>'update_cost')::boolean,false);
    v_qty:=nullif(r->>'quantity','')::integer; v_min:=nullif(r->>'min_quantity','')::integer;
    v_price:=nullif(r->>'price','')::numeric; v_cost:=nullif(r->>'cost','')::numeric;
    if v_qty is not null and (v_qty<0 or v_qty>1000000000) or v_min is not null and (v_min<0 or v_min>1000000000) or v_price is not null and (v_price<0 or v_price>10000000 or round(v_price,2)<>v_price) or v_cost is not null and (v_cost<0 or v_cost>10000000 or round(v_cost,2)<>v_cost) then raise exception 'Importes o cantidades inválidos para %',v_sku; end if;
    v_link:=null;
    select product_id into v_link from public.jimport_erp_links where lower(sku)=lower(v_sku);
    if v_new then
      if v_link is not null then raise exception 'SKU ya vinculado: %. Vuelve a revisar el Excel.',v_sku; end if;
      v_name:=btrim(coalesce(r->>'name',''));v_brand:=btrim(coalesce(r->>'brand',''));v_model:=nullif(btrim(coalesce(r->>'model','')),'');v_category:=coalesce(nullif(btrim(r->>'category'),''),'VARIOS');
      v_image:=nullif(btrim(r->>'image_url'),'');v_desc:=nullif(r->>'description','');
      if length(v_name) not between 1 and 120 or length(v_brand) not between 1 and 60 or length(coalesce(v_model,''))>80 or length(v_category)>100 or length(coalesce(v_image,''))>2000 or length(coalesce(v_desc,''))>5000 or (v_image is not null and v_image !~* '^https?://') or v_price is null or v_price<=0 or v_qty is null then raise exception 'Completa nombre, marca, cantidad y precio para %',v_sku; end if;
      -- Reject unlinked probable duplicates rather than creating a second listing.
      if exists(select 1 from public.products p where lower(btrim(p.name))=lower(v_name) or (lower(btrim(p.brand))=lower(v_brand) and v_model is not null and lower(btrim(p.model))=lower(v_model))) then raise exception 'Posible duplicado de nombre o modelo para %; revísalo.',v_sku; end if;
      insert into public.products(name,brand,model,category,price,stock,image_url,description,active)
      values (v_name,v_brand,coalesce(v_model,v_sku),v_category,v_price,case when v_qty>0 then 'En stock' else 'Agotado' end,v_image,v_desc,false)
      returning id into v_id;
      insert into public.jimport_inventory_private(product_id,quantity,min_quantity,landed_cost)
      values(v_id,v_qty,coalesce(v_min,1),coalesce(v_cost,0))
      on conflict(product_id) do update set quantity=excluded.quantity,min_quantity=excluded.min_quantity,landed_cost=excluded.landed_cost,updated_at=now();
      insert into public.jimport_erp_links(product_id,sku,barcode,barcode2,barcode3) values(v_id,v_sku,v_bar,v_bar2,v_bar3);
      v_added:=v_added+1;
    else
      if v_link is not null and v_link<>v_id then raise exception 'SKU vinculado a otro artículo: %',v_sku; end if;
      select * into v_product from public.products where id=v_id for update;
      if not found then raise exception 'Producto eliminado/cambiado: %',v_sku; end if;
      if v_product.name is distinct from r->>'expected_name' then raise exception 'La ficha cambió. Revisa el Excel nuevamente: %',v_sku; end if;
      if v_prices and v_product.price is distinct from (r->>'expected_price')::numeric then raise exception 'El precio web cambió desde la vista previa: %',v_sku; end if;
      select * into v_inv from public.jimport_inventory_private where product_id=v_id for update;
      v_has_inv:=found;
      if v_stock or v_costs then
        if not v_has_inv or v_inv.quantity is distinct from (r->>'expected_quantity')::integer or v_inv.min_quantity is distinct from (r->>'expected_min')::integer or v_inv.landed_cost is distinct from (r->>'expected_cost')::numeric then raise exception 'El inventario web cambió o falta: %. Revisa nuevamente.',v_sku; end if;
      end if;
      select sku,barcode,barcode2,barcode3 into v_link_sku,v_existing_bar,v_old2,v_old3 from public.jimport_erp_links where product_id=v_id for update;
      if found and lower(v_link_sku)<>lower(v_sku) then raise exception 'El artículo ya tiene otro SKU estable (%). No se cambia.',v_link_sku; end if;
      if (v_replace or r ? 'expected_barcode2' or r ? 'expected_barcode3') then
        if coalesce(v_existing_bar,'')<>coalesce(r->>'expected_barcode','') or coalesce(v_old2,'')<>coalesce(r->>'expected_barcode2','') or coalesce(v_old3,'')<>coalesce(r->>'expected_barcode3','') then
          raise exception 'Cambiaron los códigos web de %. Actualiza y vuelve a revisar.',v_sku;
        end if;
      elsif v_existing_bar is not null and v_bar is not null and lower(v_existing_bar)<>lower(v_bar) and coalesce(r->>'expected_barcode','')<>v_existing_bar then
        raise exception 'Cambió el código de barras web: %',v_sku;
      end if;
      if not v_replace then
        v_bar:=coalesce(v_bar,v_existing_bar);
        v_bar2:=coalesce(v_bar2,v_old2);
        v_bar3:=coalesce(v_bar3,v_old3);
      end if;
      if v_prices and v_price is not null then update public.products set price=v_price where id=v_id; end if;
      if (v_stock and (v_qty is not null and v_qty is distinct from v_inv.quantity or v_min is not null and v_min is distinct from v_inv.min_quantity)) or (v_costs and v_cost is not null and v_cost is distinct from v_inv.landed_cost) then
        update public.jimport_inventory_private set quantity=case when v_stock then coalesce(v_qty,quantity) else quantity end,
          min_quantity=case when v_stock then coalesce(v_min,min_quantity) else min_quantity end,
          landed_cost=case when v_costs then coalesce(v_cost,landed_cost) else landed_cost end,updated_at=now() where product_id=v_id;
        -- Existing inventory trigger derives availability from stock on every update.
        -- Preserve the merchant's status unless quantities actually changed.
        update public.products set stock=case
          when v_stock and v_qty is not null and v_qty is distinct from v_inv.quantity then
            case when v_qty>0 then 'En stock' when v_product.stock in ('Bajo pedido','Producto llegando') then v_product.stock else 'Agotado' end
          else v_product.stock end where id=v_id;
      end if;
      insert into public.jimport_erp_links(product_id,sku,barcode,barcode2,barcode3) values(v_id,v_sku,v_bar,v_bar2,v_bar3)
      on conflict(product_id) do update set barcode=excluded.barcode,barcode2=excluded.barcode2,barcode3=excluded.barcode3,updated_at=now();
      v_updated:=v_updated+1;
    end if;
  end loop;
  return jsonb_build_object('added',v_added,'updated',v_updated);
end;
$$;
grant execute on function public.jimport_erp_import(jsonb) to authenticated;
