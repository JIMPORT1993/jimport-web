create table if not exists public.jimport_ml_sessions (
 uid uuid primary key, session_id text not null, encrypted_token text not null, revision text not null, refreshing boolean not null default false
);
create table if not exists public.jimport_ml_listings (
 seller_id text not null, product_id uuid not null, status text not null check(status in ('pending','publishing','published','uncertain','failed')),
 item_id text, detail text, draft jsonb, updated_at timestamptz not null default now(), primary key(seller_id,product_id)
);
alter table public.jimport_ml_sessions enable row level security;
alter table public.jimport_ml_listings enable row level security;
revoke all on public.jimport_ml_sessions,public.jimport_ml_listings from public,anon,authenticated;
grant select,insert,update,delete on public.jimport_ml_sessions,public.jimport_ml_listings to service_role;