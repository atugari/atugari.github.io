import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {DuoRoom,duo} from '../src/duo/service.js';
import Oven from '../src/duo/oven.js';
function room(){
 const db=new DatabaseSync(':memory:');
 const sql={exec(q,...args){const stmt=db.prepare(q);return {rows:stmt.all(...args),toArray(){return this.rows},one(){return this.rows[0]}}}};
 return new DuoRoom({storage:{sql},getWebSockets(){return []}});
}
test('mine restores progress, splits joint rewards, and separates rooms',()=>{
 const a=room(), b=room();
 a.mine('alice',{k:'dig',f:0,i:1});
 const s=a.mine('bob',{k:'dig',f:0,i:1});
 const first=a.mine('alice',{k:'view'});
 assert.equal(first.l.hp[1],0);assert.equal(s.total,1);
 assert.ok(first.p.coins>0&&s.p.coins>0);
 assert.equal(b.mine('alice',{k:'view'}).total,0);
 assert.ok(a.mine('alice',{k:'travel',i:30}).err);
});
test('pudding keeps only server replay scores and distinguishes first and best',async()=>{
 const a=room(), day=new Date(Date.now()+32400000).toISOString().slice(0,10);
 function send(k,moves=[]){return a.tower('alice',{day,k,name:'試遊',moves,score:99})}
 send('begin');send('end');
 const g=Oven.day(+day.replaceAll('-',''));
 const choice=g.blocks.find(b=>{
  if(b.type<0||b.tag==='lock')return false;
  const sample=Oven.bake(g.spec);return sample.replay([b.id])&&!sample.lost;
 });
 assert.ok(choice);send('begin');send('end',[choice.id]);
 const {board}=await send('list').json();
 assert.equal(board[0].first,0);assert.ok(board[0].best>0&&board[0].best<99);
 assert.equal(send('end',[choice.id]).status,400);
});
test('game API accepts only requests from the game site',async()=>{
 const url=new URL('https://example.org/api/duo/plaza');
 assert.equal((await duo(new Request(url,{method:'POST'}),{},url)).status,403);
});
