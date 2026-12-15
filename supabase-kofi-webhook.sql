-- Ko-fi auto-activation (prepared 2026-12-15, run ONCE before deploying
-- Edge Function kofi-webhook). Service-role only; no anon/authenticated.
create table if not exists public.kofi_payments (
  message_id text primary key,
  username text not null,
  tier smallint not null check (tier between 1 and 4),
  amount numeric not null,
  currency text not null,
  type text not null,
  activated boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.kofi_payments enable row level security;
revoke all on public.kofi_payments from public, anon, authenticated;

create or replace function public.kofi_activate_house_tier(
  p_message_id text, p_username text, p_tier integer,
  p_amount numeric, p_currency text, p_type text)
returns text language plpgsql security definer set search_path = public as $$
declare v_rows integer;
begin
  if p_tier < 1 or p_tier > 4 then return 'invalid_tier'; end if;
  insert into public.kofi_payments
    (message_id, username, tier, amount, currency, type)
  values (p_message_id, lower(btrim(p_username)), p_tier,
          p_amount, p_currency, p_type)
  on conflict (message_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return 'duplicate'; end if;
  update public.village_houses
     set style_tier = greatest(style_tier, p_tier)
   where username = lower(btrim(p_username));
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return 'house_not_found_recorded'; end if;
  update public.kofi_payments set activated = true
   where message_id = p_message_id;
  return 'activated';
end $$;
revoke all on function public.kofi_activate_house_tier(
  text,text,integer,numeric,text,text) from public, anon, authenticated;
grant execute on function public.kofi_activate_house_tier(
  text,text,integer,numeric,text,text) to service_role;
