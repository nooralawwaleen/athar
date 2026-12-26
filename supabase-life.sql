-- Apply once in the Athar Supabase project after the house/account migration.
-- Cosmetic game events only. The server caps daily building pledges. It
-- does not trust browser balances for any account, worship, or XP operations.
begin;
create table if not exists public.athar_life_events (
 id bigint generated always as identity primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 who text not null,
 kind text not null check(kind in ('build','vote','note','gift')),
 dest text not null default '',
 pick int not null check(pick between 0 and 3),
 amount int not null default 0,
 day_key date not null,
 created_at timestamptz not null default now()
);
alter table public.athar_life_events enable row level security;
revoke all on public.athar_life_events from public,anon,authenticated;
create index if not exists life_daily on public.athar_life_events(owner_id,day_key,kind);
create index if not exists life_guest on public.athar_life_events(dest,id desc);
create or replace function public.athar_life(act text default 'read',dest text default '',pick integer default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 house text;
 target text:=coalesce($2,'');
 idx int:=$3;
 d date:=(now() at time zone 'Asia/Dubai')::date;
 monday date:=date_trunc('week',d::timestamp)::date;
 quota int[]:=array[1000,500,200];
 delta int:=0;
begin
 if uid is null or act is null or act not in ('build','vote','note','gift','read')
 or idx is null or idx not between 0 and 3 then raise exception 'Invalid action'; end if;
 house:=public.my_house_by_account();
 if coalesce(house,'')='' then raise exception 'Linked house required'; end if;
 if act<>'read' then
   perform pg_catalog.pg_advisory_xact_lock(72711401);
   if act='build' then
     if idx>2 or (select count(*) from public.athar_life_events e
       where e.owner_id=uid and e.kind='build' and e.day_key=d and e.pick=idx)>=4
       then raise exception 'Pledge limit'; end if;
     target:='';
     delta:=(array[25,10,5])[idx+1];
     if (select coalesce(sum(e.amount),0) from public.athar_life_events e
       where e.kind='build' and e.pick=idx)+delta>quota[idx+1] then raise exception 'Complete'; end if;
   else
     if target=house or not exists(select 1 from public.village_houses v where v.username=target)
       or (act='gift' and idx>2) then raise exception 'Invalid destination'; end if;
     if exists(select 1 from public.athar_life_events e where e.owner_id=uid and e.kind=act
       and case when act='vote' then e.day_key>=monday else e.day_key=d end)
       then raise exception 'Already sent'; end if;
   end if;
   insert into public.athar_life_events(owner_id,who,kind,dest,pick,amount,day_key)
     values(uid,house,act,target,idx,delta,d);
 end if;
 return jsonb_build_object('amount',delta,
 'totals',(select jsonb_build_array(coalesce(sum(e.amount) filter(where e.pick=0),0),
   coalesce(sum(e.amount) filter(where e.pick=1),0),coalesce(sum(e.amount) filter(where e.pick=2),0))
   from public.athar_life_events e where e.kind='build'),
 'builders',array(select distinct e.who from public.athar_life_events e where e.kind='build' order by 1),
 'leaders',array(select '@'||e.dest||' · '||count(*) from public.athar_life_events e
   where e.kind='vote' and e.day_key>=monday group by e.dest order by count(*) desc,e.dest limit 5),
 'notes',array(select jsonb_build_object('who',e.who,'kind',e.kind,'dest',e.dest,'pick',e.pick)
   from public.athar_life_events e where e.dest=target and e.kind in ('note','gift') order by e.id desc limit 16));
end $$;
revoke all on function public.athar_life(text,text,integer) from public,anon;
grant execute on function public.athar_life(text,text,integer) to authenticated;
commit;
