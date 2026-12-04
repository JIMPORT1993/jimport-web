-- JIMPORT | Migración aditiva y conservadora para galería de productos
-- No elimina ni modifica productos, precios, inventario, IDs ni campañas.
-- Ejecutar en Supabase > SQL Editor. Repetible (idempotente).
BEGIN;
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS gallery_images text[] NOT NULL DEFAULT ARRAY[]::text[];
COMMENT ON COLUMN public.products.gallery_images IS
  'URLs HTTPS de fotografías adicionales del mismo modelo de producto; portada en image_url.';
COMMIT;

-- Comprobación de solo lectura:
SELECT column_name, data_type, udt_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'products'
  AND column_name IN ('gallery_images','price','wholesale_price','stock','id')
ORDER BY column_name;
