-- Migration draft. Review and run in Supabase before wiring UI.
begin;
create table if not exists public.athar_journey_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress)='object' and octet_length(progress::text)<=32768),
 updated_at timestamptz not null default now()
);
alter table public.athar_journey_progress enable row level security;
create policy journey_owner_read on public.athar_journey_progress for select to authenticated using (auth.uid()=user_id);
create policy journey_owner_insert on public.athar_journey_progress for insert to authenticated with check (auth.uid()=user_id);
create policy journey_owner_update on public.athar_journey_progress for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create table public.athar_greetings (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references auth.users(id) on delete cascade,
 recipient uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('lantern','flower','book')),
 sent_day date not null default current_date,
 check(sender<>recipient), unique(sender,recipient,sent_day)
);
alter table public.athar_greetings enable row level security;
create policy greetings_participants on public.athar_greetings for select to authenticated using(auth.uid() in (sender,recipient));
-- No direct insert grants: a rate-limited, consent-aware RPC is required.
revoke insert,update,delete on public.athar_greetings from anon,authenticated;
create table public.athar_shared_projects (
 id text primary key, title text not null, goal integer not null check(goal>0)
);
create table public.athar_project_contributions (
 project_id text not null references public.athar_shared_projects(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 contribution_day date not null default current_date,
 primary key(project_id,user_id,contribution_day)
);
alter table public.athar_shared_projects enable row level security;
alter table public.athar_project_contributions enable row level security;
create policy projects_read on public.athar_shared_projects for select to authenticated using(true);
create policy contribution_owner_read on public.athar_project_contributions for select to authenticated using(auth.uid()=user_id);
revoke insert,update,delete on public.athar_shared_projects,public.athar_project_contributions from anon,authenticated;
-- Aggregate read and validated contribution RPC still required.
commit;
