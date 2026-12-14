-- قرية أَثَر: country flag over each house.
-- Run once in Supabase SQL Editor (idempotent). Until then the site
-- stores flags on the visitor's device only and everything still works.
-- Requires supabase-village.sql to have been executed first.

alter table public.village_houses
  add column if not exists country_code text
  check (country_code is null or country_code ~ '^[A-Z]{2}$');

-- The only write path for flags (no direct anon update on the table).
-- p_country null removes the flag. Unknown username: no-op.
create or replace function public.set_house_flag(p_username text, p_country text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := lower(regexp_replace(coalesce(p_username, ''), '^@+', ''));
  v_country  text := upper(nullif(trim(coalesce(p_country, '')), ''));
begin
  if v_username !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'invalid username';
  end if;
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid country code';
  end if;
  update public.village_houses
     set country_code = v_country
   where username = v_username;
end;
$$;

revoke all on function public.set_house_flag(text, text) from public;
grant execute on function public.set_house_flag(text, text) to anon, authenticated;
