-- ATHAR analytics — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent where practical).
--
-- Security model:
--   * Anyone (anon or signed-in) may INSERT one anonymous visit row.
--     Column-level grants mean clients cannot set id or visited_at.
--   * Nobody can SELECT/UPDATE/DELETE visit rows through the API.
--   * Aggregate statistics are exposed only through get_athar_stats(),
--     which refuses every caller except the verified owner account
--     bidounrasmal@gmail.com. It returns totals only, never raw rows,
--     emails, or per-user data.

create table if not exists public.visits (
  id bigint generated always as identity primary key,
  visited_at timestamptz not null default now(),
  path text not null default '/',
  lang text not null default 'ar',
  referrer text
);

-- Column constraints (added separately so re-running stays safe).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'visits_path_len') then
    alter table public.visits
      add constraint visits_path_len check (char_length(path) between 1 and 200);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'visits_lang_ok') then
    alter table public.visits
      add constraint visits_lang_ok check (lang in ('ar', 'en'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'visits_referrer_len') then
    alter table public.visits
      add constraint visits_referrer_len
      check (referrer is null or char_length(referrer) <= 300);
  end if;
end $$;

create index if not exists visits_visited_at_idx
  on public.visits (visited_at desc);

alter table public.visits enable row level security;

-- Start from zero privileges, then allow INSERT of the three safe
-- columns only. No SELECT grant exists for anon/authenticated, and
-- there is deliberately no select/update/delete policy.
revoke all on table public.visits from public, anon, authenticated;
grant insert (path, lang, referrer) on table public.visits to anon, authenticated;
grant usage, select on sequence public.visits_id_seq to anon, authenticated;

drop policy if exists "anyone can record an anonymous visit" on public.visits;
create policy "anyone can record an anonymous visit"
  on public.visits
  for insert
  to anon, authenticated
  with check (
    char_length(path) between 1 and 200
    and lang in ('ar', 'en')
    and (referrer is null or char_length(referrer) <= 300)
  );

-- Aggregate-only statistics for the owner.
-- "Today" and "this week" (Monday-start) use Asia/Dubai local dates.
create or replace function public.get_athar_stats()
returns table (
  visits_today bigint,
  visits_week bigint,
  visits_total bigint,
  registered_users bigint,
  investigations_completed bigint,
  total_xp bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_today date := (now() at time zone 'Asia/Dubai')::date;
  v_week_start date := date_trunc('week', (now() at time zone 'Asia/Dubai'))::date;
begin
  if v_email <> 'bidounrasmal@gmail.com' then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    (select count(*) from public.visits v
      where (v.visited_at at time zone 'Asia/Dubai')::date = v_today),
    (select count(*) from public.visits v
      where (v.visited_at at time zone 'Asia/Dubai')::date >= v_week_start),
    (select count(*) from public.visits),
    (select count(*) from public.profiles),
    (select count(*) from public.progress p
      where p.status = 'completed' and p.item_key like 'inv-%'),
    (select coalesce(sum(x.amount), 0)::bigint from public.xp_transactions x);
end;
$$;

revoke all on function public.get_athar_stats() from public, anon;
grant execute on function public.get_athar_stats() to authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select * from public.get_athar_stats();
-- In the SQL Editor there is no user JWT, so the call above is refused
-- with "not authorized" — that refusal is the expected proof the guard
-- works. Real numbers appear in admin.html after owner sign-in.
