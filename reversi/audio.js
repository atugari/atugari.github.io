// The original lobby hosts these recordings. Keep the board playable if media is unavailable.
window.ReversiAudio=(()=>{
  'use strict';
  const base='https://osero.puzzle-hub-4826.workers.dev/assets/';
  const $=id=>document.getElementById(id),panel=$('soundPanel'),status=$('soundStatus');
  const key='reversi-audio-v1',T=window.PareTable;
  const prefs={bgmTrack:'yume',placeSe:'goisi',bgmOn:true,seOn:true,bgmVol:50,seVol:80};
  const saved=T.read(key,{});
  for(const [k,v] of Object.entries(prefs)){
    const value=saved?.[k];
    if(typeof value!==typeof v)continue;
    if(typeof v==='string'&&![...$(k).options].some(o=>o.value===value))continue;
    if(typeof v==='number'&&!(Number.isInteger(value)&&value>=0&&value<=100))continue;
    prefs[k]=value;
  }
  const sounds=new Map();
  let inGame=false,preview=false,pageAway=false,flipTimer,winTimer;
  const usable=()=>!pageAway&&!document.hidden;
  const volume=part=>prefs[part+'Vol']/100;
  const enabled=part=>prefs[part+'On']&&volume(part)>0;
  function track(id){
    const file=id==='bgm'?'bgm-'+prefs.bgmTrack:id==='place'?'se-place-'+prefs.placeSe:'se-'+id;
    const src=base+file+'.mp3';
    let a=sounds.get(id);
    if(!a){
      a=new Audio();
      a.preload='auto';
      a.loop=id==='bgm';
      if(a.loop){
        for(const ev of ['playing','pause','error'])a.addEventListener(ev,showPreview);
      }
      sounds.set(id,a);
    }
    a.volume=volume(id==='bgm'?'bgm':'se');
    if(a.src!==src||a.error)a.src=src;
    return a;
  }
  function showPreview(){
    const playing=sounds.get('bgm')?.paused===false;
    $('previewMusic').textContent=playing?'停止':'試聴';
    $('previewMusic').setAttribute('aria-label',playing?'BGMを一時停止':'BGMを試聴');
  }
  function play(a){
    a.play()?.catch(e=>{
      if(e.name==='AbortError'||!panel.open||!usable())return;
      status.textContent=e.name==='NotAllowedError'?'試聴を押すと再生できます。':'音を読み込めませんでした。もう一度試聴してください。';
    });
  }
  function music(){
    if(!usable()||!enabled('bgm')||!(panel.open?preview:inGame)){
      sounds.get('bgm')?.pause();
    }else{
      const a=track('bgm');
      if(a.paused)play(a);
    }
    showPreview();
  }
  function effect(id){
    if(!usable()||!enabled('se'))return;
    const a=track(id);
    if(a.currentTime)a.currentTime=0;
    play(a);
  }
  function clearEffects(){
    clearTimeout(flipTimer);
    clearTimeout(winTimer);
    for(const [k,a] of sounds)if(k!=='bgm')a.pause();
  }
  function move(win=false){
    if(!inGame||!usable()||!enabled('se'))return;
    clearTimeout(flipTimer);clearTimeout(winTimer);
    effect('place');
    flipTimer=setTimeout(()=>effect('flip'),120);
    if(win)winTimer=setTimeout(()=>effect('win'),430);
  }
  // Allow each delayed effect to play on mobile browsers requiring a gesture
  // per element. Pause synchronously before the element can emit any audio.
  function prepareEffects(){
    if(!usable()||!enabled('se'))return;
    for(const id of ['place','flip','win']){
      const a=track(id);
      if(!a.paused)continue;
      a.play()?.catch(()=>{});
      a.pause();
    }
  }
  function enter(){
    inGame=true;
    music();
    prepareEffects();
  }
  function leave(){
    inGame=false;clearEffects();music();
  }
  function render(){
    for(const part of ['bgm','se']){
      const toggle=$(part+'On'),slider=$(part+'Vol'),on=prefs[part+'On'];
      toggle.setAttribute('aria-pressed',String(on));
      toggle.textContent=on?'オン':'オフ';
      slider.value=String(prefs[part+'Vol']);
      slider.setAttribute('aria-valuetext',slider.value+'%');
      slider.nextElementSibling.value=slider.value+'%';
    }
    $('bgmTrack').value=prefs.bgmTrack;
    $('placeSe').value=prefs.placeSe;
    $('previewMusic').disabled=!enabled('bgm');
    $('previewLevel').hidden=enabled('se');
    showPreview();
  }
  function update(){
    status.textContent=T.save(key,prefs)?'':'この画面を閉じるまで設定を使えます。';
    render();
    if(!enabled('se'))clearEffects();
    for(const [k,a] of sounds)a.volume=volume(k==='bgm'?'bgm':'se');
    music();
  }
  for(const part of ['bgm','se']){
    const toggle=$(part+'On'),slider=$(part+'Vol');
    toggle.onclick=()=>{
      const k=part+'On';prefs[k]=!prefs[k];
      if(part==='bgm')preview=prefs[k];
      update();
      if(part==='se'&&prefs[k]){prepareEffects();effect('place')}
    };
    slider.oninput=()=>{
      prefs[part+'Vol']=Number(slider.value);
      if(part==='bgm')preview=true;
      update();
    };
    if(part==='se')slider.onchange=()=>effect('place');
  }
  $('bgmTrack').onchange=e=>{prefs.bgmTrack=e.target.value;preview=true;update()};
  $('placeSe').onchange=e=>{prefs.placeSe=e.target.value;update();effect('place')};
  $('previewMusic').onclick=()=>{status.textContent='';preview=sounds.get('bgm')?.paused!==false;music()};
  for(const id of ['Place','Flip','Win'])$('preview'+id).onclick=()=>{
    status.textContent='';clearEffects();
    // As in the lobby, only an explicit preview overrides mute.
    const a=track(id.toLowerCase());
    if(!enabled('se'))a.volume=.8;
    if(a.currentTime)a.currentTime=0;
    play(a);
  };
  for(const b of document.querySelectorAll('[data-sound]'))b.onclick=()=>{
    preview=inGame;status.textContent='';render();
    panel.showModal();panel.scrollTop=0;
  };
  panel.addEventListener('close',()=>{
    preview=false;
    if(!inGame||!enabled('se'))clearEffects();
    music();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearEffects();music()});
  window.addEventListener('pagehide',()=>{pageAway=true;clearEffects();music()});
  window.addEventListener('pageshow',()=>{pageAway=false;music()});
  // A browser can require a new gesture after returning from another app.
  function retry(){if(inGame&&!panel.open&&sounds.get('bgm')?.paused)music()}
  document.addEventListener('click',retry,true);
  document.addEventListener('keydown',retry,true);
  render();
  return {enter,leave,move,clearEffects};
})();
