-- Ejecutar una sola vez; no elimina productos ni tablas.
alter table public.jimport_store_settings add column if not exists annual_campaign jsonb not null default '{}'::jsonb;
alter table public.jimport_store_settings add column if not exists weekly_selection jsonb not null default '{}'::jsonb;
