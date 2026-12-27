// npm install --no-save @electric-sql/pglite && node tests/prosperity-market.mjs supabase/migrations/202612270001_athar_bazaar.sql
import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const db=new PGlite()
const users=[1,2].map(n=>'00000000-0000-0000-0000-00000000000'+n)
await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users (id uuid primary key);insert into auth.users values('"+users[0]+"'),('"+users[1]+"');create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;")
await db.exec(fs.readFileSync(process.argv[2],'utf8'))
async function act(i,c,n=0,r=''){
 await db.exec("set role authenticated; set test.uid='"+users[i]+"'")
 return (await db.query('select public.athar_bazaar($1,$2,$3) as v',[c,n,r])).rows[0].v
}
const a=await act(0,'offer',1),id=a.offers[0].id
assert.equal(a.stock[1],2)
assert(!(await act(0,'buy',0,id)).ok)
assert(!(await act(1,'cancel',0,id)).ok)
const b=await act(1,'buy',0,id)
assert.equal(b.coins,9);assert.equal(b.stock[1],4);assert.equal((await act(0,'list')).coins,15)
assert(!(await act(1,'buy',0,id)).ok)
const c=await act(1,'offer',2)
assert.equal((await act(1,'cancel',0,c.offers[0].id)).stock[2],3)
assert((await act(1,'report',1,'v123456')).ok)
await assert.rejects(db.query('select * from athar_bazaar_private.wallets'))
await db.exec('set role anon');await assert.rejects(db.query("select public.athar_bazaar('list')"))
console.log('Market and report tests passed')
await db.close()
