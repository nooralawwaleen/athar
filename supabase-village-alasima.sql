-- قرية أَثَر: Alasima lessons backend (owner order 2026-12-17).
-- Run ONCE in Supabase Dashboard > SQL Editor AFTER
-- supabase-village-personal-codes.sql. Idempotent.
-- Frontend degrades gracefully until this is applied:
-- reservations stay on-device, participation days are device-only,
-- majlis is local, monument top-5 is all-time leaderboard.
--
-- What it adds:
--   1) village_reservations — comment «بيتي + علم بلدك» reserves a
--      public census house number. Reservation NEVER grants
--      ownership/editing: claim_house4 + personal code still gate
--      binding, exactly as before.
--   2) village_participation — one counted participation day per
--      house per day (correct answer / adhkar / mission / site),
--      recorded only with owner-token proof. Drives the 5-step
--      house ladder (tent -> house -> majlis -> library -> diwan).
--   3) village_majlis + members — 4-friend majlis, server-persisted.
--   4) xp_transactions.created_at + get_weekly_leaders() — honest
--      weekly top 5 from the day this runs (old rows get now()).
--
-- Security: RLS on everywhere; public SELECT only where the village
-- is already public (reservations list, participation counts via
-- RPC, majlis members via RPC). All writes via SECURITY DEFINER
-- RPCs with pinned search_path. Admin lists owner-only.

-- ---------- 1) Reservations / census ----------
create table if not exists public.village_reservations (
  username text primary key
    check (username ~ '^[a-z0-9._]{1,30}$'),
  country_code text
    check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  plot_index integer not null unique check (plot_index >= 0),
  status text not null default 'reserved'
    check (status in ('reserved', 'built', 'expired')),
  source text not null default 'comment'
    check (source in ('comment', 'site', 'admin')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
alter table public.village_reservations enable row level security;
drop policy if exists village_reservations_public_read
  on public.village_reservations;
create policy village_reservations_public_read
  on public.village_reservations
  for select to anon, authenticated using (true);
revoke all on table public.village_reservations from public, anon, authenticated;
grant select on table public.village_reservations to anon, authenticated;

-- Reserve a census number. Idempotent per username. If the house is
-- already built, returns its real plot with status 'built'.
-- Anti-squat: reservation gives no ownership, expires in 30 days,
-- and the owner can delete it in admin; binding still needs the
-- personal code issued to the real commenter.
create or replace function public.reserve_village_house(
  p_username text, p_country text default null, p_source text default 'site')
returns table (username text, plot_index integer, status text,
               country_code text)
language plpgsql security definer
set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_country  text := upper(nullif(trim(coalesce(p_country, '')), ''));
  v_source   text := case when p_source in ('comment', 'site', 'admin')
                          then p_source else 'site' end;
  v_plot integer;
begin
  if v_username !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid_country' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('athar_village_claim'));

  return query
    select h.username, h.plot_index, 'built'::text, h.country_code
      from public.village_houses h where h.username = v_username;
  if found then return; end if;

  return query
    select r.username, r.plot_index, r.status, r.country_code
      from public.village_reservations r
     where r.username = v_username and r.status = 'reserved';
  if found then return; end if;

  select greatest(
    coalesce((select max(h.plot_index) from public.village_houses h), 0),
    coalesce((select max(r.plot_index) from public.village_reservations r), 0)
  ) + 1 into v_plot;

  return query
    insert into public.village_reservations
      (username, country_code, plot_index, source)
    values (v_username, v_country, v_plot, v_source)
    on conflict (username) do update
      set status = 'reserved',
          country_code = coalesce(excluded.country_code,
                                  public.village_reservations.country_code),
          expires_at = now() + interval '30 days'
    returning village_reservations.username,
              village_reservations.plot_index,
              village_reservations.status,
              village_reservations.country_code;
end $$;
revoke all on function public.reserve_village_house(text, text, text) from public;
grant execute on function public.reserve_village_house(text, text, text)
  to anon, authenticated;

create or replace function public.admin_list_village_reservations()
returns table (username text, country_code text, plot_index integer,
               status text, source text, created_at timestamptz)
language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  perform public.admin_assert_owner();
  return query
    select r.username, r.country_code, r.plot_index, r.status,
           r.source, r.created_at
      from public.village_reservations r
     where r.status = 'reserved'
     order by r.plot_index limit 1000;
end $$;
revoke all on function public.admin_list_village_reservations() from public, anon;
grant execute on function public.admin_list_village_reservations() to authenticated;

create or replace function public.admin_delete_village_reservation(p_username text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare v_n integer;
begin
  perform public.admin_assert_owner();
  delete from public.village_reservations
   where username = lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''))
     and status = 'reserved';
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;
revoke all on function public.admin_delete_village_reservation(text) from public, anon;
grant execute on function public.admin_delete_village_reservation(text) to authenticated;

-- ---------- 2) Participation days (house evolution ladder) ----------
-- Evolution: خيمة(0) كوخ طيني(1) بيت طيني(4) بيت بطابقين(10)
-- دار كبيرة(25) — easy first step, then progressively harder
-- (owner 2026-12-18 13:15). The 23 already-registered houses
-- (plot_index 1..23) render as بيت طيني from the start; new
-- registrations start as tents. Counting starts 2026-12-18 —
-- earlier rows never count. Stage is derived client-side from
-- participation days + plot_index; no schema change needed.
create table if not exists public.village_participation (
  username text not null
    check (username ~ '^[a-z0-9._]{1,30}$'),
  day date not null default (now() at time zone 'Asia/Dubai')::date,
  source text not null default 'site'
    check (source in ('answer', 'adhkar', 'mission', 'comment', 'site')),
  created_at timestamptz not null default now(),
  primary key (username, day)
);
alter table public.village_participation enable row level security;
-- No direct policies: counts only via RPC below.
revoke all on table public.village_participation from public, anon, authenticated;

