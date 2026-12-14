-- قرية أَثَر | Athar Village — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent).
--
-- What it creates:
--   public.village_houses — one house per Instagram username in the
--     interactive village map (#/village). Columns: username (unique,
--     lowercase), display_name, district, plot_index (unique; fixes
--     the house's position on the map), founding (true for Rashed and
--     the 19 followers whose houses are ready at launch), created_at.
--     Future houses: comment on the village clip, then claim by
--     username on the site (no automatic Instagram verification).
--   public.claim_house(p_username) — the ONLY way to add a house.
--     Validates the username, assigns the next plot and a district
--     (round-robin), and returns the row plus is_new. Claiming an
--     existing username returns the existing house (idempotent).
--
-- Security model:
--   * RLS on. anon + authenticated may SELECT (the village is public).
--   * No direct INSERT/UPDATE/DELETE for anon/authenticated/public —
--     writes go only through claim_house (SECURITY DEFINER,
--     search_path pinned, advisory lock serializes plot assignment
--     so two simultaneous claims never share a plot).
--   * Honest limit: Instagram follows/comments cannot be verified
--     automatically, so anyone can claim any username. The site copy
--     says so plainly. To remove an abusive/wrong house, delete its
--     row here in the Dashboard (Table Editor > village_houses);
--     its plot_index stays retired (next claim uses max+1).
--
-- Until this file is run, the site works normally: the village shows
-- Rashed's founding house plus houses claimed on the visitor's own
-- device (localStorage fallback in app.js).

create table if not exists public.village_houses (
  id bigint generated always as identity primary key,
  username text not null unique
    check (username ~ '^[a-z0-9._]{1,30}$'),
  display_name text,
  district text not null default 'ansar'
    check (district in ('ansar', 'nakhil', 'souq', 'bir')),
  plot_index integer not null unique check (plot_index >= 0),
  founding boolean not null default false,
  created_at timestamptz not null default now()
);

-- If an earlier version of this file created the table, add the column.
alter table public.village_houses
  add column if not exists founding boolean not null default false;

create index if not exists village_houses_plot_idx
  on public.village_houses (plot_index);

alter table public.village_houses enable row level security;

drop policy if exists village_houses_public_read on public.village_houses;
create policy village_houses_public_read
  on public.village_houses
  for select
  to anon, authenticated
  using (true);

revoke all on table public.village_houses from public, anon, authenticated;
grant select on table public.village_houses to anon, authenticated;

-- Founding houses, ready at launch: Rashed / @nooralawwaleen at plot 0
-- (by the plaza) plus the 19 current followers at plots 1-19, read from
-- Instagram @nooralawwaleen on 2026-12-14 (village-founders.txt).
-- Districts rotate plot % 4: ansar, nakhil, souq, bir.
insert into public.village_houses (username, display_name, district, plot_index, founding)
values
  ('nooralawwaleen', 'بيت راشد', 'ansar', 0, true),
  ('charlen_moore', null, 'nakhil', 1, true),
  ('yahia.las.41', null, 'souq', 2, true),
  ('alislamj', null, 'bir', 3, true),
  ('salsa_bil_zer', null, 'ansar', 4, true),
  ('sami_dsi2025', null, 'nakhil', 5, true),
  ('hamed_makahleh', null, 'souq', 6, true),
  ('sjhmd849', null, 'bir', 7, true),
  ('mw_pro30', null, 'ansar', 8, true),
  ('mo23_mmm_', null, 'nakhil', 9, true),
  ('sxdr0ne', null, 'souq', 10, true),
  ('adamkhattab_7', null, 'bir', 11, true),
  ('mo7a_778', null, 'ansar', 12, true),
  ('bwn_smyl', null, 'nakhil', 13, true),
  ('f3_za07', null, 'souq', 14, true),
  ('h25.10a', null, 'bir', 15, true),
  ('_ii7fai', null, 'ansar', 16, true),
  ('_maamouri_', null, 'nakhil', 17, true),
  ('nina937969', null, 'souq', 18, true),
  ('sayed._.03', null, 'bir', 19, true)
on conflict (username) do update set founding = true;

drop function if exists public.claim_house(text);
create function public.claim_house(p_username text)
returns table (
  username text,
  display_name text,
  district text,
  plot_index integer,
  founding boolean,
  created_at timestamptz,
  is_new boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@+', ''));
  v_plot integer;
  v_districts text[] := array['ansar', 'nakhil', 'souq', 'bir'];
begin
  if v_username !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;

  -- Serialize claims so plot assignment is race-free.
  perform pg_advisory_xact_lock(hashtext('athar_village_claim'));

  return query
    select h.username, h.display_name, h.district, h.plot_index,
           h.founding, h.created_at, false
    from public.village_houses h
    where h.username = v_username;
  if found then
    return;
  end if;

  select coalesce(max(h.plot_index), 0) + 1 into v_plot
  from public.village_houses h;

  return query
    insert into public.village_houses (username, display_name, district, plot_index)
    values (v_username, null, v_districts[(v_plot % 4) + 1], v_plot)
    returning village_houses.username, village_houses.display_name,
              village_houses.district, village_houses.plot_index,
              village_houses.founding, village_houses.created_at, true;
end;
$$;

revoke all on function public.claim_house(text) from public;
grant execute on function public.claim_house(text) to anon, authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select * from public.village_houses order by plot_index;
--   select count(*) from public.village_houses;      -- 20 at launch
--   select * from public.claim_house('@Test.User');  -- builds plot 20
--   select * from public.claim_house('test.user');   -- same house, is_new=false
-- Delete the test row afterwards if you ran it:
--   delete from public.village_houses where username = 'test.user';
