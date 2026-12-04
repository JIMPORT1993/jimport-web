-- JIMPORT | Ofertas semanales programables
-- Ejecutar una sola vez en Supabase > SQL Editor.
create table if not exists public.weekly_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  discount_percent integer not null check (discount_percent between 1 and 90),
  campaign_name text not null default 'Ofertas semanales',
  start_at timestamptz not null,
  end_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint weekly_offers_valid_dates check (end_at > start_at)
);
create index if not exists weekly_offers_active_dates_idx
  on public.weekly_offers(active,start_at,end_at);
create index if not exists weekly_offers_product_idx
  on public.weekly_offers(product_id);
alter table public.weekly_offers enable row level security;
drop policy if exists "weekly offers public read active" on public.weekly_offers;
create policy "weekly offers public read active" on public.weekly_offers
  for select to anon, authenticated using (
    active = true and start_at <= now() and end_at >= now()
  );
drop policy if exists "weekly offers admin manage" on public.weekly_offers;
create policy "weekly offers admin manage" on public.weekly_offers
  for all to authenticated using (public.jimport_is_admin())
  with check (public.jimport_is_admin());
grant select on public.weekly_offers to anon, authenticated;
grant insert,update,delete on public.weekly_offers to authenticated;