-- Record today for YOUR house only: owner-token hash must match the
-- bound house. One row per day = one counted day, no spam.
create or replace function public.record_village_participation(
  p_username text, p_token_hash text, p_source text default 'site')
returns integer language plpgsql security definer
set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_source text := case when p_source in ('answer', 'adhkar', 'mission', 'comment', 'site')
                        then p_source else 'site' end;
  v_days integer;
begin
  if not exists (
    select 1 from public.village_houses h
     where h.username = v_username
       and h.owner_token_hash = lower(trim(coalesce(p_token_hash, '')))
  ) then
    return null; -- not your bound house: nothing recorded
  end if;
  insert into public.village_participation (username, source)
  values (v_username, v_source)
  on conflict (username, day) do nothing;
  select count(*)::integer into v_days
    from public.village_participation p
   where p.username = v_username and p.day >= date '2026-12-18';
  return v_days;
end $$;
revoke all on function public.record_village_participation(text, text, text) from public;
grant execute on function public.record_village_participation(text, text, text)
  to anon, authenticated;

create or replace function public.house_participation_days(p_username text)
returns integer language sql security definer
set search_path = public, pg_temp as $$
  select count(*)::integer from public.village_participation
   where username = lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''))
     and day >= date '2026-12-18';
$$;
revoke all on function public.house_participation_days(text) from public;
grant execute on function public.house_participation_days(text)
  to anon, authenticated;

