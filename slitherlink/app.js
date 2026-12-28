import {starterPuzzle} from './starter.js';
import {checkSolution,checkVariantSolution} from './checker.mjs';
import {apiConfig} from './api-config.js';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const V1KEY='loop-slitherlink-v1', V2KEY='loop-slitherlink-v2';
const names={easy:'やさしい',normal:'ふつう',hard:'難しい',expert:'超難問'};
const tiles={square:'正方形',triangle:'三角形',hexagon:'六角形'};
const shapeNames={rectangle:'長方形',clipped:'四隅カット','l-shape':'L字'};
const ruleNames={classic:'数字',parity:'数字＋偶奇',checkpoints:'数字＋通過点'};
const STD_COUNT={easy:10,normal:10,hard:8,expert:6};
const VAR_COUNT={easy:6,normal:6,hard:6,expert:4};

/* ---------- 組み合わせ（大きさ×難易度×アレンジ） ---------- */
function comboKey(c){return c.kind==='std'?`std-${c.width}x${c.height}-${c.difficulty}`:`var-${c.tiling}-${c.shape}-${c.rule}-${c.width}x${c.height}-${c.difficulty}`;}
function comboCount(c){return (c.kind==='std'?STD_COUNT:VAR_COUNT)[c.difficulty];}
function comboTitle(c){const base=`${c.width} × ${c.height} ${names[c.difficulty]}`;return c.kind==='std'?`スリザーリンク ${base}`:`スリザーリンク（${tiles[c.tiling]}・${shapeNames[c.shape]}・${ruleNames[c.rule]}） ${base}`;}
function comboOfPuzzle(p){if(p.version===1)return {kind:'std',width:p.width,height:p.height,difficulty:p.difficulty,tiling:'square',shape:'rectangle',rule:'classic'};return {kind:'var',width:p.width,height:p.height,difficulty:p.difficulty,tiling:p.tiling,shape:p.shape,rule:p.rule};}
function comboFromBtn(b){const d=b.dataset;if(d.kind==='std')return {kind:'std',width:Number(d.w),height:Number(d.h),difficulty:d.level,tiling:'square',shape:'rectangle',rule:'classic'};return {kind:'var',width:6,height:5,difficulty:d.level,tiling:d.tiling,shape:d.shape,rule:d.rule};}

/* ---------- 盤面の正規化（従来通り） ---------- */
function normalize(p){if(p.version===2)return p;const {width:w,height:h}=p,points=[],edges=[],cells=[],polygons=[];for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)points.push([x,y]);for(let y=0;y<=h;y++)for(let x=0;x<w;x++)edges.push([y*(w+1)+x,y*(w+1)+x+1]);for(let y=0;y<h;y++)for(let x=0;x<=w;x++)edges.push([y*(w+1)+x,(y+1)*(w+1)+x]);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*(w+1)+x,v=w*(h+1)+y*(w+1)+x;polygons.push([i,i+1,i+w+2,i+w+1]);cells.push([y*w+x,v+1,(y+1)*w+x,v]);}return {...p,points,edges,cells,polygons,checkpoints:[],tiling:'square',shape:'rectangle',rule:'classic'};}
function edgeCount(p){return normalize(p).edges.length;}
function freshProg(p){return {s:Array(edgeCount(p)).fill(0),h:[],f:[],e:0,c:false};}
function fingerprint(p){return JSON.stringify([p.version,p.width,p.height,p.tiling||'',p.shape||'',p.rule||'',p.clues,p.points||0,p.edges||0]);}

/* ---------- 保存（組み合わせごとに、問題一式と途中経過を残す） ---------- */
let store={combos:{},last:null}, storageOK=true;
function persist(){try{localStorage.setItem(V2KEY,JSON.stringify(store));}catch{storageOK=false;}}
function loadStore(){
  try{const raw=localStorage.getItem(V2KEY);if(raw){const d=JSON.parse(raw);if(d&&typeof d==='object'&&d.combos){store=d;return;}}}catch{}
  /* 旧形式（1問だけの保存）からの移行：その問題を、その組み合わせの1問目として引き継ぐ */
  try{const raw=localStorage.getItem(V1KEY);if(!raw)return;const d=JSON.parse(raw);
    if(!d.puzzle||![1,2].includes(d.puzzle.version)||!Array.isArray(d.state))return;
    const c=comboOfPuzzle(d.puzzle), k=comboKey(c);
    const prog=(d.state.length===edgeCount(d.puzzle)&&d.state.every(v=>[0,1,2].includes(v)))
      ? {s:d.state,h:Array.isArray(d.history)?d.history:[],f:Array.isArray(d.future)?d.future:[],e:Number.isFinite(d.elapsed)&&d.elapsed>=0?d.elapsed:0,c:!!d.complete}
      : freshProg(d.puzzle);
    store.combos[k]={c,set:[d.puzzle],prog:[prog],cur:0};store.last=k;persist();
  }catch{}
}

