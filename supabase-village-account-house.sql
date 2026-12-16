-- قرية أَثَر: link a house to a registered ATHAR account (2026-12-16).
-- Run once in Supabase SQL Editor (idempotent).
--
-- Why: house ownership was device-token only, so the signed-in
-- profile could say «ما عندك بيت في القرية بعد» on a browser without
-- the token. owner_user_id ties ONE house to ONE account; the site
-- reads it via my_house_by_account() and shows/edits that house on
-- any device where the account is signed in.
--
-- Security:
--   * owner_user_id is never granted for public select.
--   * my_house_by_account / flag / style account RPCs require
--     auth.uid() and only touch the caller's own house.
--   * link_house_to_my_account additionally requires proof of the
--     device token (its SHA-256 hash), so signing in alone cannot
--     steal someone else's token-bound house.
--   * One house per account (unique partial index) and one account
--     per house.
--
-- One-off assignment at the end (owner request 2026-12-16):
-- بيت النور @nooralawwaleen -> account bidounrasmal@gmail.com.
-- It aborts with NO changes if that account is missing, already has
-- a different house, or بيت النور is already linked/bound elsewhere.
-- A random unknown token hash is set so the public village code
-- cannot first-bind بيت النور from another device; editing then
-- happens through the signed-in account RPCs below.

alter table public.village_houses
  add column if not exists owner_user_id uuid
  references auth.users(id) on delete set null;

create unique index if not exists village_houses_owner_user_uidx
  on public.village_houses (owner_user_id)
  where owner_user_id is not null;

create or replace function public.my_house_by_account()
returns text
language sql
security definer
set search_path = public, pg_temp
as $$
  select h.username
    from public.village_houses h
   where auth.uid() is not null
     and h.owner_user_id = auth.uid()
   order by h.plot_index
   limit 1;
$$;
revoke all on function public.my_house_by_account() from public, anon;
grant execute on function public.my_house_by_account() to authenticated;

-- Link the house this device already owns (token proof) to the
-- signed-in account. Returns false (no change) on any mismatch.
create or replace function public.link_house_to_my_account(
  p_username text, p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_hash text := lower(trim(coalesce(p_token_hash, '')));
  v_updated integer;
begin
  if auth.uid() is null or v_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;
  if exists (select 1 from public.village_houses h
              where h.owner_user_id = auth.uid()
                and h.username <> v_username) then
    return false; -- account already has a different house
  end if;
  update public.village_houses h
     set owner_user_id = auth.uid()
   where h.username = v_username
     and h.owner_token_hash = v_hash
     and (h.owner_user_id is null or h.owner_user_id = auth.uid());
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;
revoke all on function public.link_house_to_my_account(text, text)
  from public, anon;
grant execute on function public.link_house_to_my_account(text, text)
  to authenticated;

-- Flag change by the linked account (no device token needed).
create or replace function public.set_house_flag_account(
  p_username text, p_country text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_country text := upper(nullif(trim(coalesce(p_country, '')), ''));
  v_updated integer;
begin
  if auth.uid() is null then return false; end if;
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid_country' using errcode = '22023';
  end if;
  update public.village_houses h
     set country_code = v_country
   where h.username = v_username
     and h.owner_user_id = auth.uid();
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;
revoke all on function public.set_house_flag_account(text, text)
  from public, anon;
grant execute on function public.set_house_flag_account(text, text)
  to authenticated;

-- Free style edits by the linked account (same whitelist as
-- set_house_style in supabase-village-house-style.sql).
create or replace function public.set_house_style_account(
  p_username text, p_style jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_style jsonb := '{}'::jsonb;
  v_updated integer;
begin
  if auth.uid() is null then return false; end if;
  if p_style->>'wall' in ('sand','cream','rose','olive','clay') then
    v_style := v_style || jsonb_build_object('wall', p_style->>'wall'); end if;
  if p_style->>'door' in ('brown','teal','olive','maroon') then
    v_style := v_style || jsonb_build_object('door', p_style->>'door'); end if;
  if p_style->>'roof' in ('dome','flat') then
    v_style := v_style || jsonb_build_object('roof', p_style->>'roof'); end if;
  if p_style->>'tree' in ('palm','olive','none') then
    v_style := v_style || jsonb_build_object('tree', p_style->>'tree'); end if;
  update public.village_houses h
     set house_style = v_style
   where h.username = lower(btrim(p_username))
     and h.owner_user_id = auth.uid();
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;
revoke all on function public.set_house_style_account(text, jsonb)
  from public, anon;
grant execute on function public.set_house_style_account(text, jsonb)
  to authenticated;

-- Admin unbind must also clear the account link, otherwise the
-- house would stay «بيتي» for that account after فك الربط.
create or replace function public.admin_unbind_village_house(p_username text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_updated integer;
begin
  perform public.admin_assert_owner();
  update public.village_houses
     set owner_token_hash = null,
         owner_user_id = null
   where username = lower(btrim(p_username));
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;
revoke all on function public.admin_unbind_village_house(text)
  from public, anon;
grant execute on function public.admin_unbind_village_house(text)
  to authenticated;

-- One-off: بيت النور -> bidounrasmal@gmail.com (guarded, see header).
do $$
declare
  v_uid uuid;
  v_house public.village_houses%rowtype;
begin
  select u.id into v_uid
    from auth.users u
   where lower(u.email) = 'bidounrasmal@gmail.com'
   limit 1;
  if v_uid is null then
    raise exception 'account bidounrasmal@gmail.com not found - nothing done';
  end if;

  select * into v_house
    from public.village_houses h
   where h.username = 'nooralawwaleen'
   for update;
  if not found then
    raise exception 'house nooralawwaleen not found - nothing done';
  end if;
  if v_house.owner_user_id is not null
     and v_house.owner_user_id <> v_uid then
    raise exception 'nooralawwaleen already linked to another account - nothing done';
  end if;
  if exists (select 1 from public.village_houses h
              where h.owner_user_id = v_uid
                and h.username <> 'nooralawwaleen') then
    raise exception 'account already has a different house - nothing done';
  end if;
  if v_house.owner_user_id is null
     and v_house.owner_token_hash is not null then
    raise exception 'nooralawwaleen is token-bound on a device - nothing done; unbind it in admin first if intended';
  end if;

  update public.village_houses h
     set owner_user_id = v_uid,
         -- Lock token-binding with a random unknown hash (owner_bound
         -- becomes true, so the village code cannot take the house).
         owner_token_hash = coalesce(h.owner_token_hash,
           encode(sha256(convert_to(
             gen_random_uuid()::text || clock_timestamp()::text,
             'UTF8')), 'hex'))
   where h.username = 'nooralawwaleen';
end;
$$;

-- Verification (run as admin in the SQL Editor):
select h.username, h.plot_index, h.owner_bound,
       (h.owner_user_id is not null) as account_linked,
       u.email as linked_account
  from public.village_houses h
  left join auth.users u on u.id = h.owner_user_id
 where h.username = 'nooralawwaleen';
-- expect: nooralawwaleen | 0 | true | true | bidounrasmal@gmail.com
