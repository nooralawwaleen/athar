-- ATHAR real leaderboard — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent).
--
-- What it creates:
--   public.get_leaderboard() — top 50 registered investigators by total
--   XP, returning ONLY: display_name, total_xp, is_me (whether the row
--   is the signed-in caller). No email, no user id, no other columns.
--
-- Privacy / security model:
--   * SECURITY DEFINER so it can aggregate xp_transactions (which stays
--     locked down by RLS) without granting anyone table access.
--   * search_path pinned; EXECUTE granted to anon + authenticated
--     (the board is public, like the rest of the site).
--   * Display name: this script inspects public.profiles at run time
--     and uses the first existing column among display_name, full_name,
--     name, username. If none exists (or the value is empty), it shows
--     a safe derived name like 'محقق أثر #a1b2c3' — never the email.
--   * Assumes public.profiles.id = auth user id and
--     public.xp_transactions(user_id, amount), as used by app.js and
--     supabase-analytics.sql.
--
-- Until this file is run, the site works normally: the leaders page
-- shows a graceful "unavailable right now" message (RPC missing).

create index if not exists xp_transactions_user_id_idx
  on public.xp_transactions (user_id);

do $$
declare
  v_name_col text;
  v_name_expr text;
begin
  select c.column_name into v_name_col
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = 'profiles'
    and c.column_name in ('display_name', 'full_name', 'name', 'username')
  order by case c.column_name
             when 'display_name' then 1
             when 'full_name' then 2
             when 'name' then 3
             else 4
           end
  limit 1;

  if v_name_col is not null then
    v_name_expr := format(
      'coalesce(nullif(btrim(p.%I), ''''), ''محقق أثر #'' || left(md5(x.user_id::text), 6))',
      v_name_col);
  else
    v_name_expr := '''محقق أثر #'' || left(md5(x.user_id::text), 6)';
  end if;

  execute format($fn$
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
        %s as display_name,
        sum(x.amount)::bigint as total_xp,
        (auth.uid() is not null and x.user_id = auth.uid()) as is_me
      from public.xp_transactions x
      left join public.profiles p on p.id = x.user_id
      group by x.user_id, p.id%s
      having sum(x.amount) > 0
      order by total_xp desc, display_name asc
      limit 50;
    $body$;
  $fn$, v_name_expr,
       case when v_name_col is not null then format(', p.%I', v_name_col) else '' end);
end $$;

revoke all on function public.get_leaderboard() from public;
grant execute on function public.get_leaderboard() to anon, authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select * from public.get_leaderboard();
-- In the SQL Editor there is no user JWT, so is_me is false for every
-- row — that is expected. Names and XP totals should still list.
