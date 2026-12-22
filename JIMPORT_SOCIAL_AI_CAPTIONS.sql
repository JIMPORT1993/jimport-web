create table if not exists public.jimport_social_ai_captions (
 product_id uuid primary key,
 source_hash text not null check (source_hash ~ '^[a-f0-9]{64}$'),
 caption_body text not null check (char_length(caption_body) between 10 and 1800),
 created_at timestamptz not null default now()
);
alter table public.jimport_social_ai_captions enable row level security;
revoke all on public.jimport_social_ai_captions from public, anon, authenticated;
grant select,insert,update on public.jimport_social_ai_captions to service_role;