import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {DuoRoom} from '../src/duo/service.js';
import Mine from '../src/duo/world.js';
function setup(t){
 let now=Date.parse('2026-12-28T00:00:00+09:00');
 t.mock.method(Date,'now',()=>now);
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 const sql={exec(q,...args){const rows=db.prepare(q).all(...args);return {toArray:()=>rows,one:()=>rows[0]}}};
 const peers=['a','b','c','d'].map(id=>({readyState:1,deserializeAttachment:()=>({id}),send(){}}));
 const r=new DuoRoom({storage:{sql,transactionSync:fn=>fn()},getWebSockets:()=>peers});
 function act(id,a={k:'view'},dt=110){now+=dt;return r.mine(id,a)}
 for(const v of peers)act(v.deserializeAttachment().id);
 function patch(id,f){let p=r.get('player:'+id);f(p);r.put('player:'+id,p)}
 function make(k,i,params={}){return act('a',{k,i,seq:r.get('player:a').craft.seq,...params})}
 return {act,r,patch,make,peers}
}
test('migrate current mine and keep clothing, new skills and rarity through rebirth',t=>{
 const {act,r,patch,make}=setup(t);
 patch('a',p=>{delete p.craft;p.name='コロ';p.sp=250;p.stars=1;p.skills[3]=3;p.count=200;p.peak=200;p.coins=999999});
 let s=act('a');assert.equal(s.p.name,'コロ');assert.equal(s.p.craft.sand,0);assert.equal(s.p.skills[3],3);
 make('dress',0,{look:[2,1]});
 patch('a',p=>p.craft.sand=400);
 assert.equal(make('forgeTool',0).p.craft.grade[0],1);
 make('studyDeep',0);
 let p=act('a',{k:'rebirth'}).p;
 assert.equal(p.skills[3],3);assert.equal(p.stars,2);assert.equal(p.coins,0);
 assert.deepEqual(p.craft.look,[2,1]);assert.equal(p.craft.grade[0],1);assert.equal(p.craft.deep[0],1);assert.equal(p.craft.sand,380);
})
test('5 tool paths across all 6 rarities; no double spend; account for locked tools and rank ceiling',t=>{
 const {act,r,patch,make}=setup(t);
 patch('a',p=>{p.coins=4000000;p.craft.sand=50000});
 assert.ok(make('forgeTool',4).err);
 patch('a',p=>{p.tool.fill(1);p.tool[0]=30});
 let last=act('a').p;
 for(let i=0;i<5;i++){
  for(let j=0;j<5;j++){
   const price=Mine.price(last,i);
   const a={k:'forgeTool',i,seq:last.craft.seq},p=act('a',a).p;
   assert.equal(p.coins,last.coins-price.g);assert.equal(p.craft.sand,last.craft.sand-price.sand);
   assert.equal(p.craft.grade[i],j+1);if(i===0)assert.ok(Mine.power(p)>Mine.power(last));
   assert.ok(act('a',a).err);last=p
  }
  assert.ok(make('forgeTool',i).err)
 }
 assert.deepEqual(last.craft.grade,[5,5,5,5,5]);assert.equal(Mine.outfits(last,{})[10][2],5)
})
test('120 new research steps with prerequisites and correct spend',t=>{
 const {make,act,patch}=setup(t);patch('a',p=>p.sp=1320);
 assert.ok(make('studyDeep',1).err);
 for(let i=0;i<12;i++){
  for(let v=1;v<=10;v++)assert.equal(make('studyDeep',i).p.craft.deep[i],v);
  assert.ok(make('studyDeep',i).err)
 }
 const p=act('a').p;
 assert.equal(p.sp,0);assert.equal(Mine.price(p,0).g,84);assert.equal(Mine.odds({},p),130);
 assert.equal(p.skills.length,24)
})
test('break rolls for every contributing miner including disconnected ones; no drop on a miss',t=>{
 const {act,r,patch,peers}=setup(t);
 t.mock.method(Math,'random',()=>.999);
 for(const id of ['a','b'])patch(id,p=>p.craft.miss=14);
 const a={k:'dig',i:1,f:0};
 let s=act('a',a);assert.equal(s.p.craft.rocks,0);peers[0].readyState=3;
 s=act('b',a);assert.equal(s.p.craft.items[5],1);
 assert.equal(r.get('player:a').craft.items[5],1);assert.equal(act('c').p.craft.rocks,0);
 assert.equal(act('b',a).p.craft.items[5],1);assert.equal(act('b').p.craft.sand,1)
})
test('pity interval never exceeds 15. Third rock always has a discovery',t=>{
 const {act,patch}=setup(t);t.mock.method(Math,'random',()=>.99);
 patch('a',p=>p.tool[0]=50);
 let s=act('a'),seen=0;
 for(let i=0;i<60&&s.p.craft.rocks<45;i++){
  s=act('a',{k:'dig',f:s.p.f,i:Mine.target(s.l,s.p.f)});
  assert.ok(s.p.craft.miss<15);if(s.p.craft.rocks===3)assert.equal(s.p.craft.found,1);
  seen=s.p.craft.found
 }
 assert.ok(seen>=3)
})
test('all six items on use, lasting benefits and protection on an already full gauge',t=>{
 const {act,make,patch}=setup(t);patch('a',p=>{p.craft.items.fill(2);p.tool[1]=1});
 for(let i=0;i<6;i++){const {p,err}=make('useFind',i);assert.ok(!err);assert.equal(p.craft.items[i],1)}
 let p=act('a').p;assert.equal(p.craft.sand,24);assert.equal(p.gauge,10);assert.equal(p.sp,5);
 assert.equal(make('useFind',3).p.craft.items[3],1);
 assert.deepEqual(p.craft.active,[12,10,8]);
 let s=act('a',{k:'dig',f:0,i:1});assert.equal(s.l.hp[1],0);assert.equal(s.p.bag[1],2);
 assert.deepEqual(s.p.craft.active,[11,9,7]);
 assert.equal(act('a',{k:'auto',f:0}).p.craft.active[0],11);
 assert.equal(act('a',{k:'dig',f:0,i:1}).p.craft.active[0],11);
 assert.equal(make('useFind',0).p.craft.active[0],23)
})
test('3 new shared districts, builder perks, ranks, spending ceiling and mine isolation',t=>{
 const {act,r,patch}=setup(t);patch('a',p=>{p.coins=2000000;p.job=3});
 const first={k:'donate',n:20,target:4,seq:0};
 const res=act('a',first);assert.equal(res.p.coins,2000000-500+20);assert.equal(res.p.donated,500);assert.ok(act('a',first).err);
 let seq=1;
 for(let target=4;target<7;target++){
  for(let n of [1000,1000,1000,1000,1000,1000,1000,1000,1000,400,100,...Array(target===4?4:5).fill(20)]){
   const q=act('a',{k:'donate',target,seq:seq++,n});assert.ok(!q.err,q.err)
  }
  assert.ok(act('a',{k:'donate',target,seq,n:1}).err);
 }
 const s=act('b');assert.deepEqual(s.district,[9600,9600,9600]);assert.equal(Mine.facility(s,2),10);
 assert.equal(Mine.odds(s,s.p),120);assert.equal(s.p.coins,0);
 assert.equal(act('a').p.donated,720000);assert.equal(r.get('world').units||0,0);
 assert.equal(act('a',{k:'ranking',period:2,sort:'funds'}).ranks.own.funds,720000)
})
test('appearance snapshots are public, unearned styles and invalid combinations are rejected',t=>{
 const {act,make,patch}=setup(t);
 for(let look of [[],[-1,0],[0,99],[10,10],['1',1],[1.1,1],[1,2,3]])assert.ok(make('dress',0,{look}).err);
 patch('a',p=>{p.craft.rocks=50;p.craft.grade[0]=3;p.craft.sand=17});
 assert.ok(!make('dress',0,{look:[3,1]}).err);
 for(let uid of ['b','c','d']){
  const v=act(uid).others.find(v=>v.id==='a');
  assert.deepEqual(v.look,[3,1]);assert.equal(v.shine,3);assert.ok(!v.craft&&!v.items&&!v.sand);
 }
})
test('stone deliveries cycle indefinitely and never debit twice',t=>{
 const {make,patch,act}=setup(t);
 assert.ok(make('deliverOre',0).err);patch('a',p=>p.bag.fill(4000));
 for(let j=0;j<180;j++){
  const p=act('a').p,o=Mine.order(p),n=make('deliverOre',0).p;
  assert.equal(n.bag[o.ore],p.bag[o.ore]-o.qty);assert.equal(n.craft.sand,p.craft.sand+o.sand);
  assert.equal(n.craft.orders,j+1);assert.equal(n.craft.items[o.bonus],p.craft.items[o.bonus]+1)
 }
 assert.ok(act('a',{k:'deliverOre',seq:179}).err)
})
test('reject invalid payments and out-of-range actions without taking any money',t=>{
 const {make,patch,act}=setup(t);patch('a',p=>p.coins=500);
 for(let i of [-1,1.5,6,99,'0',null]){
  assert.ok(make('forgeTool',i).err);assert.ok(make('useFind',i).err)
 }
 for(let n of [0,-1,999,1.5,'4',{},null])assert.ok(act('a',{k:'donate',target:4,n,seq:0}).err);
 assert.equal(act('a').p.coins,500)
})

