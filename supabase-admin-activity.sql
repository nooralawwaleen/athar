-- ATHAR admin activity: readable recent-events feed (2026-12-16).
-- Run once in Supabase SQL Editor AFTER supabase-events.sql and
-- supabase-admin-users.sql. Owner-only, enforced in the database.
-- Returns only anonymous event name/meta/language/time: no user ids,
-- no emails, no personal data.

create or replace function public.get_athar_recent_events()
returns table (
  name text,
  meta text,
  lang text,
  created_at timestamptz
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
  select e.name, e.meta, e.lang, e.created_at
  from public.events e
  order by e.created_at desc
  limit 30;
end;
$$;

revoke all on function public.get_athar_recent_events() from public, anon;
grant execute on function public.get_athar_recent_events() to authenticated;
