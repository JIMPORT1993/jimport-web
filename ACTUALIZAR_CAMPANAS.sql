ALTER TABLE public.jimport_store_settings
 ADD COLUMN IF NOT EXISTS campaign_scope text NOT NULL DEFAULT 'all',
 ADD COLUMN IF NOT EXISTS campaign_product_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
 ADD COLUMN IF NOT EXISTS weekly_product_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
 ADD COLUMN IF NOT EXISTS campaign_end_at timestamptz;
NOTIFY pgrst, 'reload schema';
