// Every mine has its own SQLite database. All dates are Japan local dates.
const day=86400000;
export const phrases=['よろしく！','ここを掘ろう','手伝って！','ありがとう！','おつかれさま！','ナイス発掘！'];
export const stamps=['👋','⛏️','💎','👏','👍','🎉'];
const reasons=['迷惑行為','個人情報','不適切な発言','その他'];
const periods=now=>{
 const d=Math.floor((now+32400000)/day);
 return ['d'+d,'w'+Math.floor((d+3)/7),'all'];
};
export function clean(value){
 if(typeof value!=='string')return '';
 const s=value.normalize('NFKC').replace(/[\p{C}\p{Z}]+/gu,' ').trim();
 if(!s||Array.from(s).length>80||/[<>@]|(?:https?|www)[.:]|[a-z0-9-]+\.[a-z]{2,}|(?:\d[ .()ー-]*){7}/i.test(s))return '';
 return s;
}
export class Community {
 constructor(store){
  this.store=store;
  store.sql.exec('CREATE TABLE IF NOT EXISTS crew_scores (span TEXT, uid TEXT, nick TEXT, giant INTEGER, support INTEGER, PRIMARY KEY(span,uid))');
  for(const k of ['giant','support'])store.sql.exec('CREATE INDEX IF NOT EXISTS crew_'+k+' ON crew_scores(span,'+k+' DESC,uid)');
  this.sql=store.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS effort (span TEXT, uid TEXT, nick TEXT, points INTEGER, funds INTEGER, PRIMARY KEY(span,uid))');
  this.sql.exec('CREATE INDEX IF NOT EXISTS mine_score ON effort(span,points DESC,uid)');
  this.sql.exec('CREATE INDEX IF NOT EXISTS mine_work ON effort(span,funds DESC,uid)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS flags (post INTEGER, reporter TEXT, at INTEGER, author TEXT, nick TEXT, body TEXT, reason TEXT, PRIMARY KEY(post,reporter))');
 }
 record(uid,nick,points,funds,now){
  const spans=periods(now);
  if(this.store.get('scoreDay')!==spans[0]){
   this.sql.exec('DELETE FROM effort WHERE span NOT IN (?,?,?)',...spans);
   this.store.put('scoreDay',spans[0]);
  }
  for(const span of spans)this.sql.exec('INSERT INTO effort VALUES (?,?,?,?,?) ON CONFLICT(span,uid) DO UPDATE SET nick=excluded.nick, points=points+excluded.points, funds=funds+excluded.funds',span,uid,nick,points,funds);
 }
 actionScore(p,giant,support,now){
  const spans=periods(now);
  if(this.store.get('crewDay')!==spans[0]){
   this.sql.exec('DELETE FROM crew_scores WHERE span NOT IN (?,?,?)',...spans);
   this.store.put('crewDay',spans[0]);
  }
  for(const span of spans)this.sql.exec('INSERT INTO crew_scores VALUES (?,?,?,?,?) ON CONFLICT(span,uid) DO UPDATE SET nick=excluded.nick,giant=giant+excluded.giant,support=support+excluded.support',span,p.id,p.name,giant,support);
 }
 ranking(uid,period,sort,now){
  const span=periods(now)[period],extra=sort==='giant'||sort==='support';
  const field=extra?sort:sort==='funds'?'funds':'points',table=extra?'crew_scores':'effort';
  const cols=extra?'giant,support':'points,funds';
  const sums=cols.split(',').map(k=>'coalesce(sum('+k+'),0) '+k).join(',');
  const totals=this.sql.exec('SELECT '+sums+' FROM '+table+' WHERE span=?',span).one();
  const own=this.sql.exec('SELECT '+cols+' FROM '+table+' WHERE span=? AND uid=?',span,uid).toArray()[0]||(extra?{giant:0,support:0}:{points:0,funds:0});
  const place=n=>n?this.sql.exec('SELECT count(*)+1 AS rank FROM '+table+' WHERE span=? AND '+field+'>?',span,n).one().rank:0;
  const rows=this.sql.exec('SELECT uid,nick,'+cols+' FROM '+table+' WHERE span=? AND '+field+'>0 ORDER BY '+field+' DESC,uid LIMIT 30',span).toArray();
  let prev=0,rank=0;
  const top=rows.map(({uid:id,...r},i)=>{
   if(prev!==r[field])rank=i+1;
   prev=r[field];return {...r,rank,me:id===uid};
  });
  return {period,sort:field,totals,own:{...own,rank:place(own[field])},top};
 }
 feed(now){
  const feed=this.store.get('mineFeed')||{rev:0,items:[]};
  if(feed.items[0]?.at<now-day){
   feed.items=feed.items.filter(m=>m.at>=now-day);feed.rev++;
   this.store.put('mineFeed',feed);
  }
  return feed;
 }
 post(p,type,text,now=Date.now(),pin){
  const feed=this.feed(now);
  feed.items.push({id:++feed.rev,uid:p.id,nick:p.name,type,text,at:now,pin});
  if(feed.items.length>60)feed.items.shift();
  this.store.put('mineFeed',feed);
 }
 send(p,a,now,pin){
  const text=a.type==='text'?clean(a.text):Number.isInteger(a.i)?
    (a.type==='stamp'?stamps:a.type==='phrase'?phrases:[])[a.i]:'';
  if(!text)return '80文字以内で入力してください。連絡先やURLは送れません。';
  if(p.silencedUntil>now)return 'チャットの送信を一時停止しています。';
  if(now-(p.sentAt||0)<1800)return '少し待ってから送信してください。';
  p.sentAt=now;
  this.post(p,a.type,text,now,pin);
  return '';
 }
 report(p,a,now,suggestion=null){
  const feed=this.feed(now);
  const msg=suggestion||feed.items.find(m=>m.id===a.post&&['text','stamp','phrase'].includes(m.type));
  if(!msg||msg.uid===p.id||!Number.isInteger(a.reason)||!reasons[a.reason])return '通報できる発言を選んでください。';
  this.sql.exec('DELETE FROM flags WHERE at<?',now-30*day);
  this.sql.exec('INSERT OR IGNORE INTO flags VALUES (?,?,?,?,?,?,?)',msg.id,p.id,now,msg.uid,msg.nick,msg.text,reasons[a.reason]);
  const count=this.sql.exec('SELECT count(*) n FROM flags WHERE post=?',msg.id).one().n;
  if(count>=3){
   this.remove(msg.id);
   const key='player:'+msg.uid,author=this.store.get(key);
   if(author){author.silencedUntil=now+3600000;this.store.put(key,author)}
  }
  return '';
 }
 remove(post){
  if(post<0){this.sql.exec('UPDATE suggestions SET hidden=1 WHERE id=?',-post);return}
  const feed=this.feed(Date.now());
  feed.items=feed.items.filter(m=>m.id!==post);feed.rev++;
  this.store.put('mineFeed',feed);
 }
}