-- ---------- 3) Friends' majlis (4 friends) ----------
create table if not exists public.village_majlis (
  code text primary key check (code ~ '^MJ-[A-Z0-9]{6}$'),
  owner_username text not null
    check (owner_username ~ '^[a-z0-9._]{1,30}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.village_majlis_members (
  code text not null references public.village_majlis(code) on delete cascade,
  username text not null
    check (username ~ '^[a-z0-9._]{1,30}$'),
  joined_at timestamptz not null default now(),
  primary key (code, username),
  unique (username)
);
alter table public.village_majlis enable row level security;
alter table public.village_majlis_members enable row level security;
revoke all on table public.village_majlis from public, anon, authenticated;
revoke all on table public.village_majlis_members from public, anon, authenticated;

-- Create/join require owner-token proof of your own bound house, so
-- nobody can add someone else. Max 4 members enforced in RPC.
create or replace function public.create_village_majlis(
  p_username text, p_token_hash text)
returns text language plpgsql security definer
set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_code text;
  v_alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  i integer;
begin
  if not exists (
    select 1 from public.village_houses h
     where h.username = v_username
       and h.owner_token_hash = lower(trim(coalesce(p_token_hash, '')))
  ) then return null; end if;
  select code into v_code from public.village_majlis_members
   where username = v_username;
  if v_code is not null then return v_code; end if;
  v_code := 'MJ-';
  for i in 1..6 loop
    v_code := v_code || substr(v_alphabet,
      1 + floor(random() * length(v_alphabet))::integer, 1);
  end loop;
  insert into public.village_majlis (code, owner_username)
  values (v_code, v_username);
  insert into public.village_majlis_members (code, username)
  values (v_code, v_username);
  return v_code;
end $$;
revoke all on function public.create_village_majlis(text, text) from public;
grant execute on function public.create_village_majlis(text, text)
  to anon, authenticated;

create or replace function public.join_village_majlis(
  p_code text, p_username text, p_token_hash text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  if not exists (
    select 1 from public.village_houses h
     where h.username = v_username
       and h.owner_token_hash = lower(trim(coalesce(p_token_hash, '')))
  ) then return false; end if;
  perform pg_advisory_xact_lock(hashtext('athar_majlis_' || v_code));
  if not exists (select 1 from public.village_majlis where code = v_code)
     then return false; end if;
  if exists (select 1 from public.village_majlis_members
              where username = v_username) then return false; end if;
  if (select count(*) from public.village_majlis_members
       where code = v_code) >= 4 then return false; end if;
  insert into public.village_majlis_members (code, username)
  values (v_code, v_username);
  return true;
end $$;
revoke all on function public.join_village_majlis(text, text, text) from public;
grant execute on function public.join_village_majlis(text, text, text)
  to anon, authenticated;

create or replace function public.village_majlis_members(p_username text)
returns table (code text, username text, joined_at timestamptz)
language sql security definer
set search_path = public, pg_temp as $$
  select m.code, m.username, m.joined_at
    from public.village_majlis_members m
   where m.code = (
     select code from public.village_majlis_members
      where username = lower(regexp_replace(
        btrim(coalesce(p_username, '')), '^@+', '')))
   order by m.joined_at;
$$;
revoke all on function public.village_majlis_members(text) from public;
grant execute on function public.village_majlis_members(text)
  to anon, authenticated;

-- ---------- 4) Weekly leaders (honest from apply date) ----------
alter table public.xp_transactions
  add column if not exists created_at timestamptz not null default now();
create index if not exists xp_transactions_created_idx
  on public.xp_transactions (created_at);

create or replace function public.get_weekly_leaders()
returns table (display_name text, total_xp bigint, is_me boolean)
language sql security definer
set search_path = public, pg_temp as $$
  select
    coalesce(nullif(btrim(p.display_name), ''),
             'محقق أثر #' || left(md5(x.user_id::text), 6)) as display_name,
    sum(x.amount)::bigint as total_xp,
    (auth.uid() is not null and x.user_id = auth.uid()) as is_me
  from public.xp_transactions x
  left join public.profiles p on p.id = x.user_id
  where x.created_at >= date_trunc('week', now() at time zone 'Asia/Dubai')
                          at time zone 'Asia/Dubai'
  group by x.user_id, p.id, p.display_name
  having sum(x.amount) > 0
  order by total_xp desc, display_name asc
  limit 5;
$$;
revoke all on function public.get_weekly_leaders() from public;
grant execute on function public.get_weekly_leaders() to anon, authenticated;

-- ---------- 5) claim_house4: reservation-aware (supersedes
-- supabase-village-personal-codes.sql version; same personal-code
-- gate, same ownership rules, census number preserved) ----------
create or replace function public.claim_house4(
  p_username text, p_country text, p_token_hash text, p_code text)
