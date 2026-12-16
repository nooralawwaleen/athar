-- قرية أَثَر: personal one-time house codes (owner order 2026-12-16).
-- Every person gets their OWN code, tied to their Instagram username,
-- usable ONCE to build/bind their house. The old shared village code
-- (ATHAR2026 and any rotated successor in village_settings) is
-- CANCELLED: claim_house4 no longer checks it at all.
-- Run ONCE in Supabase SQL Editor (idempotent). Requires
-- supabase-admin-tools.sql (admin_assert_owner) + village tables.
-- Do NOT re-run supabase-village-code.sql / supabase-village-owner.sql
-- / supabase-village-one-house.sql after this file.

create table if not exists public.village_personal_codes (
  username text primary key
    check (username ~ '^[a-z0-9._]{1,30}$'),
  code_hash text not null check (code_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  used_at timestamptz,
  revoked boolean not null default false
);
alter table public.village_personal_codes enable row level security;
-- No direct policies: only the security-definer RPCs below touch it.
revoke all on public.village_personal_codes from anon, authenticated;

-- Issue (or re-issue) a personal code. Owner accounts only.
-- Returns the plaintext code ONCE; only its SHA-256 hash is stored.
-- Re-issuing replaces the old code and resets it to unused.
create or replace function public.admin_issue_village_code(p_username text)
returns text language plpgsql security definer
set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username,'')), '^@+', ''));
  v_code text;
  v_alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  i integer;
begin
  perform public.admin_assert_owner();
  if v_username !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;
  v_code := 'ATHAR-';
  for i in 1..6 loop
    v_code := v_code || substr(v_alphabet,
      1 + floor(random() * length(v_alphabet))::integer, 1);
  end loop;
  insert into public.village_personal_codes (username, code_hash)
  values (v_username, encode(sha256(convert_to(v_code, 'UTF8')), 'hex'))
  on conflict (username) do update
    set code_hash = excluded.code_hash,
        created_at = now(), used_at = null, revoked = false;
  return v_code;
end $$;
revoke all on function public.admin_issue_village_code(text) from public, anon;
grant execute on function public.admin_issue_village_code(text) to authenticated;

-- Revoke a person's code (owner only).
create or replace function public.admin_revoke_village_code(p_username text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare v_n integer;
begin
  perform public.admin_assert_owner();
  update public.village_personal_codes set revoked = true
   where username = lower(regexp_replace(btrim(coalesce(p_username,'')), '^@+', ''));
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;
revoke all on function public.admin_revoke_village_code(text) from public, anon;
grant execute on function public.admin_revoke_village_code(text) to authenticated;

-- Cancel the old shared-code rotation path entirely.
drop function if exists public.admin_set_village_code(text);
-- Scramble the old shared hash too (column is NOT NULL): even a
-- restored old claim function could not accept ATHAR2026 again.
update public.village_settings
   set claim_code_hash = encode(sha256(convert_to(
         gen_random_uuid()::text || clock_timestamp()::text, 'UTF8')), 'hex')
 where id = 1;

-- claim_house4: same as one-house version, but the code gate is the
-- PERSONAL one-time code for this exact username, consumed only on a
-- successful build/bind. The old shared code is never accepted.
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

  select coalesce(max(h.plot_index), 0) + 1 into v_plot
  from public.village_houses h;

  update public.village_personal_codes set used_at = now()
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

-- Verification: personal-codes table + RPCs exist, old code cancelled.
select
  (select count(*) from pg_proc
    where proname in ('admin_issue_village_code',
                      'admin_revoke_village_code','claim_house4')) as rpcs,
  (select count(*) from pg_proc
    where proname = 'admin_set_village_code') as old_code_rpc_gone,
  (select claim_code_hash <>
     encode(sha256(convert_to('ATHAR2026', 'UTF8')), 'hex')
     from public.village_settings where id = 1) as shared_code_cancelled;

-- Admin codes list (owner only): who has a code, used or not.
create or replace function public.admin_list_village_codes()
returns table (username text, created_at timestamptz,
  used_at timestamptz, revoked boolean, has_house boolean)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_assert_owner();
  return query
    select c.username, c.created_at, c.used_at, c.revoked,
      exists (select 1 from public.village_houses h
               where h.username = c.username)
    from public.village_personal_codes c
    order by c.created_at desc limit 500;
end $$;
revoke all on function public.admin_list_village_codes() from public, anon;
grant execute on function public.admin_list_village_codes() to authenticated;
