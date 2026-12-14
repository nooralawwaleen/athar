-- ATHAR account display names — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent). Run AFTER
-- supabase-leaderboard.sql (it replaces get_leaderboard()).
--
-- What it does:
--   1. Adds public.profiles.display_name (2-30 chars when set).
--   2. Backfills it from auth metadata (Google full_name/name) where
--      still null, trimmed and length-checked.
--   3. RLS: an authenticated user may SELECT / INSERT / UPDATE only
--      their own profile row (id = auth.uid()). Existing policies are
--      NOT dropped; these are added only if missing, and permissive
--      policies combine with OR, so this never widens access beyond
--      "own row" for these three commands. No DELETE policy is added.
--   4. Re-creates public.get_leaderboard() explicitly on display_name
--      with the «محقق أثر #xxxxxx» fallback (same signature/grants).
--
-- Privacy: the board still exposes only display_name + total XP +
-- is_me. No email, no user id. A user who never sets a name keeps
-- the derived fallback name.

-- 1) Column + length check -------------------------------------------
alter table public.profiles
  add column if not exists display_name text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_display_name_len'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_display_name_len
      check (
        display_name is null
        or char_length(btrim(display_name)) between 2 and 30
      );
  end if;
end $$;

-- 2) Backfill from auth metadata (Google name), only where null -----
-- Guarded: runs only if auth.users is readable from the SQL editor
-- role (it is, for the project owner) and never overwrites a name
-- the user already chose.
do $$
begin
  if to_regclass('auth.users') is not null then
    update public.profiles p
    set display_name = left(btrim(coalesce(
          nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
          nullif(btrim(u.raw_user_meta_data ->> 'name'), '')
        )), 30)
    from auth.users u
    where u.id = p.id
      and (p.display_name is null or btrim(p.display_name) = '')
      and coalesce(
            nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
            nullif(btrim(u.raw_user_meta_data ->> 'name'), '')
          ) is not null
      and char_length(btrim(coalesce(
            nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
            nullif(btrim(u.raw_user_meta_data ->> 'name'), '')
          ))) >= 2;
  end if;
exception
  when insufficient_privilege then
    raise notice 'display_name backfill skipped: no access to auth.users';
end $$;

-- 3) RLS: own row only ----------------------------------------------
alter table public.profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'users can view own profile'
  ) then
    create policy "users can view own profile"
      on public.profiles
      for select
      to authenticated
      using (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'users can insert own profile'
  ) then
    create policy "users can insert own profile"
      on public.profiles
      for insert
      to authenticated
      with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'users can update own profile'
  ) then
    create policy "users can update own profile"
      on public.profiles
      for update
      to authenticated
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;
end $$;

-- Table privileges for the API roles (RLS above still restricts rows).
-- Column-level: clients can read/write only id + display_name through
-- the API, never any other profile column that may exist.
revoke all on table public.profiles from anon;
grant select (id, display_name) on table public.profiles to authenticated;
grant insert (id, display_name) on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

-- 4) Leaderboard on display_name, fallback kept ----------------------
create index if not exists xp_transactions_user_id_idx
  on public.xp_transactions (user_id);

create or replace function public.get_leaderboard()
returns table (
  display_name text,
  total_xp bigint,
  is_me boolean
)
language sql
security definer
set search_path = public, pg_temp
as $body$
  select
    coalesce(nullif(btrim(p.display_name), ''),
             'محقق أثر #' || left(md5(x.user_id::text), 6)) as display_name,
    sum(x.amount)::bigint as total_xp,
    (auth.uid() is not null and x.user_id = auth.uid()) as is_me
  from public.xp_transactions x
  left join public.profiles p on p.id = x.user_id
  group by x.user_id, p.id, p.display_name
  having sum(x.amount) > 0
  order by total_xp desc, display_name asc
  limit 50;
$body$;

revoke all on function public.get_leaderboard() from public;
grant execute on function public.get_leaderboard() to anon, authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select * from public.get_leaderboard();
--   select id, display_name from public.profiles;
-- In the SQL Editor there is no user JWT, so is_me is false for every
-- row — that is expected. Backfilled Google names should now show
-- instead of «محقق أثر #xxxxxx» where metadata had a name.
