-- Ejecutar una sola vez. Conserva todos los datos y las políticas existentes.
alter table public.jimport_store_settings add column if not exists weekly_offer jsonb not null default '{"enabled":false,"percent":10,"start":null,"end":null,"items":{}}'::jsonb;
notify pgrst, 'reload schema';
