-- ONE-OFF, run manually in Supabase SQL Editor (project athar-noor).
-- Request 2026-12-16: unbind بيت النور (@nooralawwaleen) and bind the
-- same device token to the owner's personal house @sayed._.03.
-- Houses are NOT deleted; plot, founding, flag, style and paid tier
-- stay exactly as they are. Only owner_token_hash moves.
--
-- STEP 1 (read-only check first): run this alone and look at the result.
--   select username, plot_index, founding,
--          owner_token_hash is not null as owner_bound
--     from public.village_houses
--    where username in ('nooralawwaleen', 'sayed._.03')
--    order by plot_index;
--   select (select owner_token_hash from public.village_houses
--            where username = 'nooralawwaleen')
--        = (select owner_token_hash from public.village_houses
--            where username = 'sayed._.03') as same_token;
-- (never select/print the hashes themselves)
--
-- STEP 2: run the transaction below. It ABORTS with no changes if
-- @sayed._.03 is already bound to a DIFFERENT token, so an unknown
-- binding is never silently overwritten. If it aborts that way and
-- the owner confirms that binding is not his current device, re-run
-- with the marked guard removed (force overwrite) — his explicit
-- instruction was to bind @sayed._.03 to his account.

begin;

do $$
declare
  v_noor_hash  text;
  v_sayed_hash text;
begin
  -- Lock both rows in a fixed order.
  select h.owner_token_hash into v_noor_hash
    from public.village_houses h
   where h.username = 'nooralawwaleen'
     for update;
  if not found then
    raise exception 'nooralawwaleen house not found - nothing done';
  end if;

  select h.owner_token_hash into v_sayed_hash
    from public.village_houses h
   where h.username = 'sayed._.03'
     for update;
  if not found then
    raise exception 'sayed._.03 house not found - nothing done';
  end if;

  if v_noor_hash is null then
    raise exception 'nooralawwaleen already unbound - nothing done';
  end if;

  -- GUARD: do not overwrite a different existing binding.
  if v_sayed_hash is not null and v_sayed_hash <> v_noor_hash then
    raise exception 'sayed._.03 bound to a different token - aborted, no changes';
  end if;

  update public.village_houses
     set owner_token_hash = v_noor_hash
   where username = 'sayed._.03';

  update public.village_houses
     set owner_token_hash = null
   where username = 'nooralawwaleen';
end $$;

commit;

-- STEP 3 verification: expect nooralawwaleen owner_bound=false (plot 0,
-- still founding) and sayed._.03 owner_bound=true.
select username, plot_index, founding, country_code,
       owner_token_hash is not null as owner_bound, style_tier
  from public.village_houses
 where username in ('nooralawwaleen', 'sayed._.03')
 order by plot_index;
