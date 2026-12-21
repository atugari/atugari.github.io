'use strict';
const $=id=>document.getElementById(id),{name,type,mode,rule,items}=STOCK,L={easy:'やさしい',normal:'ふつう',hard:'難しい',expert:'上級',master:'最上級'},ns='http://www.w3.org/2000/svg';
const dims=i=>i.p.width+'×'+i.p.height;
let g,p,w,h,answer,input,pen,history,marks,key,active;
let comboItems=[],curIdx=0;
function svg(tag,attrs,parent=$('board'),content){let e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!=null)e.textContent=content;parent.append(e);return e}
function save(){try{localStorage.setItem(key,JSON.stringify(input))}catch{}}
function edit(i){if(!active[i])return;history.push(input.slice());input[i]=input[i]===pen?0:pen;save();draw();$('status').textContent='';$('status').classList.remove('clear')}
function buildTools(){
  pen=1;
  const tools=$('tools');tools.replaceChildren();
  for(let v=0;v<16;v++){
    const b=document.createElement('button');
    b.type='button';b.className='padbtn'+(v===0?' erase':'');
    PareLineBoard.tool(svg,b,v);
    b.setAttribute('aria-pressed',String(v===pen));
    b.onclick=()=>{pen=v;for(const z of tools.children)z.setAttribute('aria-pressed',String(z===b))};
    tools.append(b);
  }
}
function setProblem(item){g=item;p=g.p;w=p.width;h=p.height;answer=g.a;active=answer.map((v,i)=>v>=0&&!p.blocked?.includes(i));key='pare64:'+type+':'+p.id;input=answer.map(()=>0);try{let a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===input.length)input=a.map((v,i)=>active[i]?v:0)}catch{}history=[];buildTools();draw();updateHead();$('status').textContent='';$('status').classList.remove('clear')}
function updateHead(){$('play-title').textContent=name+' '+dims(g)+' '+L[g.level];$('play-count').textContent=(curIdx+1)+'問目／'+comboItems.length+'問中';$('prev').style.display=curIdx>0?'':'none';$('next').style.display=curIdx<comboItems.length-1?'':'none'}
function draw(){PareLineBoard.draw(svg,$('board'),p,active,input,edit)}
function showPlay(){$('view-title').style.display='none';$('view-play').style.display='block';const t=$('top-link');t.textContent='‹ '+name+'のトップへ戻る';t.setAttribute('href','#');window.scrollTo(0,0)}
function showTitle(){$('view-play').style.display='none';$('view-title').style.display='';const t=$('top-link');t.textContent='‹ パレあそびへ戻る';t.setAttribute('href','https://pareasobi.com/');window.scrollTo(0,0)}
function startCombo(level,size){comboItems=items.filter(i=>i.level===level&&dims(i)===size);if(!comboItems.length)return;curIdx=0;showPlay();setProblem(comboItems[0]);if(location.hash!=='#play')location.hash='play'}
$('top-link').addEventListener('click',e=>{if($('view-play').style.display==='block'){e.preventDefault();showTitle();if(location.hash==='#play')window.history.pushState(null,'',location.pathname+location.search)}});
window.addEventListener('hashchange',()=>{if(location.hash!=='#play'&&$('view-play').style.display==='block')showTitle()});
document.querySelectorAll('.lv-btn').forEach(b=>b.addEventListener('click',()=>startCombo(b.dataset.level,b.dataset.size)));
$('undo').onclick=()=>{if(history.length){input=history.pop();save();draw();$('status').textContent='';$('status').classList.remove('clear')}};
$('reset').onclick=()=>{input=answer.map(()=>0);history=[];save();draw();$('status').textContent='';$('status').classList.remove('clear')};
$('check').onclick=()=>{const ok=answer.every((v,i)=>!active[i]||input[i]===v);$('status').textContent=ok?'✓ 正解！':'まだ完成していません';$('status').classList.toggle('clear',ok)};
$('prev').onclick=()=>{if(curIdx>0){curIdx--;setProblem(comboItems[curIdx]);window.scrollTo(0,0)}};
$('next').onclick=()=>{if(curIdx<comboItems.length-1){curIdx++;setProblem(comboItems[curIdx]);window.scrollTo(0,0)}};
$('action').textContent=mode==='region'?'境界線の形を選び、各マスに置きます。':mode==='bridge'?'橋の本数を選び、島の間の＋を押します。':'下の記号を選び、盤面をタップします。一つ戻すで一手戻せます。';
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
function boardClone(item,withAnswer){const keep={g,p,w,h,answer,input,active};g=item;p=g.p;w=p.width;h=p.height;answer=g.a;active=answer.map((v,i)=>v>=0&&!p.blocked?.includes(i));input=withAnswer?answer.slice():answer.map(()=>0);draw();const c=$('board').cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[role=button]').forEach(e=>e.remove());g=keep.g;p=keep.p;w=keep.w;h=keep.h;answer=keep.answer;input=keep.input;active=keep.active;if(keep.g)draw();else $('board').replaceChildren();return c}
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
 $('action').textContent=mode==='region'?'隣のマスまでなぞると、その間に境界線を引けます。外周も含めて仕上げます。':'白いマスから隣の白いマスまでなぞると線を引けます。同じ所をなぞると消せます。黒いマスには線を引けません。';
}
