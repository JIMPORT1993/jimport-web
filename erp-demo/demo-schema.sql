create table public.jimport_erp_demo_v1 (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1 check (revision > 0),
 snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object' and snapshot->>'mode' = 'DEMO' and octet_length(snapshot::text) <= 2000000),
 updated_at timestamptz not null default now()
);
alter table public.jimport_erp_demo_v1 enable row level security;
revoke all on public.jimport_erp_demo_v1 from public, anon, authenticated;
grant select, insert, update on public.jimport_erp_demo_v1 to authenticated;
create policy "demo admin read own" on public.jimport_erp_demo_v1 for select to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.jimport_admins a where a.user_id=(select auth.uid())));
create policy "demo admin insert own" on public.jimport_erp_demo_v1 for insert to authenticated with check (owner_id=(select auth.uid()) and exists(select 1 from public.jimport_admins a where a.user_id=(select auth.uid())));
create policy "demo admin update own" on public.jimport_erp_demo_v1 for update to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.jimport_admins a where a.user_id=(select auth.uid()))) with check (owner_id=(select auth.uid()) and exists(select 1 from public.jimport_admins a where a.user_id=(select auth.uid())));
