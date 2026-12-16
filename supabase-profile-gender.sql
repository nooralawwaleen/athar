-- ATHAR profile gender — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent).
-- Run AFTER supabase-avatar.sql and supabase-leaderboard-avatar.sql.
-- Do NOT re-run supabase-display-name.sql / supabase-leaderboard.sql
-- afterwards (they would drop column grants / the avatar column).
--
-- What it does:
--   1. Adds public.profiles.gender (text, 'male' | 'female' | null).
--      Optional: the profile character set follows this choice.
--   2. Column grants: authenticated clients can read/write only
--      id + display_name + avatar + gender on their OWN row (the
--      existing own-row RLS policies from supabase-avatar.sql apply).
--      Anon gets nothing; gender is never returned to other users
--      or on the leaderboard.
--   3. Refreshes get_leaderboard() so the new gendered character IDs
--      (explorer-f, historian-f, calligrapher-f, traveller-f,
--      sailor-f, astronomer-m, librarian-m) validate beside names,
--      exactly like the legacy IDs. Still no email, no user id,
--      no gender in the result.
--
-- Before this file runs, the client keeps gender on-device for
-- guests and in auth user_metadata for signed-in users, then moves
-- it into this column on the next sign-in/profile load.

-- 1) Column + value check -------------------------------------------
alter table public.profiles
  add column if not exists gender text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_gender_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_gender_check
      check (gender is null or gender in ('male', 'female'));
  end if;
end $$;

-- 2) RLS: own row only (policies created by supabase-avatar.sql) ----
alter table public.profiles enable row level security;

-- 3) Column privileges (RLS above still restricts rows) --------------
revoke all on table public.profiles from anon;
grant select (id, display_name, avatar, gender) on table public.profiles to authenticated;
grant insert (id, display_name, avatar, gender) on table public.profiles to authenticated;
grant update (display_name, avatar, gender) on table public.profiles to authenticated;

-- 4) Leaderboard: accept every current character ID ------------------
drop function if exists public.get_leaderboard();

create function public.get_leaderboard()
returns table (
  display_name text,
  total_xp bigint,
  is_me boolean,
  avatar text
)
language sql
security definer
set search_path = public, pg_temp
as $body$
  select
    coalesce(nullif(btrim(p.display_name), ''),
             'محقق أثر #' || left(md5(x.user_id::text), 6)) as display_name,
    sum(x.amount)::bigint as total_xp,
    (auth.uid() is not null and x.user_id = auth.uid()) as is_me,
    case
      when p.avatar is not null
       and char_length(p.avatar) <= 130000
       and (
         p.avatar ~ '^\{"type":"char","id":"(rashed|explorer|historian|calligrapher|traveller|astronomer|librarian|sailor|explorer-f|historian-f|calligrapher-f|traveller-f|sailor-f|astronomer-m|librarian-m)"\}$'
         or p.avatar ~ '^\{"type":"photo","src":"data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+"\}$'
       )
      then p.avatar
      else null
    end as avatar
  from public.xp_transactions x
  left join public.profiles p on p.id = x.user_id
  group by x.user_id, p.id, p.display_name, p.avatar
  having sum(x.amount) > 0
  order by total_xp desc, display_name asc
  limit 50;
$body$;

revoke all on function public.get_leaderboard() from public;
grant execute on function public.get_leaderboard() to anon, authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select id, display_name, gender, left(avatar, 40) from public.profiles;
