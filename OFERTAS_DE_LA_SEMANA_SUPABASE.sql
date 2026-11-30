-- OFERTAS DE LA SEMANA · JIMPORT
-- Ejecutar una sola vez en Supabase SQL Editor.
create table if not exists public.jimport_weekly_offers (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null unique references public.products(id) on delete cascade,
 discount_percent integer not null default 15 check (discount_percent between 1 and 90),
 active boolean not null default true,
 starts_at timestamptz,
 ends_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint jimport_weekly_dates_valid check (starts_at is null or ends_at is null or ends_at > starts_at)
);
alter table public.jimport_weekly_offers enable row level security;
drop policy if exists "Public can read active weekly offers" on public.jimport_weekly_offers;
create policy "Public can read active weekly offers" on public.jimport_weekly_offers for select using (active = true);
drop policy if exists "Admins manage weekly offers" on public.jimport_weekly_offers;
create policy "Admins manage weekly offers" on public.jimport_weekly_offers for all using (public.jimport_is_admin()) with check (public.jimport_is_admin());
create index if not exists jimport_weekly_offers_active_idx on public.jimport_weekly_offers(active, starts_at, ends_at);
