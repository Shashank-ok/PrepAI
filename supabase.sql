create table if not exists public.prepai (id text primary key, value jsonb not null, expiry bigint);
alter table public.prepai enable row level security;
revoke all on public.prepai from anon, authenticated;
grant select, insert, update, delete on public.prepai to service_role;
create extension if not exists pg_cron;
select cron.schedule('prepai-cleanup','* * * * *', $$delete from public.prepai where expiry <= extract(epoch from now())*1000$$);
