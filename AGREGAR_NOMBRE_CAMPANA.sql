alter table public.jimport_store_settings add column if not exists campaign_name text not null default 'Black Friday';
notify pgrst, 'reload schema';
