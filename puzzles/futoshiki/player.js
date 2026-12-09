'use strict';
const DATA=typeof STOCK==='object'&&STOCK&&Array.isArray(STOCK.items)?STOCK:{game:'unavailable',name:'問題',rule:'',items:[]};
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',LEVELS=['標準','やや難','難','上級','最上級'];
let g,p,state,undo=[],selected=null,pen=1,pieces=[],target=[],first=null,view=[0,0,1,1],printing=false;
const kind=DATA.game,records=DATA.items.filter(g=>g&&g.game===DATA.game&&typeof g.id==='string'&&g.puzzle&&g.solution&&Number.isInteger(g.level)&&g.level>=1&&g.level<=5);
$('empty').hidden=records.length>0;$('reload').onclick=()=>location.reload();
function sizeOf(g){const p=g.puzzle;return kind==='tangram'?'7枚・'+(p.rotationStep||90)+'°':(p.width||p.size)+'×'+(p.height||p.size)}
function options(el,rows){el.replaceChildren(...rows.map(([v,t])=>new Option(t,v)))}
function sizes(){options($('size'),[...new Set(records.filter(g=>g.level==$('level').value).map(sizeOf))].map(v=>[v,v]));questions()}
function questions(){options($('question'),records.map((g,i)=>[g,i]).filter(([g])=>g.level==$('level').value&&sizeOf(g)===$('size').value).map(([,i],k)=>[i,'第'+(k+1)+'問']));$('start').disabled=!$('question').options.length;$('print').disabled=!$('question').options.length}
options($('level'),[1,2,3,4,5].filter(k=>records.some(g=>g.level===k)).map(k=>[k,LEVELS[k-1]]));$('level').onchange=sizes;$('size').onchange=questions;sizes();
function fixed(){return new Map(p.givens||[])}
function remember(){undo.push(JSON.stringify(state));if(undo.length>300)undo.shift()}
function save(){if(printing)return;try{localStorage.setItem('pare:'+kind+':'+g.id,JSON.stringify(state))}catch{}}
function blankMagnets(){const givens=fixed();return {values:p.tiles.map(([a,b])=>{const choices=[[1,-1],[-1,1],[0,0]].map((v,k)=>[v,k]).filter(([v])=>(!givens.has(a)||givens.get(a)===v[0])&&(!givens.has(b)||givens.get(b)===v[1]));return choices.length===1?choices[0][1]:null})}}
function trayState(){let maxX=Math.max(...target.flat().map(v=>v[0]));return {polygons:pieces.map(({polygon},i)=>{const minX=Math.min(...polygon.map(v=>v[0])),minY=Math.min(...polygon.map(v=>v[1]));return polygon.map(([x,y])=>[x-minX+maxX+1+(i%2)*3,y-minY+Math.floor(i/2)*3])})}}
function open(){
 g=records[Number($('question').value)];p=g.puzzle;selected=null;first=null;pen=1;undo=[];$('status').textContent='';
 if(kind==='dominosa')state={pairs:[]};else if(kind==='magnets')state=blankMagnets();
 else if(kind==='tangram'){
  pieces=Geo.solution(g);target=Geo.target(g);
  let flat=target.flat(),maxX=Math.max(...flat.map(v=>v[0])),maxY=Math.max(...flat.map(v=>v[1]));
  state=trayState();
  view=[-1,-1,maxX+8,Math.max(maxY+2,13)];
 }else state={values:Array((p.width||p.size)*(p.height||p.size)).fill(0)};
 try{let saved=JSON.parse(localStorage.getItem('pare:'+kind+':'+g.id));if(saved&&validState(saved))state=saved}catch{}
 $('menu').hidden=true;$('play').hidden=false;palette();draw();
}
function validState(s){
 if(kind==='dominosa'){
  const w=p.width,n=w*p.height;
  return Array.isArray(s.pairs)&&s.pairs.length<=n/2&&new Set(s.pairs.flat()).size===s.pairs.length*2&&s.pairs.every(a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isInteger(v)&&v>=0&&v<n)&&(Math.abs(a[0]-a[1])===w||Math.abs(a[0]-a[1])===1&&(a[0]/w|0)===(a[1]/w|0)));
 }
 if(kind==='tangram')return Array.isArray(s.polygons)&&s.polygons.length===7&&s.polygons.every((a,i)=>a.length===pieces[i].polygon.length&&a.every(v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1000)));
 if(!Array.isArray(s.values)||s.values.length!==(kind==='magnets'?p.tiles.length:(p.width||p.size)*(p.height||p.size)))return false;
 if(kind==='magnets')return s.values.every(v=>v===null||[0,1,2].includes(v));
 const allowed=kind==='kakurasu'?[0,1,2]:[0,...(p.bank||Array.from({length:p.size},(_,i)=>i+1))];
 return s.values.every(v=>allowed.includes(v));
}
function palette(){
 $('tools').replaceChildren();let values=[];
 if(kind==='tangram')values=[0,1,2,3,4,5,6];
 else if(['futoshiki','crossmath'].includes(kind))values=[0,...(p.bank||Array.from({length:p.size},(_,i)=>i+1))];
 else if(kind==='kakurasu')values=[1,2,0];
 values.forEach(v=>{let b=document.createElement('button');b.textContent=kind==='tangram'?'片'+(v+1):kind==='kakurasu'?({0:'⌫',1:'■',2:'×'}[v]):v||'⌫';b.onclick=()=>{if(kind==='tangram')selected=v;else pen=v;for(const z of $('tools').children)z.setAttribute('aria-pressed',z===b);draw()};b.setAttribute('aria-pressed',kind!=='tangram'&&v===pen);$('tools').append(b)});
 $('rotate').hidden=kind!=='tangram';$('flip').hidden=kind!=='tangram';
}
function svg(name,attrs,parent=$('board'),content){let e=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(content!==undefined)e.textContent=content;parent.append(e);return e}
function text(x,y,value,size=.34){svg('text',{x,y:y+.12,'font-size':size,'text-anchor':'middle',fill:'#233f36',stroke:'#fffdf7','stroke-width':.025,'paint-order':'stroke'},undefined,value)}
function draw(){
 const b=$('board');b.replaceChildren();$('caption').textContent=DATA.name+'　'+LEVELS[g.level-1]+'　'+sizeOf(g);
 if(kind==='tangram'){
  Array.from($('tools').children).forEach((button,i)=>button.setAttribute('aria-pressed',i===selected));
  b.setAttribute('viewBox',view.join(' '));target.forEach(poly=>svg('polygon',{points:poly.map(v=>v.join(',')).join(' '),fill:'#e2e5da',stroke:'#e2e5da','stroke-width':.01}));
  state.polygons.forEach((poly,i)=>{const e=svg('polygon',{points:poly.map(v=>v.join(',')).join(' '),fill:['#e9ab67','#e6c36d','#a1cbb7','#77b5c0','#c59ebe','#b4b9da','#d3ad9e'][i],stroke:selected===i?'#174939':'#fff','stroke-width':selected===i?.09:.035,tabindex:0,role:'button','aria-label':'ピース'+(i+1),'data-piece':i});e.onclick=e=>{e.stopPropagation();selected=i;draw()};e.onkeydown=e=>{if(e.key==='Enter'){selected=i;draw()}};text(poly.reduce((s,v)=>s+v[0],0)/poly.length,poly.reduce((s,v)=>s+v[1],0)/poly.length,i+1,.38)});
  return
 }
 const w=p.width||p.size,h=p.height||p.size;b.setAttribute('viewBox',[-1.3,-1,w+2.8,h+2.3].join(' '));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=y*w+x,fill=kind==='kakurasu'&&state.values[i]===1?'#85b69b':'#fffdf6';
  svg('rect',{x,y,width:1,height:1,fill,stroke:'#c6cfc2','stroke-width':.025});
  let label='';
  if(kind==='dominosa')label=p.numbers[i];
  if(['futoshiki','crossmath'].includes(kind))label=fixed().get(i)||state.values[i]||'';
  if(kind==='magnets'){let k=p.tiles.findIndex(a=>a.includes(i)),at=p.tiles[k].indexOf(i),v=state.values[k];label=v===null?'':v===2?'×':(v===0?at===0:at===1)?'+':'−'}
  if(kind==='kakurasu'&&state.values[i]===2)label='×';
  if(label!=='')text(x+.5,y+.5,label,.46);
  if(i===first)svg('rect',{x:x+.05,y:y+.05,width:.9,height:.9,fill:'none',stroke:'#ce8b2e','stroke-width':.09});
 }
 if(kind==='magnets'){
  p.tiles.forEach(([a,z])=>svg('rect',{x:Math.min(a%w,z%w),y:Math.min(a/w|0,z/w|0),width:(a/w|0)===(z/w|0)?2:1,height:(a/w|0)===(z/w|0)?1:2,fill:'none',stroke:'#547361','stroke-width':.07}));
  p.rowPlus.forEach((v,y)=>text(-.65,y+.5,'+'+v+' −'+p.rowMinus[y],.24));p.colPlus.forEach((v,x)=>{text(x+.5,-.55,'+'+v,.24);text(x+.5,-.2,'−'+p.colMinus[x],.24)});
 }
 if(kind==='kakurasu'){p.rows.forEach((v,y)=>text(-.5,y+.5,v));p.columns.forEach((v,x)=>text(x+.5,-.45,v));for(let x=0;x<w;x++)text(x+.5,h+.5,x+1,.23);for(let y=0;y<h;y++)text(w+.5,y+.5,y+1,.23)}
 if(kind==='crossmath'){p.rows.forEach(([op,v],y)=>text(w+.65,y+.5,(op==='*'?'×':'+')+v,.22));p.columns.forEach(([op,v],x)=>text(x+.5,-.45,(op==='*'?'×':'+')+v,.21))}
 if(kind==='futoshiki')p.less.forEach(([a,z])=>{let horizontal=(a/w|0)===(z/w|0);text((a%w+z%w+1)/2,((a/w|0)+(z/w|0)+1)/2,horizontal?a<z?'＜':'＞':a<z?'∧':'∨',.36)});
 if(kind==='dominosa')state.pairs.forEach(([a,z])=>{let x=Math.min(a%w,z%w),y=Math.min(a/w|0,z/w|0),horizontal=(a/w|0)===(z/w|0);svg('rect',{x:x+.07,y:y+.07,width:(horizontal?2:1)-.14,height:(horizontal?1:2)-.14,rx:.1,fill:'none',stroke:'#c48429','stroke-width':.08})});
 for(let i=0;i<w*h;i++){let e=svg('rect',{x:i%w,y:i/w|0,width:1,height:1,fill:'transparent',tabindex:0,role:'button','aria-label':(i/w+1|0)+'行'+(i%w+1)+'列'});e.onclick=()=>cell(i);e.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cell(i)}}}
}
function cell(i){
 if(kind==='dominosa'){
  let old=state.pairs.findIndex(a=>a.includes(i));
  if(old>=0){remember();state.pairs.splice(old,1);first=null}
  else if(first===null)first=i;
  else{const w=p.width,a=first;first=null;if(Math.abs(a-i)===w||Math.abs(a-i)===1&&(a/w|0)===(i/w|0)){remember();state.pairs.push([Math.min(a,i),Math.max(a,i)])}}
 }else if(kind==='magnets'){let k=p.tiles.findIndex(a=>a.includes(i));if(p.tiles[k].some(i=>fixed().has(i)))return;remember();state.values[k]=state.values[k]===null?0:state.values[k]===2?null:state.values[k]+1}
 else{if(fixed().has(i))return;remember();state.values[i]=state.values[i]===pen?0:pen}
 save();$('status').textContent='';draw()
}
function check(){
 if(kind==='tangram')return Geo.check(g,state.polygons);
 if(kind==='dominosa'){let a=state.pairs.flat();if(a.length!==p.width*p.height||new Set(a).size!==a.length)return false;let pairs=state.pairs.map(c=>c.map(i=>p.numbers[i]).sort((a,b)=>a-b).join(','));return new Set(pairs).size===pairs.length}
 if(kind==='magnets'){let values=Array(p.width*p.height).fill(0);p.tiles.forEach(([a,b],k)=>{let v=state.values[k];values[a]=v===0?1:v===1?-1:0;values[b]=-values[a]});return state.values.every(v=>v!==null)&&values.every((v,i)=>v===g.solution[i])}
 if(kind==='kakurasu')return state.values.every((v,i)=>(v===1?1:0)===g.solution[i]);
 return state.values.every((v,i)=>(fixed().get(i)||v)===g.solution[i]);
}
function transform(angle,flip=false){if(selected===null)return;remember();let poly=state.polygons[selected],cx=poly.reduce((s,v)=>s+v[0],0)/poly.length,cy=poly.reduce((s,v)=>s+v[1],0)/poly.length,c=Math.cos(angle),s=Math.sin(angle);state.polygons[selected]=poly.map(([x,y])=>{x-=cx;y-=cy;if(flip)x=-x;return [cx+x*c-y*s,cy+x*s+y*c]});save();draw()}
$('rotate').onclick=()=>transform((p.rotationStep||90)*Math.PI/180);$('flip').onclick=()=>transform(0,true);
function movePiece(x,y){if(selected===null)return;remember();let poly=state.polygons[selected],cx=poly.reduce((s,v)=>s+v[0],0)/poly.length,cy=poly.reduce((s,v)=>s+v[1],0)/poly.length;poly=poly.map(([a,b])=>[a+x-cx,b+y-cy]);let anchors=target.flat().concat(state.polygons.filter((a,i)=>i!==selected).flat()),best=.32,delta=null;for(const a of poly)for(const b of anchors){let d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<best){best=d;delta=[b[0]-a[0],b[1]-a[1]]}}if(delta)poly=poly.map(([a,b])=>[a+delta[0],b+delta[1]]);state.polygons[selected]=poly;save();draw()}
$('board').onclick=e=>{if(kind!=='tangram'||selected===null)return;const point=new DOMPoint(e.clientX,e.clientY).matrixTransform($('board').getScreenCTM().inverse());movePiece(point.x,point.y)};
$('start').onclick=open;$('back').onclick=()=>{$('play').hidden=true;$('menu').hidden=false};
$('undo').onclick=()=>{if(undo.length){state=JSON.parse(undo.pop());first=null;save();draw();$('status').textContent=''}};
$('check').onclick=()=>{$('status').textContent=check()?'✓ クリア！':'まだ完成していません'};
function solvedState(){if(kind==='tangram')return {polygons:Geo.solution(g).map(a=>a.polygon)};if(kind==='dominosa')return {pairs:g.solution.map(a=>a[1])};if(kind==='magnets')return {values:p.tiles.map(([a,b])=>g.solution[a]===0?2:g.solution[a]===1?0:1)};return {values:g.solution.slice()}}
$('print').onclick=()=>{
 if(!records.length)return;
 // Always load the problem currently selected in the menu.
 if(!g||g!==records[Number($('question').value)])open();
 const saved=state,sel=selected,oldFirst=first;selected=null;first=null;printing=true;$('paper').replaceChildren();
 for(const answer of ($('answers').checked?[false,true]:[false])){
  if(answer)state=solvedState();else if(kind==='tangram')state=trayState();
  else state=kind==='dominosa'?{pairs:[]}:kind==='magnets'?blankMagnets():{values:Array((p.width||p.size)*(p.height||p.size)).fill(0)};
  draw();let article=document.createElement('article'),title=document.createElement('h2');title.textContent=$('caption').textContent+(answer?' 解答':' 問題');let board=$('board').cloneNode(true);board.removeAttribute('id');let note=document.createElement('p');note.textContent=DATA.rule;article.append(title,board,note);$('paper').append(article)
 }
 state=saved;selected=sel;first=oldFirst;printing=false;draw();$('pagecss').textContent='@page{size:'+($('format').value==='A3'?'A3':'A4')+' portrait;margin:12mm}:root{--printBoardHeight:'+($('format').value==='A3'?'285mm':'185mm')+'}';window.print();
};
