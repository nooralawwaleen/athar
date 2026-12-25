-- Apply to staging first. Personal preferences only, never authoritative rewards or XP.
begin;
create table if not exists public.athar_journey_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 progress jsonb not null default '{}'::jsonb,
 updated_at timestamptz not null default now(),
 constraint athar_journey_progress_object check (jsonb_typeof(progress) = 'object' and octet_length(progress::text) <= 32768)
);
alter table public.athar_journey_progress enable row level security;
revoke all on public.athar_journey_progress from public, anon, authenticated;
grant select, insert, update on public.athar_journey_progress to authenticated;
drop policy if exists journey_read_own on public.athar_journey_progress;
create policy journey_read_own on public.athar_journey_progress for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists journey_insert_own on public.athar_journey_progress;
create policy journey_insert_own on public.athar_journey_progress for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists journey_update_own on public.athar_journey_progress;
create policy journey_update_own on public.athar_journey_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
