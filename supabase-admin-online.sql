-- ATHAR admin "online now" with names (2026-12-16).
-- Run once in Supabase SQL Editor. Owner-only reading, enforced in
-- the database: heartbeat rows live in a table with RLS enabled and
-- NO direct policies, so anon/authenticated cannot read or write it
-- directly. Visitors write only through athar_online_heartbeat(),
-- proving ownership of their tab row with a random secret (only its
-- SHA-256 hash is stored). The owner reads display name / village
-- username / current page / last heartbeat through
-- get_athar_online_now(). No emails, no user ids are stored or
-- returned. Names are never placed on a public Realtime channel;
-- the village pill stays anonymous count-only on athar-village-live.

create table if not exists public.online_sessions (
  session_id text primary key,
  secret_hash text not null,
  display_name text,
  username text,
  page text not null default 'home',
  registered boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

alter table public.online_sessions enable row level security;
-- Intentionally no policies: direct table access is denied for
-- anon/authenticated; only the security-definer RPCs below touch it.
revoke all on table public.online_sessions from public, anon, authenticated;

create index if not exists online_sessions_last_seen_idx
  on public.online_sessions (last_seen desc);

-- Visitor heartbeat: one row per open tab, refreshed every ~30s
-- while the tab is visible. A row is "online" for 90 seconds.
create or replace function public.athar_online_heartbeat(
  p_session text,
  p_secret text,
  p_name text default null,
  p_username text default null,
  p_page text default 'home',
  p_registered boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_hash text;
  v_name text := nullif(btrim(regexp_replace(coalesce(p_name, ''), '[\x00-\x1f\x7f]', '', 'g')), '');
  v_username text := nullif(lower(btrim(coalesce(p_username, ''))), '');
  v_page text := coalesce(nullif(btrim(p_page), ''), 'home');
  v_fresh integer;
begin
  if p_session is null or p_session !~ '^[A-Za-z0-9_-]{16,64}$' then
    return false;
  end if;
  if p_secret is null or length(p_secret) < 32 or length(p_secret) > 128 then
    return false;
  end if;
  v_hash := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  v_name := left(v_name, 30);
  if v_username is not null and v_username !~ '^[a-z0-9._]{1,30}$' then
    v_username := null;
  end if;
  if v_page not in ('home','learn','play','worship','adhkar',
      'investigations','games','library','leaders','profile','path',
      'verify','reel','village','atlas') then
    v_page := 'home';
  end if;

  -- Opportunistic cleanup of stale tabs.
  delete from public.online_sessions
  where last_seen < now() - interval '10 minutes';

  -- Flood guard: refuse brand-new sessions beyond a generous cap.
  if not exists (select 1 from public.online_sessions
                 where session_id = p_session) then
    select count(*) into v_fresh from public.online_sessions
    where last_seen > now() - interval '90 seconds';
    if v_fresh >= 1000 then
      return false;
    end if;
  end if;

  insert into public.online_sessions as s
    (session_id, secret_hash, display_name, username, page, registered, last_seen)
  values
    (p_session, v_hash, v_name, v_username, v_page,
     coalesce(p_registered, false), now())
  on conflict (session_id) do update
    set display_name = excluded.display_name,
        username = excluded.username,
        page = excluded.page,
        registered = excluded.registered,
        last_seen = now()
    where s.secret_hash = v_hash;

  return found;
end;
$$;

revoke all on function public.athar_online_heartbeat(text, text, text, text, text, boolean)
  from public;
grant execute on function public.athar_online_heartbeat(text, text, text, text, text, boolean)
  to anon, authenticated;

-- Owner-only online list: names/usernames/page, never emails.
create or replace function public.get_athar_online_now()
returns table (
  display_name text,
  username text,
  page text,
  registered boolean,
  last_seen timestamptz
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
  select s.display_name, s.username, s.page, s.registered, s.last_seen
  from public.online_sessions s
  where s.last_seen > now() - interval '90 seconds'
  order by (s.display_name is null and s.username is null),
           s.last_seen desc
  limit 200;
end;
$$;

revoke all on function public.get_athar_online_now() from public, anon;
grant execute on function public.get_athar_online_now() to authenticated;
