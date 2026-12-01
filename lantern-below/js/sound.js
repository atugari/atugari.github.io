(() => {
  'use strict';

  // Script-tag loading also works when a player opens an unpacked index.html directly.
  const scriptURL=document.currentScript?.src;
  const assets=scriptURL?new URL('../assets/',scriptURL):new URL('assets/',document.baseURI);
  const scenes=new Set(['home','game','boss','victory','defeat']);
  const pending=new Map(),packed=new Map(),decoded=new Map(),decoding=new Map(),retryAfter=new Map();
  const voices=new Set(),lastPlayed=new Map(),roundRobin=new Map();
  const effectLevels={
    slash:.81,hit:.89,metal:.85,hurt:1,death:.76,block:.98,dash:.73,flare:1,lance:.80,ward:.91,
    loot:.77,level:1,open:.88,boss:1,slam:1.11,ui:.31,confirm:.55,back:.40,step:.34,equip:.71,
    wispdeath:.77,wolfdeath:.80,cast:.68,ignite:.83,stairs:.83,bellWake:1.04
  };
  let prefs={music:true,sfx:true,volume:.8,musicGain:.85,sfxGain:.8};
  let ctx,output,musicBus,effectsBus,place='home',current,requested=null,changeTimer=0,generation=0;
  let nextProbe=0,unlocked=false,resuming=null,duckGain,duckUntil=0,duckFloor=.55;
  const limit=(n,d)=>Number.isFinite(Number(n))?Math.min(1,Math.max(0,Number(n))):d;
  const sceneBank=s=>s==='victory'||s==='defeat'?'endings':s;

  function register(name,regions,data){
    if(!['home','game','boss','endings','foley'].includes(name)||typeof data!=='string')return;
    packed.set(name,{regions,data});
  }
  function loadScript(name){
    if(packed.has(name))return Promise.resolve();
    if(pending.has(name))return pending.get(name);
    const task=new Promise((ok,no)=>{
      const script=document.createElement('script');script.async=true;
      script.src=new URL('audio-'+name+'.js',assets).href;
      script.onload=()=>{script.remove();packed.has(name)?ok():no(Error('音源にデータがありません'));};
      script.onerror=()=>{script.remove();no(Error('音源を読み込めませんでした'));};
      (document.head||document.documentElement).append(script);
    }).finally(()=>pending.delete(name));
    pending.set(name,task);return task;
  }
  function bank(name){
    if(decoded.has(name))return Promise.resolve(decoded.get(name));
    if(decoding.has(name))return decoding.get(name);
    if(performance.now()<(retryAfter.get(name)||0))return Promise.reject(Error('音源の再接続待ち'));
    const task=loadScript(name).then(async()=>{
      const data=packed.get(name);
      const chars=atob(data.data),bytes=new Uint8Array(chars.length);
      for(let i=0;i<chars.length;i++)bytes[i]=chars.charCodeAt(i);
      // Callback form supports older mobile Web Audio implementations too.
      const buffer=await new Promise((ok,no)=>ctx.decodeAudioData(bytes.buffer,ok,no));
      const result={buffer,regions:data.regions};
      if(name==='foley'||sceneBank(place)===name)decoded.set(name,result);
      return result;
    }).catch(e=>{retryAfter.set(name,performance.now()+2600);throw e;})
      .finally(()=>decoding.delete(name));
    decoding.set(name,task);return task;
  }
  function applyDuck(){
    if(!ctx||!duckGain)return;
    const g=duckGain.gain,t=ctx.currentTime,left=Math.max(0,(duckUntil-performance.now())/1000);
    if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(t);
    else {const value=g.value;g.cancelScheduledValues(t);g.setValueAtTime(value,t);}
    if(left<=.025){g.linearRampToValueAtTime(1,t+.075);return;}
    const attack=Math.min(.11,left*.20),hold=Math.max(attack,left-Math.min(.45,left*.4));
    g.linearRampToValueAtTime(duckFloor,t+attack);g.setValueAtTime(duckFloor,t+hold);
    g.linearRampToValueAtTime(1,t+left);
  }
  function duck(seconds=1.25,floor=.55){
    if(!Number.isFinite(seconds)||seconds<=0)return;
    const now=performance.now(),level=limit(floor,.55);
    duckFloor=duckUntil>now?Math.min(duckFloor,level):level;
    duckUntil=Math.max(duckUntil,now+Math.min(5,seconds)*1000);applyDuck();
  }
  function setGains(){
    if(!ctx)return;
    const now=ctx.currentTime;
    output.gain.setTargetAtTime(limit(prefs.volume,.8),now,.025);
    musicBus.gain.setTargetAtTime(prefs.music?limit(prefs.musicGain,.85):0,now,.025);
    effectsBus.gain.setTargetAtTime(prefs.sfx?limit(prefs.sfxGain,.8):0,now,.021);
  }
  function createContext(){
    if(ctx)return true;
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
    try{
      ctx=new Audio({latencyHint:'interactive'});
      output=ctx.createGain();musicBus=ctx.createGain();effectsBus=ctx.createGain();
      const guard=ctx.createDynamicsCompressor();
      guard.threshold.value=-5;guard.knee.value=5;guard.ratio.value=6;guard.attack.value=.004;guard.release.value=.14;
      duckGain=ctx.createGain();musicBus.connect(duckGain);duckGain.connect(guard);effectsBus.connect(guard);guard.connect(output);output.connect(ctx.destination);
      setGains();applyDuck();return true;
    }catch{return false;}
  }
  function discard(voice){
    try{voice.src.disconnect();voice.gain.disconnect();}catch{}
  }
  function fade(voice,seconds){
    if(!voice)return;
    const t=ctx.currentTime,g=voice.gain.gain;
    if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(t);
    else {const value=g.value;g.cancelScheduledValues(t);g.setValueAtTime(value,t);}
    g.linearRampToValueAtTime(0,t+seconds);
    try{voice.src.stop(t+seconds+.016);}catch{}
  }
  function silenceMusic(){
    generation++;requested=null;clearTimeout(changeTimer);changeTimer=0;
    const old=current;current=null;fade(old,.12);
  }
  function startMusic(){
    changeTimer=0;
    if(!ctx||ctx.state!=='running'||!prefs.music||document.hidden)return;
    if(current?.place===place||requested===place)return;
    const desired=place,serial=++generation;requested=desired;
    bank(sceneBank(desired)).then(({buffer,regions})=>{
      if(generation!==serial||place!==desired||!prefs.music||document.hidden||ctx.state!=='running')return;
      const old=current;
      const src=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
      src.buffer=buffer;src.connect(gain);gain.connect(musicBus);
      const ending=desired==='victory'||desired==='defeat';
      const [start,length]=ending?regions[desired]:[0,Math.min(buffer.duration,regions.duration)];
      src.loop=!ending;
      if(src.loop){src.loopStart=start;src.loopEnd=start+length;}
      const voice={place:desired,gain,src};current=voice;
      src.onended=()=>{discard(voice);};
      gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+(ending?.12:.40));
      if(ending)src.start(now,start,Math.min(buffer.duration-start,length));else src.start(now,start);
      fade(old,ending?.32:.44);
      for(const key of decoded.keys())if(key!=='foley'&&key!==sceneBank(desired))decoded.delete(key);
    }).catch(()=>{}).finally(()=>{if(generation===serial)requested=null;});
  }
  function schedule(){
    if(!ctx||!prefs.music||document.hidden||ctx.state!=='running'||current?.place===place||requested===place||changeTimer)return;
    changeTimer=setTimeout(startMusic,75);
  }
  function resume(){
    if(!ctx||document.hidden)return;
    if(ctx.state==='running'){schedule();return;}
    if(!resuming){try{resuming=Promise.resolve(ctx.resume()).then(()=>{applyDuck();schedule();}).catch(()=>{}).finally(()=>{resuming=null;});}catch{}}
  }
  function unlock(options){
    if(options)prefs=options;
    if(document.hidden||!createContext())return;
    unlocked=true;setGains();resume();
    if(prefs.sfx&&!decoded.has('foley')&&performance.now()>=nextProbe){
      nextProbe=performance.now()+2600;bank('foley').catch(()=>{});
    }
  }
  function set(options){
    if(options)prefs=options;
    setGains();if(!prefs.music)silenceMusic();
    if(unlocked)unlock(prefs);
  }
  function scene(name){
    if(!scenes.has(name))return;
    if(name!==place){place=name;generation++;requested=null;}
    schedule();
  }
  function visibility(){
    if(!ctx)return;
    if(document.hidden){
      generation++;requested=null;clearTimeout(changeTimer);changeTimer=0;
      for(const v of voices)fade(v,.012);
      try{ctx.suspend().catch(()=>{});}catch{}
    }else if(unlocked)resume();
  }
  function materialCue(name,detail){
    const kind=typeof detail==='string'?detail:(detail?.kind||detail?.material||detail?.targetKind);
    if(name==='hit'&&['metal','guard','boss','armor'].includes(kind))return 'metal';
    if(name==='death'&&kind==='wisp')return 'wispdeath';
    if(name==='death'&&kind==='hound')return 'wolfdeath';
    if(name==='floor')return 'open';
    if(name==='down')return 'hurt';
    return name;
  }
  function effect(name,options,detail){
    const cue=materialCue(name,detail);
    if(!Object.hasOwn(effectLevels,cue)||!ctx||!unlocked||!(options||prefs).sfx||document.hidden)return;
    if(ctx.state!=='running'){resume();}
    const now=performance.now();
    const gap=cue==='step'?105:cue==='ui'?45:cue==='slash'?47:cue==='death'?100:60;
    if(now-(lastPlayed.get(cue)??-1000)<gap)return;
    lastPlayed.set(cue,now);
    bank('foley').then(({buffer,regions})=>{
      if(!prefs.sfx||document.hidden||ctx.state!=='running'||performance.now()-now>550)return;
      const list=regions[cue];if(!list?.length)return;
      const count=roundRobin.get(cue)||0;roundRobin.set(cue,count+1);
      const [offset,duration]=list[count%list.length],src=ctx.createBufferSource(),gain=ctx.createGain();
      const intensity=cue==='step'?.10:cue==='ui'?.03:.055;
      src.buffer=buffer;src.playbackRate.value=1+(Math.random()-.5)*intensity;
      gain.gain.value=effectLevels[cue];src.connect(gain);gain.connect(effectsBus);
      const v={src,gain};src.onended=()=>{voices.delete(v);discard(v);};
      if(voices.size>=16){const oldest=voices.values().next().value;voices.delete(oldest);fade(oldest,.024);}
      voices.add(v);src.start(0,offset,Math.min(duration,buffer.duration-offset));
    }).catch(()=>{});
  }
  globalThis.LanternSound={unlock,set,scene,effect,visibility,duck,_bank:register};
})();
