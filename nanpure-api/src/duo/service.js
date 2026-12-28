import * as Matches from './matches.js';
import {Choices,choiceActions} from './choices.js';
import {Community} from './community.js';
import {input,hash,validKey,siteOrigin,owner} from '../http.js';
import Mine from './world.js';
import Oven from './oven.js';
import Plaza from './plaza.js';

const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':siteOrigin,'Vary':'Origin'}});
const invalid=()=>reply({error:'操作を確認してください。'},400);
const roomKey=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const playerId=async(scope,key)=>(await hash(scope+':'+key)).slice(0,32);
const actions=new Set('view dig blast auto travel build boss vein job room toggle next use name partner snack claim cheer rebirth buy medal pets bots gear base skill chat report ranking rally'.split(' '));

for(const action of [...choiceActions,...Mine.craftActions])actions.add(action);

// Separate SQLite objects for the daily scores, tower gallery and each mine.
export async function duo(request,env,url){
 const type=url.pathname.slice('/api/duo/'.length);
 const get=name=>env.DUO.get(env.DUO.idFromName(name));
 if(type==='mine-ideas'&&request.method==='POST'){
  if(!await owner(request,env))return reply({error:'権限がありません。'},403);
  const {adopt,offset}=await input(request,500);
  return get('mine:open').fetch('https://game/review-idea',{method:'POST',body:JSON.stringify({adopt,offset})});
 }
 if(type==='mine-reports'&&request.method==='POST'){
  if(!await owner(request,env))return reply({error:'権限がありません。'},403);
  const {room='open',remove}=await input(request,500);
  if(room!=='open'&&!roomKey.test(room))return invalid();
  return get('mine:'+room).fetch('https://game/reports',{method:'POST',body:JSON.stringify({remove})});
 }
 if(type==='status'&&request.method==='GET')return get('gallery').fetch('https://game/status');
 if(request.headers.get('origin')!==siteOrigin)return reply({error:'このサイトからは利用できません。'},403);
 if(type==='match'&&request.method==='GET'&&request.headers.get('Upgrade')?.toLowerCase()==='websocket'){
  const room=url.searchParams.get('room');
  if(!roomKey.test(room))return invalid();
  return get('match:'+room).fetch('https://game/pudding',{headers:{Upgrade:'websocket'}});
 }
 if(type==='mine'&&request.method==='GET'&&request.headers.get('Upgrade')?.toLowerCase()==='websocket'){
  const room=url.searchParams.get('room')||'open';
  if(room!=='open'&&!roomKey.test(room))return invalid();
  return get('mine:'+room).fetch('https://game/'+room,{headers:{Upgrade:'websocket'}});
 }
 if(request.method!=='POST'||!['rooms','tower','plaza','match'].includes(type)||!request.headers.get('content-type')?.startsWith('application/json'))return invalid();
 const a=await input(request,1600);
 if(!validKey(a.key))return invalid();
 const scope=type==='tower'?'score':type==='plaza'?'gallery':'rooms';
 const id=await playerId(scope,a.key);
 delete a.key;
 if(type==='match'){
  if(!['relay','race'].includes(a.kind))return invalid();
  const permit=await get('rooms').fetch('https://game/allow',{method:'POST',body:JSON.stringify({id:'match:'+id})});
  if(!permit.ok)return reply({error:'3秒待ってから作成してください。'});
  const room=crypto.randomUUID();
  return get('match:'+room).fetch('https://game/new-match',{method:'POST',body:JSON.stringify({a,room,id:await playerId('pudding',id)})});
 }
 if(type==='rooms'){
  const permit=await get('rooms').fetch('https://game/allow',{method:'POST',body:JSON.stringify({id})});
  if(!permit.ok)return permit;
  const room=crypto.randomUUID();
  return get('mine:'+room).fetch('https://game/create',{method:'POST',body:JSON.stringify({room})});
 }
 return get(scope).fetch('https://game/'+type,{method:'POST',body:JSON.stringify({a,id})});
}

