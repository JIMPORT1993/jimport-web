create table if not exists public.jimport_social_ai_removed_posts (
 job uuid not null,
 platform text not null check (platform in ('Facebook','Instagram')),
 external_id text not null,
 caption text,
 published_at timestamptz not null,
 verified_missing_at timestamptz not null default now(),
 primary key(job,platform,external_id)
);
alter table public.jimport_social_ai_removed_posts enable row level security;
revoke all on public.jimport_social_ai_removed_posts from public,anon,authenticated;
grant select,insert on public.jimport_social_ai_removed_posts to service_role;
create or replace function public.jimport_social_ai_release_missing(p_job uuid,p_platform text,p_external_id text,p_created_at timestamptz)
returns boolean language sql security invoker set search_path='' as $$
 with removed as (
  delete from public.jimport_marketing_posts
  where job=p_job and platform=p_platform and external_id=p_external_id and created_at=p_created_at and status='published'
  returning job,platform,external_id,caption,created_at
 ), saved as (
  insert into public.jimport_social_ai_removed_posts(job,platform,external_id,caption,published_at)
  select job,platform,external_id,caption,created_at from removed
  on conflict(job,platform,external_id) do nothing returning job
 )
 select exists(select 1 from removed);
$$;
revoke all on function public.jimport_social_ai_release_missing(uuid,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.jimport_social_ai_release_missing(uuid,text,text,timestamptz) to service_role;