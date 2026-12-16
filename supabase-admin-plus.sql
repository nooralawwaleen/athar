-- ATHAR admin plus (owner-approved 2026-12-16): in-admin alerts for
-- new houses / Ko-fi tier payments + owner action log.
-- Run ONCE in Supabase SQL Editor (idempotent). Requires
-- supabase-admin-tools.sql (admin_assert_owner) and, for payments,
-- supabase-kofi-webhook.sql (kofi_payments). Owner-only throughout:
-- RLS on with no direct policies; only security-definer RPCs below,
-- each gated by admin_assert_owner(). No emails, hashes or secrets
-- are returned by any function in this file.

-- Recent Ko-fi payments for the owner (alerts + checking activation).
-- message_id itself is never returned; payment_key is a one-way hash
-- the admin page uses only to avoid alerting twice in one session.
create or replace function public.admin_list_kofi_payments(
  p_limit integer default 50)
returns table (
  payment_key text, username text, tier smallint, amount numeric,
  currency text, type text, activated boolean, created_at timestamptz
)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_assert_owner();
  return query
    select md5(p.message_id), p.username, p.tier, p.amount,
           p.currency, p.type, p.activated, p.created_at
    from public.kofi_payments p
    order by p.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 200));
end $$;
revoke all on function public.admin_list_kofi_payments(integer)
  from public, anon;
grant execute on function public.admin_list_kofi_payments(integer)
  to authenticated;

-- Owner action log: code issue/revoke, tier activation, unbind,
-- house delete — recorded from the admin page after each success.
create table if not exists public.admin_action_log (
  id bigint generated always as identity primary key,
  action text not null check (action in (
    'code_issue', 'code_revoke', 'tier_set',
    'house_unbind', 'house_delete')),
  username text check (username is null or username ~ '^[a-z0-9._]{1,30}$'),
  detail text check (detail is null or length(detail) <= 200),
  created_at timestamptz not null default now()
);
alter table public.admin_action_log enable row level security;
revoke all on public.admin_action_log from anon, authenticated;

create or replace function public.admin_log_action(
  p_action text, p_username text default null, p_detail text default null)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare
  v_username text := lower(regexp_replace(
    btrim(coalesce(p_username, '')), '^@+', ''));
begin
  perform public.admin_assert_owner();
  if p_action not in ('code_issue', 'code_revoke', 'tier_set',
                      'house_unbind', 'house_delete') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if v_username <> '' and v_username !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;
  insert into public.admin_action_log (action, username, detail)
  values (p_action, nullif(v_username, ''),
          nullif(left(btrim(coalesce(p_detail, '')), 200), ''));
  return true;
end $$;
revoke all on function public.admin_log_action(text, text, text)
  from public, anon;
grant execute on function public.admin_log_action(text, text, text)
  to authenticated;

create or replace function public.admin_list_action_log(
  p_limit integer default 50)
returns table (
  id bigint, action text, username text, detail text,
  created_at timestamptz
)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_assert_owner();
  return query
    select l.id, l.action, l.username, l.detail, l.created_at
    from public.admin_action_log l
    order by l.created_at desc, l.id desc
    limit greatest(1, least(coalesce(p_limit, 50), 200));
end $$;
revoke all on function public.admin_list_action_log(integer)
  from public, anon;
grant execute on function public.admin_list_action_log(integer)
  to authenticated;

-- Verification: table exists with RLS on + the three RPCs exist.
select
  (select relrowsecurity from pg_class
    where relname = 'admin_action_log') as action_log_rls,
  (select count(*) from pg_proc where proname in (
    'admin_list_kofi_payments', 'admin_log_action',
    'admin_list_action_log')) as rpcs;
