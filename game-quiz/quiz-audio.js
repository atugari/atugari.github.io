(() => {
"use strict";
const storageKey="pare-quiz-audio-v1";
const tracks={home:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/menu.mp3",battle:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/battle.mp3"};
const effects={tap:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/tap.mp3",start:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/start.mp3",ready:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/ready.mp3",correct:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/correct.mp3",wrong:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/wrong.mp3",warn:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/warn.mp3",timeout:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/timeout.mp3",win:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/win.mp3",end:"https://pare-quiz-online.puzzle-hub-4826.workers.dev/audio/end.mp3"};
const gainFor={tap:.20,start:.24,ready:.17,correct:.25,wrong:.20,warn:.12,timeout:.18,win:.22,end:.19};
const all={...tracks,...effects};
const prefs={music:true,effects:true};try{const s=JSON.parse(localStorage.getItem(storageKey));for(const k of Object.keys(prefs))if(typeof s?.[k]==="boolean")prefs[k]=s[k];}catch{}
let ctx,musicGain,fxGain,scene="home",loop=null,token=0,visual=false,loaded=new Map(),active=new Set();
function create(){
 if(ctx)return true;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return false;
 try{ctx=new AC();musicGain=ctx.createGain();fxGain=ctx.createGain();
  musicGain.connect(ctx.destination);fxGain.connect(ctx.destination);return true;
 }catch{return false;}
}
function buffer(key){
 if(!loaded.has(key))loaded.set(key,(async()=>{
   const response=await fetch(all[key]);if(!response.ok)throw Error("audio");
   return ctx.decodeAudioData(await response.arrayBuffer());
 })().catch(()=>{loaded.delete(key);return null;}));
 return loaded.get(key);
}
function stopMusic(){
 token++;
 if(loop){try{loop.stop()}catch{}loop=null;}
}
function stopEffects(){for(const source of active)try{source.stop()}catch{}active.clear();}
function setScene(name,force=false){
 if(!force&&scene===name)return;
 scene=name;stopMusic();
 if(!visual||!ctx||!prefs.music||document.hidden||!tracks[name])return;
 const request=token;
 buffer(name).then(b=>{
  if(!b||request!==token||document.hidden||!prefs.music||ctx.state!=="running")return;
  const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(musicGain);
  musicGain.gain.setValueAtTime(0,ctx.currentTime);
  musicGain.gain.linearRampToValueAtTime(name==="battle"?.095:.15,ctx.currentTime+.28);
  loop=s;s.start();
 });
}
function play(key){
 if(!visual||!prefs.effects||!ctx||ctx.state!=="running"||document.hidden||!effects[key])return;
 const startTime=performance.now();const was=token;
 buffer(key).then(b=>{
  if(!b||!prefs.effects||document.hidden||ctx.state!=="running"||was!==token||performance.now()-startTime>260)return;
  const source=ctx.createBufferSource(), volume=ctx.createGain();source.buffer=b;volume.gain.value=gainFor[key];
  source.connect(volume).connect(fxGain);active.add(source);
  source.onended=()=>{active.delete(source);source.disconnect();volume.disconnect();};
  source.start();
 });
}
function unlock(){
 if(!prefs.music&&!prefs.effects)return;
 if(!create())return;
 visual=true;
 if(prefs.music&&tracks[scene])void buffer(scene);
 if(prefs.effects)for(const k of Object.keys(effects))void buffer(k);
 const resume=ctx.state==="running"?Promise.resolve():ctx.resume();
 resume.then(()=>{
  if(prefs.music){void buffer("home");void buffer("battle");if(!loop)setScene(scene,true);}
 }).catch(()=>{});
}
const keys={music:"bgm-toggle",effects:"se-toggle"};
function paint(){
 for(const [k,id] of Object.entries(keys)){const e=document.getElementById(id);e.setAttribute("aria-pressed",String(prefs[k]));e.querySelector("span").textContent=prefs[k]?"入り":"切り";}
}
for(const [k,id] of Object.entries(keys)) document.getElementById(id).addEventListener("click",()=>{
 prefs[k]=!prefs[k];try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}
 if(!prefs.effects)stopEffects();
 if(!prefs.music)stopMusic();
 paint();unlock();
 if(k==="effects"&&prefs.effects)play("tap");
});
for(const event of ["pointerdown","pointerup","touchend","click","keydown"]){
 document.addEventListener(event,()=>{if(!visual||ctx?.state!=="running")unlock();},{capture:true,passive:true});
}
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopMusic();stopEffects();}else setScene(scene,true);});
window.addEventListener("pagehide",()=>{stopMusic();stopEffects();});
window.addEventListener("pageshow",e=>{if(e.persisted)setScene(scene,true);});
paint();
window.QuizSound={setScene,play,unlock};
unlock();
})();