/* ---------- 進行中の状態 ---------- */
let combo=null, entry=null, curIdx=0;
let puzzle=null, model=null, state=[], history=[], future=[];
let mode='cycle', elapsed=0, since=0, complete=false, busy=false, zoomLevel=1;
let request=null, cancelled=false;
function milliseconds(){return elapsed+(since?Date.now()-since:0);}
function clock(){const sec=Math.floor(milliseconds()/1000);$('timer').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
function message(text,kind=''){const m=$('message');m.textContent=text;m.className='msg play-msg'+(kind?' '+kind:'');}
function titleMessage(text){$('title-msg').textContent=text;}
function curProg(){return entry?entry.prog[curIdx]:null;}
function syncProg(){const pr=curProg();if(!pr)return;pr.s=state;pr.h=history;pr.f=future;pr.e=milliseconds();pr.c=complete;}
function save(){if(!entry)return;syncProg();entry.cur=curIdx;store.last=comboKey(combo);persist();if(!storageOK)message('この環境では途中保存ができません。ページを閉じる前にご注意ください。','error');}
function controls(){for(const id of ['reset','check']){const b=$(id);if(b)b.disabled=!puzzle||busy||complete;} $('undo').disabled=busy||complete||!history.length;$('redo').disabled=busy||complete||!future.length;}
function setBusy(value){busy=value;$('loading').hidden=!value;$('cancel').hidden=!value;controls();}

/* ---------- 盤面の描画（従来通り） ---------- */
function node(tag,attrs,parent=$('board')){const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n;}
function draw(){zoomLevel=1;updateZoom();model=normalize(puzzle);const svg=$('board');svg.dataset.tiling=model.tiling;svg.replaceChildren();const minX=Math.min(...model.points.map(p=>p[0])),minY=Math.min(...model.points.map(p=>p[1]));const pts=model.points.map(([x,y])=>[(x-minX)*56+30,(y-minY)*56+30]),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);svg.setAttribute('viewBox',`0 0 ${Math.max(...xs)+30} ${Math.max(...ys)+30}`);$('empty').hidden=true;svg.removeAttribute('hidden');
 const base=node('g',{}),marks=node('g',{}),labels=node('g',{}),dots=node('g',{}),hits=node('g',{});
 model.edges.forEach(([a,b],i)=>{const [x1,y1]=pts[a],[x2,y2]=pts[b];node('line',{x1,y1,x2,y2,class:'grid-line'},base);const group=node('g',{id:'mark'+i},marks);node('line',{x1,y1,x2,y2,class:'edge-line'},group);const x=(x1+x2)/2,y=(y1+y2)/2;node('path',{d:`M${x-4},${y-4}l8,8m0,-8l-8,8`,class:'edge-cross'},group);const hit=node('rect',{x:0,y:-10,width:Math.max(1,Math.hypot(x2-x1,y2-y1)),height:20,transform:`translate(${x1} ${y1}) rotate(${Math.atan2(y2-y1,x2-x1)*180/Math.PI})`,class:'hit',tabindex:0,role:'button','aria-label':`辺 ${i+1}`},hits);hit.addEventListener('click',()=>move(i));hit.addEventListener('contextmenu',e=>{e.preventDefault();move(i,true);});hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();move(i,e.shiftKey);}});});
 model.polygons.forEach((poly,i)=>{const clue=puzzle.clues[i];if(clue===null)return;const center=poly.reduce((sum,v)=>[sum[0]+pts[v][0]/poly.length,sum[1]+pts[v][1]/poly.length],[0,0]);const t=node('text',{x:center[0],y:center[1],class:'clue'+(typeof clue==='string'?' parity':'')},labels);t.textContent=clue==='even'?'偶':clue==='odd'?'奇':clue;});
 pts.forEach(([cx,cy],i)=>{if(model.checkpoints.includes(i))node('circle',{cx,cy,r:7,class:'checkpoint'},dots);node('circle',{cx,cy,r:2.6,class:'dot'},dots);});
 render();adjustClues();}
