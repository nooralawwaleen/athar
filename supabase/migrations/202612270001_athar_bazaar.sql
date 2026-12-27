-- A separate, server-owned trading inventory. Client saves never mint market stock.
begin;
create schema if not exists athar_bazaar_private;
revoke all on schema athar_bazaar_private from public,anon,authenticated;
create table if not exists athar_bazaar_private.wallets(
 owner uuid primary key references auth.users(id) on delete cascade,
 coins int not null default 12 check(coins>=0),
 stock int[] not null default array[3,3,3] check(array_length(stock,1)=3 and 0<=all(stock)));
create table if not exists athar_bazaar_private.offers(
 id bigint generated always as identity primary key,
 seller uuid not null references athar_bazaar_private.wallets(owner) on delete cascade,
 item int not null check(item between 0 and 2),created timestamptz not null default now());
create index if not exists bazaar_seller on athar_bazaar_private.offers(seller);
create table if not exists athar_bazaar_private.reports(
 reporter uuid not null references auth.users(id) on delete cascade,
 session_ref text not null, reason int not null check(reason between 0 and 2),
 created timestamptz not null default now(), primary key(reporter,session_ref));
alter table athar_bazaar_private.wallets enable row level security;
alter table athar_bazaar_private.offers enable row level security;
alter table athar_bazaar_private.reports enable row level security;
revoke all on all tables in schema athar_bazaar_private from public,anon,authenticated;
create or replace function public.athar_bazaar(cmd text,n int default 0,ref text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); seller_id uuid; k int; listing bigint;
begin
 if u is null then raise exception 'login required';end if;
 if cmd='report' then
  if ref is null or ref!~'^v[a-z0-9]{5,36}$' or n is null or n not between 0 and 2 then raise exception 'invalid report';end if;
  perform pg_advisory_xact_lock(hashtext(u::text));
  if (select count(*) from athar_bazaar_private.reports where reporter=u and created>now()-interval '1 day')>=10 then
   return jsonb_build_object('ok',false,'reason','بلغت حدّ البلاغات اليوم');
  end if;
  insert into athar_bazaar_private.reports(reporter,session_ref,reason) values(u,ref,n) on conflict do nothing;
  return jsonb_build_object('ok',true);
 end if;
 insert into athar_bazaar_private.wallets(owner) values(u) on conflict do nothing;
 if cmd='offer' then
  if n is null or n not between 0 and 2 then raise exception 'invalid product';end if;
  update athar_bazaar_private.wallets set stock[n+1]=stock[n+1]-1 where owner=u and stock[n+1]>0;
  if not found then return jsonb_build_object('ok',false,'reason','المخزون غير كافٍ');end if;
  insert into athar_bazaar_private.offers(seller,item) values(u,n);
 elsif cmd in ('buy','cancel') then
  if ref is null or ref!~'^[1-9][0-9]{0,17}$' then raise exception 'invalid offer';end if;
  listing:=ref::bigint;
  select seller,item into seller_id,k from athar_bazaar_private.offers where id=listing for update;
  if not found or (cmd='cancel')<>(seller_id=u) then return jsonb_build_object('ok',false,'reason','العرض غير متاح');end if;
  perform 1 from athar_bazaar_private.wallets where owner in (u,seller_id) order by owner for update;
  if cmd='buy' then
   update athar_bazaar_private.wallets set coins=coins-3 where owner=u and coins>=3;
   if not found then return jsonb_build_object('ok',false,'reason','رصيد السوق غير كافٍ');end if;
   update athar_bazaar_private.wallets set coins=coins+3 where owner=seller_id;
  end if;
  update athar_bazaar_private.wallets set stock[k+1]=stock[k+1]+1 where owner=u;
  delete from athar_bazaar_private.offers where id=listing;
 elsif cmd is distinct from 'list' then raise exception 'unknown command';
 end if;
 return (select jsonb_build_object('ok',true,'coins',w.coins,'stock',w.stock,'offers',
  coalesce((select jsonb_agg(jsonb_build_object('id',o.id::text,'mine',o.seller=u,'item',o.item))
  from (select id,seller,item from athar_bazaar_private.offers order by (seller=u) desc,id desc limit 40) o),'[]'::jsonb))
  from athar_bazaar_private.wallets w where owner=u);
end
$$;
revoke all on function public.athar_bazaar(text,int,text) from public,anon;
grant execute on function public.athar_bazaar(text,int,text) to authenticated;
commit;
