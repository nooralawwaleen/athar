-- ATHAR registered-users view for the owner — run ONCE in Supabase
-- Dashboard > SQL Editor. Project: athar-noor. Idempotent (safe re-run).
--
-- Run AFTER supabase-analytics.sql, supabase-events.sql and
-- supabase-display-name.sql (it reads profiles.display_name).
-- Do NOT re-run supabase-analytics.sql / supabase-events.sql after
-- this file: they recreate the stats RPCs with the old single-owner
-- guard and would lock the second owner account out again.
--
-- Security model:
--   * get_registered_users() is SECURITY DEFINER (it must read
--     auth.users), but returns rows ONLY when the caller's verified
--     JWT email is one of the two owner accounts below. Every other
--     caller — signed-in or not — gets 'not authorized' (42501).
--   * anon has no EXECUTE at all; authenticated may call, server decides.
--   * No table grants change: clients still cannot SELECT auth.users,
--     profiles of others, or xp_transactions of others directly.
--   * This file also widens get_athar_stats() / get_athar_event_stats()
--     to the same two owner accounts so both can open /admin.html.

-- Registered users: email + display name + XP + signup + provider ----
create or replace function public.get_registered_users()
returns table (
  email text,
  display_name text,
  total_xp bigint,
  signed_up_at timestamptz,
  provider text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if v_email not in ('bidounrasmal@gmail.com', 'saidmuhsins@gmail.com') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    u.email::text,
    nullif(btrim(p.display_name), ''),
    coalesce(x.total_xp, 0)::bigint,
    u.created_at,
    coalesce(nullif(u.raw_app_meta_data ->> 'provider', ''), 'email')
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join (
    select t.user_id, sum(t.amount)::bigint as total_xp
    from public.xp_transactions t
    group by t.user_id
  ) x on x.user_id = u.id
  order by u.created_at desc;
end;
$$;

revoke all on function public.get_registered_users() from public, anon;
grant execute on function public.get_registered_users() to authenticated;

-- Same two-owner guard for the existing stats RPCs -------------------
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
  if v_email not in ('bidounrasmal@gmail.com', 'saidmuhsins@gmail.com') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select
    (select count(*) from public.visits v
      where (v.visited_at at time zone 'Asia/Dubai')::date = v_today),
    (select count(*) from public.visits v
      where (v.visited_at at time zone 'Asia/Dubai')::date >= v_week_start),
    (select count(*) from public.visits),
    (select count(*) from auth.users),
    (select count(*) from public.progress p
      where p.status = 'completed' and p.item_key like 'inv-%'),
    (select coalesce(sum(x.amount), 0)::bigint from public.xp_transactions x);
end;
$$;

revoke all on function public.get_athar_stats() from public, anon;
grant execute on function public.get_athar_stats() to authenticated;

create or replace function public.get_athar_event_stats()
returns table (
  name text,
  today bigint,
  week bigint,
  total bigint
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
  if v_email not in ('bidounrasmal@gmail.com', 'saidmuhsins@gmail.com') then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select e.name,
    count(*) filter (where (e.created_at at time zone 'Asia/Dubai')::date = v_today),
    count(*) filter (where (e.created_at at time zone 'Asia/Dubai')::date >= v_week_start),
    count(*)
  from public.events e
  group by e.name
  order by count(*) desc;
end;
$$;

revoke all on function public.get_athar_event_stats() from public, anon;
grant execute on function public.get_athar_event_stats() to authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select * from public.get_registered_users();
-- In the SQL Editor there is no user JWT, so the call above is refused
-- with "not authorized" — that refusal is the expected proof the guard
-- works. The real list appears in /admin.html after owner sign-in.
