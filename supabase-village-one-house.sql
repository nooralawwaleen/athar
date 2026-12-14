-- قرية أَثَر: one house per device/token.
-- Run once in Supabase SQL Editor (idempotent). Requires
-- supabase-village.sql + supabase-village-flag.sql +
-- supabase-village-owner.sql + supabase-village-code.sql first.
--
-- Why: a visitor who already bound their own house could still see
-- the secret-code field + «هذا بيتي — اربطه بجهازي» on other
-- (unbound founding) houses and take one over with the public code.
-- The front-end now hides all bind controls on other houses once a
-- device has its house, and this file enforces it server-side:
--
--   * claim_house4(username, country, token_hash, code): identical
--     to claim_house3 (secret-code gate, owner token, first binder
--     of an unbound house), PLUS: if owner_token_hash already owns
--     a different house, the build/bind is rejected
--     (owner_ok=false, nothing created or changed). Revisiting your
--     own house with your token still works, code or not.
--   * claim_house3(text,text,text,text) is DROPPED so nobody can
--     bypass the one-house rule through the old RPC. Do not re-run
--     supabase-village-code.sql / supabase-village-owner.sql after
--     this file, or they would recreate a bypass.
--     set_house_flag2 is unchanged (owner token still required).
--
-- Honest limit: this stops a device/token that already has a house
-- from taking another. A FRESH device/token (new browser, cleared
-- storage) could still first-bind an unbound founding house using
-- the public village code — there is no Instagram identity check.
-- Admin remedy remains: null that house's owner_token_hash in
-- Supabase so the real owner can bind it, and rotate the code.

create or replace function public.claim_house4(
  p_username text, p_country text, p_token_hash text, p_code text)
returns table (
  username text,
  display_name text,
  district text,
  plot_index integer,
  founding boolean,
  created_at timestamptz,
  country_code text,
  owner_bound boolean,
  is_new boolean,
  bound_now boolean,
  owner_ok boolean,
  code_ok boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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

  -- Code check (fail closed if the settings row is missing).
  select (s.claim_code_hash =
            encode(sha256(convert_to(v_code, 'UTF8')), 'hex'))
    into v_code_ok
    from public.village_settings s
   where s.id = 1;
  v_code_ok := coalesce(v_code_ok, false) and v_code <> '';

  perform pg_advisory_xact_lock(hashtext('athar_village_claim'));

  select * into v_row from public.village_houses h
   where h.username = v_username for update;
  v_found := found;

  -- One house per token: if this token already owns a DIFFERENT
  -- house, reject build/bind of any other house (own-house revisit
  -- below still works). Nothing is created or changed.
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
      -- Already your house: no code needed to revisit it.
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, false, true, true;
      return;
    end if;
    if v_row.owner_token_hash is not null then
      -- Someone else's bound house: change nothing, code or not.
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, false, false, v_code_ok;
      return;
    end if;
    -- Unbound house (e.g. founding): binding needs the code.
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
    return query select v_row.username, v_row.display_name, v_row.district,
      v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
      true, false, true, true, true;
    return;
  end if;

  -- New house: building needs the code.
  if not v_code_ok then
    return query select v_username, null::text, null::text, null::integer,
      false, null::timestamptz, null::text,
      false, false, false, false, false;
    return;
  end if;

  select coalesce(max(h.plot_index), 0) + 1 into v_plot
  from public.village_houses h;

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


-- Remove the previous write path (the bypass).
drop function if exists public.claim_house3(text, text, text, text);

-- Verification (optional, run as admin in the SQL Editor):
--   select proname from pg_proc where proname like 'claim_house%';
--   -- expect only claim_house4
