import Oven from './oven.js';

const TTL=30*60*1000;
const newPlayer=id=>({id,moves:[],points:0,status:'',ready:false});
export function createTable(id,kind,now){
 return {kind,phase:'lobby',seats:[newPlayer(id)],round:0,rev:0,expires:now+TTL,turn:0,moves:[],start:0,end:0,reason:''};
}
function begin(t,now){
 t.seats=t.seats.map(p=>newPlayer(p.id));
 t.turn=t.round%t.seats.length;
 t.round++;t.phase='run';t.moves=[];t.reason='';
 t.seed=crypto.getRandomValues(new Uint32Array(1))[0];
 t.start=now+3500;t.end=t.start+(t.kind==='relay'?20000:30000);
}
function finish(t,reason){
 t.phase='end';t.reason=reason;
}
function settle(t){
 if(t.seats.every(p=>p.status))finish(t,'scores');
}
export function expireTurn(t,now){
 if(t.phase!=='run'||now<t.end)return false;
 if(t.kind==='relay'){
  t.seats[t.turn].status='timeout';finish(t,'timeout');
 }else{
  for(const p of t.seats)if(!p.status)p.status='bank';
  settle(t);
 }
 t.rev++;
 return true;
}
export function play(t,id,a,active,now){
 const relay=t.kind==='relay';
 const seat=t.seats.findIndex(p=>p.id===id),p=t.seats[seat];
 if(a.k==='join'){
  if(p)return;
  if(t.phase!=='lobby')return 'この対戦はすでに始まっています。';
  if(t.seats.length>=4)return 'この部屋は満員です。';
  t.seats.push(newPlayer(id));return;
 }
 if(!p)return '部屋に入り直してください。';
 if(a.k==='leave'){
  if(t.phase==='run'){
   if(relay){p.status='left';finish(t,'left')}
   else if(!p.status){p.points=0;p.status='left';settle(t)}
  }else if(t.phase==='lobby'){
   t.seats.splice(seat,1);
  }else{
   // Keep the final scores when a winner exits before the other players.
   p.ready=false;
   const left=t.seats.filter(x=>x.id!==id&&active.has(x.id));
   if(left.length>=2&&left.every(x=>x.ready)){t.seats=left;begin(t,now)}
  }
  return;
 }
 if(a.k==='start'&&t.phase==='lobby'){
  if(seat!==0&&active.has(t.seats[0].id))return '作った人がスタートします。';
  t.seats=t.seats.filter(x=>active.has(x.id));
  if(t.seats.length<2)return '参加者が来るまでお待ちください。';
  begin(t,now);return;
 }
 if(a.round!==t.round)return '新しい対戦になりました。';
 if(t.phase==='end'&&a.k==='again'){
  p.ready=true;
  const present=t.seats.filter(x=>active.has(x.id));
  if(present.length>=2&&present.every(x=>x.ready)){t.seats=present;begin(t,now)}
  return;
 }
 if(t.phase!=='run'||now<t.start||now>=t.end||p.status)return '今は操作できません。';
 if(relay&&t.turn!==seat)return '次の番を待ってね。';
 const moves=relay?t.moves:p.moves;
 if(a.step!==moves.length)return '塔を更新しました。';
 if(!relay&&a.k==='bank'){
  p.status='bank';settle(t);return;
 }
 if(a.k!=='take'||!Number.isInteger(a.i)||a.i<0||a.i>=64)return 'おやつを選んでね。';
 // Replay the accepted moves, never accept a score or tower from a client.
 const g=Oven.tower(t.seed,t.seed%8,1.4);
 if(!g.replay(moves)||g.lost)throw Error('stored tower');
 const old=g.eat.length;
 if(!g.replay([a.i]))return 'そのおやつは抜けません。';
 moves.push(a.i);
 const clear=!g.blocks.some(b=>!b.dead&&b.type>=0&&b.tag!=='lock');
 if(relay){
  if(g.lost){p.status='fell';finish(t,'fell');return}
  p.points+=g.eat.length-old;
  if(clear){finish(t,'clear');return}
  t.turn=(seat+1)%t.seats.length;t.end=now+20000;
 }else{
  p.points=g.lost?0:g.eat.length;
  if(g.lost||clear)p.status=g.lost?'fell':'bank';
  settle(t);
 }
}
export function view(t,id,online,now){
 const me=t.seats.findIndex(p=>p.id===id);
 return {kind:t.kind,phase:t.phase,rev:t.rev,round:t.round,seed:t.seed,turn:t.turn,
  now,start:t.start,end:t.end,me,reason:t.reason,
  moves:t.kind==='relay'?t.moves:t.seats[me]?.moves||[],
  seats:t.seats.map(p=>({points:p.points,ready:p.ready,status:p.status,online:online.has(p.id)}))};
}
const session=ws=>ws.deserializeAttachment()||{};
function peers(room){
 return room.ctx.getWebSockets().filter(ws=>ws.readyState===1&&session(ws).id);
}
export function broadcast(room,t,ack,err){
 const all=peers(room),online=new Set(all.map(ws=>session(ws).id));
 for(const ws of all){
  try{ws.send(JSON.stringify({...view(t,session(ws).id,online,Date.now()),ack:ws===ack,error:ws===ack?err:''}))}catch{}
 }
}
function schedule(room,t){
 const when=t.phase==='run'?t.end:t.expires;
 room.ctx.storage.setAlarm(when);
}
export function handle(room,ws,id,a){
 const now=Date.now(),t=room.get('match');
 if(!t||t.expires<=now)return ws.close(4004,'expired');
 const was=expireTurn(t,now);
 const online=new Set(peers(room).map(x=>session(x).id));online.add(id);
 if(a.k==='sync'){
  if(was){room.put('match',t);schedule(room,t);broadcast(room,t)}
  else ws.send(JSON.stringify(view(t,id,online,now)));
  return;
 }
 if(a.k==='join'&&session(ws).id)return;
 if(a.k==='join'&&!t.seats.some(p=>p.id===id)&&t.phase==='lobby'){
  // Reclaim disconnected guests when the four places are occupied.
  if(t.seats.length===4)t.seats=t.seats.filter((p,i)=>!i||online.has(p.id));
 }
 if(a.k==='join'&&t.phase==='lobby'&&t.seats[0]&&!online.has(t.seats[0].id)&&now>t.expires-TTL+10000){
  t.seats=t.seats.filter(p=>online.has(p.id));
 }
 const err=play(t,id,a,online,now);
 if(a.k==='join'&&err){ws.send(JSON.stringify({denied:err}));ws.close(4003,'denied');return}
 if(!err){
  if(a.k==='join'){
   ws.serializeAttachment({scope:'pudding',id});
   for(const old of peers(room))if(old!==ws&&session(old).id===id){
    old.serializeAttachment({scope:'pudding'});old.close(4001,'replaced');
   }
  }
  if(a.k==='leave'){ws.serializeAttachment({scope:'pudding'});ws.close(1000,'left')}
  t.rev++;t.expires=now+TTL;
 }
 if(!err||was){room.put('match',t);schedule(room,t)}
 broadcast(room,t,ws,err);
}
export function alarm(room){
 const t=room.get('match'),now=Date.now();
 if(!t)return;
 if(t.expires<=now){
  for(const ws of room.ctx.getWebSockets())try{ws.close(4004,'expired')}catch{}
  room.sql.exec("DELETE FROM item WHERE k='match'");return;
 }
 if(expireTurn(t,now)){room.put('match',t);broadcast(room,t)}
 schedule(room,t);
}
export function disconnected(room,ws){
 const meta=session(ws);
 ws.serializeAttachment({scope:'pudding'});
 try{ws.close(1000)}catch{}
 const t=room.get('match');
 if(!meta.id||!t)return;
 broadcast(room,t);
}
export function weekStart(now){
 const day=new Date(now+32400000);
 day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
 return day.toISOString().slice(0,10);
}
export function weekly(room,lib,id,a,now=Date.now()){
 const week=weekStart(now),sql=room.sql;
 sql.exec('CREATE TABLE IF NOT EXISTS weekly (tower INTEGER, player TEXT, fav INTEGER DEFAULT 0, failed INTEGER, PRIMARY KEY(tower,player))');
 if(room.get('week')!==week){sql.exec('DELETE FROM weekly');room.put('week',week)}
 const row=lib.items.find(v=>v.id===a.id);
 if(a.k==='remove'&&!row&&Number.isSafeInteger(a.id))sql.exec('DELETE FROM weekly WHERE tower=?',a.id);
 if(row&&row.owner!==id){
  if(a.k==='vote'){
   if(row.votes.includes(id))sql.exec('INSERT INTO weekly(tower,player,fav) VALUES(?,?,1) ON CONFLICT(tower,player) DO UPDATE SET fav=1',row.id,id);
   else sql.exec('UPDATE weekly SET fav=0 WHERE tower=? AND player=?',row.id,id);
  }
  if(a.k==='attempt'){
   const m=a.moves;
   if(!Array.isArray(m)||!m.length||m.length>49||!m.every(i=>Number.isInteger(i)&&i>=0&&i<49))return;
   if(sql.exec('SELECT failed FROM weekly WHERE tower=? AND player=? AND failed IS NOT NULL',row.id,id).toArray().length)return;
   const g=Oven.bake(Oven.userSpec(row.code));
   if(!g.replay(m))return;
   sql.exec('INSERT INTO weekly(tower,player,failed) VALUES(?,?,?) ON CONFLICT(tower,player) DO UPDATE SET failed=excluded.failed',row.id,id,g.lost?1:0);
  }
 }
 if(a.k!=='attempt')return {week,totals:sql.exec('SELECT tower,sum(fav) AS fav,count(failed) AS tries,coalesce(sum(failed),0) AS fails FROM weekly GROUP BY tower').toArray()};
}
