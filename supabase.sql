create table if not exists public.prepai_workspaces (
  owner uuid primary key references auth.users(id) on delete cascade,
  content jsonb not null check (jsonb_typeof(content)='object' and octet_length(content::text)<=8000000)
);
alter table public.prepai_workspaces enable row level security;
revoke all on public.prepai_workspaces from public, anon, authenticated;
grant select,insert,update,delete on public.prepai_workspaces to authenticated;
drop policy if exists prepai_owner on public.prepai_workspaces;
create policy prepai_owner on public.prepai_workspaces for all to authenticated
using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