function render(){const hits=$('board').querySelectorAll('.hit');state.forEach((value,i)=>{const group=$('mark'+i);group.children[0].style.display=value===1?'':'none';group.children[1].style.display=value===2?'':'none';const hit=hits[i];hit.setAttribute('aria-label',`辺 ${i+1}：${['空白','線','×'][value]}`);hit.setAttribute('aria-pressed',String(value===1));});controls();}
function valid(){return (puzzle.version===1?checkSolution:checkVariantSolution)(puzzle,state.map(v=>v===1?1:0));}
function updateHead(){$('play-title').textContent=comboTitle(combo);$('play-count').textContent=(curIdx+1)+'問目／'+entry.set.length+'問中';$('prev').style.display=curIdx>0?'':'none';$('next').style.display=curIdx<entry.set.length-1?'':'none';}
function loadProblem(i){curIdx=i;const pr=entry.prog[i];puzzle=entry.set[i];state=pr.s;history=pr.h;future=pr.f;elapsed=pr.e;complete=pr.c;since=complete||document.hidden?0:Date.now();draw();clock();updateHead();message(complete?'クリア':'',complete?'success':'');}
function goTo(i){if(busy||!entry)return;syncProg();loadProblem(i);save();window.scrollTo(0,0);}
function move(i,cross=false){if(!puzzle||busy||complete)return;const old=state[i],next=cross||mode==='cross'?(old===2?0:2):(old===1?0:1);history.push({i,old,next});future=[];state[i]=next;render();if(valid())finish();else{if(storageOK)message('');save();}}
function finish(){if(complete)return;elapsed=milliseconds();since=0;complete=true;clock();controls();save();message('クリア','success');const actions=[{text:'閉じる'}];if(curIdx<entry.set.length-1)actions.push({text:'次の問題',run:()=>goTo(curIdx+1)});else actions.push({text:'新しい問題',run:()=>newSet()});show('クリア！',`<p style="text-align:center;font-size:36px;font-variant-numeric:tabular-nums">${$('timer').textContent}</p>`,actions);}
function show(title,body,actions){$('dialogTitle').textContent=title;$('dialogBody').innerHTML=body;$('dialogActions').replaceChildren();actions.forEach((action,i)=>{const b=document.createElement('button');b.textContent=action.text;b.className=i===actions.length-1?'primary':'secondary';b.onclick=()=>{$('dialog').close();action.run?.();};$('dialogActions').append(b);});$('dialog').showModal();}

/* ---------- 問題の取得（配信サーバーから、重ならないように集める） ---------- */
function fetchOne(c){return new Promise(resolve=>{const ctl=new AbortController();request=ctl;const to=setTimeout(()=>ctl.abort(),30000);const url=apiConfig.endpoint+'?'+new URLSearchParams({width:c.width,height:c.height,difficulty:c.difficulty,tiling:c.tiling,shape:c.shape,rule:c.rule}).toString();fetch(url,{signal:ctl.signal,cache:'no-store'}).then(async res=>{clearTimeout(to);const data=await res.json().catch(()=>null);resolve(res.ok&&data?.puzzle&&data.date?data:null);}).catch(()=>{clearTimeout(to);resolve(null);});});}
async function fetchSet(c,seed){
  cancelled=false;
  const total=comboCount(c), seen=new Set(), set=[];
  if(seed){set.push(seed);seen.add(fingerprint(seed));}
  let attempts=0, errors=0, day='';
  while(set.length<total&&attempts<total*15+30&&!cancelled){
    attempts++;
    const result=await fetchOne(c);
    if(cancelled)break;
    if(!result){errors++;if(errors>=3)break;continue;}
    // A request spanning the daily change must never mix two days.
    if(day&&result.date!==day)return [];
    day=result.date;
    const p=result.puzzle;
    if(![1,2].includes(p.version)||p.width!==c.width||p.height!==c.height||
       p.difficulty!==c.difficulty||!Array.isArray(p.clues))return [];
    errors=0;
    const fp=fingerprint(p);
    if(!seen.has(fp)){seen.add(fp);set.push(p);}
  }
  return set;
}
function isStarterCombo(c){return c.kind==='std'&&c.width===5&&c.height===5&&c.difficulty==='easy';}

