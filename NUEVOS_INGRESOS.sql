create table if not exists public.jimport_new_arrivals (
 id text primary key check (id='main'),
 enabled boolean not null default true,
 shine boolean not null default true,
 glow boolean not null default true,
 items jsonb not null default '[]'::jsonb check(jsonb_typeof(items)='array')
);
alter table public.jimport_new_arrivals enable row level security;
drop policy if exists arrivals_read on public.jimport_new_arrivals;
create policy arrivals_read on public.jimport_new_arrivals for select to anon, authenticated using (true);
drop policy if exists arrivals_write on public.jimport_new_arrivals;
create policy arrivals_write on public.jimport_new_arrivals for all to authenticated using (public.jimport_is_admin()) with check (public.jimport_is_admin());
grant select on public.jimport_new_arrivals to anon, authenticated;
grant insert, update on public.jimport_new_arrivals to authenticated;
insert into public.jimport_new_arrivals(id) values ('main') on conflict do nothing;
notify pgrst, 'reload schema';
