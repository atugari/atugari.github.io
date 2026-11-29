(()=>{'use strict';
const frame=document.getElementById('game'),status=document.getElementById('status'),game=document.body.dataset.game;
const targets={shirupure:'shirupure.html',wado:'wado-play.html',crossword:'crossword.html',cross:'index.html',tenbin:'tenbin.html',paths:'index.html',studio:'index.html',workshop:'index.html','magic-square':'magic-square.html'};
let timer,attempts=0,initialized=false,base='';
function fail(){status.hidden=false;status.replaceChildren(document.createTextNode('読み込めませんでした。通信を確認して、'));
 const retry=document.createElement('button');retry.type='button';retry.textContent='もう一度読み込む';retry.onclick=()=>location.reload();status.append(retry,document.createTextNode('。保存済みの記録はそのままです。'));frame.hidden=true;}
function launch(w){
 if(!['cross','paths','studio','workshop'].includes(game))return true;
 if(!w.NanpureAppTest||!w.NPWebsiteTool||!w.NPPrototype)return false;
 if(game==='cross'){
  w.NPWebsiteTool('open-notebook');const b=w.document.createElement('button');b.type='button';b.dataset.action='pick-kind';b.dataset.kind='cross';b.hidden=true;w.document.getElementById('app').append(b);b.click();b.remove();
  if(w.NanpureAppTest.getConfig().kind!=='cross')throw Error('rule');
 }else{
  w.NPWebsitePrototype();if(game!=='workshop'){
   const button=w.document.querySelector('[data-proto="category"][data-page="'+(game==='paths'?'paths':'rooms')+'"]');if(!button)throw Error('page');button.click();
  }
 }
 return true;
}
function wire(w){
 const d=w.document;if(d.documentElement.dataset.pareEntry)return;d.documentElement.dataset.pareEntry=game;
 if(game==='wado'){const st=w.document.createElement('style');st.textContent='.play-header .back,.play-header strong{display:none!important}.play-header .header-tools{margin-left:auto}#play-settings label:has(>#play-count),#play-settings label:has(>#play-size){display:none!important}.setting-shortcut{display:none!important}.setting-shortcut{border:1px solid #acbdb0!important;background:#fffefa!important;border-radius:12px;padding:11px 15px;min-height:48px;color:#285849;justify-content:space-between;font-size:.92em}';(w.document.head||w.document.documentElement).append(st);for(const id of['play-count','play-size']){const sel=w.document.getElementById(id),lab=sel&&sel.closest('label');if(lab)lab.style.display='none'}}
 const levelNames=['とても簡単','かなり簡単','簡単','少し簡単','普通','少し難しい','難しい','かなり難しい','とても難しい','激ムズ'];
 const renameLevels=()=>{const sel=w.document.getElementById('play-level');if(!sel||!sel.options.length)return false;[...sel.options].forEach((o,i)=>{if(levelNames[i])o.textContent=(i+1)+' · '+levelNames[i]});return true};
 const pd=w.document;
 const panelTitle=pd.createElement('div');panelTitle.id='pare-level-panel';panelTitle.style.cssText='display:grid;margin:10px 0 18px;gap:8px';
 const panelGame=pd.createElement('div');panelGame.id='pare-level-panel-game';panelGame.style.cssText='display:none;margin:10px 0 18px;gap:8px';
 const markPanel=p=>{const sel=pd.getElementById('play-level');for(const b of p.children){const on=!!sel&&b.dataset.level===sel.value;b.style.background=on?'#dcefe2':'';b.style.borderColor=on?'#285849':''}};
 const markAll=()=>{markPanel(panelTitle);markPanel(panelGame)};
 const chooseLevel=v=>{const sel=pd.getElementById('play-level');if(!sel)return;sel.value=v;sel.dispatchEvent(new w.Event('change',{bubbles:true}));markAll()};
 const fillPanel=(p,onPick)=>{if(p.childElementCount)return;const sel=pd.getElementById('play-level');if(!sel)return;for(const o of sel.options){const b=pd.createElement('button');b.type='button';b.dataset.level=o.value;b.textContent=o.textContent;b.style.cssText='width:100%;text-align:left';b.addEventListener('click',()=>onPick(o.value));p.append(b)}};
 const startNew=()=>{const a=pd.getElementById('play-start'),b=pd.getElementById('play-new-welcome');if(a&&!a.hidden)a.click();else if(b&&!b.hidden)b.click()};
 const setupPanel=()=>{if(!renameLevels())return false;const sc=pd.querySelector('.setting-shortcut');if(!sc||panelTitle.isConnected)return false;sc.after(panelTitle);fillPanel(panelTitle,v=>{chooseLevel(v);startNew()});fillPanel(panelGame,v=>{chooseLevel(v);panelGame.style.display='none'});markAll();return true};
 if(!setupPanel()){const iv=setInterval(()=>{if(setupPanel())clearInterval(iv)},300);setTimeout(()=>clearInterval(iv),20000)}
 pd.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-play-settings]');if(!t)return;e.preventDefault();e.stopPropagation();if(t.classList.contains('setting-shortcut'))return;if(panelGame.style.display!=='none'){panelGame.style.display='none';return}const gt=pd.querySelector('.game-top');if(gt)gt.after(panelGame);panelGame.style.display='grid'},true);
 // All game links back to the old notebook now return to the public hub.
 d.addEventListener('click',e=>{
  const b=e.target.closest?.('a,button');if(!b)return;
  const action=b.dataset.action||b.dataset.act||b.dataset.proto;
  const proto=w.NPPrototype?.getRoute?.();
  const atPrototypeRoot=proto&&!proto.id&&((game==='paths'&&proto.page==='paths')||(game==='studio'&&proto.page==='rooms')||(game==='workshop'&&proto.page==='menu'));
  if(b.dataset.proto==='back'&&atPrototypeRoot){e.preventDefault();e.stopImmediatePropagation();saveAndGo('/plaza.html');return}
  if(b.tagName==='A'){
   const url=new URL(b.getAttribute('href')||'',w.location.href);
   if(url.origin===location.origin&&[base+'index.html','/plaza.html'].includes(url.pathname)){
    e.preventDefault();e.stopImmediatePropagation();saveAndGo('/plaza.html');return;
   }
  }
  if(action==='exit'){e.preventDefault();e.stopImmediatePropagation();saveAndGo('/plaza.html');return}
  if(game==='cross'&&['home','hub','open-notebook'].includes(action)){
   e.preventDefault();e.stopImmediatePropagation();void Promise.resolve(w.appPause?.()).then(()=>{initialized=false;ready()});
  }
 },true);
 function labels(){const translated=w.NPI18n?.t('‹ パレあそび')||'‹ パレあそび';d.querySelectorAll('[data-action="exit"]').forEach(b=>{b.setAttribute('data-i18n-skip','');if(b.textContent!==translated)b.textContent=translated});d.querySelectorAll('a[href]').forEach(a=>{const url=new URL(a.getAttribute('href'),w.location.href);if(url.origin!==location.origin||![base+'index.html','/plaza.html'].includes(url.pathname))return;a.setAttribute('data-i18n-skip','');if(a.getAttribute('href')!=='/plaza.html')a.setAttribute('href','/plaza.html');if(a.textContent!==translated)a.textContent=translated;if(a.getAttribute('aria-label')!==(w.NPI18n?.t('パレあそびに戻る')||'パレあそびに戻る'))a.setAttribute('aria-label',w.NPI18n?.t('パレあそびに戻る')||'パレあそびに戻る')});}
 let queued=false;new w.MutationObserver(()=>{if(queued)return;queued=true;w.requestAnimationFrame(()=>{queued=false;labels()})}).observe(d.body,{childList:true,subtree:true});labels();w.addEventListener('np-language-change',labels);window.NPReadingTools?.sync();
 if(game==='crossword'){
  // One scroll for the whole page: on the game's flow screens (home,
  // saved list, print preview) stretch the frame to the child document's
  // height so the child never scrolls on its own and a flick no longer
  // stops at the frame's edge. The play screen is sized to the visible
  // area by the game itself (body.cw-playing), so it keeps the shell's
  // fixed height. An open dialog also returns to the fixed height so
  // the dialog stays inside the visible area.
  let savedScroll=null,wasPlaying=false;
  const frameTop=()=>Math.max(0,frame.getBoundingClientRect().top+window.scrollY);
  const apply=()=>{
   const playing=d.body.classList.contains('cw-playing');
   const dialogOpen=!!d.querySelector('dialog[open]');
   if(playing&&!wasPlaying){savedScroll=null;window.scrollTo(0,frameTop())}
   wasPlaying=playing;
   if(playing||dialogOpen){
    if(!playing&&dialogOpen&&savedScroll===null)savedScroll=window.scrollY;
    if(frame.style.height)frame.style.height='';
    if(!playing&&dialogOpen)window.scrollTo(0,frameTop());
    return;
   }
   const h=Math.ceil(d.body.getBoundingClientRect().height);
   if(h>40)frame.style.height=h+'px';
   if(savedScroll!==null){const y=savedScroll;savedScroll=null;window.scrollTo(0,y)}
  };
  let cwQueued=false;const queueApply=()=>{if(cwQueued)return;cwQueued=true;w.requestAnimationFrame(()=>{cwQueued=false;apply()})};
  new w.MutationObserver(queueApply).observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','class']});
  if(w.ResizeObserver)new w.ResizeObserver(queueApply).observe(d.body);
  window.addEventListener('resize',queueApply);
  window.addEventListener('beforeprint',()=>{frame.style.height=''});
  window.addEventListener('afterprint',queueApply);
  apply();
 }
 const oldBack=w.appBack;if(oldBack)w.appBack=()=>{
  const screen=w.ShirupureCourse?.getScreen?.()||w.NPTenbin?.getScreen?.()||w.NPCrossword?.getScreen?.();
  if(screen==='home')saveAndGo('/plaza.html');else oldBack();
 };
 if(game==='cross'){
  const style=d.createElement('style');style.textContent='[data-kind]:not([data-kind="cross"]),[data-web-kind]:not([data-web-kind="cross"]){display:none!important}';d.head.append(style);
 }
}
async function saveAndGo(url){try{const saved=await frame.contentWindow?.appPause?.();if(saved===false)throw Error();await frame.contentWindow?.NPStorage?.flush?.();location.assign(url)}catch{status.hidden=false;status.textContent='途中の状態を保存できませんでした。画面を閉じる前に保存を確認してください。'}}
function ready(){try{
 const w=frame.contentWindow;if(!w||w.location.href==='about:blank')return;
 if(!w.document.querySelector('main'))throw Error('document');
 if(!initialized){if(!launch(w)){if(++attempts<150){timer=setTimeout(ready,200);return}throw Error('startup')}initialized=true}
 wire(w);status.hidden=true;frame.hidden=false;
 }catch{fail()}}
frame.addEventListener('load',()=>{clearTimeout(timer);attempts=0;ready()});
document.querySelector('[data-hub]')?.addEventListener('click',e=>{e.preventDefault();void saveAndGo('/plaza.html')});
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
 if(e.data?.type==='np-notebook-playing')(window.NPSiteAudio||frame.contentWindow.NPSiteAudio)?.setActive(!!e.data.playing);
 if(e.data?.type==='np-site-open'&&e.data.panel==='audio')showAudio();
 if(e.data?.type==='np-notebook-route')onRoute(e.data.key,!!e.data.freshDocument,e.data.intent);
});
// Browser Back steps back through the game's screens: the child posts
// its route on every screen change, and one Back press is one appBack.
let routeStack=[],routeDepth=-1,syncingHistory=false;
try{history.replaceState({pz:0},'')}catch{}
function onRoute(key,fresh,intent){
 if(fresh||routeDepth<0){routeStack=[key];routeDepth=0;try{history.replaceState({pz:0},'')}catch{}return}
 if(key===routeStack[routeDepth])return;
 const ix=routeStack.indexOf(key);
 if(intent==='back'||(ix>=0&&ix<routeDepth)){
  if(ix<0){routeStack=[key];routeDepth=0;try{history.replaceState({pz:0},'')}catch{}return}
  const delta=ix-routeDepth;routeStack.length=ix+1;routeDepth=ix;
  if(delta<0){syncingHistory=true;history.go(delta)}
  return;
 }
 routeStack.length=routeDepth+1;routeStack.push(key);routeDepth++;
 try{history.pushState({pz:routeDepth},'')}catch{}
}
window.addEventListener('popstate',e=>{
 if(syncingHistory){syncingHistory=false;return}
 const target=e.state&&typeof e.state.pz==='number'?e.state.pz:null;
 if(target===null||target>=routeDepth)return;
 routeDepth=target;routeStack.length=target+1;
 frame.contentWindow?.appBack?.();
 // If appBack only closed a sub-step inside the same screen, the route
 // key does not change and no route message arrives. Re-arm one history
 // step so the next Back press keeps stepping instead of leaving.
 setTimeout(()=>{
  try{
   const w=frame.contentWindow;if(!w||w.location.href==='about:blank')return;
   const route=w.NPTenbin?.getScreen?.()||w.NPCrossword?.getScreen?.()||w.ShirupureCourse?.getScreen?.()||w.document.body?.dataset?.screen||'home';
   const key=w.location.pathname+':'+route;
   if(key===routeStack[routeDepth])return;
   if(routeStack.indexOf(key)>=0)return;
   routeStack.length=routeDepth+1;routeStack.push(key);routeDepth++;
   history.pushState({pz:routeDepth},'');
  }catch{}
 },450);
});
const audioDialog=document.createElement('dialog');audioDialog.className='audio-dialog';audioDialog.setAttribute('aria-label','音の設定');document.body.append(audioDialog);
function showAudio(){
 const a=window.NPSiteAudio||frame.contentWindow?.NPSiteAudio;if(!a)return;const p=a.get();
 audioDialog.innerHTML='<form method="dialog"><h2>音の設定</h2><label><input data-audio="music" type="checkbox" '+(p.music?'checked':'')+'> BGM</label><label>BGM音量 <input data-audio="musicVolume" type="range" min="0" max="100" value="'+p.musicVolume+'"></label><label>曲 <select data-audio="track">'+['cozy-puzzle-1','cozy-puzzle-2','cozy-puzzle-3','magic-puzzle-1'].map((t,i)=>'<option value="'+t+'" '+(p.track===t?'selected':'')+'>BGM '+(i+1)+'</option>').join('')+'</select></label><label><input data-audio="effects" type="checkbox" '+(p.effects?'checked':'')+'> 効果音</label><label>効果音量 <input data-audio="effectsVolume" type="range" min="0" max="100" value="'+p.effectsVolume+'"></label><label>効果音 <select data-audio="style">'+['paper','soft','glass'].map(t=>'<option value="'+t+'" '+(p.style===t?'selected':'')+'>'+({paper:'紙',soft:'やわらか',glass:'ガラス'}[t])+'</option>').join('')+'</select></label><p data-audio-status role="status"></p><div class="audio-actions"><button type="button" data-preview>BGMを試聴</button><button type="button" data-effect>効果音を試聴</button><button>閉じる</button></div></form>';
 audioDialog.querySelectorAll('[data-audio]').forEach(el=>el.addEventListener('input',()=>{a.unlock();a.set({[el.dataset.audio]:el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value})}));
 audioDialog.querySelector('[data-preview]').onclick=()=>a.preview(!a.isPreview());audioDialog.querySelector('[data-effect]').onclick=()=>{a.unlock();a.effect('input',true)};
 if(!audioDialog.open)audioDialog.showModal();
}
audioDialog.addEventListener('close',()=>(window.NPSiteAudio||frame.contentWindow?.NPSiteAudio)?.preview(false));document.querySelector('[data-sound]')?.addEventListener('click',showAudio);
async function open(){try{
 const response=await fetch('/nanpure/version.json',{cache:'no-store'});if(!response.ok)throw Error('version');const {version}=await response.json();
 if(!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(version)||!targets[game])throw Error('version');base='/nanpure/releases/'+version+'/notebook/';
 const audio=document.createElement('script');audio.src='/nanpure/releases/'+version+'/site-audio.js';await new Promise(resolve=>{audio.onload=audio.onerror=resolve;document.head.append(audio)});
 if(game==='wado'){try{const raw=localStorage.getItem('np-wado-v1');if(raw){const d=JSON.parse(raw);if(d&&d.preferences&&(d.preferences.wordCount!==4||d.preferences.uiSize!=='normal')){d.preferences.wordCount=4;d.preferences.uiSize='normal';localStorage.setItem('np-wado-v1',JSON.stringify(d))}}}catch{}}
  frame.src=base+targets[game];
 }catch{fail()}}
open();
})();
