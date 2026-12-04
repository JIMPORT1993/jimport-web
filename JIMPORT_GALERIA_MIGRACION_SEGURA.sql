-- JIMPORT: galería de fotografías adicionales por producto. Ejecutar una sola vez.
-- No modifica precios, inventario, productos existentes ni campañas.
alter table public.products
  add column if not exists gallery_images text[] not null default array[]::text[];

comment on column public.products.gallery_images is
  'URLs HTTPS de fotografías adicionales del mismo producto; image_url conserva la portada.';

select column_name, data_type, udt_name
from information_schema.columns
where table_schema='public' and table_name='products'
  and column_name in ('image_url','gallery_images');
