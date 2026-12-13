-- ATHAR anonymous event measurement — run ONCE in Supabase Dashboard > SQL Editor.
-- Project: athar-noor. Safe to re-run (idempotent where practical).
--
-- What the site records (app.js track()): event name, site language,
-- and a short meta string (e.g. investigation id). No personal data,
-- no user id, no IP stored by us, honors Do Not Track in the browser.
-- Events: cta_start, inv_start, inv_complete, auth_open, signup_click,
-- save_prompt_shown, save_prompt_click, share_click.
--
-- Security model (same as visits):
--   * Anyone (anon or signed-in) may INSERT one anonymous event row.
--     Column-level grants mean clients cannot set id or created_at.
--   * Nobody can SELECT/UPDATE/DELETE event rows through the API.
--   * Counts are exposed only through get_athar_event_stats(), which
--     refuses every caller except the verified owner account
--     bidounrasmal@gmail.com. It returns totals only.
--
-- Until this file is run, the site works normally and simply records
-- no events (inserts fail silently in the browser).

create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  lang text not null default 'ar',
  meta text
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_name_ok') then
    alter table public.events
      add constraint events_name_ok check (name ~ '^[a-z_]{1,40}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_lang_ok') then
    alter table public.events
      add constraint events_lang_ok check (lang in ('ar', 'en'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_meta_len') then
    alter table public.events
      add constraint events_meta_len
      check (meta is null or char_length(meta) <= 80);
  end if;
end $$;

create index if not exists events_created_at_idx
  on public.events (created_at desc);
create index if not exists events_name_idx
  on public.events (name, created_at desc);

alter table public.events enable row level security;

revoke all on table public.events from public, anon, authenticated;
grant insert (name, lang, meta) on table public.events to anon, authenticated;
grant usage, select on sequence public.events_id_seq to anon, authenticated;

drop policy if exists "anyone can record an anonymous event" on public.events;
create policy "anyone can record an anonymous event"
  on public.events
  for insert
  to anon, authenticated
  with check (
    name ~ '^[a-z_]{1,40}$'
    and lang in ('ar', 'en')
    and (meta is null or char_length(meta) <= 80)
  );

-- Aggregate-only event counts for the owner (today = Asia/Dubai date).
create or replace function public.get_athar_event_stats()
returns table (
  name text,
  today bigint,
  week bigint,
  total bigint
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_today date := (now() at time zone 'Asia/Dubai')::date;
  v_week_start date := date_trunc('week', (now() at time zone 'Asia/Dubai'))::date;
begin
  if v_email <> 'bidounrasmal@gmail.com' then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query
  select e.name,
    count(*) filter (where (e.created_at at time zone 'Asia/Dubai')::date = v_today),
    count(*) filter (where (e.created_at at time zone 'Asia/Dubai')::date >= v_week_start),
    count(*)
  from public.events e
  group by e.name
  order by count(*) desc;
end;
$$;

revoke all on function public.get_athar_event_stats() from public, anon;
grant execute on function public.get_athar_event_stats() to authenticated;

-- Quick verification after running (optional, in SQL Editor):
--   select * from public.get_athar_event_stats();
-- In the SQL Editor there is no user JWT, so the call above is refused
-- with "not authorized" — that refusal is the expected proof the guard
-- works. Real numbers appear in admin.html after owner sign-in.