/* ---------- 画面の切り替え ---------- */
function showPlay(){$('view-title').style.display='none';$('view-play').style.display='block';const t=$('top-link');t.textContent='‹ スリザーリンクのトップへ戻る';t.setAttribute('href','#');window.scrollTo(0,0);if(location.hash!=='#play')location.hash='play';}
function showTitle(){$('view-play').style.display='none';$('view-title').style.display='';const t=$('top-link');t.textContent='‹ パレあそびへ戻る';t.setAttribute('href','https://pareasobi.com/');window.scrollTo(0,0);}
$('top-link').addEventListener('click',e=>{if($('view-play').style.display==='block'){e.preventDefault();save();showTitle();if(location.hash==='#play')window.history.pushState(null,'',location.pathname+location.search);}});
window.addEventListener('hashchange',()=>{if(location.hash!=='#play'&&$('view-play').style.display==='block'){save();showTitle();}});

async function startCombo(c){
  if(busy)return;
  titleMessage('');
  combo=c;const k=comboKey(c);entry=store.combos[k]||null;
  showPlay();
  if(entry&&entry.set.length){loadProblem(Math.min(entry.cur||0,entry.set.length-1));save();return;}
  puzzle=null;$('board').setAttribute('hidden','');$('empty').hidden=false;
  setBusy(true);
  const set=await fetchSet(c,isStarterCombo(c)?structuredClone(starterPuzzle):null);
  setBusy(false);
  if(cancelled){showTitle();return;}
  if(!set.length){showTitle();titleMessage('この設定の問題を用意できませんでした。通信の状態を確認して、もう一度試してください。');return;}
  entry={c,set,prog:set.map(p=>freshProg(p)),cur:0};store.combos[k]=entry;curIdx=0;
  loadProblem(0);save();
  if(set.length<comboCount(c))message('読み込めた'+set.length+'問で開始します。全問そろえるには「新しい問題」を押してください。');
}
async function newSet(){
  if(busy||!entry)return;
  const run=async()=>{
    const original=entry, selected=combo;
    setBusy(true);
    const set=await fetchSet(selected,null);
    setBusy(false);
    if(entry!==original||combo!==selected||$('view-play').style.display==='none')return;
    if(cancelled)return;
    if(set.length!==comboCount(selected)){
      message('全問を読み込めませんでした。今の問題と途中経過はそのままです。','error');
      return;
    }
    entry.set=set;entry.prog=set.map(p=>freshProg(p));entry.cur=0;curIdx=0;loadProblem(0);save();};
  const anyProgress=entry.prog.some(pr=>pr.c||pr.s.some(v=>v!==0));
  if(anyProgress)show('新しい問題へ？','全問を読み込むと今のセットと途中経過が消えます。同じ日には同じ問題が出ることがあります。',[{text:'戻る'},{text:'取り直す',run}]);else run();
}

/* ---------- 操作の割り当て ---------- */
document.querySelectorAll('.lv-btn').forEach(b=>b.addEventListener('click',()=>startCombo(comboFromBtn(b))));
$('cancel').onclick=()=>{cancelled=true;if(request)request.abort();};
$('modeCycle').onclick=()=>{mode='cycle';$('modeCycle').classList.add('selected');$('modeCross').classList.remove('selected');$('modeCycle').setAttribute('aria-pressed','true');$('modeCross').setAttribute('aria-pressed','false');};
$('modeCross').onclick=()=>{mode='cross';$('modeCross').classList.add('selected');$('modeCycle').classList.remove('selected');$('modeCycle').setAttribute('aria-pressed','false');$('modeCross').setAttribute('aria-pressed','true');};
$('undo').onclick=()=>{if(busy)return;const step=history.pop();if(!step)return;state[step.i]=step.old;future.push(step);render();save();message('');};
$('redo').onclick=()=>{if(busy)return;const step=future.pop();if(!step)return;state[step.i]=step.next;history.push(step);render();if(valid())finish();else save();};
$('reset').onclick=()=>show('最初から？','この問題の線と×を消します。',[{text:'キャンセル'},{text:'やり直す',run:()=>{state.fill(0);history=[];future=[];elapsed=0;since=Date.now();complete=false;render();clock();save();message('');}}]);
$('check').onclick=()=>{if(busy)return;if(valid())finish();else message('未完成：数字の本数と、輪のつながりを確認。','error');};
$('prev').onclick=()=>{if(curIdx>0)goTo(curIdx-1);};
$('next').onclick=()=>{if(entry&&curIdx<entry.set.length-1)goTo(curIdx+1);};
$('new-set').onclick=()=>newSet();
$('help').onclick=()=>show('遊び方',document.getElementById('quickHelp').innerHTML,[{text:'閉じる'}]);

