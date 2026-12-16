-- ATHAR Web Push subscriptions (2026-12-16). Run once in Supabase SQL Editor.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  lang text not null default 'ar',
  reminder_time text not null default '20:00',
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists push_insert_anon on public.push_subscriptions;
create policy push_insert_anon on public.push_subscriptions
  for insert to anon, authenticated with check (true);
drop policy if exists push_update_anon on public.push_subscriptions;
create policy push_update_anon on public.push_subscriptions
  for update to anon, authenticated using (true) with check (true);
grant insert, update on public.push_subscriptions to anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;
-- Daily send 17:00 UTC = 21:00 Dubai via pg_cron + pg_net (enable extensions first if needed).
-- Requires Edge Function push-daily deployed and secrets VAPID_PRIVATE_KEY/VAPID_PUBLIC_KEY set.
