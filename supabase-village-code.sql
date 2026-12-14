-- قرية أَثَر: secret-code gate — only people who saw the village clip
-- can build or bind a house.
-- Run once in Supabase SQL Editor (idempotent). Requires
-- supabase-village.sql + supabase-village-flag.sql +
-- supabase-village-owner.sql first.
--
-- Why: before this, anyone who found the site could claim a house
-- without following or commenting. Now building a NEW house, or
-- binding an existing UNBOUND house (e.g. a founding house), requires
-- the village secret code (كلمة سر القرية) that Saidmuhsin puts in
-- the village clip (caption / pinned comment / story). Only
-- followers/commenters who actually saw the clip know it.
--
-- How it works:
--   * village_settings holds ONE row: the SHA-256 hash of the code.
--     The code itself is never stored, and the table is not readable
--     by anon/authenticated at all (RLS on, no grants).
--   * Default code seeded below: ATHAR2026
--     (hash bd5e44b4... = sha256('ATHAR2026')). The seed uses
--     ON CONFLICT DO NOTHING, so re-running this file never resets a
--     code you already changed.
--   * claim_house3(username, country, token_hash, code): same as
--     claim_house2, plus the code check. Codes are case-insensitive
--     and trimmed. Wrong/missing code on a new or unbound house:
--     nothing is created or bound and the row returns code_ok=false.
--     A house already bound to the caller's own token returns as
--     before (no code needed to revisit your own house); a house
--     bound to someone else is never changed either way.
--   * claim_house2(text,text,text) is DROPPED so nobody can bypass
--     the code through the old RPC. Do not re-run
--     supabase-village-owner.sql after this file, or it would
--     recreate the bypass. set_house_flag2 is unchanged (owner
--     token still required to change a flag).
--
-- *** CHANGE THE CODE for each new village clip (admin) ***
-- Put the new word in the clip, then run ONE of these in the SQL
-- Editor (replace NEWCODE with your word; keep it simple, letters/
-- numbers, e.g. BADR1447):
--
--   update public.village_settings
--      set claim_code_hash = encode(sha256(convert_to(upper('NEWCODE'), 'UTF8')), 'hex'),
--          updated_at = now()
--    where id = 1;
--
-- The old code stops working immediately. Houses already built stay
-- built; only new builds / new binds need the current code.
--
-- Honest limits:
--   * The code proves "saw the clip" (or was told the word), not
--     "commented" — Instagram gives no way to verify a comment.
--     Rotate the code per clip so a leaked word ages out.
--   * Brute force: the code is checked server-side only; keep it
--     non-obvious and change it if houses start appearing from
--     people who clearly never saw a clip.

create table if not exists public.village_settings (
  id integer primary key check (id = 1),
  claim_code_hash text not null
    check (claim_code_hash ~ '^[a-f0-9]{64}$'),
  updated_at timestamptz not null default now()
);

-- Nobody reads or writes the settings through the API.
alter table public.village_settings enable row level security;
revoke all on table public.village_settings from public, anon, authenticated;

-- Seed the default code ATHAR2026 (sha256 hex). Never overwrites a
-- code the admin already changed.
insert into public.village_settings (id, claim_code_hash)
values (1, 'bd5e44b40b5bee4d1c52c6eeff169fec733e00d10a0626ec34413da0c54db151')
on conflict (id) do nothing;

-- Remove the code-less write path (the bypass).
drop function if exists public.claim_house2(text, text, text);

create or replace function public.claim_house3(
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

  if found then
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

revoke all on function public.claim_house3(text, text, text, text) from public;
grant execute on function public.claim_house3(text, text, text, text)
  to anon, authenticated;

-- Verification (optional, run as admin in the SQL Editor):
--   select id, updated_at from public.village_settings;  -- 1 row
--   -- claim_code_hash must NOT be selectable as anon.
