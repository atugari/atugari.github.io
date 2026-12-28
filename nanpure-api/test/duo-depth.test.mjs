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

function stage(t){
 const s=setup(t);
 s.patch('a',p=>{p.sp=5500;p.coins=30000000});
 const issue=(k,i=0)=>s.act('a',{k,i,seq:s.r.get('player:a').archive.seq});
 return {...s,issue}
}
test('old 12-pet save gains earned pets, keeps clothing, medals, progress and bond',t=>{
 const {act,patch,r}=setup(t);
 patch('a',p=>{delete p.archive;p.pets=p.pets.slice(0,12);p.bond=p.bond.slice(0,12);p.pets[11]=3;p.bond[11]=4;p.craft.rocks=200;p.craft.deep.fill(4);p.medals=2;p.craft.look=[1,2];p.craft.orders=6});
 const p=act('a').p;
 assert.equal(p.pets.length,20);assert.equal(p.bond[11],4);
 assert.deepEqual(p.pets.slice(11),[3,1,1,1,0,0,1,0,0]);
 assert.deepEqual(p.craft.look,[1,2]);assert.equal(p.medals,2);assert.deepEqual(p.archive,r.get('player:a').archive);
 assert.equal(act('a',{k:'partner',i:17}).p.companion,17);
 assert.ok(act('a',{k:'partner',i:19}).err)
});
test('160 studies respect prerequisites, caps, G and pt balances',t=>{
 const {act,issue}=stage(t);let p=act('a').p;
 assert.ok(issue('fieldStudy',1).err);
 for(let i=0;i<16;i++){
  for(let n=0;n<10;n++){
   const {g,pt}=Mine.nextStudy(p,i),s=issue('fieldStudy',i);
   assert.equal(s.err,'');assert.equal(s.p.archive.lab[i],n+1);
   assert.equal(s.p.coins,p.coins-g);assert.equal(s.p.sp,p.sp-pt);p=s.p
  }
  assert.ok(issue('fieldStudy',i).err)
 }
 assert.equal(p.archive.seq,160);assert.equal(p.sp,1100);assert.equal(Mine.sale(p,0),840);
 assert.equal(Mine.budget(p,0),1500);assert.equal(Mine.order(p).sand,48)
});
test('purchase is separate from use and cannot be replayed; no debit for insufficient funds',t=>{
 const {act,patch,issue}=stage(t);
 patch('a',p=>{p.coins=100;p.sp=100});
 assert.ok(issue('fieldStudy',0).err);assert.ok(issue('counterSale',0).err);
 assert.ok(issue('counterSale',-1).err);assert.equal(act('a').p.sp,100);
 patch('a',p=>{p.coins=20000});
 let p=act('a').p;
 for(let i=0;i<6;i++){
  const s=issue('counterSale',i);
  assert.equal(s.p.coins,p.coins-Mine.sale(p,i));assert.equal(s.p.craft.items[i],1);assert.equal(s.p.craft.used[i],0);
  const stale=act('a',{k:'counterSale',i,seq:p.archive.seq});assert.ok(stale.err);assert.equal(stale.p.coins,s.p.coins);p=s.p
 }
 assert.equal(act('b').p.craft.items.reduce((a,b)=>a+b),0)
});
test('32 appraisals, 8 one-time awards, 80 upgrades and permanent retention',t=>{
 const {act,issue,patch}=stage(t);
 assert.ok(issue('displayCase').err);assert.ok(issue('collectSet').err);
 let p=act('a').p;
 for(let i=0;i<8;i++){
  for(let m=0;m<4;m++){
   const s=issue('identify',i);
   assert.equal(s.p.coins,p.coins-Mine.budget(p,i));assert.equal(s.p.archive.samples[i*4+m],1);p=s.p
  }
  assert.ok(issue('identify',i).err);const award=issue('collectSet',i);
  assert.equal(award.p.sp,p.sp+25);assert.equal(award.p.craft.sand,p.craft.sand+150);
  assert.ok(issue('collectSet',i).err);p=award.p;
  for(let n=1;n<=10;n++){
   const s=issue('displayCase',i);assert.equal(s.p.coins,p.coins-Mine.casePrice(p,i));assert.equal(s.p.archive.cases[i],n);p=s.p
  }
  assert.ok(issue('displayCase',i).err)
 }
 assert.equal(Mine.exhibit(p),80);assert.equal(p.pets[19],1);assert.equal(p.pets[18],1);assert.equal(p.archive.finds,32);
 patch('a',v=>{v.peak=200;v.count=50});
 const after=act('a',{k:'rebirth'}).p;
 assert.equal(after.stars,1);assert.deepEqual(after.archive,p.archive);assert.equal(after.pets[19],1);
 assert.ok(act('a',{k:'rebirth'}).err);patch('a',v=>v.count=54);
 assert.ok(act('a',{k:'rebirth'}).err);patch('a',v=>v.count=55);
 assert.equal(act('a',{k:'rebirth'}).p.stars,2)
});
test('independent 60-rock guarantees and companion rewards go to both participants',t=>{
 const {act,patch}=setup(t);
 for(let id of ['a','b'])patch(id,p=>{p.archive.missing=[59,59];p.pets[0]=0;p.pets[12]=1;p.companion=12;p.archive.assist=29});
 const partial=act('a',{k:'dig',i:1,f:0});assert.equal(partial.p.archive.finds,0);
 act('b',{k:'dig',i:1,f:0});
 for(let id of ['a','b']){
  const p=act(id).p;assert.equal(p.archive.finds,2);assert.deepEqual(p.archive.missing,[0,0]);
  assert.equal(p.archive.samples.slice(0,16).filter(Boolean).length,1);assert.equal(p.archive.samples.slice(16).filter(Boolean).length,1);
  assert.equal(p.archive.helps,1);assert.equal(p.archive.assist,0);assert.ok(p.sp>=1&&p.craft.sand>=4)
 }
 assert.equal(act('c').p.archive.finds,0)
});
test('meals and den improve the helper and stop charging at caps',t=>{
 const {act,patch,issue}=stage(t);
 assert.ok(issue('petMeal',12).err);patch('a',p=>{p.craft.rocks=20;p.companion=12});
 let p=act('a').p;
 assert.equal(Mine.petSpeed(p),30);
 for(let i=0;i<10;i++){let s=issue('petDen');assert.equal(s.p.coins,p.coins-Mine.denPrice(p));p=s.p}
 assert.ok(issue('petDen').err);
 for(let i=1;i<30;i++){let s=issue('petMeal',12);assert.equal(s.p.coins,p.coins-Mine.meal(p,12));p=s.p}
 assert.ok(issue('petMeal',12).err);assert.equal(p.pets[12],30);assert.equal(Mine.petSpeed(p),14);assert.equal(Mine.findRate(p,0),4.4)
});
test('12 wearable bonuses stack by piece and are amplified by expert research',t=>{
 const {patch,make,act}=stage(t);
 patch('a',p=>{p.tool[1]=10;p.craft.grade.fill(5);p.craft.deep.fill(10);p.craft.rocks=5000;p.craft.found=20;p.donated=3500;p.craft.orders=12});
 for(let i=0;i<12;i++){
  let s=make('dress',0,{look:[i,i]});assert.equal(s.err,'');
  assert.equal(Mine.worn(s.p,i),2*Mine.worn(s.p,i,[i]));assert.ok(Mine.worn(s.p,i)>0);
  assert.equal(Mine.worn(s.p,(i+1)%12),0)
 }
 let p=make('dress',0,{look:[1,11]}).p;
 assert.equal(Mine.findRate(p,0),3.08);assert.equal(Mine.findRate(p,1),3.58);
 patch('a',p=>p.archive.lab[15]=10);p=act('a').p;
 assert.equal(Mine.worn(p,1),2);assert.equal(Mine.worn(p,11),3);
 const rate=Mine.rate(p),order=Mine.order(p).sand;
 p=make('dress',0,{look:[6,8]}).p;assert.ok(Mine.rate(p)>rate);assert.ok(Mine.order(p).sand>order)
});
test('deep seams scale with tools, studies counter them, and resistance caps after 10 rebirths',()=>{
 const f=400,i=[0,1,2,3,4,5,6].find(j=>Mine.hardRock(f,j));
 assert.ok(i>=0);assert.ok(!Mine.hardRock(39,i));
 function play(level,learn=0,stars=0){
  const w=Mine.create(),p=Mine.player();w.top=p.f=f;
  Mine.act(w,p,{k:'view'});p.tool[0]=level;p.archive.lab[0]=learn;p.stars=stars;
  const max=Mine.maxhp(f,i);let count=0;
  while(w.levels[f].hp[i]&&count++<13)Mine.act(w,p,{k:'dig',f,i});
  return {p,count,max}
 }
 const easy=play(1),deep=play(500),trained=play(500,10),again=play(1,0,20);
 assert.ok(Mine.resistance(deep.p)>Mine.resistance(easy.p));
 assert.ok(deep.count>1);assert.ok(trained.count<deep.count);
 assert.ok(again.count>easy.count&&again.count<=11);assert.equal(Mine.extraLoad(again.p),30);assert.equal(Mine.rebirthGoal(again.p),100)
});

test('a stronger pickaxe increases the next giant only, without changing a fight already in progress',t=>{
 const {act,patch}=setup(t);
 patch('a',p=>p.tool[0]=200);
 const old=act('a');assert.equal(old.boss.max,120);
 const hit=act('a',{k:'boss',n:1});
 assert.equal(hit.boss.n,2);assert.ok(hit.boss.max>240);
 const next=act('b');assert.equal(next.boss.max,hit.boss.max);assert.equal(next.boss.hp,hit.boss.max)
});
