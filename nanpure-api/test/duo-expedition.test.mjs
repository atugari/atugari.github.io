import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {DuoRoom,duo} from '../src/duo/service.js';
import Mine from '../src/duo/world.js';
import {hash} from '../src/http.js';

const view={k:'view'},start=Date.parse('2026-12-28T00:00:00+09:00');
function setup(t,ids=['a','b','c']){
 let now=start;
 t.mock.method(Date,'now',()=>now);
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 const sql={exec(q,...args){const rows=db.prepare(q).all(...args);return {toArray:()=>rows,one:()=>rows[0]}}};
 const sockets=ids.map(id=>({readyState:1,deserializeAttachment:()=>({id}),send(){}}));
 const r=new DuoRoom({storage:{sql,transactionSync:fn=>fn()},getWebSockets:()=>sockets});
 const act=(id,a=view)=>{now+=100;return r.mine(id,a)};
 for(const id of ids)act(id);
 return {r,sockets,act,at:x=>{now=start+x}};
}

test('unopened treasures persist across a shared advance and are claimed only once',t=>{
 const {act,r}=setup(t);
 const p=r.get('player:a');p.tool[0]=80;r.put('player:a',p);
 const dig=i=>act('a',{k:'dig',i,f:0});
 let s;
 for(const i of [1,8,15])s=dig(i);
 assert.deepEqual(act('b').p.chests,[0]);
 for(let i=0;i<35&&!s.fresh;i++)s=dig(Mine.target(s.l,0));
 assert.equal(s.p.f,1);
 const claim={k:'room',floor:0,i:1};
 const first=act('b',claim);
 assert.equal(first.p.coins,28);
 assert.equal(first.p.bag[2],5);
 assert.deepEqual(first.p.chests,[]);
 assert.ok(act('b',claim).err);
 assert.equal(act('b').p.coins,28);
 assert.ok(act('late',claim).err);
 assert.ok(act('c',{...claim,floor:1}).err);
 assert.equal(act('c',claim).p.coins,28);
});
test('same-tile race targets a neighbor only for ordinary assisted hits on this floor',t=>{
 const {act}=setup(t);
 const dig={k:'dig',i:0,f:0,assist:true};
 act('a',dig);
 for(const change of [{k:'blast'},{f:1},{assist:false},{i:-1},{i:20}])assert.ok(act('b',{...dig,...change}).err);
 const s=act('b',dig);
 assert.ok(s.redirected);assert.equal(s.p.hit,1);
 const last=act('c',dig);
 assert.equal(last.linked,1);assert.equal(last.l.hp[1],0);
});
test('three miners get +2 each, one thousand points in total, and a shared marker at the requested square',t=>{
 const {act}=setup(t);
 const pin={k:'chat',type:'phrase',i:1,cell:5,f:0};
 assert.ok(act('a',{...pin,cell:34}).err);
 assert.ok(act('a',{...pin,f:1}).err);
 assert.deepEqual(act('a',pin).feed.items.at(-1).pin,{f:0,i:5});
 let s;
 const ids=['a','b','c'];
 for(const id of ids)s=act(id,{k:'dig',i:5,f:0});
 assert.equal(s.crew.effects.at(-1).hits[0][2],1);
 assert.ok(s.crew.effects.at(-1).hits[0][3]);
 assert.deepEqual(ids.map(id=>act(id).p.coins),[7,6,6]);
 const r=act('c',{...view,watchRanks:true,period:0,sort:'points'}).ranks;
 assert.equal(r.totals.points,1000);
 assert.deepEqual(r.top.map(q=>q.points),[334,333,333]);
});
test('support pays for effective damage only, including when the supporter disconnects',t=>{
 const {act,sockets}=setup(t);
 act('b',{k:'job',i:2});act('b',{k:'cheer',id:'a'});
 assert.ok(act('c',{k:'cheer',id:'a'}).err);
 sockets[1].readyState=3;
 const small=act('a',{k:'dig',i:0,f:0});
 assert.equal(small.help,0);
 const giant=act('a',{k:'boss',n:1});
 assert.equal(giant.damage,4);assert.equal(giant.help,2);
 const s=act('b',{...view,watchRanks:true,period:2,sort:'support'});
 assert.equal(s.p.coins,2);assert.equal(s.p.workXP[2],1);assert.equal(s.ranks.own.support,2);
 assert.equal(s.ranks.totals.giant,4);
 assert.equal(act('b',{k:'ranking',period:2,sort:'giant'}).ranks.own.rank,0);
});
test('offline miners retain a proportionate award, a stale last hit cannot attack the next boss',t=>{
 const {act,at,sockets}=setup(t);
 const boss={k:'boss',n:1};
 act('a',boss);sockets[0].readyState=3;
 let s;
 for(let i=0;i<59;i++)s=act('b',boss);
 assert.equal(s.p.coins,295);assert.equal(s.boss.hp,240);
 assert.ok(act('c',boss).err);
 at(70000);
 const a=act('a');
 assert.equal(a.p.coins,5);assert.equal(a.p.sp,1);
 assert.equal(a.idle.payout,5);assert.equal(a.idle.giants,1);
 assert.equal(act('a').idle.payout,0);
});
test('timed vein closes on completion or expiry. Old actions cannot spill into a new round',t=>{
 const {act,at}=setup(t);
 const slot=act('a').crew.seam.slot;
 const vein={k:'vein',slot};
 for(let i=0;i<60;i++)act(i%2?'a':'b',vein);
 for(const id of ['a','b']){
  const s=act(id);assert.equal(s.p.coins,180);assert.equal(s.p.sp,2);
  assert.equal(s.crew.veins,1);assert.ok(!s.crew.seam.active);
 }
 assert.ok(act('c',vein).err);
 at(600000);
 assert.ok(act('c',vein).err);
 const s=act('c',{...vein,slot:slot+1});
 assert.equal(s.crew.seam.hp,177);assert.equal(s.crew.seam.people,1);
 at(780000);
 assert.ok(act('c',{...vein,slot:slot+1}).err);
 at(1200000);assert.equal(act('c').crew.seam.hp,180);
});
test('job progress survives free switching and construction receipts cannot be replayed',t=>{
 const {r,act,at}=setup(t);
 const p=r.get('player:a');p.coins=200;r.put('player:a',p);
 act('a',{k:'job',i:3});
 const gift={k:'donate',seq:0,target:0,n:4};
 const s=act('a',gift);
 assert.equal(s.p.coins,104);assert.equal(s.p.workXP[3],16);
 assert.ok(act('a',gift).err);
 assert.equal(act('a',{k:'job',i:0}).p.coins,104);
 act('a',{k:'job',i:3});
 const tower=act('a',{...gift,seq:1,n:1,target:1});
 assert.equal(Mine.level(tower.p),2);assert.deepEqual(tower.works,[4,1]);
 assert.equal(act('b').p.coins,0);
 at(63000);assert.deepEqual(act('a').idle.works,[0,0]);
 assert.deepEqual(act('c').idle.works,[4,1]);
 act('a',{k:'job',i:1});
 for(let i=0;i<20;i++)act('a',{k:'boss'});
 assert.equal(Mine.level(act('a').p),2);
 assert.equal(Mine.level(act('a',{k:'job',i:3}).p),2);
});
test('optional three chest draw debits only game coins, once per receipt',t=>{
 const {r,act}=setup(t);
 const a={k:'lottery',seq:0,i:1};
 assert.ok(act('a',a).err);
 const p=r.get('player:a');p.coins=5;r.put('player:a',p);
 assert.ok(act('a',{...a,i:3}).err);
 const s=act('a',a);
 assert.equal(s.draw.won,s.draw.prize===a.i);
 assert.equal(s.p.coins,s.draw.won?15:0);
 assert.ok(act('a',a).err);
 assert.equal(act('a').p.coins,s.p.coins);
});
test('only reviewed ideas get the inventor award, once, independently from voting',async t=>{
 const {act,r}=setup(t);
 const week=act('a').choices.week;
 const s=act('a',{k:'suggest',week,text:'新しい鉱石がほしい'});
 const id=s.board.rows[0].id;
 const url=new URL('https://game/api/duo/mine-ideas');
 const key='a'.repeat(64);
 const env={OWNER_KEY_HASH:await hash(key),DUO:{idFromName:x=>x,get:x=>{
  assert.equal(x,'mine:open');return {fetch:(url,init)=>r.fetch(new Request(url,init))};
 }}};
 const post=(body,token=key)=>duo(new Request(url,{method:'POST',body:JSON.stringify(body),headers:{Authorization:'Bearer '+token}}),env,url);
 assert.equal((await post({adopt:id},'')).status,403);
 assert.equal((await (await post({})).json()).ideas[0].picked,0);
 assert.equal(act('a').p.coins,20);
 assert.equal((await post({adopt:id})).status,200);
 assert.equal((await post({adopt:id})).status,400);
 const updated=act('a',{k:'ideas'});
 assert.equal(updated.p.coins,320);assert.ok(updated.p.inventor);
 assert.equal(updated.board.rows[0].picked,1);assert.equal(updated.board.rows[0].winner,0);
 assert.ok(updated.gifts[0].includes('鉱山発明家'));
 assert.equal(act('a').gifts,undefined);
 assert.equal(act('b').p.coins,0);
});
