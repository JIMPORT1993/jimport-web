alter table public.jimport_store_settings add column if not exists campaign_discount_mode text not null default 'special';
alter table public.jimport_store_settings alter column campaign_discount_mode set default 'special';
update public.jimport_store_settings set campaign_discount_mode='special' where id='main';
notify pgrst, 'reload schema';
