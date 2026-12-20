(function(w){'use strict';
if(w.NPAchievements)return;const script=document.currentScript,asset=new URL('./',script?.src||location.href),C=w.NPAchievementCore,catalog=w.NPAchievementCatalog,KEY='np-achievements-v1',IDENTITY='np-achievement-identity-v1',STATS='np-achievement-stats-v1',API='https://puzzle-api.puzzle-hub-4826.workers.dev/api/achievements';
if(!C||!catalog)return;
const t=(text,params={})=>w.NPI18n?.t(text,undefined,params)||String(text).replace(/\{(\w+)\}/g,(a,k)=>params[k]??a),locale=()=>w.NPI18n?.get()||'ja';
function content(n){n.setAttribute('translate','no');n.lang='ja';return n;}
let host;try{if(parent!==w&&parent.NPAchievements)host=parent.NPAchievements;}catch{}
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('achievements.css',asset).href;document.head.append(css);
let state,storageError='',work=Promise.resolve(),screen={tab:'unknown',blocked:true},readyAt=0,toast=null,toastTimer=0,toastIds=[],batch=0,dialog=null,opener=null,refreshTimer=0,syncing=false,lastSync=0;
const readJSON=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}};
state=C.read(readJSON(KEY,null));let stats=readJSON(STATS,{});
function persist(next){try{localStorage.setItem(KEY,JSON.stringify(next));state=next;storageError='';w.dispatchEvent(new Event('np-achievements-change'));return true}catch{storageError='称号を保存できませんでした。空き容量を確認して再試行してください。';return false}}
function serial(fn){const run=()=>w.navigator.locks?w.navigator.locks.request('nanpure-achievements',fn):fn();const p=work.then(run,run);work=p.catch(()=>{});return p;}
async function hash(value){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}
function shape(p,game='sudoku'){if(game==='sudoku')return JSON.stringify([game,p.kind,p.n,p.puzzle,p.regions||null,p.linked||null,p.cages||null,p.thermos||null,p.arrows||null,p.lines||null,p.marks||null,p.constraints||null,p.links||null,p.steps||null,p.crosses||null,p.clues||null,p.kropkiMode||null,p.blockRows||null,p.blockCols||null]);if(game==='wado')return JSON.stringify([game,['top','left'].filter(k=>p.arms[k]).map(k=>p.arms[k]).sort(),['right','bottom'].filter(k=>p.arms[k]).map(k=>p.arms[k]).sort()]);return JSON.stringify([game,p.puzzle||p.grid||p.marks||p.id,p.weights||null,p.clues||null,p.level||null,p.n||p.size||null,p.rows||null,p.cols||null,p.area||null,p.symbols||null,p.variant||null]);}
const digests=new WeakMap();async function puzzleId(p,game){if(!p||typeof p!=='object')throw Error('puzzle');let d=digests.get(p);if(!d){d=new Map();digests.set(p,d)}if(!d.has(game))d.set(game,hash(shape(p,game)));return d.get(game);}
function capture(type,data={}){if(host)return host.capture(type,data);return serial(async()=>{const next=C.read(readJSON(KEY,state));let d={...data};if(d.puzzle){d.id=await puzzleId(d.puzzle,d.game||'sudoku');delete d.puzzle;}if(d.signature){d.id=await hash(d.signature);delete d.signature;}if(d.setSignature){d.setId=await hash(d.setSignature);delete d.setSignature;}const added=C.apply(next,catalog,type,d,Date.now());if(next.notification==='off')next.queue=[];if(!persist(next))return[];if(added.length){schedule();if(dialog)renderGallery();}return added;}).catch(()=>{storageError='称号の記録を保存できませんでした。';return[]});}
function safe(){if(host)return false;if(document.hidden||screen.blocked||!['home','challenge','gallery'].includes(screen.tab))return false;if(document.querySelector('dialog[open],.modal-wrap,[aria-modal="true"]'))return false;return true;}
function setScreen(value){if(host)return;const was=safe(),oldTab=screen.tab;screen={...value};if(!safe()){readyAt=0;batch=0;hideToast(true);}else if(!was){readyAt=Date.now()+1000;schedule();}if(value.tab==='home'&&oldTab!=='home')capture('ui',{action:'home'});}
function hideToast(requeue){clearTimeout(toastTimer);toast?.remove();toast=null;if(requeue&&toastIds.length)serial(()=>{const s=C.read(readJSON(KEY,state));s.queue=Array.from(new Set(toastIds.concat(s.queue)));persist(s);toastIds=[];});else toastIds=[];}
const rarity=['','コモン','アンコモン','レア','スーパーレア','エピック','レジェンド'];
function schedule(){if(host||refreshTimer)return;refreshTimer=setTimeout(()=>{refreshTimer=0;showNext();},1100);}
function showNext(){if(!safe()||Date.now()<readyAt||toast)return;state=C.read(readJSON(KEY,state));if(!state.queue.length)return;
if(state.notification==='off'){serial(()=>{const s=C.read(readJSON(KEY,state));s.queue=[];persist(s)});return;}
const ids=state.queue.slice(0,batch>=2||state.notification==='quiet'?state.queue.length:1);const x=catalog.rows.find(x=>x.id===ids[0]);if(!x)return;
serial(()=>{const s=C.read(readJSON(KEY,state));s.queue=s.queue.filter(x=>!ids.includes(x));if(!persist(s))return;toastIds=ids;if(!safe()){hideToast(true);return;}toast=document.createElement('div');toast.className='np-title-toast np-title-rare-'+x.rarity+(state.notification==='standard'&&!matchMedia('(prefers-reduced-motion: reduce)').matches?' moving':'');toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');const small=document.createElement('small'),strong=document.createElement('strong'),p=document.createElement('p');small.textContent=t('称号を獲得');strong.textContent=ids.length===1?x.name:t('新しい称号を{count}個獲得',{count:ids.length});if(ids.length===1)content(strong);p.textContent=ids.length===1?'R'+x.rarity+' '+t(rarity[x.rarity])+' · '+t('称号一覧に追加'):t('称号一覧で確認できます。');toast.append(small,strong,p);document.body.append(toast);batch++;toastTimer=setTimeout(()=>{hideToast(false);schedule();},4200);});}
function ownership(x){if(!Number.isInteger(x.total)||x.total<=0||!Number.isInteger(x.owners))return t('所持率：未集計');const p=x.owners/x.total*100;return t('所持率：{rate}（{owners} / {total}）',{rate:p>0&&p<.1?t('0.1％未満'):p.toFixed(1)+'%',owners:x.owners.toLocaleString(locale()),total:x.total.toLocaleString(locale())});}
function time(at,short=false){return t('{date}（日本時間）',{date:new Intl.DateTimeFormat(locale(),{timeZone:'Asia/Tokyo',...(short?{dateStyle:'medium',timeStyle:'medium'}:{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}).format(at)});}
function acquired(x){if(!x.earned)return t('未獲得');if(!Number.isFinite(x.at))return t('過去達成・日時不明');return time(x.at);}
let query='',filter='all',rare='all',category='all',sort='recent',page=0;const per=60;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=t(text);if(cls)n.className=cls;return n;}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
function select(label,options,value,change,named=false){const l=el('label',label),s=el('select');s.setAttribute('aria-label',label);for(const[v,t]of options){const o=named&&v!=='all'?content(el('option')):el('option',t);if(named&&v!=='all')o.textContent=t;o.value=v;o.selected=value===String(v);s.append(o)}s.addEventListener('change',()=>change(s.value));l.append(s);return l;}
let detailDialog=null;
function setNotification(value){if(!['standard','quiet','off'].includes(value))return Promise.resolve();return serial(()=>{const s=C.read(readJSON(KEY,state));s.notification=value;if(value==='off')s.queue=[];if(!persist(s))return;hideToast(false);if(dialog)renderGallery();schedule();});}
function openDetails(x){
 detailDialog?.close();const selected=x.id;const box=el('dialog',undefined,'np-title-details np-title-rare-'+x.rarity);detailDialog=box;box.setAttribute('aria-labelledby','np-title-detail-heading');
 const head=el('header'),name=content(el('h2'));name.id='np-title-detail-heading';name.textContent=x.name;head.append(name,button('閉じる',()=>box.close()));
 const body=el('div',undefined,'np-title-detail-body'),description=content(el('p',undefined,'np-title-description'));description.textContent=x.description;
 body.append(el('span','R'+x.rarity+' '+t(rarity[x.rarity]),'np-title-tag'),description);
 const chapter=content(el('p',undefined,'np-title-meta'));chapter.textContent=x.category;body.append(chapter);
 if(x.progress!==null){const p=el('progress');p.max=x.target;p.value=x.progress;p.setAttribute('aria-label',x.progress+' / '+x.target);body.append(p,el('p',x.progress.toLocaleString()+' / '+x.target.toLocaleString(),'np-title-meta'));}
 body.append(el('p',acquired(x),'np-title-date'));if(Number.isInteger(x.total)&&x.total>0)body.append(el('p',ownership(x),'np-title-meta'));
 box.append(head,body);box.addEventListener('close',()=>{box.remove();if(detailDialog===box)detailDialog=null;dialog?.querySelector('[data-title-id="'+selected+'"]')?.focus({preventScroll:true})});document.body.append(box);box.showModal();
 if(x.earned&&!state.flags['title-viewed:'+x.id])void serial(()=>{const s=C.read(readJSON(KEY,state));s.flags['title-viewed:'+x.id]=true;if(persist(s)&&dialog)renderGallery()});
}
// Preserve historical clears without suggesting a new on-screen challenge.
const printOnlyTitles=new Set(catalog.rows.filter(row=>{
 const m=/^clear:(?:normal:size|first-level:normal):(\d+)(?::|$)/.exec(row.rule);
 return m&&Number(m[1])>=49;
}).map(row=>row.id));
function galleryTitle(item){
 if(!printOnlyTitles.has(item.id))return item;
 return {...item,progress:null,name:item.name+'（旧称号）',
  description:'49×49以上は印刷専用になったため、現在は新たに獲得できません。以前の獲得条件は次のとおりです。 '+item.description};
}
function renderGallery(){
 if(!dialog)return;state=C.read(readJSON(KEY,state));const all=C.project(state,catalog,stats).map(galleryTitle),count=all.filter(x=>x.earned).length,unread=all.filter(x=>x.earned&&!state.flags['title-viewed:'+x.id]).length;
 dialog.replaceChildren();const head=el('header',undefined,'np-titles-head'),h=el('h2','称号一覧');h.id='np-titles-heading';head.append(h,button('閉じる',()=>dialog.close()));
 const body=el('div',undefined,'np-titles-body'),summary=el('div',undefined,'np-titles-summary');summary.append(el('strong',count+' / 1,000'));const progress=el('progress');progress.max=1000;progress.value=count;progress.setAttribute('aria-label',t('獲得した称号の数'));summary.append(progress,el('span',t('{percent}％収集',{percent:(count/10).toFixed(1)})));body.append(summary);
 const tabs=el('nav',undefined,'np-title-tabs');tabs.setAttribute('aria-label',t('表示'));
 const tabButtons=[];
 for(const[value,label,total]of [['earned','獲得済み',count],['new','新着',unread],['all','すべて',all.length],['near','もう少し',all.filter(x=>!x.earned&&x.progress>0&&x.progress/x.target>=.5).length]]){
  const b=button(label,()=>{filter=value;page=0;renderCards()});b.dataset.filter=value;b.append(el('small',String(total)));b.setAttribute('aria-pressed',String(filter===value));tabs.append(b);tabButtons.push(b);
 }body.append(tabs);
 const controls=el('div',undefined,'np-titles-controls'),searchLabel=el('label','称号を探す'),search=el('input');search.type='search';search.value=query;search.placeholder=t('名前・説明で検索');search.setAttribute('aria-label',t('称号を検索'));search.addEventListener('input',()=>{query=search.value;page=0;renderCards()});searchLabel.append(search);controls.append(searchLabel);
 const notification=el('label',undefined,'np-title-notification'),notify=el('input');notify.type='checkbox';notify.checked=state.notification!=='off';notify.setAttribute('aria-label',t('獲得通知'));notify.addEventListener('change',()=>void setNotification(notify.checked?'standard':'off'));notification.append(notify,el('span','獲得通知'));controls.append(notification);body.append(controls);
 const advanced=el('details',undefined,'np-title-advanced');advanced.append(el('summary','表示'));
 const filters=el('div',undefined,'np-title-filter-fields');filters.append(select('レア度',[['all','すべて'],...rarity.slice(1).map((x,i)=>[String(i+1),'R'+(i+1)+' '+t(x)])],rare,v=>{rare=v;page=0;renderCards()}),select('分野',[['all','すべて'],...Array.from(new Set(all.map(x=>x.category))).map(x=>[x,x])],category,v=>{category=v;page=0;renderCards()},true),select('並び順',[['recent','新しい獲得順'],['number','番号順'],['rarity','レア度順']],sort,v=>{sort=v;page=0;renderCards()}));advanced.append(filters);body.append(advanced);
 const grid=el('div',undefined,'np-title-grid'),status=el('p','', 'np-title-status'),pagination=el('nav',undefined,'np-title-pagination');pagination.setAttribute('aria-label',t('称号一覧のページ'));body.append(status,grid,pagination);
 const settings=el('details',undefined,'np-titles-settings');settings.append(el('summary','通知・所持率の設定'));settings.append(select('獲得通知',[['standard','通常：安全な画面で右下に表示'],['quiet','控えめ：まとめて表示'],['off','なし']],state.notification,v=>void setNotification(v)));
 const join=el('label'),check=el('input');check.type='checkbox';check.checked=state.participate;check.addEventListener('change',()=>serial(()=>{const s=C.read(readJSON(KEY,state));s.participate=check.checked;persist(s);if(s.participate)void sync(true)}));join.append(check,el('span','所持率の集計に参加する'));settings.append(join,el('p','集計に参加した保存データの所持率です。匿名の保存IDと獲得した称号の番号を送信します。名前や問題の内容は送りません。引き継いだIDは1件として集計します。','np-titles-note'),button('所持率を更新',()=>void sync(true)),el('p',stats.updatedAt?t('集計日時：{date}',{date:time(stats.updatedAt,true)}):'集計データはまだありません。','np-titles-note'));body.append(settings);
 const specimen=button('未獲得の展示枠',()=>capture('ui',{action:'empty-frame'}),'np-title-empty');specimen.setAttribute('aria-label',t('未獲得の展示枠を見る'));body.append(specimen);dialog.append(head,body);
 function renderCards(){
  let rows=all.filter(x=>(filter==='all'||filter==='earned'&&x.earned||filter==='new'&&x.earned&&!state.flags['title-viewed:'+x.id]||filter==='locked'&&!x.earned||filter==='near'&&!x.earned&&x.progress>0&&x.progress/x.target>=.5)&&(rare==='all'||String(x.rarity)===rare)&&(category==='all'||x.category===category)&&(!query||(x.name+' '+x.description).includes(query)));
  rows.sort((a,b)=>sort==='rarity'?b.rarity-a.rarity||a.id.localeCompare(b.id):sort==='recent'?Number(b.earned)-Number(a.earned)||(b.at||0)-(a.at||0)||a.id.localeCompare(b.id):a.id.localeCompare(b.id));const pages=Math.max(1,Math.ceil(rows.length/per));page=Math.min(page,pages-1);
  status.textContent=storageError?t(storageError):t('{count}件 · {page} / {pages}ページ',{count:rows.length,page:page+1,pages});for(const b of tabButtons)b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
  grid.replaceChildren();for(const x of rows.slice(page*per,(page+1)*per)){
   const card=button('',()=>openDetails(x),'np-title-card '+(x.earned?'earned':'locked')+' np-title-rare-'+x.rarity);card.dataset.titleId=x.id;card.setAttribute('aria-labelledby','np-title-name-'+x.id);
   const icon=el('span',x.earned?'✓':'◇','np-title-icon');icon.setAttribute('aria-hidden','true');const name=content(el('span',undefined,'np-title-name'));name.id='np-title-name-'+x.id;name.dataset.titleName='';name.textContent=x.name;
   card.append(icon,name,el('small','R'+x.rarity,'np-title-tag'));if(x.earned&&!state.flags['title-viewed:'+x.id])card.append(el('small','新着','np-title-new'));grid.append(card);
  }
  if(!rows.length)grid.append(el('p',count?'未獲得':'まだ白紙のコレクションです。いつものペースで遊んでみてください。','np-title-empty'));
  pagination.replaceChildren();const prev=button('前へ',()=>{page--;renderCards();dialog.scrollTop=0}),next=button('次へ',()=>{page++;renderCards();dialog.scrollTop=0});prev.disabled=page===0;next.disabled=page===pages-1;pagination.append(prev,el('span',(page+1)+' / '+pages),next);body.querySelector('.np-title-book')?.remove();if(page===pages-1)body.append(button('▱',()=>capture('ui',{action:'last-book'}),'np-title-book'));
 }
 renderCards();
}
function open(){if(host)return host.open();if(dialog?.open)return;opener=document.activeElement;filter=Object.keys(state.earned).length?'earned':'all';query='';page=0;dialog=el('dialog',undefined,'np-titles');dialog.setAttribute('aria-labelledby','np-titles-heading');dialog.addEventListener('close',()=>{detailDialog?.close();dialog.remove();dialog=null;opener?.focus?.({preventScroll:true});readyAt=Date.now()+1000;schedule()});document.body.append(dialog);renderGallery();dialog.showModal();capture('ui',{action:'gallery'});void sync(false);}
async function sync(force=false){if(host)return host.sync(force);if(syncing||!navigator.onLine||!safe()&&!dialog?.open||!force&&Date.now()-lastSync<300000)return;syncing=true;try{let response;state=C.read(readJSON(KEY,state));if(state.participate){let key=readJSON(IDENTITY,{})?.key;if(!/^[a-f0-9]{64}$/.test(key||'')){key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(IDENTITY,JSON.stringify({key}));}response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','X-Cloud-Key':key},body:JSON.stringify({version:1,owned:Object.keys(state.earned).filter(id=>catalog.rows.some(x=>x.id===id))})});}else response=await fetch(API);const value=await response.json();if(!response.ok||value.version!==1||!Number.isInteger(value.total)||typeof value.counts!=='object')throw Error();stats=value;localStorage.setItem(STATS,JSON.stringify(stats));lastSync=Date.now();if(dialog)renderGallery();}catch{if(dialog)dialog.querySelector('.np-title-status').textContent=t('所持率を更新できませんでした。保存済みの集計があれば表示しています。');}finally{syncing=false}}
function addEntry(container){if(!container||container.querySelector('[data-np-titles]'))return;const b=button('称号一覧',open,'np-titles-entry');b.dataset.npTitles='';if(container.closest('.designed-home'))b.dataset.homeTitle='';const small=el('small',Object.keys(state.earned).length+' / 1,000');b.append(small);container.append(b);}
w.NPAchievements={capture,open,setScreen,setNotification,sync,hash,puzzleId,shape,ready:()=>work,project:()=>C.project(C.read(readJSON(KEY,state)),catalog,stats),getState:()=>C.read(readJSON(KEY,state)),addEntry};
w.addEventListener('np-language-change',()=>{if(dialog)renderGallery();});
if(!host){document.addEventListener('visibilitychange',()=>{if(document.hidden){readyAt=0;hideToast(true)}else{readyAt=Date.now()+1000;schedule()}});w.addEventListener('storage',e=>{if(e.key===KEY){state=C.read(readJSON(KEY,state));if(state.notification==='off')hideToast(false);if(dialog)renderGallery();schedule()}});w.addEventListener('np-achievements-change',()=>{document.querySelectorAll('[data-np-titles] small').forEach(x=>x.textContent=Object.keys(state.earned).length+' / 1,000')});setInterval(()=>{if(toast&&!safe())hideToast(true);else if(!toast&&safe())schedule();},400);}
})(window);
