-- OFERTAS SEMANALES JIMPORT
-- Ejecutar una sola vez en Supabase > SQL Editor.
-- Esta tabla es independiente de products: no modifica los precios del catálogo.
create table if not exists public.weekly_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  discount_percent numeric(5,2) not null default 15 check (discount_percent > 0 and discount_percent <= 100),
  retail_before numeric(12,2) not null check (retail_before > 0),
  live_before numeric(12,2) not null check (live_before > 0),
  wholesale_before numeric(12,2) not null check (wholesale_before > 0),
  start_at timestamptz,
  end_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_offers_valid_dates check (start_at is null or end_at is null or end_at > start_at)
);
create index if not exists weekly_offers_active_dates_idx
  on public.weekly_offers(active, start_at, end_at);
alter table public.weekly_offers enable row level security;
drop policy if exists "Public can view active weekly offers" on public.weekly_offers;
create policy "Public can view active weekly offers"
  on public.weekly_offers for select to anon
  using (active = true and (start_at is null or start_at <= now()) and (end_at is null or end_at >= now()));
drop policy if exists "Authenticated can view weekly offers" on public.weekly_offers;
create policy "Authenticated can view weekly offers"
  on public.weekly_offers for select to authenticated using (true);
drop policy if exists "Authenticated can insert weekly offers" on public.weekly_offers;
create policy "Authenticated can insert weekly offers"
  on public.weekly_offers for insert to authenticated with check (true);
drop policy if exists "Authenticated can update weekly offers" on public.weekly_offers;
create policy "Authenticated can update weekly offers"
  on public.weekly_offers for update to authenticated using (true) with check (true);
drop policy if exists "Authenticated can delete weekly offers" on public.weekly_offers;
create policy "Authenticated can delete weekly offers"
  on public.weekly_offers for delete to authenticated using (true);
grant select on public.weekly_offers to anon, authenticated;
grant insert, update, delete on public.weekly_offers to authenticated;
notify pgrst, 'reload schema';
