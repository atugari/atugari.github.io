/* PareAsobi aggregate analytics. Daily rotating pseudonyms only; no IP, URL or referrer. */
(()=>{'use strict';
 const origins=['https://atugari.github.io','https://pareasobi.com','https://www.pareasobi.com'];
 if(!origins.includes(location.origin)||window.top!==window||navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
 const endpoint='https://puzzle-api.puzzle-hub-4826.workers.dev/api/pare/analytics';
 const day=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 const read=(storage,key,today)=>{try{const x=JSON.parse(storage.getItem(key)||'null');return x?.day===today&&/^[a-f0-9]{64}$/.test(x.id)?x:null}catch{return null}};
 let visitor,session;
 function refreshDay(d=day()){
  if(visitor?.day===d&&session?.day===d)return true;
  try{
   const v=read(localStorage,'pare-analytics-visitor',d)||{day:d,id:random()};
   const s=read(sessionStorage,'pare-analytics-session',d)||{day:d,id:random()};
   localStorage.setItem('pare-analytics-visitor',JSON.stringify(v));
   sessionStorage.setItem('pare-analytics-session',JSON.stringify(s));
   visitor=v;session=s;
   return true;
  }catch{return false}
 }
 if(!refreshDay())return;
 const map={'/':'home','/plaza.html':'pareasobi','/nanpure/':'nanpure','/puzzles/wado/':'wado','/puzzles/shirupure/':'shirupure','/puzzles/crossword/':'crossword','/puzzles/cross/':'cross','/puzzles/tenbin/':'tenbin','/puzzles/paths/':'paths','/puzzles/workshop/':'workshop','/puzzles/magic-square/':'magic-square','/puzzles/':'puzzles','/morris/':'morris'};
 function gameId(){const declared=document.body?.dataset?.game;if(declared)return String(declared).toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,40)||'unknown';return map[location.pathname]||location.pathname.split('/').filter(Boolean).pop()?.replace(/[^a-z0-9_-]/gi,'-').toLowerCase().slice(0,40)||'site'}
 const game=gameId();
 // Aggregate metric totals (counts only, never contents). Caps mirror the server allowlist.
 const METRIC_CAPS={digits_entered:10000,problems_solved:100,plays:100,play_minutes:360,print_jobs:100,print_problems:1000,pdf_downloads:100,problems_created:100,correct_entries:10000,mistakes:10000,near_miss_finishes:100,reversi_flipped:2000,reversi_placed:100,morris_captured:100,morris_placed:1000,mahjong_discards:500,gomoku_osego_flipped:2000,gomoku_osego_captured:1000};
 function send(event,screen='main',metric){
  if(!/^(page_view|game_access|game_start|game_complete|screen_view|ad_impression|ad_click)$/.test(event))return;
  if(!refreshDay())return;
  screen=String(screen||'main').toLowerCase().replace(/[^a-z0-9_-]/g,'-').slice(0,48)||'main';
  const body={visitor:visitor.id,session:session.id,game,screen,event};
  if(metric&&Object.hasOwn(METRIC_CAPS,metric.name)){
   const value=Math.floor(Number(metric.value));
   if(Number.isFinite(value)&&value>=1){body.metric=metric.name;body.value=Math.min(value,METRIC_CAPS[metric.name]);body.play=/^[a-f0-9]{64}$/.test(metric.play||'')?metric.play:random();}
  }
  const payload=JSON.stringify(body);
  try{fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:payload,keepalive:true,signal:AbortSignal.timeout(5000)}).catch(()=>{})}catch{}
 }
 // Play time: visible time after the first start, flushed in whole minutes.
 let playStarted=false,visibleSince=null,visibleMs=0;
 const nowMs=()=>Date.now();
 function flushPlayMinutes(){
  if(visibleSince!==null){visibleMs+=nowMs()-visibleSince;visibleSince=document.visibilityState==='visible'?nowMs():null;}
  const minutes=Math.floor(visibleMs/60000);
  if(minutes>=1){visibleMs-=minutes*60000;send('screen_view','metric',{name:'play_minutes',value:minutes});}
 }
 function markPlayStarted(){if(playStarted)return;playStarted=true;if(document.visibilityState==='visible')visibleSince=nowMs();}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPlayMinutes();else if(playStarted&&visibleSince===null)visibleSince=nowMs();});
 window.addEventListener('pagehide',flushPlayMinutes);
 const api=window.PareAnalytics={
  screen:(name)=>send('screen_view',name),
  start:()=>{markPlayStarted();send('game_start',document.body?.dataset?.screen||'play',{name:'plays',value:1});},
  complete:()=>send('game_complete',document.body?.dataset?.screen||'result',{name:'problems_solved',value:1}),
  adImpression:(slot,screen)=>send('ad_impression',screen||slot||'unknown'),
  adClick:(slot,screen)=>send('ad_click',screen||slot||'unknown'),
  event:send,
  // Send one aggregate count. Games may also dispatch
  // new CustomEvent('pare-metric',{detail:{metric:'digits_entered',value:12}})
  metric:(name,value,play)=>{if(Object.hasOwn(METRIC_CAPS,name)&&Math.floor(Number(value))>=1)send('screen_view','metric',{name,value,play});},
 };
 document.addEventListener('pare-metric',e=>{const d=e.detail||{};api.metric(d.metric,d.value,d.play);});
 // Printing: the browser print dialog (including save-as-PDF there) counts as a print job.
 window.addEventListener('beforeprint',()=>api.metric('print_jobs',1));
 document.addEventListener('click',e=>{
  const t=e.target.closest?.('#pdfDownload,[data-pare-pdf]');
  if(t)api.metric('pdf_downloads',1);
 },true);
 window.addEventListener('message',e=>{
  if(!origins.includes(e.origin))return;
  const d=e.data;
  if(d?.type==='pare-metric')api.metric(d.metric,d.value,d.play);
  if(d?.type==='pare-complete')api.complete();
 });
 send('page_view',document.body?.dataset?.screen||'entry');
 if(game==='hanabi-fever'){
  // This game has no Start button. Its daily checkpoint also commits the start
  // atomically. Don't count generic UI text or auxiliary clicks as play.
  api.hanabiPost=hanabi=>{
   try{
    const d=day();
    if(hanabi.day!==d||!refreshDay(d))return;
    markPlayStarted();api.metric('plays',1);
    const body=JSON.stringify({visitor:visitor.id,session:session.id,game,screen:'play',event:'game_start',hanabi});
    fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
     headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
   }catch{}
  };
  return;
 }

 document.addEventListener('pare-game-start',()=>api.start());
 document.addEventListener('click',e=>{const target=e.target.closest?.('[data-action="start"],[data-start-game],#btn-start,#btn-murige,#start-btn,.launch,[onclick*="startGame"],[onclick*="startChallenge"]');if(target)api.start();else{const button=e.target.closest?.('button,a');if(button&&/(遊ぶ|スタート|開始する|挑戦する|プレイする)/.test((button.textContent||'').trim()))api.start();}if(e.target.closest?.('[data-action="complete"],[data-game-complete]'))api.complete();},true);
 document.addEventListener('pare-game-complete',()=>api.complete());
 document.addEventListener('pare-screen-change',e=>api.screen(e.detail?.screen||'unknown'));
 let lastScreen=document.body?.dataset?.screen||'';
 if(document.body)new MutationObserver(()=>{const next=document.body.dataset.screen||'';if(next&&next!==lastScreen){lastScreen=next;api.screen(next)}}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
 let routePlaying=false;
 window.addEventListener('message',e=>{if(!origins.includes(e.origin))return;const d=e.data;if(d?.type!=='np-notebook-route'||typeof d.key!=='string')return;if(d?.type==='np-notebook-playing'){const playing=!!d.playing;if(playing&&!routePlaying)api.start();routePlaying=playing;return;}if(d?.type!=='np-notebook-route'||typeof d.key!=='string')return;const route=d.key.split(':').pop();api.screen(route);const playing=['play','game','tutorial'].includes(route);if(playing&&!routePlaying)api.start();routePlaying=playing;});
})();