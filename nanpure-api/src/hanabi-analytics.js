import {fail,hash,json,limit,validKey} from './http.js';
import {japanDay} from './shared/daily-plan.js';
const DAY=86400000, game='hanabi-fever';
const int=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
const bad=()=>fail(400,'計測内容を確認してください。');

// Each request is a cumulative daily checkpoint, never a delta. Recording the
// common start, lifetime milestones and checkpoint in one batch makes retries safe.
export async function recordHanabi(db,request,data){
 const now=Date.now(),x=data.hanabi;
 if(!x||typeof x!=='object'||data.game!==game||data.event!=='game_start'||data.screen!=='play'||
    !validKey(data.visitor)||!validKey(data.session)||Object.keys(data).length!==6||
    Object.keys(x).length!==8)bad();
 const {day,gap,age,prev,reb,skills,reborn,ms}=x;
 if((day!==japanDay(now)&&day!==japanDay(now-DAY))||
    !int(gap,1,31)||!int(age,0,8)||!int(prev,0,121)||!int(reb,0,1)||
    !int(skills,prev,121)||!int(reborn,reb,1)||!int(ms,0,DAY)||
    (age===0&&(gap!==31||prev||reb))||(age>0&&age<8&&gap>age))bad();
 await limit(db,request,'pare-hanabi',240,3600000);
 const [visitor,session]=await Promise.all([hash(day+':pare:visitor:'+data.visitor),hash(day+':pare:session:'+data.session)]);
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const missing='NOT EXISTS (SELECT 1 FROM hanabi_play_day WHERE day=? AND visitor=?)';
 const writes=[
  q(`INSERT INTO pare_analytics_daily(day,game,screen,event,count)
     SELECT ?,?,'play','game_start',1 WHERE ${missing}
     ON CONFLICT(day,game,screen,event) DO UPDATE SET count=count+1`,day,game,day,visitor),
  ...[game,'pareasobi'].map(g=>q("INSERT OR IGNORE INTO pare_analytics_unique(day,game,kind,visitor,created) VALUES(?,?,'player',?,?)",day,g,visitor,now)),
  q('INSERT OR IGNORE INTO pare_analytics_sessions(day,game,session,created) VALUES(?,?,?,?)',day,game,session,now)
 ];
 function once(metric,condition){
  writes.push(q(`INSERT INTO pare_metric_total(game,metric,segment,total)
   SELECT ?,?,'all',1 WHERE NOT EXISTS
    (SELECT 1 FROM hanabi_play_day WHERE day=? AND visitor=? ${condition})
   ON CONFLICT(game,metric,segment) DO UPDATE SET total=total+1`,game,metric,day,visitor))
 }
 if(age===0)once('hf_players','');
 if(!reb&&reborn)once('hf_reborn','AND rebirth=1');
 if(prev<121&&skills===121)once('hf_full','AND skills=121');
 writes.push(q(`INSERT INTO hanabi_play_day(day,visitor,gap,age,previous_skills,previous_rebirth,skills,rebirth,elapsed)
   VALUES(?,?,?,?,?,?,?,?,?)
   ON CONFLICT(day,visitor) DO UPDATE SET skills=MAX(skills,excluded.skills),
   rebirth=MAX(rebirth,excluded.rebirth),elapsed=MAX(elapsed,excluded.elapsed)`,
   day,visitor,gap,age,prev,reb,skills,reborn,ms));
 await db.batch(writes);
 return json({ok:true,day});
}

// No permanent device identifier. Inside each rolling window, start with one
// observation per active day and subtract the preceding observation iff it also
// lies in that window. This leaves the latest peak and status once per browser.
export async function hanabiReport(db,now,totals){
 const past=n=>japanDay(now-n*DAY);
 const daily=(await db.prepare(`SELECT day,COUNT(*) players,SUM(elapsed) ms,SUM(age=0) fresh,
    SUM(age=1) d1,SUM(age=7) d7,SUM(rebirth) reborn,SUM(skills=121) complete
    FROM hanabi_play_day WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day`).bind(past(37),past(0)).all()).results||[];
 const days=new Map(daily.map(r=>[r.day,r]));
 const cohort=distance=>{
  let eligible=0,returned=0;
  // 30 fully observed return dates. Today is not yet over.
  for(let i=1;i<=30;i++){
   eligible+=days.get(past(i+distance))?.fresh||0;
   returned+=days.get(past(i))?.['d'+distance]||0;
  }
  return {eligible,returned,percent:eligible?Math.round(1000*returned/eligible)/10:null};
 };
 const windows=await Promise.all([1,7,30].map(async size=>{
  const from=past(size-1),to=past(0);
  const bySkill=Array(122).fill(0);
  let reborn=0,playerDays=0,ms=0;
  const rows=(await db.prepare(`WITH w AS (
     SELECT skills,previous_skills,rebirth,previous_rebirth,elapsed,
       gap <= ROUND(julianday(day)-julianday(?)) AS repeated
     FROM hanabi_play_day WHERE day BETWEEN ? AND ?
    ) SELECT skills AS n,COUNT(*) AS count,SUM(elapsed) AS elapsed,SUM(rebirth) AS reborn
      FROM w GROUP BY skills
    UNION ALL SELECT previous_skills AS n,-COUNT(*) AS count,0 AS elapsed,-SUM(previous_rebirth) AS reborn
      FROM w WHERE repeated GROUP BY previous_skills`).bind(from,from,to).all()).results||[];
  for(const r of rows){
   bySkill[r.n]+=r.count;reborn+=r.reborn;ms+=r.elapsed;
   if(r.count>0)playerDays+=r.count;
  }
  const players=bySkill.reduce((sum,n)=>sum+n,0);
  const avg=n=>n?Math.round(ms/n/1000):null;
  return {days:size,from,to,players,playerDays,reborn,complete:bySkill[121],bySkill,
    totalSeconds:Math.round(ms/1000),averageSeconds:avg(players),perActiveDaySeconds:avg(playerDays)};
 }));
 const lifetime=key=>totals.find(t=>t.game===game&&t.metric===key&&t.segment==='all')?.total||0;
 return {asOf:past(0),lifetime:{players:lifetime('hf_players'),reborn:lifetime('hf_reborn'),complete:lifetime('hf_full')},
  windows,retention:{d1:cohort(1),d7:cohort(7)},daily:daily.filter(r=>r.day>=past(29))};
}
