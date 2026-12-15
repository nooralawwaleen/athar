-- قرية أَثَر: house customization (2026-12-15, owner approved demo).
-- Run ONCE in Supabase SQL Editor (idempotent). Requires village tables
-- + supabase-admin-tools.sql (admin_assert_owner).
-- Free edits: owner-token RPC only. Paid tiers $1/$2/$3/$5 are NEVER
-- self-activated: only admin_set_house_tier (owner accounts) after
-- confirmed Ko-fi/Ziina payment. No payment webhook is claimed.
alter table public.village_houses
  add column if not exists style_tier smallint not null default 0
    check (style_tier between 0 and 4),
  add column if not exists house_style jsonb not null default '{}'::jsonb;

create or replace function public.set_house_style(
  p_username text, p_token_hash text, p_style jsonb)
returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
declare v_style jsonb := '{}'::jsonb; v_updated integer;
begin
  if p_token_hash !~ '^[a-f0-9]{64}$' then return false; end if;
  -- Whitelist only; anything else is dropped, never stored.
  if p_style->>'wall' in ('sand','cream','rose','olive','clay') then
    v_style := v_style || jsonb_build_object('wall', p_style->>'wall'); end if;
  if p_style->>'door' in ('brown','teal','olive','maroon') then
    v_style := v_style || jsonb_build_object('door', p_style->>'door'); end if;
  if p_style->>'roof' in ('dome','flat') then
    v_style := v_style || jsonb_build_object('roof', p_style->>'roof'); end if;
  if p_style->>'tree' in ('palm','olive','none') then
    v_style := v_style || jsonb_build_object('tree', p_style->>'tree'); end if;
  update public.village_houses
     set house_style = v_style
   where username = lower(btrim(p_username))
     and owner_token_hash = lower(p_token_hash);
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end $$;
revoke all on function public.set_house_style(text,text,jsonb) from public;
grant execute on function public.set_house_style(text,text,jsonb) to anon, authenticated;

-- Manual activation after confirmed payment ONLY (owner accounts).
-- tier: 0 free, 1=$1, 2=$2, 3=$3, 4=$5 legendary.
create or replace function public.admin_set_house_tier(
  p_username text, p_tier integer)
returns boolean language plpgsql security definer
set search_path = public as $$
declare v_updated integer;
begin
  perform public.admin_assert_owner();
  if p_tier < 0 or p_tier > 4 then
    raise exception 'invalid_tier' using errcode = '22023'; end if;
  update public.village_houses set style_tier = p_tier
   where username = lower(btrim(p_username));
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end $$;
revoke all on function public.admin_set_house_tier(text,integer) from public, anon;
grant execute on function public.admin_set_house_tier(text,integer) to authenticated;

-- Admin house list gains style_tier (return type changes: drop first).
drop function if exists public.admin_list_village_houses();
create function public.admin_list_village_houses()
returns table (username text, display_name text, district text,
  plot_index integer, founding boolean, country_code text,
  owner_bound boolean, created_at timestamptz, style_tier smallint)
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_assert_owner();
  return query select h.username, h.display_name, h.district,
    h.plot_index, h.founding, h.country_code,
    h.owner_token_hash is not null, h.created_at, h.style_tier
    from public.village_houses h order by h.plot_index;
end $$;
revoke all on function public.admin_list_village_houses() from public, anon;
grant execute on function public.admin_list_village_houses() to authenticated;
