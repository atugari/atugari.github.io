'use strict';

const icebarnLevels = {easy:'やさしい',normal:'ふつう',hard:'難しい',expert:'上級',master:'最上級'};
const icebarnPalette = [0, 18, 20, 24, 33, 36, 40, 65, 66, 72, 129, 130, 132, 60, 105, 150, 195];

function withBoardMetadata(item) {
  const problem = item?.p;
  if (problem?.type !== 'icebarn' || !problem.id ||
      !Number.isSafeInteger(problem.width) || problem.width < 1 ||
      !Number.isSafeInteger(problem.height) || problem.height < 1 ||
      !Object.hasOwn(icebarnLevels, problem.difficulty)) return item;

  // Daily stock can contain the problem without the display metadata.
  const {level = problem.difficulty, palette = icebarnPalette,
    shape = Array(problem.width * problem.height).fill(0)} = item;
  return {...item, level, palette, shape};
}

if (typeof STOCK !== 'undefined' && Array.isArray(STOCK?.items)) {
  STOCK.items = STOCK.items.map(withBoardMetadata);
}
if(typeof STOCK==='undefined'||!STOCK||!Array.isArray(STOCK.items)||!STOCK.items.length||STOCK.items.some(i=>!i?.p?.id||!Array.isArray(i.shape)||!Array.isArray(i.palette))){document.body.innerHTML='<main><h1>問題を読み込めません</h1><p>在庫が空か、ファイルが不完全です。再読み込みしても変わらない場合は管理者にお知らせください。</p><a href="https://pareasobi.com/">パレあそびへ戻る</a></main>';throw Error('Invalid puzzle stock');}