returns table (
  username text, display_name text, district text, plot_index integer,
  founding boolean, created_at timestamptz, country_code text,
  owner_bound boolean, is_new boolean, bound_now boolean,
  owner_ok boolean, code_ok boolean
)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_country  text := upper(nullif(trim(coalesce(p_country, '')), ''));
  v_hash     text := lower(trim(coalesce(p_token_hash, '')));
  v_code     text := upper(trim(coalesce(p_code, '')));
  v_code_ok  boolean;
  v_plot integer;
  v_districts text[] := array['ansar', 'nakhil', 'souq', 'bir'];
  v_row public.village_houses%rowtype;
  v_found boolean;
begin
  if v_username !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid_country' using errcode = '22023';
  end if;
  if v_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid_token' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('athar_village_claim'));

  -- Personal one-time code for THIS username only.
  select exists (
    select 1 from public.village_personal_codes c
     where c.username = v_username
       and c.used_at is null and not c.revoked
       and v_code <> ''
       and c.code_hash = encode(sha256(convert_to(v_code, 'UTF8')), 'hex')
  ) into v_code_ok;

  select * into v_row from public.village_houses h
   where h.username = v_username for update;
  v_found := found;

  if exists (select 1 from public.village_houses h
              where h.owner_token_hash = v_hash
                and h.username <> v_username) then
    if v_found then
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        v_row.owner_token_hash is not null, false, false, false, v_code_ok;
    else
      return query select v_username, null::text, null::text, null::integer,
        false, null::timestamptz, null::text,
        false, false, false, false, v_code_ok;
    end if;
    return;
  end if;

  if v_found then
    if v_row.owner_token_hash is not null
       and v_row.owner_token_hash = v_hash then
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, false, true, true;
      return;
    end if;
    if v_row.owner_token_hash is not null then
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, false, false, v_code_ok;
      return;
    end if;
    if not v_code_ok then
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        false, false, false, false, false;
      return;
    end if;
    update public.village_houses h
       set owner_token_hash = v_hash,
           country_code = coalesce(v_country, h.country_code)
     where h.username = v_username
     returning * into v_row;
    update public.village_personal_codes set used_at = now()
     where username = v_username;
    return query select v_row.username, v_row.display_name, v_row.district,
      v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
      true, false, true, true, true;
    return;
  end if;

  if not v_code_ok then
    return query select v_username, null::text, null::text, null::integer,
      false, null::timestamptz, null::text,
      false, false, false, false, false;
    return;
  end if;

  -- Reservation-aware: keep the census number promised at reserve
  -- time; otherwise next plot across houses AND reservations so a
  -- reserved number is never handed to someone else.
  select r.plot_index into v_plot
    from public.village_reservations r
   where r.username = v_username and r.status = 'reserved';
  if v_plot is null then
    select greatest(
      coalesce((select max(h.plot_index) from public.village_houses h), 0),
      coalesce((select max(r2.plot_index) from public.village_reservations r2), 0)
    ) + 1 into v_plot;
  end if;

  update public.village_personal_codes set used_at = now()
   where username = v_username;
  update public.village_reservations
     set status = 'built', country_code = coalesce(v_country, country_code)
   where username = v_username;

  return query
    insert into public.village_houses
      (username, display_name, district, plot_index, country_code, owner_token_hash)
    values (v_username, null, v_districts[(v_plot % 4) + 1], v_plot,
            v_country, v_hash)
    returning village_houses.username, village_houses.display_name,
              village_houses.district, village_houses.plot_index,
              village_houses.founding, village_houses.created_at,
              village_houses.country_code, true, true, true, true, true;
end;
$$;
revoke all on function public.claim_house4(text, text, text, text) from public;
grant execute on function public.claim_house4(text, text, text, text)
  to anon, authenticated;

-- Verification (optional, in SQL Editor):
--   select * from public.reserve_village_house('@Test.User', 'SA', 'admin');
--   select * from public.admin_list_village_reservations(); -- owner only
--   select public.house_participation_days('nooralawwaleen');
--   select * from public.get_weekly_leaders();
-- Delete the test reservation afterwards:
--   select public.admin_delete_village_reservation('test.user');
