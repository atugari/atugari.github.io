const $=id=>document.getElementById(id),names={word:'ワードサーチ',tents:'テントと木',ships:'バトルシップ',parking:'駐車場脱出',peg:'ペグソリティア',pipes:'回転配管'},labels=['標準','やや難','難','上級','最上級'];
const LIST=typeof STOCK!=='undefined'&&Array.isArray(STOCK)?STOCK:[];
let g,p,n,state,history=[],selected=null,found=[],answerView=false;
const movePad=document.createElement('div');movePad.id='movePad';movePad.style.cssText='display:flex;gap:8px;align-items:center;justify-content:center;margin:10px auto;min-height:44px;flex-wrap:wrap';
function options(el,values){el.replaceChildren(...values.map(([v,t])=>new Option(t,v)))}
options($('level'),[1,2,3,4,5].map(k=>[k,labels[k-1]]));
function sizes(){options($('size'),[...new Set(LIST.filter(g=>g.level==$('level').value).map(g=>g.puzzle.size))].map(n=>[n,n+'×'+n]));questions()}
function questions(){options($('question'),LIST.map((g,i)=>[g,i]).filter(([g])=>g.level==$('level').value&&g.puzzle.size==$('size').value).map(([,i],k)=>[i,'第'+(k+1)+'問']))}
$('level').onchange=sizes;$('size').onchange=questions;
if(LIST.length){sizes()}else{$('start').disabled=true;const note=document.createElement('p');note.textContent='問題データを読み込めませんでした。通信状態を確認して、ページを読み直してください。';note.style.cssText='font-weight:bold;color:#a33';$('menu').append(note)}
function start(){const rec=LIST[+$('question').value];if(!rec)return;g=rec;p=g.puzzle;n=p.size;state=g.game==='pipes'?p.ports.slice():g.game==='parking'?p.cars.map(a=>a[0]):g.game==='peg'?Array.from({length:n*n},(_,i)=>+p.pegs.includes(i)):Array(n*n).fill(0);found=[];history=[];selected=null;try{const saved=JSON.parse(localStorage.getItem(g.id));if(saved){state=saved.state;found=saved.found}}catch{}$('play').hidden=false;$('menu').hidden=true;$('status').textContent='';draw()}
function save(){try{localStorage.setItem(g.id,JSON.stringify({state,found}))}catch{}}
function remember(){history.push(JSON.stringify({state,found}));}
function click(i){
 if(answerView)return;
 if(g.game==='word'){
 if(selected===null){selected=i;draw();return}
 const a=selected;selected=null;let dx=i%n-a%n,dy=(i/n|0)-(a/n|0),len=Math.max(Math.abs(dx),Math.abs(dy));
 if(len&&(!dx||!dy||Math.abs(dx)===Math.abs(dy))){const path=Array.from({length:len+1},(_,j)=>a+j*(Math.sign(dx)+n*Math.sign(dy))),w=path.map(i=>p.board[i]).join('');const word=p.words.find(v=>v===w||v===[...w].reverse().join(''));if(word&&!found.some(a=>a.word===word)){remember();found.push({word,path});save()}}
 }else if(g.game==='peg'){
 if(state[i])selected=i;
 else if(selected!==null){const a=selected,dx=i%n-a%n,dy=(i/n|0)-(a/n|0),mid=(a+i)/2;if((Math.abs(dx)===2&&!dy||Math.abs(dy)===2&&!dx)&&state[mid]){remember();state[a]=state[mid]=0;state[i]=1;save()}selected=null}
 }else if(g.game==='parking'){
 const car=p.cars.findIndex(([a,d,l],j)=>Array.from({length:l},(_,k)=>state[j]+k*d).includes(i));
 if(car>=0)selected=car;
 else if(selected!==null){const j=selected,[,d,l]=p.cars[j],a=state[j];let end=d===1?(a/n|0)*n+i%n:a%n+(i/n|0)*n;if(d===1?(i/n|0)!==(a/n|0):i%n!==a%n)return;
 if(end>a)end-=(l-1)*d;
 const occupied=new Set(p.cars.flatMap(([,step,length],k)=>k===j?[]:Array.from({length},(_,z)=>state[k]+z*step)));
 let valid=end>=0&&end+(l-1)*d<n*n&&(d!==1||(end/n|0)===((end+l-1)/n|0));
 for(let v=Math.min(a,end);v<=Math.max(a,end)&&valid;v+=d)for(let k=0;k<l;k++)if(occupied.has(v+k*d))valid=false;
 if(valid){remember();state[j]=end;save()}selected=null}
 }else{
 if(p.trees?.includes(i)||p.water?.includes(i))return;remember();state[i]=g.game==='pipes'?((state[i]<<1)&15)|(state[i]>>3):(state[i]+1)%3;save()
 }draw()
}
function moveCar(j,sign){
 const[,d,l]=p.cars[j],a=state[j],end=a+sign*d;
 if(end<0||end+(l-1)*d>=n*n)return;
 if(d===1&&(end/n|0)!==((end+(l-1))/n|0))return;
 const occupied=new Set(p.cars.flatMap(([,step,length],k)=>k===j?[]:Array.from({length},(_,z)=>state[k]+z*step)));
 for(let k=0;k<l;k++)if(occupied.has(end+k*d))return;
 remember();state[j]=end;save();draw()
}
function pipeSVG(v,on){
 const pts={1:[0,20],2:[20,40],4:[40,20],8:[20,0]};let lines='';
 for(const b of[1,2,4,8])if(v&b)lines+='<line x1="20" y1="20" x2="'+pts[b][0]+'" y2="'+pts[b][1]+'"/>';
 const col=on?'#22654f':'#a9c2b4';
 return '<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="'+col+'" stroke-width="7" stroke-linecap="round">'+lines+'</g><circle cx="20" cy="20" r="3.5" fill="'+col+'"/></svg>';
}
function pipeLinks(){
 const opp={1:4,4:1,2:8,8:2},delta={1:-1,2:n,4:1,8:-n},seen=new Set([p.start]),q=[p.start];
 while(q.length){const i=q.pop(),r=(i/n|0),c=i%n;
  for(const b of[1,2,4,8]){if(!(state[i]&b))continue;const nc=c+(b===1?-1:b===4?1:0),nr=r+(b===2?1:b===8?-1:0);
   if(nc<0||nr<0||nc>=n||nr>=n)continue;const j=i+delta[b];if(state[j]&opp[b]&&!seen.has(j)){seen.add(j);q.push(j)}}}
 return seen;
}
function draw(){
 $('status').textContent='';
 const board=$('board');board.replaceChildren();const cells=Array(n*n).fill(''),shades=Array(n*n).fill(''),line=['','╴','╷','┐','╶','─','┌','┬','╵','┘','│','┤','└','┴','├','┼'];
 if(g.game==='word'){p.board.forEach((v,i)=>cells[i]=v);for(const a of found)for(const i of a.path)shades[i]='green';$('extra').textContent=p.words.map(w=>(found.some(a=>a.word===w)?'✓ ':'')+w).join('　')}
 if(['tents','ships'].includes(g.game)){state.forEach((v,i)=>{cells[i]=v===1?(g.game==='tents'?'⛺':'■'):v===2?'×':''});p.trees.forEach(i=>cells[i]='🌳');p.water.forEach(i=>cells[i]='≈');
  $('extra').textContent=g.game==='ships'?(()=>{const cnt={};for(const l of p.fleet)cnt[l]=(cnt[l]||0)+1;return '船の内訳：'+Object.keys(cnt).sort((a,b)=>b-a).map(l=>'長さ'+l+'が'+cnt[l]+'隻').join('、')})():'木の数だけテントを置きます'}
 if(g.game==='pipes')state.forEach((v,i)=>cells[i]=line[v]);
 if(g.game==='peg'){state.forEach((v,i)=>cells[i]=v?'●':'·');cells[p.goal]+='◎'}
 if(g.game==='parking')p.cars.forEach(([,d,l],j)=>{for(let k=0;k<l;k++){let i=state[j]+k*d;cells[i]=(j===0?'🚗':j+1)+(d===1?'↔':'↕');shades[i]=j===0?'green':''}});
 const links=g.game==='pipes'?pipeLinks():null;
 const mkBtn=i=>{const v=cells[i];let b=document.createElement('button');b.textContent=v;b.className=shades[i]+((g.game==='parking'?selected!==null&&p.cars[selected]&&Array.from({length:p.cars[selected][2]},(_,k)=>state[selected]+k*p.cars[selected][1]).includes(i):i===selected)?' selected':'');b.setAttribute('aria-label',(i/n+1|0)+'行'+(i%n+1)+'列 '+v);b.onclick=()=>click(i);
  if(g.game==='pipes')b.innerHTML=pipeSVG(state[i],links.has(i));
  const car=p.cars.findIndex(([,step,len],j)=>Array.from({length:len},(_,z)=>state[j]+z*step).includes(i));
  b.textContent='';
  b.className='space';
  b.setAttribute('aria-label',(1+Math.floor(i/n))+'行'+(1+i%n)+'列 '+(car<0?'空きマス':(car===0?'赤い':'')+(car+1)+'番の車 '+(p.cars[car][1]===1?'左右':'上下')));
  if(car>=0)b.setAttribute('aria-pressed',String(selected===car));
  return b};
 if(['tents','ships'].includes(g.game)){
  board.style.gridTemplateColumns='repeat('+n+',1fr) 1.5em';board.style.gridTemplateRows='1.5em repeat('+n+',1fr)';
  const hint=t=>{const d=document.createElement('div');d.className='hint';d.textContent=t;return d};
  p.columns.forEach(c=>board.append(hint(c)));board.append(hint(''));
  for(let r=0;r<n;r++){for(let c=0;c<n;c++)board.append(mkBtn(r*n+c));board.append(hint(p.rows[r]))}
 }else{
  board.style.gridTemplateColumns='repeat('+n+',1fr)';board.style.gridTemplateRows='';
  cells.forEach((v,i)=>board.append(mkBtn(i)));
 }
 if(g.game==='parking'){
  board.dataset.pieces='cars';
  p.cars.forEach(([,step,len],j)=>{
   const car=document.createElement('span'),horizontal=step===1,at=state[j];
   car.className='vehicle '+(horizontal?'across':'along')+(selected===j?' chosen':'');
   car.setAttribute('aria-hidden','true');
   car.style.cssText='left:'+100*(at%n)/n+'%;top:'+100*Math.floor(at/n)/n+'%;width:'+100*(horizontal?len:1)/n+'%;height:'+100*(horizontal?1:len)/n+'%';
   car.style.setProperty('--paint',j===0?'#bd3529':['#347299','#946124','#29766a','#755b97'][j%4]);
   const number=document.createElement('b');number.textContent=j+1;car.append(number);board.append(car);
  });
  const gate=document.createElement('span');gate.className='exit-mark';
  gate.setAttribute('aria-hidden','true');gate.style.top=(100*Math.floor(p.exit/n)/n)+'%';gate.style.height=(100/n)+'%';
  board.append(gate);
  $('extra').textContent='赤い1番の車を右端の出口へ。';
  if(!movePad.isConnected)board.after(movePad);
  movePad.replaceChildren();
  if(selected===null){const s=document.createElement('span');s.textContent='動かす車を選んでください。';movePad.append(s)}
  else{const j=selected,[,d]=p.cars[j];const label=document.createElement('span');label.textContent=(j===0?'赤い1番':(j+1)+'番の車')+'を動かす';
   const mk=(t,s)=>{
    const b=document.createElement('button');b.textContent=t;
    const edge=state[j]+(s===1?p.cars[j][2]:-1)*d;
    b.disabled=edge<0||edge>=n*n||(d===1&&Math.floor(edge/n)!==Math.floor(state[j]/n))||
       p.cars.some(([,step,len],k)=>k!==j&&Array.from({length:len},(_,z)=>state[k]+z*step).includes(edge));
    b.onclick=()=>{const focused=b===document.activeElement;moveCar(j,s);
     if(focused)([...movePad.querySelectorAll('button')].find(x=>!x.disabled&&x.textContent===t)||movePad.querySelector('button:not(:disabled)'))?.focus({preventScroll:true})};
    return b
   };
   movePad.append(label,d===1?mk('◀ 左へ',-1):mk('▲ 上へ',-1),d===1?mk('右へ ▶',1):mk('下へ ▼',1))}
 }else if(movePad.isConnected)movePad.remove();
 $('caption').textContent=names[g.game]+'　'+labels[g.level-1]+'　'+n+'×'+n;
}
$('start').onclick=start;$('back').onclick=()=>{$('play').hidden=true;$('menu').hidden=false};
$('undo').onclick=()=>{if(history.length){const a=JSON.parse(history.pop());state=a.state;found=a.found;selected=null;save();draw()}};
$('check').onclick=()=>{const correct=g.game==='word'?found.length===p.words.length:g.game==='parking'?state[0]===p.exit-1:g.game==='peg'?state.filter(Boolean).length===1&&state[p.goal]:g.game==='pipes'?state.every((v,i)=>v===g.solution[i]):state.every((v,i)=>(v===1)===g.solution.includes(i));$('status').textContent=correct?'✓ クリア！':'まだ完成していません'};
$('print').onclick=()=>{
 const keep=g?{g,state,found}:null;
 const rec=LIST[+$('question').value];if(!rec)return;g=rec;p=g.puzzle;n=p.size;selected=null;found=[];
 const paper=$('paper');paper.replaceChildren();
 const rc=i=>((i/n|0)+1)+'行'+(i%n+1)+'列';
 for(const solution of ($('answers').checked?[false,true]:[false])){
 if(g.game==='word'){state=Array(n*n).fill(0);found=solution?g.solution.map((path,i)=>({word:p.words[i],path})):[]}
 else if(g.game==='parking'){state=p.cars.map(a=>a[0]);if(solution)for(const [j,pos] of g.solution)state[j]=pos}
 else if(g.game==='peg')state=Array.from({length:n*n},(_,i)=>solution?+ (i===p.goal):+p.pegs.includes(i));
 else if(g.game==='pipes')state=solution?g.solution.slice():p.ports.slice();
 else state=Array.from({length:n*n},(_,i)=>solution&&g.solution.includes(i)?1:0);
 draw();let page=document.createElement('article'),title=document.createElement('h2');title.textContent=$('caption').textContent+(solution?' 解答':' 問題');let extra=$('extra').cloneNode(true);extra.removeAttribute('id');let grid=$('board').cloneNode(true);grid.removeAttribute('id');grid.className='grid';page.append(title,extra,grid);
 if(solution&&g.game==='peg'){let steps=document.createElement('p');steps.style.whiteSpace='pre-line';steps.textContent='手順（'+g.solution.length+'手）\n'+g.solution.map(([a,m,b],k)=>(k+1)+'手目：'+rc(a)+'の駒 → '+rc(b)+'へ（'+rc(m)+'の駒を取る）').join('\n');page.append(steps)}
 if(solution&&g.game==='parking'){let steps=document.createElement('p');steps.style.whiteSpace='pre-line';steps.textContent='移動後の位置（横向きの車は左端、縦向きの車は上端）\n'+g.solution.map(([j,pos])=>(j===0?'赤い1番':(j+1)+'番の車')+'：'+rc(pos)).join('\n');page.append(steps)}
 paper.append(page)}
 if(keep){g=keep.g;p=g.puzzle;n=p.size;state=keep.state;found=keep.found;selected=null;draw()}else{g=null}
 $('pagesize').textContent='@page{size:'+($('format').value==='A3'?'A3':'A4')+' portrait;margin:12mm}';window.print()
};
