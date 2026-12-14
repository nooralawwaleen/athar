-- قرية أَثَر: house ownership — only the owner can edit his house/flag.
-- Run once in Supabase SQL Editor (idempotent). Requires
-- supabase-village.sql + supabase-village-flag.sql first.
--
-- How it works (no Instagram verification exists, so ownership is a
-- secret token held on the owner's device):
--   * The browser generates a random token, keeps it in localStorage
--     (myVillageHouse), and sends only its SHA-256 hash here.
--   * village_houses.owner_token_hash stores that hash — never the
--     token itself, and the column is NOT publicly readable (column
--     grants below expose only owner_bound, a boolean).
--   * claim_house2(username, country, token_hash): builds a new house
--     bound to the token, or binds an existing UNBOUND house (first
--     binder wins — this is how the 20 founding houses get claimed by
--     their owners), or confirms the caller already owns it. If the
--     house is bound to a different token, nothing changes and
--     owner_ok=false is returned.
--   * set_house_flag2(username, country, token_hash): changes the flag
--     ONLY when the hash matches the stored owner hash (or binds an
--     unbound house to the caller and sets the flag — first binder).
--   * The old token-less RPCs claim_house(text) and
--     set_house_flag(text,text) are DROPPED so nobody can bypass
--     ownership through them. Do not re-run the old SQL files after
--     this one, or they would recreate the bypass.
--
-- Honest limits:
--   * Founding/unbound houses: whoever binds first owns the house on
--     the site. There is no way to prove the Instagram account is
--     yours, so a stranger could bind someone else's founding house.
--     Admin fix: update public.village_houses
--       set owner_token_hash = null where username = '...';
--     then the real owner binds it from his device.
--   * Token loss (new phone / cleared browser data) = cannot edit.
--     Same admin reset above, then re-bind. The house itself and its
--     flag stay as they are meanwhile.

alter table public.village_houses
  add column if not exists country_code text
  check (country_code is null or country_code ~ '^[A-Z]{2}$');

alter table public.village_houses
  add column if not exists owner_token_hash text
  check (owner_token_hash is null or owner_token_hash ~ '^[a-f0-9]{64}$');

-- Public boolean: is this house bound to an owner device?
alter table public.village_houses
  add column if not exists owner_bound boolean
  generated always as (owner_token_hash is not null) stored;

-- Column-level read grants: everything except the hash itself.
revoke all on table public.village_houses from public, anon, authenticated;
grant select (id, username, display_name, district, plot_index,
              founding, created_at, country_code, owner_bound)
  on table public.village_houses to anon, authenticated;

-- Remove the old token-less write paths (the bypass).
drop function if exists public.set_house_flag(text, text);
drop function if exists public.claim_house(text);

create or replace function public.claim_house2(
  p_username text, p_country text, p_token_hash text)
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
  owner_ok boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_country  text := upper(nullif(trim(coalesce(p_country, '')), ''));
  v_hash     text := lower(trim(coalesce(p_token_hash, '')));
  v_plot integer;
  v_districts text[] := array['ansar', 'nakhil', 'souq', 'bir'];
  v_row public.village_houses%rowtype;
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

  select * into v_row from public.village_houses h
   where h.username = v_username for update;

  if found then
    if v_row.owner_token_hash is null then
      -- First binder wins: bind this house to the caller's device.
      update public.village_houses h
         set owner_token_hash = v_hash,
             country_code = coalesce(v_country, h.country_code)
       where h.username = v_username
       returning * into v_row;
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, true, true;
      return;
    elsif v_row.owner_token_hash = v_hash then
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, false, true;
      return;
    else
      -- Someone else's house: change nothing.
      return query select v_row.username, v_row.display_name, v_row.district,
        v_row.plot_index, v_row.founding, v_row.created_at, v_row.country_code,
        true, false, false, false;
      return;
    end if;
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
              village_houses.country_code, true, true, true, true;
end;
$$;

revoke all on function public.claim_house2(text, text, text) from public;
grant execute on function public.claim_house2(text, text, text)
  to anon, authenticated;

-- Flag change: owner token required. Unbound house: first caller binds
-- it (same rule as claim_house2) and the flag is set.
create or replace function public.set_house_flag2(
  p_username text, p_country text, p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_country  text := upper(nullif(trim(coalesce(p_country, '')), ''));
  v_hash     text := lower(trim(coalesce(p_token_hash, '')));
  v_owner    text;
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

  select h.owner_token_hash into v_owner
  from public.village_houses h
  where h.username = v_username for update;
  if not found then
    return false;
  end if;
  if v_owner is not null and v_owner <> v_hash then
    return false; -- not your house
  end if;

  update public.village_houses
     set country_code = v_country,
         owner_token_hash = coalesce(owner_token_hash, v_hash)
   where username = v_username;
  return true;
end;
$$;

revoke all on function public.set_house_flag2(text, text, text) from public;
grant execute on function public.set_house_flag2(text, text, text)
  to anon, authenticated;

-- Verification (optional):
--   select username, owner_bound from public.village_houses order by plot_index;
--   -- owner_token_hash must NOT be selectable as anon.
