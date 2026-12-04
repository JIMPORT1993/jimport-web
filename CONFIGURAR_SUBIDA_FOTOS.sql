insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('jimport-product-images','jimport-product-images',true,10485760,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
drop policy if exists "JIMPORT product image upload" on storage.objects;
create policy "JIMPORT product image upload" on storage.objects for insert to authenticated with check (bucket_id='jimport-product-images' and public.jimport_is_admin());
