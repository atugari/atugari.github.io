// Real play only. This file is loaded after the common, opt-out aware tracker.
(()=>{
 'use strict';
 const api=window.PareAnalytics;
 if(!api?.hanabiPost||typeof hfPlay!=='function')return;
 const DAY=86400000, OFFSET=9*3600000, KEY='hf.play.stats.v1';
 const index=time=>Math.floor((time+OFFSET)/DAY);
 const stamp=n=>new Date(n*DAY).toISOString().slice(0,10);
 const off=()=>navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl===true;
 let started=false,from=null,skills=0,reborn=0,delay=0,timer=0,lastSent=0;
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 function read(){
  let x;try{x=JSON.parse(localStorage.getItem(KEY))}catch{}
  if(!x||![x.n,x.age,x.gap,x.prev,x.reb,x.skills,x.reborn,x.ms,x.end].every(valid)||
     x.age>8||x.gap<1||x.gap>31||x.ms>DAY||x.skills>121||x.prev>x.skills||x.reb>x.reborn||x.reborn>1)return null;
  return x
 }
 function post(x){
  const {n,age,gap,prev,reb,skills,reborn,ms}=x;
  lastSent=Date.now();
  api.hanabiPost({day:stamp(n),age,gap,prev,reb,skills,reborn,ms})
 }
 function accrue(t0,t1,send){
  const n=index(t1);
  let x=read();
  if(!x||x.n>n||x.n<n-90)x=null;
  const fresh=!x||x.n!==n;
  if(fresh){
   const since=x?n-x.n:31,prev=x?.skills||0,reb=x?.reborn||0;
   x={n,age:x?Math.min(8,x.age+since):0,gap:Math.min(31,since),prev,reb,skills:prev,reborn:reb,ms:0,end:0}
  }
  // Save one high-water mark across refunds, refreshes and overlapping tabs.
  x.skills=Math.max(x.skills,skills);x.reborn=Math.max(x.reborn,reborn);
  x.ms=Math.min(DAY,x.ms+Math.max(0,t1-Math.max(t0,x.end,n*DAY-OFFSET)));
  x.end=Math.max(x.end,t1);
  localStorage.setItem(KEY,JSON.stringify(x));
  if(fresh||send)post(x)
 }
 function checkpoint(send=false){
  if(!started||off())return;
  const now=Date.now();
  if(from===null)return;
  // Discard long suspension gaps, split a running session at midnight in Japan.
  const start=now>=from&&now-from<90000?from:now;
  from=now;
  try{
   if(index(start)!==index(now)){
    const midnight=index(now)*DAY-OFFSET;
    accrue(start,midnight-1,true);accrue(midnight,now,true);
   }else accrue(start,now,send);
  }catch{/* Blocked storage and analytics never interrupt play. */}
 }
 function pause(){
  if(from===null)return;
  clearTimeout(delay);clearInterval(timer);delay=timer=0;
  checkpoint(true);from=null
 }
 function resume(){
  if(!started||from!==null||document.hidden||adPaused||off())return;
  from=Date.now();checkpoint(!lastSent||from-lastSent>45000);
  timer=setInterval(()=>{if(document.hidden||adPaused||off())pause();else checkpoint(true)},60000)
 }
 function action(count,rebirth){
  if(off()||document.hidden||adPaused)return;
  const old=skills,oldRebirth=reborn;
  skills=Math.max(skills,count);reborn=Math.max(reborn,rebirth);
  if(!started){started=true;resume();return}
  if(from===null)resume();
  if(old===skills&&oldRebirth===reborn)return;
  // Coalesce bursts of skill purchases. Send the two milestones immediately.
  const milestone=oldRebirth!==reborn||skills===121;
  checkpoint(milestone);
  if(milestone){clearTimeout(delay);delay=0}
  else if(!delay)delay=setTimeout(()=>{delay=0;checkpoint(true)},12000)
 }
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
 window.addEventListener('online',()=>checkpoint(true));
 hfListener=action;
 if(hfStarted)hfPlay();
})();
