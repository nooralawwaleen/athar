-- قرية أَثَر: which house does this device token own?
-- Run once in Supabase SQL Editor (idempotent). Requires
-- supabase-village-owner.sql (owner_token_hash) first.
--
-- Why: ownership lives in village_houses.owner_token_hash, but the
-- browser also caches {username, token} locally. If a binding is
-- moved/unbound server-side (admin unbind, or the one-off transfer
-- in supabase-village-transfer-noor-to-sayed.sql), the device keeps
-- showing the OLD house as «بيتي» until its cache is corrected.
-- my_house_by_token(p_token_hash) lets the site ask the server —
-- the source of truth — which house this token owns right now, and
-- reconcile its local cache (see reconcileMyHouse in app.js).
--
-- Security: the caller must present the SHA-256 hash of the secret
-- device token (same credential claim_house4 / set_house_flag2 /
-- set_house_style already accept). The hash itself is never
-- returned or exposed; only the username it owns (or null) comes
-- back. Guessing a 256-bit token hash is infeasible, and knowing
-- a username alone reveals nothing here. Invalid hash shape
-- returns null instead of raising, so the client treats it as
-- "owns nothing" only when the call itself succeeded.

create or replace function public.my_house_by_token(p_token_hash text)
returns text
language sql
security definer
set search_path = public, pg_temp
as $$
  select h.username
    from public.village_houses h
   where lower(trim(coalesce(p_token_hash, ''))) ~ '^[a-f0-9]{64}$'
     and h.owner_token_hash = lower(trim(p_token_hash))
   order by h.plot_index
   limit 1;
$$;

revoke all on function public.my_house_by_token(text) from public;
grant execute on function public.my_house_by_token(text)
  to anon, authenticated;

-- Verification (optional, run as admin in the SQL Editor):
--   select public.my_house_by_token(repeat('0', 64));  -- expect null
--   select proname from pg_proc where proname = 'my_house_by_token';
