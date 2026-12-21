-- Replace the placeholder in a deployment copy only. This stores public vacancies, never resumes.
create schema if not exists private;
create table private.prepai_daily_jobs (
  slot integer primary key,
  batch_day date not null,
  listings jsonb check (jsonb_typeof(listings)='array' and octet_length(listings::text)<=5000000)
);
alter table private.prepai_daily_jobs enable row level security;
revoke all on private.prepai_daily_jobs from public,anon,authenticated;
create function public.prepai_job_batch(credential text, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  claimed boolean := false;
  entries jsonb;
begin
  if credential is null or encode(sha256(convert_to(credential,'UTF8')),'hex') <> 'REPLACE_WITH_CACHE_KEY_SHA256' then
    raise exception 'Unauthorized';
  end if;
  if payload is null then
    insert into private.prepai_daily_jobs as saved(slot,batch_day) values(extract(dow from today)::integer,today)
      on conflict(slot) do update set batch_day=today,listings=null where saved.batch_day<today;
    claimed:=found;
  else
    update private.prepai_daily_jobs set listings=payload where batch_day=today and listings is null;
  end if;
  select coalesce(jsonb_agg(j.value order by d.batch_day desc),'[]'::jsonb)
    into entries from private.prepai_daily_jobs d cross join lateral jsonb_array_elements(d.listings) j
    where d.batch_day>=today-6;
  return jsonb_build_object('claimed',claimed,'entries',entries);
end;
$$;
revoke all on function public.prepai_job_batch(text,jsonb) from public,authenticated;
grant execute on function public.prepai_job_batch(text,jsonb) to anon;
