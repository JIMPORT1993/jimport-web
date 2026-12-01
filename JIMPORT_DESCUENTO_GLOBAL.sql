alter table public.jimport_store_settings add column if not exists campaign_discount_mode text not null default 'special';
notify pgrst, 'reload schema';