const $=id=>document.getElementById(id),{name,type,mode,rule,items}=STOCK,L=icebarnLevels,ns='http://www.w3.org/2000/svg',dir=['↑','→','↓','←'],lines=['','╵','╶','└','╷','│','┌','├','╴','┘','─','┴','┐','┤','┬','┼'];
function options(el,pairs){el.replaceChildren(...pairs.map(([v,t])=>new Option(t,v)))}
const dims=i=>i.p.width+'×'+i.p.height;
options($('level'),Object.entries(L).filter(([k])=>items.some(i=>i.level===k)));
function sizes(){options($('size'),[...new Set(items.filter(i=>i.level===$('level').value).map(dims))].map(k=>[k,k]));questions()}
function questions(){options($('question'),items.map((i,k)=>[i,k]).filter(([i])=>i.level===$('level').value&&dims(i)===$('size').value).map(([,k],n)=>[k,'第'+(n+1)+'問']))}
$('level').onchange=sizes;$('size').onchange=questions;sizes();$('rules').textContent=rule;
let g,p,w,h,answer,input,pen,history,marks,key,active;
function svg(tag,attrs,parent=$('board'),content){let e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!=null)e.textContent=content;parent.append(e);return e}
function text(x,y,val,size=.37,fill='#193e35'){svg('text',{x,y:y+.12,'font-size':size,'text-anchor':'middle',fill:fill,stroke:'#fff','stroke-width':.036,'paint-order':'stroke'},undefined,val)}
function save(){try{localStorage.setItem(key,JSON.stringify(input))}catch{}}
function edit(i){if(!active[i]||p.blocked?.includes(i)||p.blocks?.some(o=>o.cell===i))return;history.push(input.slice());input[i]=input[i]===pen?0:pen;save();draw();$('status').textContent=''}
function symbol(v){if(!v)return '·';if(mode==='line'||mode==='vertex')return lines[v]||'·';if(type==='shakashaka')return ['·','◤','◥','◢','◣'][v];if(mode==='binary')return type==='star-battle'?'★':'■';if(mode==='region')return '□';if(type==='shugaku')return v===9?'柱':v<=4?'枕'+dir[v-1]:'足'+dir[v-5];if(type==='icebarn')return lines[(v>>4)|(v&15)]+' '+dir.filter((_,k)=>v&(1<<k)).join('');return String(v)}
function openGame(){g=items[Number($('question').value)];p=g.p;w=p.width;h=p.height;answer=g.shape;active=answer.map(v=>v>=0);key='pare64:'+type+':'+p.id;input=answer.map(()=>0);try{let a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===input.length)input=a}catch{}history=[];let palette=mode==='binary'?[1,0]:mode==='bridge'?[1,2,0]:mode==='region'||mode==='line'||mode==='vertex'?[...Array(16).keys()]:g.palette;pen=palette.find(v=>v>0)??0;$('tools').replaceChildren();for(const v of palette){let b=document.createElement('button');b.textContent=v===0?'消す':mode==='binary'?'■ 黒く塗る':symbol(v);b.classList.add(v===0?'tool-erase':'tool-pen');if(mode==='region'&&v>0){b.style.borderWidth=[1,2,4,8].map(bit=>v&bit?'4px':'1px').join(' ');b.style.borderColor=[1,2,4,8].map(bit=>v&bit?'#a94e24':'#ddd').join(' ')}b.title=v===0?'消す':b.textContent;b.setAttribute('aria-pressed',v===pen);b.onclick=()=>{pen=v;for(const z of $('tools').children)z.setAttribute('aria-pressed',z===b)};$('tools').append(b)}$('home').hidden=true;$('game').hidden=false;$('caption').textContent=L[g.level]+'　'+dims(g)+'　'+$('question').selectedOptions[0].text;$('status').textContent='';draw()}
function draw(){const b=$('board');b.replaceChildren();let margin=p.rows?2:(mode==='vertex'?.6:.5),marginB=p.fleet?1:margin;b.setAttribute('viewBox',[-margin,-margin,w+2*margin,h+margin+marginB].join(' '));let id=(x,y)=>y*w+x;let group=(x,y,i,ww=1)=>{let a=svg('g',{role:'button',tabindex:0,'aria-label':(i+1)+'番'});svg('rect',{x,y,width:ww,height:ww,fill:'transparent'},a);a.onclick=()=>edit(i);a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit(i)}};return a};
for(let i=0;i<w*h;i++){let x=i%w,y=i/w|0,blocked=p.blocked?.includes(i)||p.blocks?.some(o=>o.cell===i);let v=input[i];svg('rect',{x,y,width:1,height:1,fill:blocked?'#66766e':p.colors?.[i]?'#dac4a2':p.ice?.includes(i)||p.water?.includes(i)?'#c6ebf2':mode==='binary'&&v?'#1e2b23':'#fffdf6',stroke:'#8ea88f','stroke-width':.034});if(!['bridge','vertex'].includes(mode)&&input[i]>=0&&v&&!window.FIXED_DISPLAY?.has(i)){if(mode==='region'){for(let d=0;d<4;d++)if(v&(1<<d))edge(x,y,d,'#be632f',.10)}else if(mode==='line'||type==='icebarn'){const bits=type==='icebarn'?(v>>4)|(v&15):v;for(let d=0;d<4;d++)if(bits&(1<<d)){const dx=[0,.5,0,-.5][d],dy=[-.5,0,.5,0][d];svg('line',{x1:x+.5,y1:y+.5,x2:x+.5+dx,y2:y+.5+dy,stroke:'#173d50','stroke-width':.095,'stroke-linecap':'round'});}}else if(mode!=='binary')text(x+.5,y+.53,symbol(v),.65,'#1668b4')}}
function edge(x,y,d,color,width){const ends=[[0,0,1,0],[1,0,1,1],[0,1,1,1],[0,0,0,1]][d];svg('line',{x1:x+ends[0],y1:y+ends[1],x2:x+ends[2],y2:y+ends[3],stroke:color,'stroke-width':width})}
for(const r of p.rooms||[]){let s=new Set(r.cells);for(const i of s){let x=i%w,y=i/w|0;[i-w,x===w-1?-1:i+1,i+w,x===0?-1:i-1].forEach((j,d)=>{if(!s.has(j))edge(x,y,d,'#354f44',.072)})}if(r.count!=null)text(r.cells[0]%w+.22,(r.cells[0]/w|0)+.19,r.count,.28)}
const arrow=d=>typeof d==='string'?({U:'↑',D:'↓',L:'←',R:'→'}[d]||''):dir[d]||'';
for(const k of ['numbers','clues','givens','pearls','circles','gates','blocks','dots','arrows','endpoints','tips','balls','holes','pillars','triangles','sums'])for(const [j,o] of (p[k]||[]).entries()){if(o==null)continue;let i=o.cell??(k==='numbers'?j:Number.isInteger(o)?o:null),label=o.values?.join('·')??o.count??o.value??o.letter??o.area??o.depth??({white:'○',black:'●',gray:'◇',sun:'☀',moon:'☾'}[o.color])??({holes:'⚑',triangles:'△',circles:'○',pearls:'○'}[k]||'');if(k==='pillars')label='▣'+label;if(k==='clues'&&p.type==='cross-wall')label=(o.area??'–')+'/'+(o.depth??'–');if(k==='numbers'&&typeof o==='number')label=o;if(o.direction!=null)label=arrow(o.direction)+label;if(o.shape){const sh=o.shape,scale=.62/Math.max(sh.width,sh.height),ox=i%w+.19,oy=(i/w|0)+.10;svg('rect',{x:ox-.04,y:oy-.04,width:sh.width*scale+.08,height:sh.height*scale+.08,fill:'white',stroke:'#83a5b5','stroke-width':.015});sh.cells.forEach((v,j)=>{for(let d=0;d<4;d++)if(v&(1<<d)){let xx=ox+(j%sh.width+.5)*scale,yy=oy+((j/sh.width|0)+.5)*scale;svg('line',{x1:xx,y1:yy,x2:xx+[0,.5,0,-.5][d]*scale,y2:yy+[-.5,0,.5,0][d]*scale,stroke:'#173d50','stroke-width':.025});}});label='';}if(o.dots!=null)label+='·'+o.dots;if(k==='clues'&&o.color==='gray')label='◇'+label;if(o.cells){o.cells.forEach((c,n)=>{const delta=o.cells[n+1]-c;text(c%w+.5,(c/w|0)+.35,k==='gates'?(o.order??'┄'):({1:'→','-1':'←',[w]:'↓',[-w]:'↑'}[delta]||'•'),.3)});continue}let x,y;if(o.x!=null){x=o.x/2;y=o.y/2;label=label||'●'}else if(o.a!=null){x=((o.a%w)+(o.b%w)+1)/2;y=((o.a/w|0)+(o.b/w|0)+1)/2}else if(i!=null){x=i%w+.5;y=(i/w|0)+.27}else continue;text(x,y,label,.32,mode==='binary'&&i!=null&&input[i]?'#ffffff':undefined)}
for(const [k,label] of [['start','S'],['goal','G'],['star','★']])if(p[k]!=null){const i=p[k].cell??p[k];text(i%w+.5,(i/w|0)+.28,label,.32)}
for(const [j,a] of (p.rows||[]).entries())text(-.9,j+.5,a.map(v=>v??'?').join(' '),.27);for(const [j,a] of (p.columns||[]).entries())a.forEach((v,k)=>text(j+.5,-.25-(a.length-1-k)*.23,v??'?',.24));
if(p.fleet)text(w/2,h+.42,p.fleet.map(f=>f.name).join(' · '),.34);if(mode==='bridge'){if(!Array.isArray(g.edges)){const isl=p.clues.map(c=>c.cell).sort((a,b)=>a-b),iset=new Set(isl);g.edges=[];for(const a of isl){let r=-1,d=-1;for(let x=a+1;x<w*h&&(x/w|0)===(a/w|0);x++)if(iset.has(x)){r=x;break}for(let y=a+w;y<w*h;y+=w)if(iset.has(y)){d=y;break}if(r>=0)g.edges.push([a,r]);if(d>=0)g.edges.push([a,d]);}}g.edges.forEach(([a,z],i)=>{const x=(a%w+z%w)/2+.5,y=((a/w|0)+(z/w|0))/2+.5;if(input[i]){const dx=z%w-a%w,dy=(z/w|0)-(a/w|0),len=Math.abs(dx+dy),ux=dx/len,uy=dy/len;for(const offset of input[i]===2?[-.065,.065]:[0])svg('line',{x1:a%w+.5+ux*.22-uy*offset,y1:(a/w|0)+.5+uy*.22+ux*offset,x2:z%w+.5-ux*.22-uy*offset,y2:(z/w|0)+.5-uy*.22+ux*offset,stroke:'#173d50','stroke-width':.065});}else if(active[i])text(x,y,'＋');group(x-.34,y-.34,i,.68)})}else if(mode==='vertex'){input.forEach((v,i)=>{let x=i%(w+1),y=i/(w+1)|0;if(v)for(let d=0;d<4;d++)if(v&(1<<d))svg('line',{x1:x,y1:y,x2:x+[0,.5,0,-.5][d],y2:y+[-.5,0,.5,0][d],stroke:'#173d50','stroke-width':.095,'stroke-linecap':'round'});group(x-.4,y-.4,i,.8)})}else input.forEach((_,i)=>{if(active[i]&&!(p.blocked?.includes(i)||p.blocks?.some(o=>o.cell===i)))group(i%w,i/w|0,i)})}
$('action').textContent=mode==='region'?'境界線の形を選び、各マスに置きます。':mode==='bridge'?'橋の本数を選び、島の間の＋を押します。':'下の記号を選び、盤面をタップします。↶で一手戻せます。';
$('start').onclick=()=>{location.hash='play';openGame()};$('back').onclick=()=>{location.hash='';$('game').hidden=true;$('home').hidden=false};window.onhashchange=()=>{if(location.hash!=='#play'){$('game').hidden=true;$('home').hidden=false}else openGame()};if(location.hash==='#play')openGame();$('undo').onclick=()=>{if(history.length){input=history.pop();save();draw();$('status').textContent=''}};$('check').onclick=()=>{$('status').textContent=answer.every((v,i)=>!active[i]||input[i]===v)?'✓ 正解！':'まだ完成していません'};
function printSheets(withAnswer){
 const saved=input,wasHome=$('game').hidden,output=$('paper');
 if(wasHome)openGame();
 const original=input;output.replaceChildren();
 for(const solution of (withAnswer?[false,true]:[false])){
 input=solution?answer.slice():answer.map(()=>0);draw();
 const sheet=document.createElement('article'),title=document.createElement('h2'),info=document.createElement('p');
 title.textContent=name+'　'+(solution?'解答':'問題');info.textContent=$('caption').textContent+'　'+p.id;
 const board=$('board').cloneNode(true);board.removeAttribute('id');board.querySelectorAll('[role=button]').forEach(e=>e.remove());
 sheet.append(title,info,board);const note=document.createElement('p');note.textContent=rule;sheet.append(note);output.append(sheet)}
 input=original;draw();if(wasHome){$('home').hidden=false;$('game').hidden=true}
 $('pagesize').textContent='@page{size:'+($('format').value==='A3'?'A3':'A4')+' portrait;margin:12mm}';
 window.print()
}
$('pdf').onclick=()=>printSheets($('include').checked);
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
