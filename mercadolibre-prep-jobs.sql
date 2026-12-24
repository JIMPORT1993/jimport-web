create table if not exists public.jimport_ml_prep_jobs (
 id uuid primary key default gen_random_uuid(), uid uuid not null, session_ref text not null, ids uuid[] not null, mode text not null check(mode in ('free','classic','auto')), cursor integer not null default 0, locked boolean not null default false, expires_at timestamptz not null default (now()+interval '20 minutes'), last_error text, created_at timestamptz not null default now()
);
alter table public.jimport_ml_prep_jobs enable row level security;
revoke all on public.jimport_ml_prep_jobs from public,anon,authenticated;
grant select,insert,update,delete on public.jimport_ml_prep_jobs to service_role;