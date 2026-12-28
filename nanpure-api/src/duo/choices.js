import Mine from './world.js';
import {clean} from './community.js';

const day=86400000;
const targets=['地下鉄','大展望塔','共同研究'];
export const choiceActions=new Set(['donate','dice','lottery','ideas','suggest','vote','flagIdea']);
const stamp=now=>Math.floor((now+9*3600000)/day)+3;
export function calendar(now){
 const d=stamp(now),week=Math.floor(d/7),voting=d%7>=4;
 return {week,voting,until:(week*7-3+(voting?7:4))*day-9*3600000};
}
const ok=(msg='',props={})=>({msg,...props});
const fail=err=>({err});
const perPage=12;
function roll(){
 const b=new Uint8Array(1);
 do{crypto.getRandomValues(b)}while(b[0]>=252);
 return b[0]%6+1;
}

// Transactions for all rooms run inside the existing SQLite Durable Object.
export class Choices{
 constructor(store){
  this.store=store;this.sql=store.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS adopted (idea INTEGER PRIMARY KEY)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS suggestions (id INTEGER PRIMARY KEY AUTOINCREMENT, week INTEGER, uid TEXT, nick TEXT, body TEXT, votes INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, winner INTEGER DEFAULT 0, UNIQUE(week,uid), UNIQUE(week,body))');
  this.sql.exec('CREATE INDEX IF NOT EXISTS suggestion_list ON suggestions(week,hidden,id)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS ballots (week INTEGER, voter TEXT, idea INTEGER, PRIMARY KEY (week,voter))');
  this.sql.exec('CREATE TABLE IF NOT EXISTS prizes (uid TEXT PRIMARY KEY, amount INTEGER)');
 }
 // A quiet mine can miss a week. Settle its last active week exactly once.
 start(w,p,fresh,now){
  const cal=calendar(now),{week}=cal,prev=this.store.get('ideasWeek');
  if(prev!==week){
   if(prev!=null&&prev<week){
    this.sql.exec('UPDATE suggestions SET winner=1 WHERE week=? AND hidden=0 AND votes>0 AND votes=(SELECT max(votes) FROM suggestions WHERE week=? AND hidden=0)',prev,prev);
    this.sql.exec('INSERT INTO prizes(uid,amount) SELECT uid,100 FROM suggestions WHERE week=? AND winner=1 ON CONFLICT(uid) DO UPDATE SET amount=amount+100',prev);
    this.sql.exec('DELETE FROM adopted WHERE idea IN (SELECT id FROM suggestions WHERE week<?)',week-1);
    this.sql.exec('DELETE FROM suggestions WHERE week<?',week-1);
    this.sql.exec('DELETE FROM ballots WHERE week<?',week);
   }
   this.store.put('ideasWeek',week);
  }
  let changed=false;const gifts=[];
  if(p.adoptNotice){gifts.push('提案が採用されました！ 鉱山発明家 ＋'+p.adoptNotice+' G');p.adoptNotice=0;changed=true}
  // Each completed pot gives 1 research point to all existing miners, even offline.
  const rounds=Math.floor((w.units||0)/4);
  if(fresh||p.rounds!==rounds){
   const gift=fresh?0:Math.max(0,rounds-(p.rounds||0));
   if(gift){p.sp+=gift;gifts.push('共同研究で ＋'+gift+' pt')}
   p.rounds=rounds;changed=true;
  }
  if(p.prizeWeek!==week){
   const prize=this.sql.exec('SELECT amount FROM prizes WHERE uid=?',p.id).toArray()[0];
   if(prize){
    p.coins+=prize.amount;p.ideasG=(p.ideasG||0)+prize.amount;
    this.sql.exec('DELETE FROM prizes WHERE uid=?',p.id);
    gifts.push('アイデア投票で1位！ ＋'+prize.amount+' G');
   }
   p.prizeWeek=week;changed=true;
  }
  for(const message of gifts)this.mail(p,message);
  return {cal,changed,gifts};
 }
 mail(p,msg){p.mail.unshift(msg);p.mail.length=Math.min(5,p.mail.length)}
 // This method is called only by the operator route, never by a player action.
 review(id,offset=0){
  if(id==null){
   const page=Number.isSafeInteger(offset)&&offset>=0?offset:0;
   return {ideas:this.sql.exec('SELECT id,week,nick,body,votes,EXISTS(SELECT 1 FROM adopted WHERE idea=suggestions.id) picked FROM suggestions WHERE hidden=0 ORDER BY id DESC LIMIT 50 OFFSET ?',page).toArray()};
  }
  if(!Number.isSafeInteger(id)||id<1)return fail('案を確認してください。');
  const found=this.sql.exec('SELECT uid FROM suggestions WHERE id=? AND hidden=0',id).toArray()[0];
  const key=found&&'player:'+found.uid,p=found&&this.store.get(key);
  if(!p)return fail('対象の提案が見つかりません。');
  if(!this.sql.exec('INSERT OR IGNORE INTO adopted VALUES (?) RETURNING idea',id).toArray().length)return fail('この案は採用済みです。');
  p.inventor=true;p.coins+=300;p.ideasG=(p.ideasG||0)+300;p.adoptNotice=(p.adoptNotice||0)+300;
  this.store.put(key,p);
  return {accepted:id};
 }
 donate(w,p,a){
  const {target,n}=a;
  if([4,5,6].includes(target)){
   const j=target-4,limit=Mine.thresholds.at(-1);
   if(!Number.isSafeInteger(n)||![1,2,4,20,100,400,1000].includes(n))return fail('口数を確認してください。');
   const cost=n*25;if(p.coins<cost)return fail('Gが足りません。');
   const d=w.district??=[0,0,0],prev=Mine.facility(w,j);
   if(d[j]+n>limit)return fail('完成までの残りを確認してください。');
   d[j]+=n;p.coins-=cost;p.donated=(p.donated||0)+cost;
   const level=Mine.facility(w,j),name=Mine.facilities[j];
   const msg=name+'に'+cost.toLocaleString('ja-JP')+' Gを寄付しました。'+(level>prev?' Lv.'+level+' 完成！':'');
   this.store.community.post(p,'donate',msg);
   return ok(msg,{districtG:cost,donation:[0,0,0,0,...[0,1,2].map(i=>j===i?n:0)]});
  }
  if(![0,1,2,3].includes(target)||![1,2,4].includes(n))return fail('寄付先と金額を確認してください。');
  if(p.coins<n*25)return fail('Gが足りません。');
  const amounts=[0,0,0];
  for(let k=0;k<n;k++){
   let t=target;
   if(t===3)t=w.works[0]+amounts[0]<=w.works[1]+amounts[1]?0:1;
   if(t<2&&w.works[t]+amounts[t]>=100){
    if(target!==3)return fail('完成までの残りを確認してください。');
    t=2;
   }
   amounts[t]++;
  }
  p.coins-=25*n;
  w.works[0]+=amounts[0];w.works[1]+=amounts[1];
  w.units=(w.units||0)+amounts[2];
  const delta=Math.floor(w.units/4)-p.rounds;
  if(delta>0){p.sp+=delta;p.rounds+=delta}
  p.donated=(p.donated||0)+25*n;
  const text=amounts.map((num,i)=>num?targets[i]+'に'+num*25+' G':'').filter(Boolean).join('、')+'を寄付しました。'+(delta?'全員に研究＋'+delta+' pt！':'');
  this.store.community.post(p,'donate',text);
  return ok(text,{researchG:amounts[2]*25,donation:amounts});
 }
 dice(w,p,a,now){
  const {bet,side}=a;
  if(![0,1].includes(side)||![5,10,25].includes(bet))return fail('出目とGを選んでください。');
  if(bet>p.coins)return fail('Gが足りません。');
  if(now-(p.rollAt||0)<800)return fail('少し待ってください。');
  const die=roll(),won=Number(die>3)===side,delta=won?bet:-bet;
  p.coins+=delta;p.net=(p.net||0)+delta;p.plays=(p.plays||0)+1;p.rollAt=now;
  p.lastRoll={die,won,bet,side};
  w.rolls=[{uid:p.id,name:p.name,die,won,at:now},...(w.rolls||[])].slice(0,6);
  return ok('',{roll:p.lastRoll});
 }
 act(w,p,a,now,cal){
  const {week,voting}=cal;
  if(a.k==='lottery'){
   if(a.seq!==(p.choiceSeq||0)||![0,1,2].includes(a.i))return fail('選び直してください。');
   if(p.coins<5)return fail('5 G 必要です。');
   if(now-(p.rollAt||0)<800)return fail('少し待ってください。');
   const prize=(roll()-1)%3,won=prize===a.i;
   p.coins+=won?10:-5;p.choiceSeq=a.seq+1;p.rollAt=now;
   p.lastDraw={pick:a.i,prize,won};
   return ok(won?'当たり！ ＋10 G':'はずれ　−5 G',{draw:p.lastDraw});
  }
  if(a.k==='dice'||a.k==='donate'){
   if(a.seq!==(p.choiceSeq||0))return fail('操作済みです。残高を確認してください。');
   const result=a.k==='dice'?this.dice(w,p,a,now):this.donate(w,p,a);
   if(!result.err)p.choiceSeq=a.seq+1;
   return result;
  }
  if(a.k==='ideas')return ok();
  if(a.k==='flagIdea')return this.flag(p,a,now);
  if(week!==a.week)return fail('募集の週が変わりました。');
  if(a.k==='suggest'){
   if(voting)return fail('今週の募集は終了しました。');
   if(p.silencedUntil>now)return fail('投稿を一時停止しています。');
   const text=clean(a.text);
   if(Array.from(text).length<4)return fail('4〜80文字で入力してください。連絡先やURLは使えません。');
   const saved=this.sql.exec('INSERT OR IGNORE INTO suggestions(week,uid,nick,body) VALUES(?,?,?,?) RETURNING id',week,p.id,p.name,text).toArray();
   if(!saved.length)return fail('今週は提案済みか、同じ内容の案があります。');
   p.coins+=20;p.ideasG=(p.ideasG||0)+20;
   return ok('提案ありがとう！ ＋20 G');
  }
  if(a.k==='vote'){
   if(!voting)return fail('投票は金〜日曜日です。');
   if(!Number.isSafeInteger(a.idea)||a.idea<=0)return fail('案を選んでください。');
   const saved=this.sql.exec('INSERT OR IGNORE INTO ballots SELECT week,?,id FROM suggestions WHERE week=? AND id=? AND uid!=? AND hidden=0 RETURNING idea',p.id,week,a.idea,p.id).toArray();
   if(!saved.length)return fail('投票済みか、投票できない案です。');
   this.sql.exec('UPDATE suggestions SET votes=votes+1 WHERE id=?',a.idea);
   return ok('1票を入れました。');
  }
  return fail('操作を確認してください。');
 }
 // Negative report numbers distinguish suggestions from messages in the review queue.
 flag(p,a,now){
  if(!Number.isSafeInteger(a.idea)||a.idea<=0)return fail('対象の案を確認してください。');
  const row=this.sql.exec('SELECT uid,nick,body AS text FROM suggestions WHERE id=? AND hidden=0',a.idea).toArray()[0];
  if(!row)return fail('この案は表示されていません。');
  const err=this.store.community.report(p,{reason:a.reason,post:-a.idea},now,{...row,id:-a.idea});
  return err?fail(err):ok('通報を受け付けました。');
 }
 board(p,cal,page){
  const {week}=cal,sql=this.sql;
  const count=sql.exec('SELECT count(*) n FROM suggestions WHERE week=? AND hidden=0',week).one().n;
  const pages=Math.max(1,Math.ceil(count/perPage));
  page=Number.isSafeInteger(page)&&page>=0?Math.min(page,pages-1):0;
  const cols='id,uid,nick,body,votes,winner,EXISTS(SELECT 1 FROM adopted WHERE idea=suggestions.id) picked';
  const rows=sql.exec('SELECT '+cols+' FROM suggestions WHERE week=? AND hidden=0 ORDER BY id DESC LIMIT ? OFFSET ?',week,perPage,page*perPage).toArray();
  const last=sql.exec('SELECT '+cols+' FROM suggestions WHERE week=? AND hidden=0 ORDER BY votes DESC,id LIMIT 12',week-1).toArray();
  const voted=sql.exec('SELECT idea FROM ballots WHERE week=? AND voter=?',week,p.id).toArray()[0]?.idea||0;
  const submitted=!!sql.exec('SELECT id FROM suggestions WHERE week=? AND uid=?',week,p.id).toArray().length;
  return {page,pages,count,rows,last,voted,submitted};
 }
}
