-- ATHAR profile avatar — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent).
-- Run AFTER supabase-display-name.sql, and do NOT re-run that file
-- afterwards (it revokes column grants and would drop avatar access;
-- this file re-grants display_name + avatar together).
--
-- What it does:
--   1. Adds public.profiles.avatar (text): a small JSON string, either
--      {"type":"char","id":"explorer"} for a built-in character or
--      {"type":"photo","src":"data:image/jpeg;base64,..."} for the
--      user's own photo, resized client-side to <=256x256 (<=~120KB).
--   2. Length check (<= 130000 chars) so the column cannot be abused
--      as file storage.
--   3. RLS: own-row select/insert/update only (same policies as
--      display_name; added only if missing, never widened).
--   4. Column grants: authenticated clients can read/write only
--      id + display_name + avatar. Anon gets nothing.
--
-- Privacy: avatar is never exposed on the leaderboard or to other
-- users by any function here; only the owner can read their row.
-- Guests keep their avatar choice on-device only until they sign in.

-- 1) Column + length check -------------------------------------------
alter table public.profiles
  add column if not exists avatar text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_avatar_len'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_avatar_len
      check (avatar is null or char_length(avatar) <= 130000);
  end if;
end $$;

-- 2) RLS: own row only ----------------------------------------------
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

-- 3) Column privileges (RLS above still restricts rows) --------------
revoke all on table public.profiles from anon;
grant select (id, display_name, avatar) on table public.profiles to authenticated;
grant insert (id, display_name, avatar) on table public.profiles to authenticated;
grant update (display_name, avatar) on table public.profiles to authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select id, display_name, left(avatar, 40) from public.profiles;