/* ---------- 拡大（従来通り） ---------- */
function updateZoom(){$('boardWrap').classList.toggle('zoomed',zoomLevel>1);const svg=$('board');if(zoomLevel===1){svg.style.width='';svg.style.maxWidth='';svg.style.maxHeight='';$('zoomLabel').hidden=true;}else{svg.style.width=Math.round($('boardWrap').clientWidth*zoomLevel-36)+'px';svg.style.maxWidth='none';svg.style.maxHeight='none';$('zoomLabel').hidden=false;$('zoomLabel').textContent=zoomLevel+'×';}$('zoom').setAttribute('aria-label',zoomLevel===1?'盤面を拡大':zoomLevel===1.5?'盤面をさらに拡大':'盤面を元のサイズに戻す');$('zoom').title=$('zoom').getAttribute('aria-label');adjustClues();}
$('zoom').onclick=()=>{zoomLevel=zoomLevel===1?1.5:zoomLevel===1.5?2:1;updateZoom();};
window.addEventListener('resize',()=>{if(puzzle)updateZoom();});
function adjustClues(){const svg=$('board'),v=svg.viewBox.baseVal,r=svg.getBoundingClientRect();if(!v.width||!r.width||!r.height)return;const scale=Math.min(r.width/v.width,r.height/v.height);const cell=svg.dataset.tiling==='hexagon'?2*Math.sqrt(3):1;for(const t of svg.querySelectorAll('.clue')){const parity=t.classList.contains('parity');t.style.fontSize=Math.min((parity?28:36)*cell,Math.max((parity?17:24)*cell,16/scale))+'px';}}

/* ---------- 印刷 ---------- */
let printCtx=null, paper='A4', printSet=null;
function staticBoard(p){const m=normalize(p);const svg=document.createElementNS(ns,'svg');const minX=Math.min(...m.points.map(q=>q[0])),minY=Math.min(...m.points.map(q=>q[1]));const pts=m.points.map(([x,y])=>[(x-minX)*56+30,(y-minY)*56+30]),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);svg.setAttribute('viewBox',`0 0 ${Math.max(...xs)+30} ${Math.max(...ys)+30}`);
 const base=document.createElementNS(ns,'g'),labels=document.createElementNS(ns,'g'),dots=document.createElementNS(ns,'g');
 m.edges.forEach(([a,b])=>{const l=document.createElementNS(ns,'line');l.setAttribute('x1',pts[a][0]);l.setAttribute('y1',pts[a][1]);l.setAttribute('x2',pts[b][0]);l.setAttribute('y2',pts[b][1]);l.setAttribute('class','p-grid');base.append(l);});
 m.polygons.forEach((poly,i)=>{const clue=p.clues[i];if(clue===null)return;const center=poly.reduce((sum,v)=>[sum[0]+pts[v][0]/poly.length,sum[1]+pts[v][1]/poly.length],[0,0]);const t=document.createElementNS(ns,'text');t.setAttribute('x',center[0]);t.setAttribute('y',center[1]);t.setAttribute('class','p-clue'+(typeof clue==='string'?' parity':''));t.textContent=clue==='even'?'偶':clue==='odd'?'奇':clue;labels.append(t);});
 pts.forEach(([cx,cy],i)=>{if(m.checkpoints.includes(i)){const c=document.createElementNS(ns,'circle');c.setAttribute('cx',cx);c.setAttribute('cy',cy);c.setAttribute('r',7);c.setAttribute('class','p-check');dots.append(c);}const d=document.createElementNS(ns,'circle');d.setAttribute('cx',cx);d.setAttribute('cy',cy);d.setAttribute('r',2.6);d.setAttribute('class','p-dot');dots.append(d);});
 svg.append(base,labels,dots);return svg;}
