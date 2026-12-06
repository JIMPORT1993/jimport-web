-- JIMPORT SMART CATALOG MATCH V17
-- Historial persistente de fichas aprobadas para que no vuelvan a salir en búsquedas.
create table if not exists public.jimport_catalog_match_history (
  product_id uuid primary key references public.products(id) on delete cascade,
  source_url text,
  approved_at timestamptz not null default now()
);

alter table public.jimport_catalog_match_history enable row level security;

drop policy if exists "JIMPORT catalog match history select" on public.jimport_catalog_match_history;
drop policy if exists "JIMPORT catalog match history insert" on public.jimport_catalog_match_history;
drop policy if exists "JIMPORT catalog match history update" on public.jimport_catalog_match_history;

create policy "JIMPORT catalog match history select"
on public.jimport_catalog_match_history
for select to anon, authenticated
using (true);

create policy "JIMPORT catalog match history insert"
on public.jimport_catalog_match_history
for insert to anon, authenticated
with check (true);

create policy "JIMPORT catalog match history update"
on public.jimport_catalog_match_history
for update to anon, authenticated
using (true)
with check (true);

grant select, insert, update on public.jimport_catalog_match_history to anon, authenticated;
