'use strict';
const $=id=>document.getElementById(id),{name,type,mode,rule,items}=STOCK,L={easy:'やさしい',normal:'ふつう',hard:'難しい',expert:'上級',master:'最上級'},ns='http://www.w3.org/2000/svg',dir=['↑','→','↓','←'],lines=['','╵','╶','└','╷','│','┌','├','╴','┘','─','┴','┐','┤','┬','┼'];
const dims=i=>i.p.width+'×'+i.p.height;
let g,p,w,h,answer,input,pen,history,marks,key,active;
let comboItems=[],curIdx=0;
function svg(tag,attrs,parent=$('board'),content){let e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!=null)e.textContent=content;parent.append(e);return e}
function text(x,y,val,size=.37){svg('text',{x,y:y+.12,'font-size':size,'text-anchor':'middle',fill:'#193e35',stroke:'#fff','stroke-width':.036,'paint-order':'stroke'},undefined,val)}
function save(){try{localStorage.setItem(key,JSON.stringify(input))}catch{}}
function edit(i){if(!active[i])return;history.push(input.slice());input[i]=input[i]===pen?0:pen;save();draw();$('status').textContent='';$('status').classList.remove('clear')}
function symbol(v){if(!v)return '·';if(mode==='line'||mode==='vertex')return lines[v]||'·';if(type==='shakashaka')return ['·','◤','◥','◢','◣'][v];if(mode==='binary')return type==='star-battle'?'★':'■';if(mode==='region')return '□';if(type==='shugaku')return v===9?'柱':v<=4?'枕'+dir[v-1]:'足'+dir[v-5];if(type==='icebarn')return lines[(v>>4)|(v&15)]+' '+dir[Math.log2(v&15)];return String(v)}
function buildTools(){let palette=mode==='binary'?[1,0]:mode==='bridge'?[1,2,0]:mode==='region'||mode==='line'||mode==='vertex'?[...Array(16).keys()]:g.palette;pen=palette.find(v=>v>0)??0;$('tools').replaceChildren();for(const v of palette){let b=document.createElement('button');b.type='button';b.className='padbtn'+(v===0?' erase':'');b.textContent=v===0?'消す':symbol(v);if(mode==='region'&&v>0){b.style.borderWidth=[1,2,4,8].map(bit=>v&bit?'4px':'1px').join(' ');b.style.borderColor=[1,2,4,8].map(bit=>v&bit?'#a94e24':'#ddd').join(' ')}b.title=v===0?'消す':b.textContent;b.setAttribute('aria-pressed',v===pen);b.onclick=()=>{pen=v;for(const z of $('tools').children)z.setAttribute('aria-pressed',z===b)};$('tools').append(b)}}
function setProblem(item){g=item;p=g.p;w=p.width;h=p.height;answer=g.a;active=answer.map((v,i)=>v>=0&&!p.blocked.includes(i));key='pare64:'+type+':'+p.id;input=answer.map(()=>0);try{let a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===input.length)input=a}catch{}input=initialHoney(input);history=[];buildTools();draw();updateHead();$('status').textContent='';$('status').classList.remove('clear')}
function updateHead(){$('play-title').textContent=name+' '+dims(g)+' '+L[g.level];$('play-count').textContent=(curIdx+1)+'問目／'+comboItems.length+'問中';$('prev').style.display=curIdx>0?'':'none';$('next').style.display=curIdx<comboItems.length-1?'':'none'}
// Axial hex coordinates. Fixed rocks are already shaded, even in older saves.
function initialHoney(values=[]){
 const rocks=new Set(p.blocked);
 return answer.map((v,i)=>v<0?-1:rocks.has(i)||values[i]===1?1:0);
}
function islands(){
 const white=new Set();
 input.forEach((v,i)=>{if(active[i]&&!v)white.add(i)});
 const sizes=[];
 while(white.size){
  const queue=[white.values().next().value];white.delete(queue[0]);
  for(const i of queue){
   for(const j of [i+1,i-1,i+w,i-w,i+w-1,i-w+1]){
    if(Math.abs(i%w-j%w)<=1 && white.delete(j))queue.push(j);
   }
  }
  sizes.push(queue.length);
 }
 return sizes;
}
function draw(){
 const board=$('board'), cellWidth=Math.sqrt(3), R=(w-1)/2;
 const old=board.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
 board.replaceChildren();
 board.setAttribute('viewBox',[-w*cellWidth/2-.12,-1.5*R-1.12,w*cellWidth+.24,3*R+2.24].join(' '));
 for(let i=0;i<answer.length;i++){
  if(answer[i]<0)continue;
  const r=Math.floor(i/w)-R,q=i%w-R,x=cellWidth*(q+r/2),y=r*1.5;
  const points=Array.from({length:6},(_,k)=>{
   const a=(30+60*k)*Math.PI/180;return [x+Math.cos(a),y+Math.sin(a)].join(',');
  }).join(' ');
  const fixed=!active[i];
  svg('polygon',{points,stroke:'#68837d','stroke-width':.05,fill:fixed?'#54625f':input[i]?'#164f58':'#fffef9'});
  if(fixed||input[i])svg('text',{x,y:y+.21,'text-anchor':'middle','font-size':.66,fill:'white'},board,fixed?'×':'●');
  if(fixed)continue;
  const label=(i+1)+'番';
  const hit=svg('g',{role:'button',tabindex:0,'aria-label':label,'aria-pressed':String(!!input[i])});
  svg('polygon',{points,fill:'transparent'},hit);
  hit.onclick=()=>edit(i);
  hit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit(i)}};
  if(old===label)hit.focus({preventScroll:true});
 }
}
function showPlay(){$('view-title').style.display='none';$('view-play').style.display='block';const t=$('top-link');t.textContent='‹ '+name+'のトップへ戻る';t.setAttribute('href','#');window.scrollTo(0,0)}
function showTitle(){$('view-play').style.display='none';$('view-title').style.display='';const t=$('top-link');t.textContent='‹ パレあそびへ戻る';t.setAttribute('href','https://pareasobi.com/');window.scrollTo(0,0)}
function startCombo(level,size){comboItems=items.filter(i=>i.level===level&&dims(i)===size);if(!comboItems.length)return;curIdx=0;showPlay();setProblem(comboItems[0]);if(location.hash!=='#play')location.hash='play'}
$('top-link').addEventListener('click',e=>{if($('view-play').style.display==='block'){e.preventDefault();showTitle();if(location.hash==='#play')window.history.pushState(null,'',location.pathname+location.search)}});
window.addEventListener('hashchange',()=>{if(location.hash!=='#play'&&$('view-play').style.display==='block')showTitle()});
document.querySelectorAll('.lv-btn').forEach(b=>b.addEventListener('click',()=>startCombo(b.dataset.level,b.dataset.size)));
$('undo').onclick=()=>{if(history.length){input=history.pop();save();draw();$('status').textContent='';$('status').classList.remove('clear')}};
$('reset').onclick=()=>{input=initialHoney();history=[];save();draw();$('status').textContent='';$('status').classList.remove('clear')};
$('check').onclick=()=>{
 const sizes=islands(),ok=sizes.length===p.islandCount&&sizes.every(n=>n===p.islandSize);
 const left=sizes.reduce((s,n)=>s+n,0)-p.islandCount*p.islandSize;
 const tip=left>0?'あと'+left+'マス塗れます。':left<0?(-left)+'マス多く塗っています。':'島の分け方を見直しましょう。';
 $('status').textContent=ok?'✓ 正解！ 白い島が6マスずつ、6個できました。':tip+' 白い島は今'+sizes.length+'個です。';
 $('status').classList.toggle('clear',ok);
};
$('prev').onclick=()=>{if(curIdx>0){curIdx--;setProblem(comboItems[curIdx]);window.scrollTo(0,0)}};
$('next').onclick=()=>{if(curIdx<comboItems.length-1){curIdx++;setProblem(comboItems[curIdx]);window.scrollTo(0,0)}};
$('action').textContent='灰色の×は最初から塗られています。白いマスを押して塗り、辺でつながる白6マスの島を6個残しましょう。もう一度押すと戻せます。';
/* ---- 印刷 ---- */
let printCtx=null,paper='A4';
function openChooser(ctx){printCtx=ctx;paper='A4';document.querySelectorAll('.pc-paper').forEach(b=>b.classList.toggle('sel',b.dataset.paper==='A4'));$('pc-combo').textContent=ctx.kind==='combo'?name+' '+ctx.size+' '+L[ctx.level]+'（'+Math.min(10,ctx.list.length)+'問）':name+' '+dims(g)+' '+L[g.level]+'（1問）';$('pc-layout-label').hidden=$('pc-layouts').hidden=ctx.kind!=='combo';$('pc-do-print').hidden=ctx.kind==='combo';$('print-chooser').hidden=false}
function closeChooser(){$('print-chooser').hidden=true}
document.querySelectorAll('.lv-print').forEach(b=>b.addEventListener('click',()=>{const list=items.filter(i=>i.level===b.dataset.level&&dims(i)===b.dataset.size);if(list.length)openChooser({kind:'combo',level:b.dataset.level,size:b.dataset.size,list})}));
$('print-one').onclick=()=>{if(g)openChooser({kind:'one',list:[g]})};
document.querySelectorAll('.pc-paper').forEach(b=>b.onclick=()=>{paper=b.dataset.paper;document.querySelectorAll('.pc-paper').forEach(z=>z.classList.toggle('sel',z===b))});
document.querySelectorAll('.pc-layout').forEach(b=>b.onclick=()=>doPrint(Number(b.dataset.layout)));
$('pc-do-print').onclick=()=>doPrint(1);
$('pc-cancel').onclick=closeChooser;
document.querySelector('#print-chooser .pc-backdrop').onclick=closeChooser;
function boardClone(item,withAnswer){const keep={g,p,w,h,answer,input,active};g=item;p=g.p;w=p.width;h=p.height;answer=g.a;active=answer.map((v,i)=>v>=0&&!p.blocked.includes(i));input=withAnswer?answer.slice():initialHoney();draw();const c=$('board').cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[role=button]').forEach(e=>e.remove());g=keep.g;p=keep.p;w=keep.w;h=keep.h;answer=keep.answer;input=keep.input;active=keep.active;if(keep.g)draw();else $('board').replaceChildren();return c}
function printPages(area,list,layout,withAnswer){const total=list.length;for(let s=0;s<list.length;s+=layout){const page=document.createElement('div');page.className='p-page';page.style.gridTemplateColumns='repeat('+(layout===1||layout===2?1:2)+',1fr)';if(s+layout>=list.length)page.classList.add('last');list.slice(s,s+layout).forEach((item,n)=>{const wrap=document.createElement('div');wrap.className='p-item';const head=document.createElement('p');head.className='p-head';head.textContent=name+' '+dims(item)+' '+L[item.level]+(withAnswer?'　答え':'');const cnt=document.createElement('span');cnt.className='p-count';cnt.textContent='　'+(s+n+1)+'問目／'+total+'問中';head.append(cnt);wrap.append(head,boardClone(item,withAnswer));page.append(wrap)});area.append(page)}}
function doPrint(layout){if(!printCtx)return;const list=printCtx.kind==='combo'?printCtx.list.slice(0,10):printCtx.list;const area=$('print-area');area.replaceChildren();area.dataset.layout=layout;printPages(area,list,layout,false);const ans=document.createElement('div');ans.className='p-answers';printPages(ans,list,layout,true);area.append(ans);$('pagesize').textContent='@page{size:'+paper+' portrait;margin:12mm}';closeChooser();window.print()}
$('pagesize').textContent='@page{size:A4 portrait;margin:12mm}';
// A stroke joins adjacent centres. Region strokes toggle the shared boundary.
if(['region','line','vertex'].includes(mode)){
 const board=$('board');board.style.touchAction='none';let first=null,last=null,prior=null,moved=false;
 function position(e){const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse()),vertex=mode==='vertex',x=vertex?Math.round(pt.x):Math.floor(pt.x),y=vertex?Math.round(pt.y):Math.floor(pt.y),stride=w+Number(vertex);return x>=0&&y>=0&&x<stride&&y<h+Number(vertex)?y*stride+x:null}
 board.addEventListener('pointerdown',e=>{first=last=position(e);prior=input.slice();moved=false;});
 board.addEventListener('pointermove',e=>{if(first===null||!(e.buttons&1))return;const i=position(e),stride=w+Number(mode==='vertex');if(i===null||!active[i]||!active[last])return;const dx=i%stride-last%stride,dy=(i/stride|0)-(last/stride|0);if(Math.abs(dx)+Math.abs(dy)!==1)return;const d=dy<0?0:dx>0?1:dy>0?2:3;input[last]^=1<<d;const opposite=1<<((d+2)%4);input[i]=(input[i]&~opposite)|((input[last]&(1<<d))?opposite:0);last=i;moved=true;draw()});
 function end(){if(moved&&first!==null){history.push(prior);save()}first=null}
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);board.addEventListener('click',e=>{if(moved){e.stopImmediatePropagation();moved=false}},true);
 $('action').textContent=mode==='region'?'隣のマスまでなぞると、その間に境界線を引けます。外周も含めて仕上げます。':'隣までなぞって線を引きます。同じ所をなぞると消せます。';
}
