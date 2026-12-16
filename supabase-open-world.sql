-- قرية أَثَر — العالم المفتوح: account link (2026-12-16, owner approved
-- all six: XP sync, house customization reflection, account save,
-- achievements/level, daily word/lantern, weekly guest in mosque).
-- Run ONCE in Supabase SQL Editor (idempotent).

-- 1) House customization is public visual data: let anon/authenticated
--    read style_tier + house_style so both villages render tiers/free
--    edits. (They were never column-granted, so reads returned 42501
--    and the site silently fell back to no-style rows.)
grant select (style_tier, house_style) on public.village_houses
  to anon, authenticated;

-- 2) Open-world save per account (progress, نجوم أَثَر, inventory,
--    house edits, settings). One row per user, own-row RLS only.
create table if not exists public.open_world_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.open_world_saves enable row level security;
drop policy if exists open_world_saves_own on public.open_world_saves;
create policy open_world_saves_own on public.open_world_saves
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
revoke all on public.open_world_saves from anon;
grant select, insert, update, delete on public.open_world_saves
  to authenticated;

-- Verification: columns readable + table exists with RLS on.
select
  (select count(*) from information_schema.column_privileges
    where table_name = 'village_houses'
      and column_name in ('style_tier','house_style')
      and grantee = 'anon' and privilege_type = 'SELECT') as anon_style_grants,
  (select relrowsecurity from pg_class
    where relname = 'open_world_saves') as saves_rls;
