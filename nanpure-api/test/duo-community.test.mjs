import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {DuoRoom,duo} from '../src/duo/service.js';
import Mine from '../src/duo/world.js';

const view={k:'view'};
function room(ids=[]){
 const db=new DatabaseSync(':memory:');
 const sql={exec(q,...args){const rows=db.prepare(q).all(...args);return {toArray:()=>rows,one:()=>rows[0]}}};
 const sockets=ids.map(id=>({readyState:1,deserializeAttachment:()=>({id}),send(){},close(){this.readyState=3},serializeAttachment(){}}));
 return new DuoRoom({storage:{sql,transactionSync:fn=>fn()},getWebSockets:()=>sockets});
}
test('joint tunnelling, automatic floor, late arrivals, and private travel',()=>{
 const r=room(['a','b']);
 r.mine('b',view,'open',true);
 let s=r.mine('a',view,'open',true);
 assert.equal(s.players,2);
 for(let i=0;i<36&&!s.fresh;i++){
  const p=r.get('player:a');p.lastDig=0;p.tool[0]=80;r.put('player:a',p);
  s=r.mine('a',{k:'dig',f:0,i:Mine.target(s.l,0)});
 }
 assert.equal(s.fresh,true);
 assert.equal(s.p.f,1);
 assert.equal(r.get('floor:0').open,true);
 assert.equal(s.l.cleared,0);
 assert.equal(s.feed.items.at(-1).type,'depth');
 for(const id of ['a','b','newcomer']){
  const v=r.mine(id,view);
  assert.equal(v.p.f,1);assert.deepEqual(v.l,s.l);
  assert.ok(r.mine(id,{k:'travel',i:0}).err);
 }
 assert.ok(r.mine('b',{k:'dig',i:0,f:0}).err);
 assert.equal(r.mine('a',view).l.cleared,0);
 const own=room();
 own.put('world',{...Mine.create(),top:5});
 assert.equal(own.mine('a',view,'mine').p.f,0);
 assert.equal(own.mine('a',{k:'travel',i:3},'mine').p.f,3);
 assert.equal(own.mine('a',view,'mine').total,0);
});
test('active peers, shared damage, no duplicate reward, exit and discovery notices',()=>{
 const r=room(['alice','bob']);
 r.mine('alice',view,'open',true);
 r.mine('alice',{k:'dig',f:0,i:1});
 const b=r.mine('bob',view,'open',true);
 assert.equal(b.others[0].hit,1);
 assert.equal(r.mine('bob',{k:'rally',id:'alice'}).focus.i,1);
 r.webSocketClose(r.ctx.getWebSockets()[0]);
 const s=r.mine('bob',{k:'dig',f:0,i:1});
 assert.equal(s.players,1);assert.equal(s.feed.items.at(-1).type,'leave');
 assert.ok(r.mine('bob',{k:'rally',id:'alice'}).err);
 r.mine('c',{k:'dig',f:0,i:1});
 for(const id of ['alice','bob']){
  const {ranks}=r.mine(id,{k:'ranking',period:0});
  assert.equal(ranks.totals.points,1000);
  assert.equal(ranks.own.points,500);assert.equal(ranks.own.rank,1);
  assert.equal(ranks.top.length,2);
 }
 const p=r.get('player:bob');p.lastDig=0;p.tool[0]=200;r.put('player:bob',p);
 for(let f=1;f<100;f++){
  const i=Array.from({length:7},(_,i)=>i).find(i=>Mine.spec(f,i).star>=2);
  if(i===undefined)continue;
  r.put('world',{...r.get('world'),top:f});
  const hit=r.mine('bob',{k:'dig',i,f});
  assert.equal(hit.feed.items.at(-1).type,'rare');return;
 }
 assert.fail('no rare ore');
});
test('funding, day and Monday rollover in Japan and independent lifetime rank',()=>{
 const r=room(),q=r.community;
 const sun=Date.parse('2026-12-27T23:59:59+09:00'),mon=sun+1000;
 q.record('a','a',500,0,sun);q.record('b','b',1000,25,sun);
 assert.equal(q.ranking('a',1,'points',sun).own.rank,2);
 for(const p of [0,1])assert.equal(q.ranking('a',p,'points',mon).totals.points,0);
 q.record('a','a',800,25,mon);
 assert.equal(q.ranking('a',2,'points',mon).own.points,1300);
 assert.equal(q.ranking('a',1,'points',mon+86400000).own.points,800);
 assert.equal(q.ranking('a',0,'points',mon+86400000).own.points,0);
 const t=room();
 t.put('player:a',{...Mine.player(Date.now(),'a'),coins:275});
 t.mine('a',{k:'build',i:0,qty:10});t.mine('a',{k:'build',i:1});
 assert.ok(t.mine('a',{k:'build',i:1}).err);
 assert.equal(t.mine('a',{k:'ranking',period:2,sort:'funds'}).ranks.own.funds,275);
});
test('chat isolation, fixed messages, throttling, report review and distinct reporters',async()=>{
 const r=room(),p=room();
 for(const text of ['https://example.com','Ａ＠Ｂ','０９０-１２３４-５６７８','a'.repeat(81),'<b>']){
  assert.ok(r.mine('a',{k:'chat',type:'text',text}).err);
 }
 const msg=r.mine('a',{k:'chat',type:'text',text:'はじめまして'});
 assert.equal(msg.feed.items.length,1);
 assert.ok(r.mine('a',{k:'chat',type:'stamp',i:0}).err);
 assert.equal(p.mine('b',view,'private').feed.items.length,0);
 assert.equal(r.mine('b',{...view,since:msg.feed.rev}).feed,undefined);
 assert.equal(r.mine('b',{k:'chat',type:'phrase',i:0}).feed.items.at(-1).text,'よろしく！');
 assert.equal(r.mine('c',{k:'chat',type:'stamp',i:1}).feed.items.at(-1).text,'⛏️');
 const flag={k:'report',post:msg.feed.rev,reason:1};
 assert.ok(r.mine('a',flag).err);
 for(const id of ['b','b','c'])assert.equal(r.mine(id,flag).err,'');
 assert.equal(r.mine('b',view).feed.items.length,3);
 assert.equal(r.mine('d',flag).feed.items.length,2);
 assert.ok(r.get('player:a').silencedUntil>Date.now());
 const reports=await (await r.fetch(new Request('https://game/reports',{method:'POST',body:'{}'}))).json();
 assert.equal(reports.reports.length,3);
 const url=new URL('https://example.org/api/duo/mine-reports');
 assert.equal((await duo(new Request(url,{method:'POST'}),{},url)).status,403);
 assert.equal(r.community.feed(Date.now()+86400001).items.length,0);
});
