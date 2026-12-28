import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createTable,view,play,expireTurn,weekly,weekStart} from '../src/duo/matches.js';
import {DuoRoom} from '../src/duo/service.js';
import Oven from '../src/duo/oven.js';
function room(){
 const db=new DatabaseSync(':memory:');
 const sql={exec(q,...args){const rows=db.prepare(q).all(...args);return {toArray(){return rows}}}};
 return new DuoRoom({storage:{sql},getWebSockets(){return []}});
}
const online=new Set(['a','b','c','d']);
function begin(kind='relay'){
 const t=createTable('a',kind,0);
 play(t,'b',{k:'join'},online,0);
 assert.ok(play(t,'b',{k:'start'},online,0));
 play(t,'a',{k:'start'},online,0);
 t.seed=338868;
 return t;
}
function good(t){
 const g=Oven.tower(t.seed,t.seed%8,1.4);
 return g.blocks.find(b=>{const h=Oven.bake(g.spec);return h.replay([b.id])&&!h.lost}).id;
}
test('relay validates turns and replay order, expiry and rematch',()=>{
 const t=begin(),move={k:'take',round:1,step:0,i:good(t),points:888};
 assert.ok(play(t,'a',move,online,1));assert.ok(play(t,'b',move,online,5000));
 assert.ok(!play(t,'a',move,online,6000));
 assert.ok(t.seats[0].points>0&&t.seats[0].points<50);
 assert.ok(play(t,'b',move,online,6200));
 assert.equal(t.moves.length,1);
 assert.equal(t.turn,1);
 assert(!expireTurn(t,25999));assert(expireTurn(t,26000));
 assert.equal(t.seats[1].status,'timeout');
 for(const p of ['a','b'])play(t,p,{k:'again',round:1},online,31000);
 assert.equal(t.turn,1);assert.equal(t.round,2);assert.equal(t.moves.length,0);
 assert.ok(play(t,'b',move,online,40000));
});
test('race keeps separate towers, banks once and auto-banks at deadline',()=>{
 const t=begin('race'),move={k:'take',round:1,step:0,i:good(t)};
 play(t,'a',move,online,5000);
 assert.deepEqual(view(t,'b',online,5000).moves,[]);
 assert(!JSON.stringify(view(t,'a',online,5000)).includes('"id":'));
 play(t,'b',move,online,5200);assert.equal(t.seats[0].points,t.seats[1].points);
 assert.ok(play(t,'a',{k:'bank',step:0,round:1},online,5500));
 assert.ok(!play(t,'a',{k:'bank',step:1,round:1},online,5500));
 assert.ok(play(t,'a',{...move,step:1},online,5600));
 assert.ok(play(t,'b',{...move,step:1},online,t.end));expireTurn(t,t.end);
 assert.equal(t.phase,'end');assert(t.seats.every(x=>x.status==='bank'));
});
test('4 places, no late entry, explicit exit',()=>{
 const t=createTable('a','relay',0);
 for(const id of 'bcd')play(t,id,{k:'join'},online,0);
 assert.ok(play(t,'e',{k:'join'},online,100));
 play(t,'a',{k:'start'},online,200);
 assert.ok(play(t,'e',{k:'join'},online,300));
 play(t,'c',{k:'leave'},online,400);
 assert.equal(t.reason,'left');
});
test('weekly starts Monday JST, excludes owner and repeated plays and deleted works',()=>{
 const now=Date.parse('2026-12-27T15:00:00Z');assert.equal(weekStart(now-1),'2026-12-21');assert.equal(weekStart(now),'2026-12-28');
 const r=room(),row={id:4,owner:'a',votes:['a','b'],code:'0101010.23232..10501..00000...404....000.....p...'},lib={items:[row]};
 const op=(id,k,moves=[0])=>weekly(r,lib,id,{k,id:4,moves},now);
 for(const id of 'abb'){op(id,'vote');op(id,'attempt')}
 op('d','attempt',[50]);op('d','attempt',[0,0]);
 const list=()=>op('a','list').totals;
 assert.equal(list()[0].tries,1);assert.equal(list()[0].fav,1);
 row.votes=[];op('b','vote');assert.equal(list()[0].fav,0);
 assert.equal(weekly(r,lib,'a',{k:'list'},now+7*86400000).totals.length,0);
 op('b','attempt');lib.items=[];op('a','remove');assert.equal(list().length,0);
});
test('final standings do not change on exit and reconnect',()=>{
 const t=begin('race');play(t,'b',{k:'take',round:1,i:good(t),step:0},online,5000);
 expireTurn(t,t.end);
 const board=structuredClone(t.seats);
 play(t,'b',{k:'leave'},online,t.end+1);assert.deepEqual(t.seats,board);
 assert.equal(t.phase,'end');
});