export class DuoRoom {
 constructor(ctx){
  this.ctx=ctx;
  this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS item (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  this.cool=new Map();
 }
 get(k){const row=this.sql.exec('SELECT v FROM item WHERE k=?',k).toArray()[0];return row?JSON.parse(row.v):null}
 put(k,obj){this.sql.exec('INSERT INTO item VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,JSON.stringify(obj))}
 slow(key,ms){
  const now=Date.now();
  if(this.cool.get(key)>now)return true;
  if(this.cool.size>4096)this.cool.clear();
  this.cool.set(key,now+ms);return false;
 }
 get choices(){return this.market??=new Choices(this)}
 get community(){return this.social??=new Community(this)}
 async fetch(request){
  const route=new URL(request.url).pathname.slice(1);
  if(route==='status')return reply({ok:this.sql.exec('SELECT 1 AS n').one().n===1,version:1,pudding:1,day:day()});
  if(request.headers.get('Upgrade')==='websocket'){
   if(route==='pudding'?!(this.get('match')?.expires>Date.now()):route!=='open'&&!this.get('exists'))return reply({missing:true},404);
   if(this.ctx.getWebSockets().length>=96)return reply({full:true},503);
   const [client,ws]=Object.values(new WebSocketPair());
   this.ctx.acceptWebSocket(ws);ws.serializeAttachment({scope:route});
   return new Response(null,{status:101,webSocket:client});
  }
  if(route==='review-idea'&&request.method==='POST'){
   const {adopt,offset}=await request.json();
   const out=this.ctx.storage.transactionSync(()=>this.choices.review(adopt,offset));
   if(out.accepted)this.notify(null);
   return reply(out,out.err?400:200);
  }
  if(route==='reports'){
   const {remove}=await request.json();
   const community=this.community;
   if(Number.isSafeInteger(remove)&&remove!==0){if(remove<0)void this.choices;community.remove(remove);this.notify(null)}
   return reply({reports:this.sql.exec('SELECT post,at,nick,body,reason FROM flags WHERE at>=? ORDER BY at DESC LIMIT 200',Date.now()-30*86400000).toArray()});
  }
  const {a,id,room}=await request.json();
  if(route==='new-match'){
   const table=Matches.createTable(id,a.kind,Date.now());
   this.put('match',table);await this.ctx.storage.setAlarm(table.expires);
   return reply({room});
  }
  if(route==='allow')return this.slow(id,3000)?reply({error:'少し待ってから作成してください。'},429):reply({ok:true});
  if(route==='create'){this.put('exists',true);return reply({room})}
  if(route==='tower')return this.tower(id,a);
  if(route==='plaza'){
   if(!['list','vote','remove','post','attempt'].includes(a.k))return invalid();
   if(a.k!=='list'&&this.slow(id+a.k,a.k==='post'?3000:250))return reply({error:'少し待ってからお試しください。'});
   const lib=this.get('gallery')||{seq:0,items:[]};
   if(a.k==='attempt'){
    Matches.weekly(this,lib,id,a);
    return reply({ok:true});
   }
   if(a.k==='post'&&lib.items.length>=300)return reply({error:'広場が満員です。自分の古い作品を整理してください。'});
   if(a.k==='vote'&&lib.items.some(v=>v.id===a.id&&v.votes.length>=120&&!v.votes.includes(id)))return reply({error:'この塔の投票は終了しました。'});
   const result=Plaza.action(Oven,lib,id,a);
   if(result.modified)this.put('gallery',lib);
   if(!result.error)Object.assign(result,Matches.weekly(this,lib,id,a));
   return reply(result);
  }
  return invalid();
 }
 tower(id,a){
  const d=day();
  if(a.day!==d)return reply({day:d});
  this.sql.exec('CREATE TABLE IF NOT EXISTS scores (player TEXT PRIMARY KEY, name TEXT, first INTEGER, best INTEGER, pending INTEGER, initial INTEGER)');
  if(this.get('date')!==d){this.sql.exec('DELETE FROM scores');this.put('date',d)}
  if(a.k==='list'){
   const top=field=>this.sql.exec('SELECT rowid, name, first, best FROM scores ORDER BY '+field+' DESC, rowid LIMIT 30').toArray();
   const best=new Map([...top('first'),...top('best')].map(({rowid,...v})=>[rowid,v]));
   return reply({board:[...best.values()]});
  }
  const nick=Plaza.clean(a.name,10)||'プリン職人';
  if(a.k==='begin'){
   this.sql.exec('INSERT INTO scores VALUES (?,?,0,0,1,1) ON CONFLICT(player) DO UPDATE SET pending=1,initial=0,name=excluded.name',id,nick);
  }else if(a.k==='name'){
   this.sql.exec('UPDATE scores SET name=? WHERE player=?',nick,id);
  }else if(a.k==='end'){
   const row=this.sql.exec('SELECT pending,initial FROM scores WHERE player=?',id).toArray()[0];
   if(!row?.pending||!Array.isArray(a.moves)||a.moves.length>42||!a.moves.every(i=>Number.isInteger(i)&&i>=0&&i<49))return invalid();
   let score=0;
   if(a.moves.length){
    const g=Oven.day(+d.replaceAll('-',''));
    if(g.replay(a.moves)&&!g.lost)score=g.eat.length;
   }
   this.sql.exec('UPDATE scores SET first=CASE WHEN initial=1 THEN ? ELSE first END,best=max(best,?),pending=0,initial=0 WHERE player=?',score,score,id);
  }else return invalid();
  return reply({ok:true});
 }
 async webSocketMessage(ws,data){
  try{
   if(typeof data!=='string'||data.length>1200)return ws.close(1008,'invalid');
   const seat=ws.deserializeAttachment();
   if(seat?.scope==='pudding'){
    const {key,a}=JSON.parse(data);
    if(!a||!['join','sync','start','bank','take','leave','again','cancel','stamp'].includes(a.k))return ws.close(1008,'invalid');
    let uid=seat.id;
    if(!uid){
     if(a.k!=='join'||!validKey(key))return ws.close(1008,'session');
     uid=await playerId('pudding',await playerId('rooms',key));
     if(ws.readyState!==1)return;
    }
    if(!['leave','join'].includes(a.k)&&this.slow(uid+':'+a.k,a.k==='sync'?150:65)){
     ws.send(JSON.stringify({retry:true}));return;
    }
    return Matches.handle(this,ws,uid,a);
   }
   const {key,n,a}=JSON.parse(data);
   if(!Number.isSafeInteger(n)||!actions.has(a?.k))return ws.close(1008,'invalid');
   let {id,scope}=ws.deserializeAttachment();
   const joined=!id;
   if(joined){
    if(!validKey(key)||a.k!=='view')return ws.close(1008,'session');
    id=await playerId(scope,key);
    if(ws.readyState!==1)return;
    ws.serializeAttachment({id,scope});
   }
   const strike=['dig','blast','boss','vein'].includes(a.k);
   if(a.k!=='view'&&this.slow('message:'+id+':'+(strike?'strike':a.k),strike?80:35)){
    ws.send(JSON.stringify({n,retry:true}));return;
   }
   const first=joined&&!this.ctx.getWebSockets().some(other=>other!==ws&&other.readyState===1&&other.deserializeAttachment()?.id===id);
   const result=this.ctx.storage.transactionSync(()=>this.mine(id,a,scope,first));
   ws.send(JSON.stringify({n,result}));
   if(first||result.fresh||result.clearedBoss||result.notice||result.events.some(e=>e.value)||(!['view','ranking','rally','ideas'].includes(a.k)&&!result.err&&!this.slow('sync',100)))this.notify(ws);
  }catch{ws.close(1011,'retry')}
 }
 notify(sender){
  for(const peer of this.ctx.getWebSockets())if(peer!==sender&&peer.readyState===1){
   try{peer.send('sync')}catch{}
  }
 }
 leave(ws,code){
  if(ws.deserializeAttachment()?.scope==='pudding')return Matches.disconnected(this,ws);
  const session=ws.deserializeAttachment(),id=session?.id;
  try{ws.serializeAttachment({scope:session?.scope});ws.close(code)}catch{}
  if(!id||this.ctx.getWebSockets().some(other=>other!==ws&&other.readyState===1&&other.deserializeAttachment()?.id===id))return;
  const p=this.get('player:'+id);
  if(p)this.community.post(p,'leave','退出しました');
  this.notify(ws);
 }
 alarm(){return Matches.alarm(this)}
 webSocketClose(ws){this.leave(ws,1000)}
 webSocketError(ws){this.leave(ws,1011)}
 mine(id,a,scope='open',joined=false){
  const now=Date.now(),w=this.get('world')||Mine.create();
  const before=new Map();
  function key(uid){return 'player:'+uid}
  const load=uid=>{
   if(!uid||w.members[uid])return;
   const saved=this.get(key(uid));
   if(saved){w.members[uid]=saved;before.set(uid,JSON.stringify(saved))}
  };
  load(id);
  const p=w.members[id]??=Mine.player(now,id);
  const {cal,changed,gifts}=this.choices.start(w,p,!before.has(id),now);
  const shared=scope==='open',community=this.community;
  const active=new Set(this.ctx.getWebSockets().filter(peer=>peer.readyState===1).map(peer=>peer.deserializeAttachment()?.id).filter(Boolean));
  if(joined)community.post(p,'join','参加しました',now);
  const meet=member=>{
   if(!shared)return;
   if(member.f!==w.top){member.f=w.top;member.hit=-1;member.last=0}
   member.peak=Math.max(member.peak,w.top);
  };
  meet(p);
  active.forEach(load);
  const loadFloor=f=>{const l=this.get('floor:'+f);if(l)w.levels[f]=l};
  loadFloor(p.f);
  let cmd=a,err='',msg='',focus=null;
  if(shared&&['travel','next'].includes(a.k)){
   err='共同鉱山は全員で同じ階を進みます。';cmd={k:'view'};
  }else if(a.k==='rally'){
   const other=active.has(a.id)&&a.id!==id?w.members[a.id]:null;
   if(!other||now-other.t>=20000)err='仲間が移動したか退出しました。';
   else{
    meet(other);
    focus={name:other.name,f:other.f,i:other.hit??-1};
    if(!shared&&p.f!==other.f)cmd={k:'travel',i:other.f};
   }
  }
  if(cmd.k==='travel'&&Number.isInteger(cmd.i)&&cmd.i>=0&&cmd.i<=w.top&&cmd.i!==p.f)loadFloor(cmd.i);
  if(!shared&&a.k==='rebirth'&&p.f!==0)loadFloor(0);
  let drillHits=1;
  if(['dig','blast','boss','vein','auto'].includes(a.k)){
   if(p.aid>now)load(p.guide);
   const auto=a.k==='auto',k=auto?'lastAuto':'lastDig';
   const gap=now-(p[k]||0);
   if(!auto){
    if(gap<75)cmd={k:'view'};else p[k]=now;
   }else if(gap<Mine.interval(p)-45)cmd={k:'view'};
   else if(p.auto&&p.tool[1]&&a.f===p.f&&!w.levels[p.f]?.open){
    // The server grants work from elapsed time, never from client hit counts.
    // Keep fractional progress, discard time spent away from the board.
    const step=Mine.delay(p),period=Mine.interval(p);
    const elapsed=gap>period+600?period:gap;
    const carry=gap<=period+600&&shared&&p.drillFloor===p.f?Math.min(12,p.drillCarry||0):0;
    const budget=elapsed+Math.min(step,p.drillRemainder||0)+carry*step;
    if(budget<step-45)cmd={k:'view'};
    else{
     drillHits=Math.min(16,Math.max(1,Math.floor((budget+1e-7)/step)));
     p.drillRemainder=Math.min(step,budget-step*drillHits);
     p.lastAuto=now;
    }
   }
   // A miner may have disconnected before another player breaks the rock.
   const shares=a.k==='boss'?[w.boss.shares]:a.k==='vein'?[w.seam?.shares||{}]:Object.values(w.levels[p.f]?.shares||{});
   for(const ledger of shares)Object.keys(ledger).forEach(load);
  }
  // Short peer refreshes must not rewrite a save for every spectator.
  const unclaimed=q=>!q.rooms[p.f]&&!q.chests?.includes(p.f);
  const pendingChest=w.levels[p.f]?.door&&unclaimed(p);
  const readOnly=!!p.archive&&!!p.craft&& !pendingChest&&!changed&&a.k==='view'&&before.has(id)&&now-p.t<12000&&!joined;
  const original=p.f,projects=w.works[0]+w.works[1],awards=new Map(),discoveries=[];
  if(choiceActions.has(cmd.k)||['chat','report','ranking','rally'].includes(cmd.k))cmd={k:'view'};
  const hitsBefore=p.hits;
  const award=(split,ore,star)=>{
   for(const [uid,n] of Object.entries(split))awards.set(uid,(awards.get(uid)||0)+n);
   if(star>=2)discoveries.push(Mine.ores[ore]);
  };
  let result,fxFloor=original,fxEvents;
  // For a shared drill the time budget may exceed one entire floor.
  // Settle each floor in order, in the same transaction as the first stroke.
  for(let pass=0;pass<4;pass++){
   const f=p.f,remaining=drillHits-(p.hits-hitsBefore);
   const step=Mine.act(w,p,pass?{k:'auto',f}:cmd,now,award,remaining);
   fxFloor=f;fxEvents=step.events;
   if(pass===0)result=step;
   else{
    result.events.push(...step.events);
    result.linked+=step.linked;result.help+=step.help;
    if(step.msg)result.msg=step.msg;
   }
   const floor=w.levels[f];
   if(floor?.door&&((!pass&&pendingChest)||step.events.length)){
    for(const q of Object.values(w.members)){
     if(q!==p&&(!active.has(q.id)||(!shared&&q.f!==f)))continue;
     if(!q.rooms[f]&&!q.chests?.includes(f))(q.chests??=[]).push(f);
    }
   }
   if(step.events.length)this.put('floor:'+f,floor);
   if(discoveries.length){
    community.post(p,'rare','地下'+f*10+'mで'+[...new Set(discoveries)].join('・')+'を発見！',now);
    discoveries.length=0;
   }
   if(!shared||cmd.k!=='auto'||!step.fresh||step.err||pass===3||p.hits-hitsBefore>=drillHits)break;
   meet(p);loadFloor(p.f);
  }
  if(cmd.k==='auto'&&!result.err&&p.hits>hitsBefore){
   p.drillFloor=w.top;
   p.drillCarry=shared&&result.fresh?Math.max(0,drillHits-(p.hits-hitsBefore)):0;
  }else if(['toggle','rebirth'].includes(a.k)&&!result.err){p.drillRemainder=0;p.drillCarry=0}
  if(result.damage)community.actionScore(p,result.damage,0,now);
  if(result.clearedBoss)community.post(p,'giant',result.clearedBoss+'を突破しました',now);
  const helper=w.members[p.guide];
  if(helper&&helper!==p&&p.aid>now&&result.help>0){
   const tip=Math.min(5,result.help);
   helper.coins+=tip;helper.credit+=tip;helper.helpG=(helper.helpG||0)+tip;
   Mine.train(helper,2);community.actionScore(helper,0,result.help,now);
   this.choices.mail(helper,'応援で ＋'+tip+' G（'+p.name+'さん）');
  }
  if(result.events.length||result.damage){
   const recent=(w.fx||[]).filter(x=>now-x.t<1800);
   const hit={seq:w.fxSeq=(w.fxSeq||0)+1,t:now,id,f:fxFloor,kind:cmd.k,
    damage:result.damage,hits:fxEvents.slice(0,10).map(e=>[e.i,e.o,Number(w.levels[fxFloor].hp[e.i]===0),!!e.team])};
   w.fx=recent.concat(hit).slice(-12);
  }
  for(const [uid,n] of awards)community.record(uid,w.members[uid].name,n,0,now);
  if(choiceActions.has(a.k))Object.assign(result,this.choices.act(w,p,a,now,cal));
  if(gifts.length)result.gifts=gifts;
  const funds=(w.works[0]+w.works[1]-projects)*25+(result.researchG||0)+(result.districtG||0);
  if(a.k==='build'&&funds>0)p.donated=(p.donated||0)+funds;
  if(funds&&p.job===3){
   const rebate=funds/25*Mine.level(p);
   p.coins+=rebate;p.refund=(p.refund||0)+rebate;Mine.train(p,3,funds/25*4);
   result.msg+=' 建築士に ＋'+rebate+' G';
  }
  if(funds){
   community.record(id,p.name,0,funds,now);
   p.seen.works=w.works.slice();p.seen.research=Math.floor((w.units||0)/4);
  }
  if(a.k==='name'&&!result.err)this.sql.exec('UPDATE effort SET nick=? WHERE uid=?',p.name,id);
  if(a.k==='name'&&!result.err)this.sql.exec('UPDATE crew_scores SET nick=? WHERE uid=?',p.name,id);
  if(a.k==='chat'){
   let pin;
   if(a.type==='phrase'&&a.i===1){
    const floor=Mine.floor(w,p.f);
    if(a.cell!=null&&(a.f!==p.f||!Mine.ok(floor,a.cell)))err='掘れる岩をもう一度選んでください。';
    else pin={f:p.f,i:a.cell??(Mine.ok(floor,p.hit)?p.hit:Mine.target(floor,p.f))};
   }
   if(!err)err=community.send(p,a,now,pin);
  }
  if(a.k==='report'){
   err=community.report(p,a,now);
   if(!err)msg='通報を受け付けました。';
  }
  if(err)result.err=err;
  if(msg)result.msg=msg;
  if(shared&&result.fresh){
   community.post(p,'depth','みんなで地下'+w.top*10+'mに到達！',now);
   if(!w.levels[w.top])loadFloor(w.top);
  }
  meet(p);
  if(shared&&original!==p.f)Mine.floor(w,p.f);
  if(focus){
   const floor=Mine.floor(w,p.f);
   if(!Mine.ok(floor,focus.i)){
    const adjacent=Number.isInteger(focus.i)&&focus.i>=0?Mine.adj(focus.i).find(i=>Mine.ok(floor,i)):undefined;
    focus.i=adjacent??Mine.target(floor,p.f);
   }
   result.focus=focus;
  }
  for(const [uid,player] of Object.entries(w.members)){
   if(!readOnly&&JSON.stringify(player)!==before.get(uid))this.put(key(uid),player);
   if(uid!==id&&!active.has(uid))delete w.members[uid];
  }
  const state=Mine.pack(w,p,now);
  for(const peer of state.others){
   peer.job=w.members[peer.id].job||0;peer.inventor=!!w.members[peer.id].inventor;
   const q=w.members[peer.id];
   peer.look=q.craft?.look||[0,0];peer.shine=q.craft?.grade?.[q.use]||0;
   peer.position=q.hit??-1;
   if(shared&&peer.f!==w.top){peer.f=w.top;peer.position=peer.hit=-1}
  }
  if(cmd.k!=='view'||result.roll||result.donation)this.put('world',{...w,levels:{},members:{}});
  const feed=community.feed(now);
  if(a.since!==feed.rev)result.feed=feed;
  result.crew={now,seam:Mine.seam(w,now),effects:(w.fx||[]).filter(e=>now-e.t<1800),veins:w.veins||0};
  if((a.k==='ranking'||a.k==='view'&&a.watchRanks===true)&&[0,1,2].includes(a.period))result.ranks=community.ranking(id,a.period,a.sort,now);
  if(['ideas','suggest','vote','flagIdea'].includes(a.k)||a.k==='view'&&Number.isSafeInteger(a.page)){
   result.board=this.choices.board(p,cal,a.page);
  }
  result.choices={...cal,pot:(w.units||0)%4,rounds:Math.floor((w.units||0)/4),rolls:(w.rolls||[]).filter(v=>now-v.at<86400000)};
  const notice=!!(discoveries.length||(['chat','report','suggest','vote','flagIdea','donate','dice'].includes(a.k)&&!result.err));
  return {...state,...result,shared:true,unified:shared,community:1,notice};
 }
}
