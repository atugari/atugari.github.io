import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import {database} from './db.mjs';
import {hash} from '../src/http.js';
import {japanDay} from '../src/shared/daily-plan.js';
const DAY=86400000,epoch=Date.parse('2026-12-20T14:59:59Z');
async function setup(t){
 t.mock.timers.enable({apis:['Date'],now:epoch});
 const DB=database(),key='b'.repeat(64),env={DB,OWNER_KEY_HASH:await hash(key)};
 t.after(()=>DB.raw.close());
 async function call(body=null,admin=false,headers={}){
  const r=await worker.fetch(new Request('https://example.org/api/pare/analytics?days=7',{
   method:body?'POST':'GET',headers:{Origin:'https://pareasobi.com',...admin?{authorization:'Bearer '+key}:{},...headers},
   body:body?JSON.stringify(body):undefined}),env);
  return {status:r.status,...await r.json()};
 }
 function data(ch='a',vals={}){
  return {visitor:ch.repeat(64),session:'1'.repeat(64),game:'hanabi-fever',event:'game_start',screen:'play',
   hanabi:{day:japanDay(),age:0,gap:31,prev:0,reb:0,skills:0,reborn:0,ms:0,...vals}}
 }
 const send=async(...args)=>assert.equal((await call(data(...args))).status,200);
 const report=async()=>{let r=await call(null,true);assert.equal(r.status,200);return r};
 return {DB,send,data,call,report,tick:days=>t.mock.timers.tick(days*DAY)};
}
test('Hanabi: idempotent starts, multiple tabs, milestone and time high-water marks',async t=>{
 const {DB,call,data,send,report}=await setup(t);
 assert.equal((await call()).status,403);
 const empty=(await report()).hanabi;
 assert.equal(empty.windows[0].averageSeconds,null);assert.equal(empty.retention.d1.percent,null);
 await send();await send('a',{ms:120000,skills:121,reborn:1});
 await call({...data('a',{ms:110000,skills:60}),session:'3'.repeat(64)});
 await send('a',{ms:120000,skills:121,reborn:1});await send('b',{skills:8,ms:60000});
 let r=await report(),d=r.hanabi.windows[0],g=r.games.find(x=>x.id==='hanabi-fever');
 assert.deepEqual([g.players,g.uniquePlayers,g.sessions,r.totals.uniquePlayers],[2,2,2,2]);
 assert.deepEqual([d.players,d.averageSeconds,d.perActiveDaySeconds,d.reborn,d.complete,d.bySkill[121],d.bySkill[8]],[2,90,90,1,1,1,1]);
 assert.deepEqual(r.hanabi.lifetime,{players:2,reborn:1,complete:1});
 assert(!JSON.stringify(r).includes('a'.repeat(64)));
 assert.equal(DB.raw.prepare('select count(*) n from hanabi_play_day').get().n,2)
});
test('Hanabi: Japan midnight, exact day 1 and day 7 retention with complete denominators, rolling counts',async t=>{
 const {send,report,tick}=await setup(t);
 await send('a',{skills:9,ms:60000});await send('b',{skills:0,ms:60000});
 t.mock.timers.tick(1000); // midnight in Japan
 await send('c',{age:1,gap:1,prev:9,skills:38,reborn:1,ms:120000});
 let h=(await report()).hanabi;
 assert.equal(h.retention.d1.percent,null);
 assert.deepEqual(h.windows.map(w=>w.players),[1,2,2]);
 assert.deepEqual([h.windows[1].bySkill[9],h.windows[1].bySkill[38],h.windows[1].averageSeconds,h.windows[1].perActiveDaySeconds],[0,1,120,80]);
 tick(6);await send('d',{age:7,gap:6,prev:38,reb:1,skills:121,reborn:1,ms:30000});
 h=(await report()).hanabi;
 assert.deepEqual(h.windows.map(w=>w.players),[1,1,2]);assert.equal(h.windows[2].reborn,1);
 assert.deepEqual(h.retention.d1,{eligible:2,returned:1,percent:50});assert.equal(h.retention.d7.percent,null);
 tick(1);h=(await report()).hanabi;assert.deepEqual(h.retention.d7,{eligible:2,returned:1,percent:50});
 tick(22);await send('e',{age:8,gap:23,prev:121,skills:121,reb:1,reborn:1});
 h=(await report()).hanabi;assert.deepEqual(h.windows.map(w=>w.players),[1,1,1]);assert.equal(h.windows[2].complete,1);
 assert.deepEqual(h.lifetime,{players:2,reborn:1,complete:1});
 tick(7);assert.equal((await report()).hanabi.retention.d7.eligible,2);
 tick(1);assert.equal((await report()).hanabi.retention.d7.eligible,0);
});
test('Hanabi: no identifiers or data accepted outside the contract and opt-out honored',async t=>{
 const {data,call,report}=await setup(t);
 for(const h of [{DNT:'1'},{'Sec-GPC':'1'}])assert.equal((await call(data(),false,h)).skipped,true);
 for(const vals of [{skills:122},{skills:-1},{ms:86400001},{ms:1.5},{age:1,gap:31},{gap:0},{day:'2030-01-01'},{gameName:'x'},{reborn:2},{prev:1}]){
  assert.equal((await call(data('a',vals))).status,400)
 }
 for(const bad of [{game:'other'},{event:'page_view'},{hanabi:null},{extra:0},{visitor:'none'}])assert.equal((await call({...data(),...bad})).status,400);
 assert.equal((await report()).hanabi.lifetime.players,0)
});
test('Hanabi: cleanup retains only non-identifying lifetime totals',async t=>{
 const {DB,send,tick,report}=await setup(t);
 await send('a',{skills:121,reborn:1});tick(91);
 await worker.scheduled({}, {DB});
 assert.equal(DB.raw.prepare('SELECT COUNT(*) n FROM hanabi_play_day').get().n,0);
 assert.equal((await report()).hanabi.lifetime.complete,1)
});
test('Hanabi mobile report: public template is empty, data requires the same owner as analytics',async t=>{
 const {DB,send}=await setup(t);await send('a',{skills:121});
 const env={DB,OWNER_KEY_HASH:await hash('b'.repeat(64))};
 const get=async(path,headers={})=>worker.fetch(new Request('https://example.org/api/pare/'+path,{headers}),env);
 const shell=await get('hanabi');
 assert.equal(shell.status,200);assert.match(shell.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);
 assert.equal(shell.headers.get('cache-control'),'no-store');
 assert.doesNotMatch(await shell.text(),/"players":|hf_players|hf_reborn/);
 for(const headers of [{},{Authorization:'Bearer '+'c'.repeat(64)}])assert.equal((await get('analytics?view=hanabi',headers)).status,403);
 const d=await (await get('analytics?view=hanabi',{Authorization:'Bearer '+'b'.repeat(64)})).json();
 assert.deepEqual(Object.keys(d),['ok','hanabi']);assert.equal(d.hanabi.lifetime.complete,1)
});