test('drill speed rises every level through 500 including robot, skill and companion bonuses',()=>{
 const p=Mine.player();
 for(const enhanced of [false,true]){
  if(enhanced){p.skills[6]=3;p.bots[0]=30;p.pets[5]=30}
  let prev=0;
  for(let n=1;n<=500;n++){
   p.tool[1]=n;
   const speed=Number((1000/Mine.delay(p)).toFixed(2));
   assert.ok(speed>prev);prev=speed;
   if(n>=50)assert.ok(Mine.delay(p)<340);
   assert.ok(Mine.interval(p)>=340)
  }
 }
});
for(const level of [49,100,250,500])test('timed drill strokes and rewards, Lv.'+level,t=>{
 const {patch,act}=setup(t);
 patch('a',p=>{p.tool[1]=level;p.tool[0]=200});
 let s=act('a'),breaks=0,opened=0;
 for(let j=0;j<12;j++){
  const before=s.p.f,n=s.p.hits;
  s=act('a',{k:'auto',f:before},340);
  assert.equal(s.err,'');
  assert.ok(s.p.hits>n);
  if(s.p.f!==before){assert.equal(s.p.f,before+1);opened++}
  breaks+=s.events.filter(e=>e.value).length;
  assert.equal(s.p.craft.rocks,breaks);
  assert.equal(s.p.count,breaks);
  assert.ok(s.p.hits<=breaks)
 }
 const ceiling=Math.floor(4080/Mine.delay(s.p)+1e-7);
 assert.ok(s.p.hits<=ceiling);
 assert.ok(s.p.hits>=ceiling-opened*Math.floor(340/Mine.delay(s.p)));
 console.log('drill',level,'4.08s',s.p.hits,'hits',opened,'floors')
});
test('auto rejects spam, stale floors and false stroke counts. No accumulated strikes while paused',t=>{
 const {patch,act}=setup(t);
 patch('a',p=>{p.tool[1]=500});
 let a={k:'auto',f:0,drillHits:5000,n:500};
 let s=act('a',a,3600000);assert.equal(s.p.hits,8);
 assert.equal(act('a',a,1).p.hits,8);
 assert.equal(act('a',{...a,f:1},350).p.hits,8);
 act('a',{k:'toggle'});
 assert.equal(act('a',a,10000).p.hits,8);
 act('a',{k:'toggle'});
 assert.equal(act('a',a,30000).p.hits,16)
});
test('fast shared mining settles every crossed floor and its chests, including partial last floor',t=>{
 const {act,r,patch}=setup(t);
 patch('a',p=>{p.tool[0]=200;p.tool[1]=500;p.skills.fill(3);p.pets.fill(30);p.bots.fill(30)});
 let s=act('a'),crossed=0,events=0;
 for(let j=0;j<50;j++){
  const f=s.p.f;
  s=act('a',{k:'auto',f},340);
  assert.equal(s.err,'');assert.equal(s.p.f,s.top);
  assert.equal(s.p.hits,Math.floor((j+1)*340/Mine.delay(s.p)+1e-7));
  assert.deepEqual(s.l.hp,r.get('floor:'+s.top)?.hp||Mine.floor(Mine.create(),s.top).hp);
  if(s.top>f+1)crossed++;
  events+=s.events.filter(e=>e.value).length;
 }
 assert.ok(crossed>10);assert.equal(events,s.total);assert.equal(s.p.craft.rocks,s.total);
 const treasure=[];let total=0;
 for(let f=0;f<=s.top;f++){
  const l=r.get('floor:'+f);
  if(f<s.top)assert.ok(l.open);
  total+=l?.cleared||0;if(l?.door)treasure.push(f)
 }
 assert.ok(treasure.length>0);assert.equal(total,s.total);
 assert.deepEqual(s.p.chests,treasure);
 const b=act('b');assert.deepEqual(b.p.chests,treasure);assert.equal(b.p.f,s.top);
 const claim={k:'room',floor:treasure[0],i:0};
 assert.equal(act('b',claim).err,'');assert.ok(act('b',claim).err)
});
test('a private drill waits at the current exit until the travel setting sends a travel action',t=>{
 const {r,patch,act}=setup(t);
 patch('a',p=>{p.tool[0]=200;p.tool[1]=500;p.skills.fill(3);p.pets.fill(30);p.bots.fill(30)});
 const auto={k:'auto',f:0};
 const first=r.mine('a',auto,'private');assert.ok(first.l.open);assert.equal(first.p.f,0);
 act('b',{k:'view'},400);
 const rest=r.mine('a',auto,'private');assert.equal(rest.p.hits,first.p.hits);assert.equal(rest.p.f,0);
 assert.equal(r.mine('a',{k:'travel',i:1},'private').p.f,1)
});
