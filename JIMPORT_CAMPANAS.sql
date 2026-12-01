begin;
alter table public.jimport_store_settings add column if not exists campaign_start_at timestamptz, add column if not exists campaign_end_at timestamptz, add column if not exists campaign_title text;
-- Retira únicamente restricciones CHECK que limitan la columna de campaña antigua.
do $$ declare r record; begin for r in select conname from pg_constraint where conrelid='public.jimport_store_settings'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%black_friday_campaign%' loop execute format('alter table public.jimport_store_settings drop constraint %I',r.conname); end loop; end $$;
notify pgrst, 'reload schema';
commit;
