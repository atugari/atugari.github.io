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
function buildTools(){let palette=mode==='binary'?[1,0]:mode==='bridge'?[1,2,0]:mode==='region'||mode==='line'||mode==='vertex'?[...Array(16).keys()]:g.palette.filter(v=>v!==9);pen=palette.find(v=>v>0)??0;$('tools').replaceChildren();for(const v of palette){let b=document.createElement('button');b.type='button';b.className='padbtn'+(v===0?' erase':'');b.textContent=v===0?'消す':symbol(v);if(mode==='region'&&v>0){b.style.borderWidth=[1,2,4,8].map(bit=>v&bit?'4px':'1px').join(' ');b.style.borderColor=[1,2,4,8].map(bit=>v&bit?'#a94e24':'#ddd').join(' ')}b.title=v===0?'消す':b.textContent;b.setAttribute('aria-pressed',v===pen);b.onclick=()=>{pen=v;for(const z of $('tools').children)z.setAttribute('aria-pressed',z===b)};$('tools').append(b)}}
function restoreClues(){
 for(const o of p.pillars){
  active[o.cell]=false;
  input[o.cell]=9;
 }
}
function setProblem(item){g=item;p=g.p;w=p.width;h=p.height;answer=g.a;active=answer.map(v=>v>=0);key='pare64:'+type+':'+p.id;input=answer.map(()=>0);try{let a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===input.length)input=a}catch{}restoreClues();history=[];buildTools();draw();updateHead();$('status').textContent='';$('status').classList.remove('clear')}
function updateHead(){$('play-title').textContent=name+' '+dims(g)+' '+L[g.level];$('play-count').textContent=(curIdx+1)+'問目／'+comboItems.length+'問中';$('prev').style.display=curIdx>0?'':'none';$('next').style.display=curIdx<comboItems.length-1?'':'none'}
function draw(){const b=$('board');b.replaceChildren();let margin=p.rows?2:1;b.setAttribute('viewBox',[-margin,-margin,w+2*margin,h+2*margin].join(' '));let id=(x,y)=>y*w+x;let group=(x,y,i,ww=1)=>{let a=svg('g',{role:'button',tabindex:0,'aria-label':(i+1)+'番','aria-description':(Math.floor(i/w)+1)+'行'+(i%w+1)+'列、'+(input[i]?symbol(input[i]):'空きマス')});svg('rect',{x,y,width:ww,height:ww,fill:'transparent'},a);a.onclick=()=>edit(i);a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit(i)}};return a};
for(let i=0;i<w*h;i++){let x=i%w,y=i/w|0,blocked=p.blocked?.includes(i)||p.blocks?.some(o=>o.cell===i);let v=input[i];svg('rect',{x,y,width:1,height:1,fill:!active[i]?'#cce8ff':blocked?'#66766e':p.colors?.[i]?'#dac4a2':p.ice?.includes(i)||p.water?.includes(i)?'#c6ebf2':mode==='binary'&&v?'#82b7a0':'#fffdf6',stroke:'#bdc7bd','stroke-width':.025});if(!['bridge','vertex'].includes(mode)&&active[i]&&v){if(mode==='region'){for(let d=0;d<4;d++)if(v&(1<<d))edge(x,y,d,'#be632f',.10)}else text(x+.5,y+.53,symbol(v),.4)}}
function edge(x,y,d,color,width){const ends=[[0,0,1,0],[1,0,1,1],[0,1,1,1],[0,0,0,1]][d];svg('line',{x1:x+ends[0],y1:y+ends[1],x2:x+ends[2],y2:y+ends[3],stroke:color,'stroke-width':width})}
for(const r of p.rooms||[]){let s=new Set(r.cells);for(const i of s){let x=i%w,y=i/w|0;[i-w,x===w-1?-1:i+1,i+w,x===0?-1:i-1].forEach((j,d)=>{if(!s.has(j))edge(x,y,d,'#354f44',.072)})}if(r.count!=null)text(r.cells[0]%w+.22,(r.cells[0]/w|0)+.19,r.count,.28)}
const arrow=d=>typeof d==='string'?({U:'↑',D:'↓',L:'←',R:'→'}[d]||''):dir[d]||'';
for(const k of ['numbers','clues','givens','pearls','circles','gates','blocks','dots','arrows','endpoints','tips','balls','holes','pillars','triangles','sums'])for(const [j,o] of (p[k]||[]).entries()){if(o==null)continue;let i=o.cell??(k==='numbers'?j:Number.isInteger(o)?o:null),label=o.values?.join('·')??o.count??o.value??o.letter??o.area??o.depth??({white:'○',black:'●',gray:'◇',sun:'☀',moon:'☾'}[o.color])??({holes:'⚑',triangles:'△',circles:'○',pearls:'○'}[k]||'');if(k==='pillars')label='柱'+label;if(k==='clues'&&p.type==='cross-wall')label=(o.area??'–')+'/'+(o.depth??'–');if(k==='numbers'&&typeof o==='number')label=o;if(o.direction!=null)label=arrow(o.direction)+label;if(o.shape)label=o.shape.cells.map((v,n)=>(n&&n%o.shape.width===0?' / ':'')+(lines[v]||'·')).join('');if(o.dots!=null)label+='・'+o.dots;if(k==='clues'&&o.color==='gray')label='◇'+label;if(o.cells){o.cells.forEach((c,n)=>{const delta=o.cells[n+1]-c;text(c%w+.5,(c/w|0)+.35,k==='gates'?(o.order??'┄'):({1:'→','-1':'←',[w]:'↓',[-w]:'↑'}[delta]||'•'),.3)});continue}let x,y;if(o.x!=null){x=o.x/2;y=o.y/2;label=label||'●'}else if(o.a!=null){x=((o.a%w)+(o.b%w)+1)/2;y=((o.a/w|0)+(o.b/w|0)+1)/2}else if(i!=null){x=i%w+.5;y=(i/w|0)+.51}else continue;text(x,y,label,String(label).length>1 ? .4 : .56)}
for(const [k,label] of [['start','S'],['goal','G'],['star','★']])if(p[k]!=null){const i=p[k].cell??p[k];text(i%w+.5,(i/w|0)+.28,label,.32)}
for(const [j,a] of (p.rows||[]).entries())text(-.9,j+.5,a.map(v=>v??'?').join(' '),.27);for(const [j,a] of (p.columns||[]).entries())a.forEach((v,k)=>text(j+.5,-.25-(a.length-1-k)*.23,v??'?',.24));
if(p.fleet)text(w/2,h+.42,p.fleet.map(f=>f.name).join(' · '),.34);if(mode==='bridge'){g.edges.forEach(([a,z],i)=>{const x=(a%w+z%w)/2+.5,y=((a/w|0)+(z/w|0))/2+.5;text(x,y,input[i]||'＋');group(x-.34,y-.34,i,.68)})}else if(mode==='vertex'){input.forEach((v,i)=>{let x=i%(w+1),y=i/(w+1)|0;text(x,y,lines[v]||'·',.7);group(x-.4,y-.4,i,.8)})}else input.forEach((_,i)=>{if(active[i])group(i%w,i/w|0,i)})}
function showPlay(){$('view-title').style.display='none';$('view-play').style.display='block';const t=$('top-link');t.textContent='‹ '+name+'のトップへ戻る';t.setAttribute('href','#');window.scrollTo(0,0)}
function showTitle(){$('view-play').style.display='none';$('view-title').style.display='';const t=$('top-link');t.textContent='‹ パレあそびへ戻る';t.setAttribute('href','https://pareasobi.com/');window.scrollTo(0,0)}
function startCombo(level,size){comboItems=items.filter(i=>i.level===level&&dims(i)===size);if(!comboItems.length)return;curIdx=0;showPlay();setProblem(comboItems[0]);if(location.hash!=='#play')location.hash='play'}
$('top-link').addEventListener('click',e=>{if($('view-play').style.display==='block'){e.preventDefault();showTitle();if(location.hash==='#play')window.history.pushState(null,'',location.pathname+location.search)}});
window.addEventListener('hashchange',()=>{if(location.hash!=='#play'&&$('view-play').style.display==='block')showTitle()});
document.querySelectorAll('.lv-btn').forEach(b=>b.addEventListener('click',()=>startCombo(b.dataset.level,b.dataset.size)));
$('undo').onclick=()=>{if(history.length){input=history.pop();save();draw();$('status').textContent='';$('status').classList.remove('clear')}};
$('reset').onclick=()=>{input=answer.map(()=>0);restoreClues();history=[];save();draw();$('status').textContent='';$('status').classList.remove('clear')};
$('check').onclick=()=>{const ok=answer.every((v,i)=>!active[i]||input[i]===v);$('status').textContent=ok?'✓ 正解！':'まだ完成していません';$('status').classList.toggle('clear',ok)};
$('prev').onclick=()=>{if(curIdx>0){curIdx--;setProblem(comboItems[curIdx]);window.scrollTo(0,0)}};
$('next').onclick=()=>{if(curIdx<comboItems.length-1){curIdx++;setProblem(comboItems[curIdx]);window.scrollTo(0,0)}};
$('action').textContent='「枕→」のすぐ右に「足←」を置くと布団1枚です。矢印は組になる相手に向けます。柱は固定で、通路には何も置きません。';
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
function boardClone(item,withAnswer){const keep={g,p,w,h,answer,input,active};g=item;p=g.p;w=p.width;h=p.height;answer=g.a;active=answer.map(v=>v>=0);input=withAnswer?answer.slice():answer.map(()=>0);restoreClues();draw();const c=$('board').cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[role=button]').forEach(e=>e.remove());g=keep.g;p=keep.p;w=keep.w;h=keep.h;answer=keep.answer;input=keep.input;active=keep.active;if(keep.g)draw();else $('board').replaceChildren();return c}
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