async function ensureSet(c){const k=comboKey(c);const e=store.combos[k];if(e&&e.set.length)return e.set;const set=await fetchSet(c,isStarterCombo(c)?structuredClone(starterPuzzle):null);if(set.length===comboCount(c)){store.combos[k]={c,set,prog:set.map(p=>freshProg(p)),cur:0};persist();}return set;}
function setPrintBusy(v){document.querySelectorAll('.pc-layout').forEach(b=>b.disabled=v);}
function openChooser(ctx){printCtx=ctx;paper='A4';setPrintBusy(false);document.querySelectorAll('.pc-paper').forEach(b=>b.classList.toggle('sel',b.dataset.paper==='A4'));const isCombo=ctx.kind==='combo';$('pc-layout-label').hidden=$('pc-layouts').hidden=!isCombo;$('pc-do-print').hidden=isCombo;$('print-chooser').hidden=false;
  if(isCombo){printSet=null;$('pc-combo').textContent=ctx.label+'（読み込み中…）';setPrintBusy(true);ensureSet(ctx.combo).then(set=>{if(printCtx!==ctx)return;printSet=set;setPrintBusy(false);$('pc-combo').textContent=set.length?ctx.label+'（'+set.length+'問）':ctx.label+'（問題を用意できませんでした）';});}
  else{printSet=[ctx.puzzle];$('pc-combo').textContent=ctx.label+'（1問）';}}
function closeChooser(){$('print-chooser').hidden=true;printCtx=null;}
document.querySelectorAll('.lv-print').forEach(b=>b.addEventListener('click',()=>{const c=comboFromBtn(b);openChooser({kind:'combo',combo:c,label:comboTitle(c)});}));
$('print-one').onclick=()=>{if(puzzle)openChooser({kind:'one',puzzle,label:comboTitle(combo)});};
document.querySelectorAll('.pc-paper').forEach(b=>b.onclick=()=>{paper=b.dataset.paper;document.querySelectorAll('.pc-paper').forEach(z=>z.classList.toggle('sel',z===b));});
document.querySelectorAll('.pc-layout').forEach(b=>{if(b.id!=='pc-do-print')b.onclick=()=>doPrint(Number(b.dataset.layout));});
$('pc-do-print').onclick=()=>doPrint(1);
$('pc-cancel').onclick=closeChooser;
document.querySelector('#print-chooser .pc-backdrop').onclick=closeChooser;
function printPages(area,list,layout){const total=list.length;for(let s=0;s<list.length;s+=layout){const page=document.createElement('div');page.className='p-page';page.style.gridTemplateColumns='repeat('+(layout===1||layout===2?1:2)+',1fr)';if(s+layout>=list.length)page.classList.add('last');list.slice(s,s+layout).forEach((p,n)=>{const wrap=document.createElement('div');wrap.className='p-item';const head=document.createElement('p');head.className='p-head';head.textContent=comboTitle(comboOfPuzzle(p));const cnt=document.createElement('span');cnt.className='p-count';cnt.textContent='　'+(s+n+1)+'問目／'+total+'問中';head.append(cnt);wrap.append(head,staticBoard(p));page.append(wrap);});area.append(page);}}
function doPrint(layout){if(!printCtx)return;const list=printCtx.kind==='combo'?printSet:[puzzle];if(!list||!list.length)return;const area=$('print-area');area.replaceChildren();area.dataset.layout=layout;printPages(area,list,layout);$('pagesize').textContent='@page{size:'+paper+' portrait;margin:12mm}';closeChooser();window.print();}

/* ---------- 初期化 ---------- */
loadStore();
setInterval(clock,1000);
setInterval(()=>{if(entry)save();},10000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(entry){elapsed=milliseconds();since=0;save();}}else if(entry&&!complete)since=Date.now();});
window.addEventListener('pagehide',()=>{if(entry)save();});
