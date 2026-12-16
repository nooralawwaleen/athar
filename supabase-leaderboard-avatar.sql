-- ATHAR leaderboard avatars — run ONCE in Supabase SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent).
-- Run AFTER supabase-avatar.sql. Do NOT re-run supabase-leaderboard.sql
-- or supabase-display-name.sql afterwards (they recreate
-- get_leaderboard() without the avatar column).
--
-- Replaces get_leaderboard() to also return each leader's chosen
-- avatar (built-in character JSON or their own small photo data URI)
-- so it can show beside their name. Only validated values pass:
-- known character ids (male + female sets, incl. legacy ids), or
-- jpeg/png/webp data URIs within the stored
-- length cap. Still no email, no user id.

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

-- Quick verification (optional, in SQL Editor):
--   select display_name, total_xp, left(avatar, 40) from public.get_leaderboard();
