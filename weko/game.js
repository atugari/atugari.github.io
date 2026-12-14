/* 座標は六角格子 (q, r)。重りの位置には色玉を置かない。 */
const Rules=(()=>{
  const goal=4, limit=18, positions=[], find=new Map(), dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
  for(let r=-3;r<=3;r++)for(let q=-3;q<=3;q++) if(Math.abs(q+r)<=3){
    find.set(q+','+r,positions.length);
    positions.push({q,r,x:q+r/2+4,y:r*Math.sqrt(3)/2+3.422,row:r+4,col:q+4+Math.min(r,0)});
  }
  const rays=positions.map(({q,r})=>dirs.map(([dq,dr])=>{
    const ray=[];
    for(let step=1;step<=6;step++){
      const index=find.get([q+step*dq,r+step*dr].join(','));
      if(index!=null)ray.push(index);
    }
    return ray;
  }));
  // Rotationally symmetric openings, with the two colours interchanged.
  const openings=[
    '1002020102002010120120201001020101002',
    '1002020100101020210210102020020101002',
    '1020020101010200120120010202020100102',
    '1002020101002020210210101002020101002',
    '1020202010100200220110010020201010102',
    '2010010101002010120120201002020200201',
    '1010020101002010120120201002020100202',
    '0120201010202101000002021010202010120'
  ];
  function start(id=0,first=1){
    return {b:Uint8Array.from(openings[id%openings.length],Number),at:18,s:[0,0,0],side:first,ply:0,win:0};
  }
  function legal(state,i){return Number.isInteger(i)&&i>=0&&i<37&&state.b[i]===0&&state.at!==i&&!state.win}
  // Read every ray from the original position so the order of the six pulls never matters.
  function play(state,i,detail=false){
    if(!legal(state,i))return null;
    const {b,s,side}=state, next=b.slice(),score=s.slice(),line=rays[i],motion=detail?[]:null, hit=[0,0,0,0,0,0];
    let dist=0;
    for(let j=0;j<6;j++){
      const ray=line[j];
      for(let k=0;k<ray.length;k++){
        const from=ray[k],c=b[from];
        if(c){
          hit[j]=c;next[from]=0;dist+=k;
          if(detail)motion.push({from,to:ray[0],color:c,ray:j,steps:k});
          break;
        }
      }
    }
    for(let j=0;j<3;j++) {
      const c=hit[j];
      if(c&&hit[j+3]===c){
        score[c]++; hit[j]=hit[j+3]=0;
        if(detail)for(const m of motion)if(m.ray%3===j)m.take=true;
      }
    }
    for(let j=0;j<6;j++)if(hit[j])next[line[j][0]]=hit[j];
    const ply=state.ply+1;
    let win=0;
    if(ply===limit||score[1]>=goal||score[2]>=goal)
      win=score[1]===score[2]?3:score[1]>score[2]?1:2;
    return {b:next,at:i,s:score,side:3-side,ply,win,motion,dist};
  }
  // One-ply threats plus the number of available alternative captures.
  function estimate(v){
    const c=v.side,other=3-c;
    if(v.win)return v.win===3?0:(v.win===c?1:-1)*(30000-v.ply*10);
    const b=v.b;
    let chance=0,risk=0,best=-2,urgent=0;
    for(let i=0;i<37;i++){
      if(b[i]||i===v.at)continue;
      let a=0,d=0;
      for(let j=0;j<3;j++){
        const l=rays[i][j],r=rays[i][j+3];
        if(l.length===0||r.length===0)continue;
        let x=0;
        for(let k=0;k<l.length;k++)if((x=b[l[k]]))break;
        if(!x)continue;
        for(let k=0;k<r.length;k++)if(b[r[k]]){
          if(x===b[r[k]]) x===c?a++:d++;
          break;
        }
      }
      chance+=a;risk+=d;best=Math.max(best,a-d);
      if(v.s[c]+a>=goal&&v.s[c]+a>v.s[other]+d) urgent=720;
    }
    return (v.s[c]-v.s[other])*119+best*74+Math.min(6,chance)*7-Math.min(6,risk)*8+urgent;
  }
  function choices(v){
    const list=[];
    for(let i=0;i<37;i++)if(legal(v,i)){
      const n=play(v,i);
      n.gain=(n.s[v.side]-v.s[v.side])-(n.s[n.side]-v.s[n.side]);
      n.sort=n.gain*50+Math.min(n.dist,9);
      list.push(n);
    }
    list.sort((a,b)=>b.sort-a.sort);
    return list;
  }
  function bestTurn(root,level=1,random=Math.random,past=[]){
    if(root.win)return -1;
    const opts=choices(root);
    const wins=opts.filter(n=>n.win===root.side);
    const pick=a=>a[Math.floor(random()*a.length)].at;
    if(wins.length)return pick(wins);
    if(level===0){
      // Occasional quiet moves make the beginner level forgiving.
      const gain=opts.filter(n=>n.gain>0), okay=opts.filter(n=>n.gain>=0&&(n.dist||n.gain));
      return pick(gain.length&&random()<.64?gain:okay.length?okay:opts);
    }
    let budget=level===1?1300:18500, nodes=0, exhausted=false;
    const values=new Map();
    function search(v,depth,alpha,beta){
      if(++nodes>budget){exhausted=true;return 0}
      if(v.win||depth<1)return estimate(v);
      let id='';
      if(depth>1){
        id=String.fromCharCode(v.at,depth,...v.b);
        if(values.has(id))return values.get(id);
      }
      let best=-Infinity,original=alpha;
      for(const n of choices(v)){
        const bias= (n.s[v.side]-v.s[v.side])*7 - (n.sort===0?10:0);
        const val=bias-search(n,depth-1,bias-beta,bias-alpha);
        if(exhausted)return 0;
        if(val>best)best=val;
        if(best>alpha)alpha=best;
        if(alpha>=beta)return best;
      }
      if(id&&best>original)values.set(id,best);
      return best;
    }
    let ranked;
    for(let d=1;d<=(level===1?2:5);d++){
      const record=[];
      let high=-Infinity;
      for(const n of opts){
        const margin=level===1?30:6;
        const repeat=past.filter(old=>old.side===n.side&&old.b.every((c,j)=>c===n.b[j])).length;
        const bias=(n.s[root.side]-root.s[root.side])*14-(n.sort===0?12:0)-repeat*135;
        const value=bias-search(n,d-1,-Infinity,bias-high+margin);
        if(exhausted)break;
        high=Math.max(value,high);
        record.push({at:n.at,value});
      }
      if(exhausted)break;
      ranked=record.sort((a,b)=>b.value-a.value);
      const order=new Map(ranked.map((m,i)=>[m.at,i]));
      opts.sort((a,b)=>order.get(a.at)-order.get(b.at));
      if(Math.abs(ranked[0].value)>20000)break;
    }
    if(!ranked)return opts[0].at;
    return pick(ranked.filter(m=>m.value>=ranked[0].value-(level===1?25:3)));
  }
  return {goal,limit,positions,rays,openings,legal,play,bestTurn,start};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Rules;

'use strict';
const $=x=>document.querySelector(x),$$=x=>Array.from(document.querySelectorAll(x));
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const {positions,legal,play,bestTurn}=Rules;
const arena=$('.arena'), wells=$('#wells'), paths=$('#paths'), mass=$('#mass'), modal=$('#dialog');
const levels=['やさしい','ふつう','つよい'];
const colors=['','red','blue'], colorNames=['','赤','青'];
const prefs={
  get(k,d){try{return localStorage.getItem('weko-'+k)??d}catch{return d}},
  put(k,v){try{localStorage.setItem('weko-'+k,String(v))}catch{}}
};
let level=Number(prefs.get('level',1)),sound=prefs.get('sound','1')!=='0';
if(![0,1,2].includes(level))level=1;
let mode='cpu',me=1,opening=0,first=1,state=Rules.start(),past=[],busy=false,session=0,advised=-1,hover=-1,armed=-1,focusIndex=0;
let botTimer,toastTimer,ctx,modalKind='',pendingEnd=false;
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const duration=ms=>reduced.matches?Math.min(ms,45):ms;
function felt(){
 let bits='';
 // Threadlike contours meander around the corners of the game cloth.
 for(let i=0;i<26;i++){
   const s=i*12;
   bits+='<path d="M-140 '+(535+s)+' C'+(245-s*.12)+' '+(604+s)+' '+(146+s*.15)+' '+(885+s*.53)+' '+(475-s*.4)+' '+(916+s*.56)+' S'+(888-s*.83)+' '+(1085+s*.52)+' '+(976-s*.34)+' 1320" stroke="#dfc884" opacity="'+(i===7||i===19?.34:.14)+'" stroke-width="'+(i%6===1?1.6:1)+'"/>';
   bits+='<path d="M'+(761+s*.82)+' -100 Q'+(910+s*.94)+' '+(176-s*.38)+' '+(1200+s*.72)+' '+(200-s*.44)+' T'+(1535+s*.45)+' '+(411-s*.68)+' Q'+(1609+s*.24)+' '+(550-s*.41)+' 1840 '+(552-s*.57)+'" stroke="#bfdbb1" opacity="'+(i===10||i===22?.27:.114)+'"/>';
 }
 $('#contours').innerHTML='<g fill="none">'+bits+'</g>';
}
felt();
function place(el,i){
  const p=positions[i];
  el.style.left=p.x/8*100+'%';el.style.top=p.y/7*100+'%';
}
function marble(c,extra=''){
  const el=document.createElement('i');el.className='piece '+colors[c]+' '+extra; el.setAttribute('aria-hidden','true');return el;
}
const dishLoc=[[36,58],[61,53],[45,32],[59,77],[20,38],[70,29],[82,64],[33,82]];
function dishes(){
  for(let c=1;c<=2;c++){
    const dish=$('#dish'+c);
    while(dish.childElementCount>state.s[c]*2)dish.lastElementChild.remove();
    while(dish.childElementCount<state.s[c]*2){
      const el=marble(c),[x,y]=dishLoc[dish.childElementCount];
      el.style.left=(c===1?x:100-x)+'%';el.style.top=y+'%';dish.append(el);
    }
    $('#count'+c).textContent=state.s[c];
  }
}
function makePositions(){
 for(const [i,pos] of positions.entries()){
  const el=document.createElement('button');el.type='button';el.dataset.i=i;place(el,i);
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&canAct()&&armed<0)preview(i)});
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&armed<0&&hover===i&&canAct())clearGuide()});
  el.addEventListener('focus',()=>{if(el.matches(':focus-visible')&&canAct())preview(i)});
  el.addEventListener('blur',()=>{if(armed<0&&hover===i&&canAct())clearGuide()});
  el.addEventListener('click',e=>{
   if(!canAct()||!legal(state,i))return;
   if((e.pointerType==='touch'||(e.detail>0&&matchMedia('(hover: none)').matches))&&armed!==i){armed=i;preview(i);return}
   doMove(i);
  });
  el.addEventListener('keydown',e=>navigate(e,i));
  wells.append(el);
 }
}
function ready(){return !state.win&&!busy&&(mode==='local'||state.side===me)&&(mode!=='net'||network.active())}
function canAct(){return ready()&&!modal.open}
function players(){
 return mode==='cpu'?['','あなた','CPU']:mode==='local'?['','赤','青']:me===1?['','あなた','相手']:['','相手','あなた'];
}
function updateControls(){
  for(const el of $$('nav button'))el.setAttribute('aria-pressed',el.dataset.mode===(mode==='net'?network.origin():mode));
  const names=players();
  for(let c=1;c<=2;c++)$('#name'+c).textContent=names[c];
  const net=mode==='net';
  $('#undo').hidden=net;$('#hint').hidden=net;
  $('#undo').disabled=busy||past.length===0;
  $('#hint').disabled=!ready();$('#reset').disabled=busy;
  $('#reset').innerHTML=net?icon('exit')+'退室する':icon('reset')+'最初から';
  $('#turnNo').textContent='第 '+Math.min(Rules.limit,state.ply+1)+' 手  /  '+Rules.limit+' 手';
  if(state.win)$('#turnNo').textContent=state.ply+' 手で終了';
  finishControls();
  for(const el of wells.children){
    const i=+el.dataset.i,{row,col}=positions[i];
    el.disabled=!ready()||!legal(state,i);
    el.setAttribute('aria-label',row+'段目 左から'+col+'番目'+(i===state.at?' おもり':state.b[i]?' '+colorNames[state.b[i]]+'玉':' 空き'));
  }
}
function tags(gain){
 for(const c of [1,2]){
   const el=$('#tag'+c);
   if(gain&&gain[c])el.innerHTML='<span class="gain">＋'+gain[c]+' 組</span>';
   else if(c===2&&mode==='cpu'){
     if(!el.querySelector('button')||el.dataset.level!==String(level)){
       el.innerHTML='<button id="difficulty" aria-label="CPUの強さを変更、現在は'+levels[level]+'">'+levels[level]+icon('down')+'</button>';
       el.dataset.level=level; $('#difficulty').onclick=chooseLevel;
     }
   }else el.replaceChildren();
 }
}
function message(head,detail){
 $('#headline').textContent=head;$('#tip').textContent=detail;
}
function winner(){
 if(state.win===3)return '引き分けです';
 const name=players()[state.win];
 return name+'の勝ち！';
}
function status(){
 tags();
 if(state.win){message(winner(),state.s[1]+' 組 対 '+state.s[2]+' 組');return}
 const turn=mode==='local'?colorNames[state.side]+'の番です':state.side===me?'あなたの番です':mode==='cpu'?'CPUの番です':'相手の番です';
 message(turn,ready()?'空いた穴におもりを置こう':mode==='cpu'?'次の一手を考えています…':'相手の一手を待っています…');
}
function paint(){
 $('#pieces').replaceChildren();
 state.b.forEach((c,i)=>{
   if(!c)return;
   const el=marble(c,'token');el.dataset.pos=i;place(el,i);$('#pieces').append(el);
 });
 place(mass,state.at);dishes();status();updateControls();
}
makePositions();
function navigate(e,index){
 const axes={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 if(!axes[e.key])return;
 e.preventDefault();
 const [dx,dy]=axes[e.key],p=positions[index];
 let min=Infinity,best=null;
 for(const [i,q] of positions.entries()){
   const a=(q.x-p.x)*dx+(q.y-p.y)*dy,b=Math.abs((q.y-p.y)*dx-(q.x-p.x)*dy);
   if(legal(state,i)&&a>.01&&a+1.65*b<min){best=i;min=a+1.65*b}
 }
 if(best!=null)wells.children[best].focus({preventScroll:true});
}
function guideReset(){
 for(const el of wells.children)el.classList.remove('advice','target');
 paths.replaceChildren();mass.style.opacity='';
}
function clearGuide(force=false){
 if(force)armed=advised=-1;
 hover=-1;
 guideReset();
 if(!force&&advised>=0&&canAct()){preview(advised,true);return}
 status();
}
function routes(i,move,landing=false){
 let svg='';
 const a=positions[i];
 for(const m of move.motion){
   const b=positions[m.from],x=b.x*100,y=b.y*100;
   if(!m.steps&&!m.take)continue;
   const dx=(a.x-b.x)/(m.steps+1),dy=(a.y-b.y)/(m.steps+1),theta=Math.atan2(dy,dx)*180/Math.PI;
   const end=m.take?100*(m.steps+1)-41:100*m.steps-4,col=m.color===1?'#e54324':'#1468be';
   svg+='<g transform="translate('+x+' '+y+') rotate('+theta+')">';
   if(m.take){
     svg+='<circle r="43" fill="none" stroke="'+col+'" stroke-width="7"/><circle r="45" fill="none" stroke="#fff9dc" stroke-width="3"/>';
   }
   if(end>52){
     svg+='<path d="M43 0H'+(end-4)+'" stroke="#61360d" stroke-opacity=".36" stroke-width="9" stroke-linecap="round"/>';
     svg+='<path d="M43 0H'+(end-5)+'" stroke="#fff6d7" stroke-width="5.5" '+(m.steps&&!m.take?'class="pull"':'')+'/>';
     if(m.steps)svg+='<path d="M'+(end-13)+' -8l13 8-13 8" fill="none" stroke="#fff6d7" stroke-linejoin="round" stroke-linecap="round" stroke-width="5"/>';
   }
   svg+='</g>';
 }
 if(!landing)svg+='<g transform="translate('+a.x*100+' '+a.y*100+')" fill="none" stroke="#fff6d4" stroke-width="4" stroke-linecap="round"><circle cy="-7" r="7.4" fill="#fff6d4" stroke="none"/><path d="M-15 0Q0 14 15 0M-12 10Q0 20 12 10"/></g>';
 paths.innerHTML=svg;
}
function preview(i,hint=false){
 if(!canAct()||!legal(state,i))return;
 guideReset();hover=i;
 const v=play(state,i,true),gain=v.s.map((n,c)=>n-state.s[c]);
 wells.children[i].classList.add('target');
 if(hint||advised===i)wells.children[i].classList.add('advice');
 mass.style.opacity='.55';
 routes(i,v);tags(gain);
 const gains=[1,2].filter(c=>gain[c]).map(c=>colorNames[c]+'が'+gain[c]+'組').join('、');
 let info=gains?gains+'取れます':v.dist?'玉が'+v.motion.filter(m=>m.steps).length+'個動きます':'おもりだけが動きます';
 if(armed===i)info+='。もう一度タップで確定';
 else if(advised===i)info='おすすめの一手　'+info;
 $('#tip').textContent=info;
}
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>el.classList.remove('show'),2050);
}
if(location.protocol==='https:'||location.protocol==='http:'){
  const save=$('#save');save.hidden=false;
  // Package only the game and its local resources, with a fresh board.
  save.onclick=async()=>{
    save.disabled=true;
    try {
      async function get(path) {
        const res=await fetch(path,{credentials:'omit'});
        if(!res.ok)throw Error('Missing game file');
        return res;
      }
      const text=async path=>(await get(path)).text();
      const [html,css,js,license]=await Promise.all(['./','./weko.css','./game.js','./assets/OFL.txt'].map(text));
      const doc=new DOMParser().parseFromString(html,'text/html');
      doc.querySelectorAll('script,link[rel="stylesheet"],.directory').forEach(n=>n.remove());
      doc.body.removeAttribute('data-game');
      const urls=Array.from(new Set(Array.from(css.matchAll(/url\((\.\/assets\/[\w.-]+)\)/g),m=>m[1])));
      const data=await Promise.all(urls.map(async url=>{
        const blob=await (await get(url)).blob();
        return new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(blob)});
      }));
      const style=doc.createElement('style');
      style.textContent=css.replace(/url\((\.\/assets\/[\w.-]+)\)/g,(_,path)=>'url('+data[urls.indexOf(path)]+')');
      doc.head.append(style);
      doc.body.append(doc.createComment(license.replaceAll('--','__')));
      const code=doc.createElement('script');code.textContent=js;doc.body.append(code);
      const file=new Blob(['<!doctype html>\n',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file);link.download='ウェコ.html';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{toast('保存できません。通信を確認してください')}
    finally{save.disabled=false}
  };
}
function audioState(){
 const el=$('#audioBtn');el.innerHTML=icon(sound?'on':'off');
 el.title=sound?'効果音を消す':'効果音を鳴らす';el.setAttribute('aria-label',el.title);el.setAttribute('aria-pressed',sound);
}
function unlock(){
 if(!sound)return;
 try{ctx ||= new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}
}
function note(f,v=.042,len=.24,lag=0,drop=1){
 if(!sound||!ctx||document.hidden)return;
 const t=ctx.currentTime+lag;
 const osc=ctx.createOscillator(),g=ctx.createGain();
 osc.type='sine';osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*drop,t+len);
 g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(v,t+.004);
 g.gain.exponentialRampToValueAtTime(.00001,t+len);osc.connect(g).connect(ctx.destination);osc.start(t);osc.stop(t+len+.01);
}
function clickSound(k=1){note(850*k,.041,.085,0,.8);note(353*k,.06,.09,0,.69)}
function clink(k){note(662*k,.057,.43);note(1377*k,.021,.23);note(2266*k,.009,.1)}
document.addEventListener('pointerdown',e=>{
 unlock();
 if(!arena.contains(e.target)&&!modal.open&&ready()&&(armed>=0||advised>=0)&&!$('#hint').contains(e.target))clearGuide(true);
});
document.addEventListener('keydown',e=>{unlock();if(e.key==='Escape'&&!modal.open&&ready())clearGuide(true)});
$('#audioBtn').onclick=()=>{sound=!sound;unlock();audioState();prefs.put('sound',sound?1:0);clink(1.25)};
audioState();
async function tween(el,frames,ms,curve='linear',delay=0){
 if(!el||!el.animate||reduced.matches||document.hidden)return;
 const a=el.animate(frames,{duration:ms,easing:curve,delay,fill:'backwards'});
 await a.finished.catch(()=>{});
}
function xy(i){return {left:positions[i].x*12.5+'%',top:positions[i].y/7*100+'%'}}
function pulse(i){
 const p=document.createElementNS('http://www.w3.org/2000/svg','circle');
 p.setAttribute('cx',positions[i].x*100);p.setAttribute('cy',positions[i].y*100);p.setAttribute('r','40');p.setAttribute('stroke','#fff5b5');p.setAttribute('stroke-width','4');p.setAttribute('fill','none');p.style.transformBox='fill-box';p.style.transformOrigin='center';paths.append(p);
 tween(p,[{transform:'scale(.7)',opacity:.98},{transform:'scale(3.15)',opacity:0}],440,'ease-out').then(()=>p.remove());
}
function fly(m,j,n){
 const start=m.el.getBoundingClientRect(),end=$('#dish'+m.color).parentElement.getBoundingClientRect();
 const [tx,ty]=dishLoc[n];
 const x0=start.x+start.width/2,y0=start.y+start.width/2;
 const dx=end.x+end.width*(m.color===1?tx:100-tx)/100-x0;
 const dy=end.y+end.width*ty/100-y0;
 const clone=marble(m.color,'flight');Object.assign(clone.style,{left:start.x+'px',top:start.y+'px',width:start.width+'px'});
 m.el.style.visibility='hidden';document.body.append(clone);
 const size=.24*end.width/start.width;
 const to=(x,y,k)=>'translate('+x+'px,'+y+'px) scale('+k+')';
 return tween(clone,[{transform:to(0,0,1)},{offset:.46,transform:to(dx*.46,dy*.46-Math.min(100,innerHeight*.105),1.13)},{transform:to(dx,dy,size)}],430,'cubic-bezier(.25,.68,.57,1)',j*49).then(()=>{clink(.91+j*.082);clone.remove();const b=marble(m.color);b.style.left=(m.color===1?tx:100-tx)+'%';b.style.top=ty+'%';$('#dish'+m.color).append(b);tween(b,[{scale:1.08},{scale:.94},{scale:1}],170)});
}
async function animate(old,v){
 const i=v.at,from=old.at;
 const gain=v.s.map((n,c)=>n-old.s[c]),scores=gain[1]+gain[2];
 const offset='translate(-50%,-50%)';
 routes(i,v,true);tags(gain);
 const text=[1,2].filter(c=>gain[c]).map(c=>colorNames[c]+'が'+gain[c]+'組').join('、');
 message(players()[old.side]+'の一手',text?text+'獲得！':v.dist?'玉がおもりに引かれます':'おもりを移動します');
 place(mass,i);clickSound(.84);
 const x=(positions[i].x+positions[from].x)/2*12.5,y=(positions[i].y+positions[from].y)/14*100;
 await tween(mass,[{...xy(from),transform:offset},{left:x+'%',top:(y-5.3)+'%',transform:offset+' scale(1.17) rotate(-12deg)',offset:.49},{...xy(i),transform:offset}],310,'cubic-bezier(.37,0,.76,.75)');
 paths.replaceChildren();pulse(i);note(174,.14,.2,0,.46);note(370,.08,.12,0,.52);note(1180,.036,.1);
 const motions=[];
 for(const m of v.motion){
   m.el=$('[data-pos="'+m.from+'"]');
   if(!m.steps)continue;
   place(m.el,m.to);
   const k=210+Math.sqrt(m.steps)*94;
   motions.push(tween(m.el,[xy(m.from),{...xy(m.to),offset:.87,transform:offset+' scale(.99)'},{...xy(m.to),transform:offset}],k,'cubic-bezier(.54,0,.88,.54)').then(()=>clickSound(.88+.057*m.ray)));
 }
 if(!motions.length)await wait(duration(170));
 await Promise.all(motions);
 if(scores){
    const counts=old.s.map(n=>n*2);
    const takes=v.motion.filter(m=>m.take);
    for(const m of takes)tween(m.el,[{scale:1},{scale:1.06},{scale:1}],160);
    await wait(duration(165));
    await Promise.all(takes.map((m,j)=>fly(m,j,counts[m.color]++)));
 }
}
async function doMove(i,sender='me'){
 if(busy||!legal(state,i))return;
 if(sender==='me'&&!canAct())return;
 if(sender==='me'&&mode==='net'&&!network.move(i,state.ply))return;
 const keyboard=wells.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
 const old=state,v=play(old,i,true);
 busy=true;armed=advised=hover=-1;guideReset();past.push(old);state=v;
 updateControls();const stamp=session;
 try{await animate(old,v)}catch(e){console.warn(e)}
 if(stamp!==session)return;
 busy=false;paths.replaceChildren();paint();
 if(v.win){
   if(sound){note(523,.05,.65,0);note(659,.05,.65,.13);note(784,.055,.74,.24)}
   pendingEnd=true;
   await wait(duration(425));
   if(session===stamp&&pendingEnd&&!modal.open)showResult();
 }else if(mode==='cpu')scheduleBot();
 else if(mode==='net')network.after();
 if(keyboard&&ready())wells.querySelector(':enabled')?.focus({preventScroll:true});
}
function scheduleBot(){
 clearTimeout(botTimer);
 if(mode!=='cpu'||state.side!==2||busy||state.win||modal.open)return;
 botTimer=setTimeout(()=>{
   if(mode!=='cpu'||state.side!==2||busy||state.win||modal.open)return;
   const i=bestTurn(state,level,Math.random,past);
   doMove(i,'cpu');
 },610+Math.random()*300);
}
function startGame(nextMode=mode,id=0,begin=1,player=1){
 session++;clearTimeout(botTimer);guideReset();
 mode=nextMode;me=player;first=begin;opening=id;busy=false;pendingEnd=false;
 armed=advised=hover=-1;past=[];state=Rules.start(opening,first);paint();scheduleBot();
}
function differentBoard(){return (opening+1+Math.floor(Math.random()*(Rules.openings.length-1)))%Rules.openings.length}
$('#hint').onclick=()=>{
 if(!canAct()||mode==='net')return;
 if(advised>=0){clearGuide(true);return}
 advised=bestTurn(state,2,Math.random,past);armed=-1;preview(advised,true);clickSound(1.35);
};
$('#undo').onclick=()=>{
 if(busy||mode==='net'||!past.length)return;
 clearTimeout(botTimer);session++;pendingEnd=false;
 state=past.pop();if(mode==='cpu'&&state.side===2&&past.length)state=past.pop();
 guideReset();advised=hover=armed=-1;paint();clickSound(.76);
};

function openDialog(kind,html){
 if(!modal.open&&ready())clearGuide(true);
 clearTimeout(botTimer);modalKind=kind;
 $('#content').innerHTML=html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function closeDialog(resume=true){
 const before=modalKind;
 modalKind='';
 if(modal.open)modal.close();
 if(before==='lobby')network.cancel();
 if(resume){
   if(pendingEnd&&state.win){showResult();return}
   scheduleBot();
 }
}
modal.querySelector('.close').onclick=()=>closeDialog();
modal.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}};
function ask(title,info,label,action){
 openDialog('question','<h2 id="title">'+title+'</h2><p>'+info+'</p><div class="group"><button class="secondary" id="no">キャンセル</button><button id="yes" class="primary">'+label+'</button></div>');
 $('#no').onclick=()=>closeDialog();
 $('#yes').onclick=()=>{closeDialog(false);action()};
}
function help(){
 openDialog('help','<h2 id="title">遊び方</h2>'+
 '<p>おもりを動かして、自分の色の玉を<br>先に <b>4組</b> 集めたら勝ちです。</p>'+
 '<div class="diagram" aria-label="おもりをはさんだ赤い玉が1組になる例"><i class="piece red a"></i><i class="piece coin"></i><i class="piece red b"></i></div>'+
 '<div class="howText"><h3>空いた穴におもりを置く</h3>'+
 '<p>交互に金色のおもりを動かします。溝に沿った6方向から、最も近い玉がそれぞれおもりの隣まで転がります。</p>'+
 '<h3>同じ色でおもりをはさむ</h3>'+
 '<p>おもりの両側で向かい合った同じ色の玉は、2個で1組。<b>相手の色なら相手の得点</b>です。一度に何組も取れます。</p>'+
 '<h3>ひとり9手まで</h3>'+
 '<p>どちらかが4組取るか、全18手が終わったら、組数の多い方が勝ち。同数なら引き分けです。</p>'+
 '<div class="controlsNote">'+(matchMedia('(hover:none)').matches?'1回タップで動きと得点を確認し、同じ場所をもう一度タップして確定します。':'カーソルを合わせて動きと得点を確認し、クリックで確定。方向キーとEnterキーでも遊べます。')+'</div></div>'+
 '<button class="primary wide" id="understood">盤に戻る</button>');
 $('#understood').onclick=()=>closeDialog();
}
$('#how').onclick=help;
function chooseLevel(){
 openDialog('level','<h2 id="title">CPUの強さ</h2>'+levels.map((name,i)=>'<button class="level" aria-pressed="'+(i===level)+'"><span><b>'+name+'</b><span class="muted">'+['玉が取れる場所を中心に選びます','次の手番の守りまで考えます','数手先の攻めと守りを読みます'][i]+'</span></span>'+(i===level?icon('tick'):'')+'</button>').join('')+'<p class="notice">対局の途中でも変更できます。</p>');
 $$('.level').forEach((el,i)=>el.onclick=()=>{level=i;prefs.put('level',level);tags();closeDialog();clickSound()});
}
function switchMode(to){
 if(busy){toast('玉が止まるまでお待ちください');return}
 if(to===mode&&mode==='cpu'){chooseLevel();return}

 if(mode==='net'){
   if(to===network.origin()){network.info();return}
   ask('退出しますか？','この対局の接続が切れます。','退出する',()=>{network.leave();startGame('cpu');if(to!=='cpu')network.menu('',to)});return;
 }
 if(to==='net'||to==='local'){network.menu('',to);return}
 const change=()=>startGame(to);
 if(state.ply&&!state.win)ask('対戦を切り替えますか？','今の対局を終了して、新しく始めます。','切り替える',change);
 else change();
}
$$('nav button').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
$('#reset').onclick=()=>{
 if(mode==='net'){ask('対局から退出しますか？','接続が切れ、CPU対戦に戻ります。','退出する',()=>{network.leave();startGame('cpu')});return}
 openDialog('reset','<h2 id="title">最初から遊ぶ</h2><p>玉の初期配置を選んでください。</p><div class="group"><button class="secondary" id="same">同じ配置</button><button id="shuffle" class="primary">別の配置</button></div>');
 for(const b of $$('#same,#shuffle'))b.onclick=()=>{closeDialog(false);startGame(mode,b.id==='same'?opening:differentBoard(),first)};
};
function showResult(){
 pendingEnd=false;
 if(!state.win||busy)return;
 const net=mode==='net';
 openDialog('result','<i class="piece coin resultMark"></i><h2 id="title">'+winner()+'</h2>'+
 '<div class="summaryScore"><span><i class="piece red"></i><strong>'+state.s[1]+'</strong> 組</span> 対 <span><i class="piece blue"></i><strong>'+state.s[2]+'</strong> 組</span></div>'+
 '<p class="muted">'+state.ply+'手で決着'+(state.win===3?'　同数のため引き分け':'')+'</p>'+
 '<div class="group"><button id="review" class="secondary">盤を見る</button><button id="again" class="primary">'+(net?'再戦する':'もう一局')+'</button></div><p id="rematch" class="notice" hidden></p>');
 $('#review').onclick=()=>closeDialog();
 $('#again').onclick=()=>{
  if(net){network.rematch();return}
  closeDialog(false);startGame(mode,differentBoard(),mode==='local'?3-first:1);
 };
 if(net)network.endLabel();
}
function finishControls(){
 const foot=$('.actions');let btn=$('#reopen');
 if(state.win&&!busy&&!btn){
   btn=document.createElement('button');btn.id='reopen';btn.textContent='対局結果';btn.onclick=showResult;foot.prepend(btn);
 }else if(!state.win||busy)btn?.remove();
 if(state.win)$('#hint').hidden=true;
}
paint();

// Minimal MQTT 3.1.1 over TLS. Clean session, ephemeral QoS 0 messages only.
// Nothing leaves this file until a player explicitly creates or joins a room.
const RoomWire=(()=>{
 const text=new TextEncoder(),decoder=new TextDecoder();
 const bytes=(...chunks)=>{
   const arr=new Uint8Array(chunks.reduce((sum,c)=>sum+c.length,0));
   let n=0;for(const c of chunks){arr.set(c,n);n+=c.length}return arr;
 };
 const field=s=>{const b=text.encode(s);return bytes([b.length>>8,b.length&255],b)};
 const frame=(type,...parts)=>{
   const data=bytes(...parts),size=[];let left=data.length;
   do{let d=left%128;left=Math.floor(left/128);size.push(left?d|128:d)}while(left);
   return bytes([type,...size],data);
 };
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const random=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(i=>chars[i%32]).join('');
 const endpoints=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
 function connect(code,onOpen,onMessage,onClose){
   let channel,secret,online=false,finished=false,ws,buf=new Uint8Array(),ping,inbox=Promise.resolve();
   const hash=s=>crypto.subtle.digest('SHA-256',text.encode(s));
   const die=()=>{
     if(finished)return;
     finished=true;online=false;clearTimeout(timeout);clearInterval(ping);
     try{if(ws?.readyState===1)ws.send(frame(224));ws?.close()}catch{}
   };
   function fail(){if(!finished){die();onClose()}}
   const timeout=setTimeout(fail,10500);
   const send=async obj=>{
     if(!online)return;
     const iv=crypto.getRandomValues(new Uint8Array(12));
     try{
       const box=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,text.encode(JSON.stringify(obj)));
       if(online&&ws.readyState===1)ws.send(frame(48,field(channel),iv,new Uint8Array(box)));
     }catch{fail()}
   };
   async function receive(payload){
     if(!online||payload.length<31||payload.length>1152)return;
     let msg;
     try{
       const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},secret,payload.slice(12));
       msg=JSON.parse(decoder.decode(plain));
     }catch{return}
     if(online&&msg&&typeof msg==='object')onMessage(msg);
   }
   function process(type,b){
     if(type===32){
       if(b.length!==2||b[1]!==0){fail();return}
       ws.send(frame(130,[0,1],field(channel),[0]));
     }else if(type===144){
       if(b.length!==3||b[2]!==0){fail();return}
       clearTimeout(timeout);online=true;
       ping=setInterval(()=>{if(ws?.readyState===1)ws.send(frame(192))},22000);
       onOpen();
     }else if(type===48){
       const last=2+256*b[0]+b[1];
       if(decoder.decode(b.subarray(2,last))!==channel)return;
       inbox=inbox.then(()=>receive(b.subarray(last))).catch(()=>{});
     }
   }
   async function open(){
     const key=await hash('weko/v1/key/'+code);
     secret=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt','decrypt']);
     const digest=new Uint8Array(await hash('weko/v1/room/'+code));
     channel='weko1/'+Array.from(digest.slice(0,20),x=>x.toString(16).padStart(2,'0')).join('');
     if(finished)return;
     ws=new WebSocket(endpoints[code[0]==='H'?1:0],'mqtt');ws.binaryType='arraybuffer';
     ws.onopen=()=>{if(!finished)ws.send(frame(16,field('MQTT'),[4,2,0,75],field('kb'+random(19))))};
     ws.onclose=ws.onerror=fail;
     ws.onmessage=({data})=>{
       if(finished)return;
       buf=bytes(buf,new Uint8Array(data));
       if(buf.length>65536){fail();return}
       while(buf.length>=2){
         let n=0,shift=0,k=1,b;
         do{
           if(k>=buf.length)return;
           if(k>4){fail();return}
           b=buf[k++];n+=(b&127)*2**shift;shift+=7;
         }while(b&128);
         if(k+n>buf.length)return;
         process(buf[0],buf.slice(k,k+n));buf=buf.slice(k+n);
       }
     };
   }
   open().catch(fail);
   return {send,close:die,connected:()=>online};
 }
 return {connect,random,chars};
})();

// Public matching exchanges only ephemeral keys and random IDs. Nobody posts a name or play log there.
// The smaller of two randomly chosen IDs offers a game, the other accepts. A fresh shared secret
// from ECDH is used only by that pair. There is no bot in the queue.
const Match=(()=>{
 const scope='weko/open/v1/people';
 const curve={name:'ECDH',namedCurve:'P-256'};
 const encode=buf=>btoa(String.fromCharCode(...new Uint8Array(buf)));
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 function find(broker,onStatus,paired,error){
   const id=RoomWire.random(18);
   let socket,timer,ended=false,privateKey,pub='',peer=null,phase='find',since=0;
   const ignored=new Map();
   function send(op,to=peer?.id||''){
     return socket?.send({op,id,pub,to});
   }
   function close(notify=true){
     if(ended)return;
     ended=true;clearInterval(timer);
     if(notify&&peer&&socket?.connected())send('release').finally(()=>socket.close());
     else socket?.close();
   }
   function failed(){if(ended)return;close(false);error()}
   function release(){
     if(ended)return;
     if(peer)ignored.set(peer.id,Date.now()+5000);
     peer=null;phase='find';onStatus('waiting');send('find');
   }
   function beat(){
     if(ended||phase==='join')return;
     if(peer&&Date.now()-since>6800){send('release');release();return}
     if(ignored.size>128)ignored.clear();
     send(phase);
   }
   async function join(host){
     phase='join';clearInterval(timer);onStatus('joining');
     try{
       const key=await crypto.subtle.importKey('raw',decode(peer.pub),curve,false,[]);
       const secret=await crypto.subtle.deriveBits({name:'ECDH',public:key},privateKey,256);
       if(ended)return;
       if(host){
         await send('ready');await wait(180);if(ended)return;
         await send('ready');
       }
       if(!ended){
         const room=broker+'|pair|'+encode(secret);
         close(false);paired(host,room);
       }
     }catch{failed()}
   }
   function incoming(m){
     if(ended||phase==='join'||m.id===id||m.to&&m.to!==id)return;
     if(typeof m.id!=='string'||!/^[A-Z2-9]{18}$/.test(m.id)||typeof m.pub!=='string'||m.pub.length!==88)return;
     if(m.op==='find'&&!m.to&&phase==='find'&&id<m.id&&!(ignored.get(m.id)>Date.now())){
       peer=m;phase='offer';since=Date.now();send(phase);return;
     }
     if(m.to!==id)return;
     if(m.op==='offer'&&m.id<id){
       if(phase==='find'){
         peer=m;phase='accept';since=Date.now();send(phase);
       }else if(peer.id===m.id&&phase==='accept')send('accept');
       else send('release',m.id);
       return;
     }
     if(!peer||peer.id!==m.id||peer.pub!==m.pub)return;
     if(m.op==='release'){release();return}
     if(m.op==='accept'&&phase==='offer')join(true);
     else if(m.op==='ready'&&phase==='accept')join(false);
   }
   (async()=>{
     const keys=await crypto.subtle.generateKey(curve,false,['deriveBits']);
     privateKey=keys.privateKey;pub=encode(await crypto.subtle.exportKey('raw',keys.publicKey));
     if(ended)return;
     socket=RoomWire.connect(broker+'|'+scope,()=>{
       if(ended)return;
       onStatus('waiting');beat();timer=setInterval(beat,1850+Math.random()*650);
     },incoming,failed);
   })().catch(failed);
   return {close};
 }
 return {find};
})();

const network=(()=>{
 let room=null,queue=null,ticker,lastMenu='net';
 const heading='<h2 class="netTitle" id="title">'+icon('globe')+'オンライン対戦</h2>';
 const localHeading='<h2 class="netTitle" id="title">'+icon('people')+'ローカル対戦</h2>';
 const norm=code=>code.normalize('NFKC').trim().replace(/[\s\-‐‑–—−]/g,'').replace(/[a-z]/g,c=>c.toUpperCase());
 const name=code=>code[0]==='E'?'EMQX':'HiveMQ';
 function menu(failure='',origin=lastMenu,oldPhrase=''){
   cancel();lastMenu=origin;
   const secure=!!globalThis.crypto?.subtle&&!!window.WebSocket;
   const local=origin==='local';
   let html=local?localHeading:heading;
   if(local)html+='<button class="wide primary" id="sameDevice">'+icon('people')+'同じ端末で遊ぶ</button><p class="notice subtext">通信なしで、交互に遊べます。</p>';
   else if(secure)html+='<button id="random" class="wide primary">'+icon('match')+'ランダム対戦</button><p class="notice subtext">待機中のプレイヤーと対戦します。</p>';
   if(secure)html+='<h3 class="split">合言葉で友だちと対戦</h3>'+
      '<p class="muted">ふたりで同じ合言葉を入力し、片方が部屋を作って、もう片方が参加します。</p>'+
      '<form id="joinBox"><input type="text" id="roomInput" maxlength="64" placeholder="例　もちもちプリン" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="合言葉">'+
      '<p class="muted small">ひらがな・カタカナ・英数字など、32文字まで。空欄なら自動で決まります。</p>'+
      '<div class="group"><button id="createRoom" type="button" class="secondary">部屋を作る</button><button id="joinRoom" class="primary" type="submit">参加する</button></div></form>'+
      '<p role="alert" id="netWarning" class="warn" hidden></p>'+
      '<p class="notice">別端末との対戦にはインターネットが必要です。暗号化した対局データを EMQX または HiveMQ で中継します。'+(state.ply&&!state.win?'接続後、今の対局は終了します。':'')+'</p>';
   else html+='<p class="warn">このブラウザでは暗号化通信が使えません。保存したHTMLを最新版のChrome、Edge、Safariなどで開いてください。</p>';
   openDialog('lobby',html);
   if(local)$('#sameDevice').onclick=()=>{
     closeDialog(false);
     if(mode==='local'){scheduleBot();return}
     if(state.ply&&!state.win)ask('対戦を切り替えますか？','今の対局を終了して、新しく始めます。','切り替える',()=>startGame('local'));
     else startGame('local');
   };
   if(!secure)return;
   const input=$('#roomInput');input.value=oldPhrase;
   const warn=s=>{$('#netWarning').textContent=s;$('#netWarning').hidden=false};
   if(failure)warn(failure);
   if(!local)$('#random').onclick=()=>search();
   function enter(host){
     const typed=input.value.trim();
     if(!typed&&!host){warn('相手の部屋の合言葉を入力してください。');input.focus();return}
     const phrase=typed||RoomWire.random(16).match(/.{1,4}/g).join('-');
     if(!norm(phrase)||[...phrase].length>32||/[\p{C}]/u.test(phrase)){
       warn('合言葉は、ひらがな・カタカナ・英数字などの1〜32文字で入力してください。');return;
     }
     begin(host,'E|friends|'+norm(phrase),phrase,false);
   }
   $('#createRoom').onclick=()=>enter(true);
   $('#joinBox').onsubmit=e=>{e.preventDefault();enter(false)};
 }
 function search(broker='E'){
   cancel();
   const epoch=Date.now();
   openDialog('lobby','<h2 id="title">ランダム対戦</h2><div class="searchAnim" aria-hidden="true"><i class="piece red"></i><i class="piece coin"></i><i class="piece blue"></i></div>'+
      '<h3 id="searchState" aria-live="polite">接続しています…</h3><p class="muted" id="timeWait">待ち時間　0 秒</p>'+
      '<p class="notice">ウェコでランダム対戦を選んだ人同士が、合言葉なしで対戦できます。相手が見つかると自動で対局が始まります。</p>'+
      '<div class="group"><button id="cancelSearch" class="secondary">探すのをやめる</button></div>');
   $('#cancelSearch').onclick=()=>menu();
   ticker=setInterval(()=>{
     if($('#timeWait'))$('#timeWait').textContent='待ち時間　'+Math.floor((Date.now()-epoch)/1000)+' 秒';
   },1000);
   queue=Match.find(broker,phase=>{
     const line=$('#searchState');if(line)line.textContent=phase==='joining'?'相手が見つかりました':'対戦相手を探しています…';
   },(host,code)=>begin(host,code,'',true),()=>{
     if(broker==='E')search('H');
     else menu('通信が切れました。回線を確認して、もう一度お試しください。');
   });
 }
 function begin(host,code,phrase,random){
    cancel();
    const r=room={host,code,phrase,random,origin:lastMenu,id:RoomWire.random(18),peer:'',phase:'joining',round:0,log:[],want:false,other:false,seen:Date.now(),ready:false,queued:null};
    openDialog('lobby',heading+'<p class="netIntro">'+(random?'対戦相手が見つかりました！':host?'部屋を作っています…':'対戦相手を探しています…')+'</p><p class="muted">'+name(code)+' に接続中</p><div class="group"><button id="cancelRoom" class="secondary">キャンセル</button></div>');
    $('#cancelRoom').onclick=()=>menu('',lastMenu,phrase);
    dial(r);
 }
 function showRoom(r){
    openDialog('lobby','<h2 id="title">相手を待っています</h2><p>相手にこの合言葉を教えてください。</p><div class="roomCode" id="roomCode"></div>'+
     '<button class="primary wide" id="copyCode">'+icon('copy')+'合言葉をコピー</button>'+
     '<p class="notice">相手が合言葉を入力して「参加する」を押すと対局が始まります。あなたは赤で先手です。</p>'+
     '<p class="notice small">通信中継　'+name(r.code)+'</p><button class="linkBtn" id="cancelRoom">部屋を閉じる</button>');
    $('#roomCode').textContent=r.phrase;
    $('#cancelRoom').onclick=()=>menu('',lastMenu,r.phrase);
    $('#copyCode').onclick=async()=>{
      const copy=$('#copyCode');
      try{
        await navigator.clipboard.writeText(r.phrase);copy.innerHTML=icon('tick')+'コピーしました';
      }catch{
        const field=$('#roomCode');if(!field)return;
        const range=document.createRange();range.selectNodeContents(field);getSelection().removeAllRanges();getSelection().addRange(range);
        if(document.execCommand('copy'))copy.innerHTML=icon('tick')+'コピーしました';
        else copy.textContent='選択した文字をコピーしてください';
      }
    };
 }
 function send(r,type,params={},to=r.peer){
   return r.wire?.send({v:1,by:r.id,to,type,...params});
 }
 function sync(r){
   if(!r||!r.wire?.connected())return;
   if(r.phase==='joining'){
     if(r.host){if(r.peer)send(r,'invite')}
     else send(r,r.peer?'accept':'hello');
   }else if(r.phase==='game')send(r,'play',{round:r.round,log:r.log,again:r.want});
 }
 function stop(r,notify){
    r.closed=true;
    clearInterval(r.pulse);clearTimeout(r.retry);clearTimeout(r.joinLimit);
    if(notify&&r.wire?.connected()&&r.peer)send(r,'bye').finally(()=>r.wire.close());
    else r.wire?.close();
 }
 function cancel(){
   clearInterval(ticker);if(queue){queue.close();queue=null}
   if(room&&room.phase==='joining'){stop(room,true);room=null}
 }
 function leave(){
   if(room&&!room.closed)stop(room,true);
   room=null;
 }
 function fail(r){
   if(room!==r||r.closed)return;
   if(r.phase==='joining'){
     if(!r.random&&!r.displayed&&r.code[0]==='E'){begin(r.host,'H'+r.code.slice(1),r.phrase,false);return}
     menu('通信が切れました。回線を確認して、もう一度お試しください。');return;
   }
   r.ready=false;netStatus(r);
   r.retry=setTimeout(()=>dial(r),2000);
 }
 function dial(r){
   if(room!==r||r.closed)return;
   r.wire=RoomWire.connect(r.code,()=>{
     if(room!==r||r.closed)return;
     if(r.phase==='joining'){
       if(r.random)r.joinLimit=setTimeout(()=>{if(room===r&&r.phase==='joining')search(r.code[0])},17000);
       else if(r.host){send(r,'probe');showRoom(r);r.displayed=true}
       else r.joinLimit=setTimeout(()=>{if(room===r&&r.phase==='joining')menu('部屋が見つかりません。合言葉と、相手が待機中かを確認してください。',lastMenu,r.phrase)},18000);
     }
     sync(r);clearInterval(r.pulse);
     r.pulse=setInterval(()=>{
       if(r.closed||room!==r)return;
       const elapsed=Date.now()-r.seen;
       if(r.phase==='joining'&&r.host&&r.peer&&elapsed>16000)r.peer='';
       if(r.phase==='game'&&elapsed>26000&&r.ready){
         r.ready=false;netStatus(r);
       }
       sync(r);
     },r.phase==='joining'?2400:5600);
   },m=>receive(r,m),()=>fail(r));
 }
 function active(){return !!(room?.phase==='game'&&room?.ready&&room.wire?.connected()&&!room.closed)}
 function netStatus(r){
   if(mode!=='net'||busy||state.win||room!==r)return;
   if(!active()){
     clearGuide(true);
     if(r.closed)message('対局を終了しました','相手が退出しました');
     else message('再接続中です','相手の通信が戻るまでお待ちください');
   }else status();
   updateControls();
 }
 function startRound(r,no){
   r.phase='game';r.round=no;r.log=[];r.want=r.other=false;r.queued=null;r.ready=true;r.seen=Date.now();
   clearTimeout(r.joinLimit);
   if(modal.open)closeDialog(false);
   startGame('net',no*3%Rules.openings.length,no%2+1,r.host?1:2);
   toast(no?'先手を交代しました':r.host?'対局開始　あなたは赤です':'対局開始　あなたは青です');
   clink(r.host?1:1.2);
 }
 function endByPeer(r){
   stop(r,false);r.ready=false;r.phase='ended';
   netStatus(r);
   const finalLabel=state.win?winner()+'　'+state.s[1]+'組 対 '+state.s[2]+'組':'対戦相手との接続が終了しました。';
   pendingEnd=false;
   openDialog('away','<h2 id="title">相手が退出しました</h2><p>'+finalLabel+'</p><div class="group"><button id="keep" class="secondary">盤を見る</button><button class="primary" id="leaveNow">CPU戦に戻る</button></div>');
   $('#leaveNow').onclick=()=>{closeDialog(false);leave();startGame('cpu')};$('#keep').onclick=()=>closeDialog(false);
 }
 function receive(r,m){
   if(room!==r||r.closed||m.v!==1||typeof m.by!=='string'||m.by===r.id||m.by.length!==18||m.to&&m.to!==r.id)return;
   if(m.type==='probe'&&r.host){send(r,'taken',{},m.by);return}
   if(m.type==='taken'&&r.host&&r.phase==='joining'){menu('この合言葉は使われています。別の合言葉をお試しください。',lastMenu,r.phrase);return}
   if(m.type==='hello'&&r.host){
     if(r.peer&&m.by!==r.peer){send(r,'full',{},m.by);return}
     r.peer=m.by;r.seen=Date.now();sync(r);return;
   }
   if(m.to!==r.id)return;
   if(r.phase==='joining'){
     if(!r.host&&m.type==='full'){menu('この部屋ではすでにふたりが対戦中です。');return}
     if(!r.host&&m.type==='invite'){r.peer=m.by;sync(r);return}
     if(!r.peer||m.by!==r.peer)return;
     if(m.type==='bye'){if(r.host)r.peer='';else menu('部屋が閉じられました。');return}
     if(r.host&&m.type==='accept'){startRound(r,0);sync(r);return}
     if(!r.host&&m.type==='play'&&m.round===0&&Array.isArray(m.log)&&m.log.length<=1){startRound(r,0);sync(r)}
   }
   if(m.by!==r.peer||r.phase!=='game')return;
   if(m.type==='bye'){endByPeer(r);return}
   if(m.type==='accept'&&r.host){sync(r);return}
   if(m.type!=='play'||!Array.isArray(m.log)||m.log.length>Rules.limit||!Number.isInteger(m.round))return;
   r.seen=Date.now();
   if(!r.ready){r.ready=true;netStatus(r);sync(r)}
   if(m.round===r.round+1&&!r.host&&r.want&&state.win){startRound(r,m.round);sync(r)}
   if(m.round!==r.round)return;
   if(m.log.length<r.log.length)return;
   if(!r.log.every((i,j)=>m.log[j]===i))return;
   if(m.log.length===r.log.length+1&&state.side!==me&&legal(state,m.log.at(-1))){
     if(busy){r.queued=m;return}
     const i=m.log.at(-1);r.log.push(i);doMove(i,'other');sync(r);
   }
   if(m.again===true&&state.win&&!r.other&&m.log.length===r.log.length){
     r.other=true;endLabel();if(!modal.open)toast('相手が再戦を希望しています');maybeNext(r);
   }
 }
 function move(i,ply){
   const r=room;
   if(!active()||r.log.length!==ply||me!==state.side||!legal(state,i)){toast('接続を確認しています');return false}
   r.log.push(i);sync(r);return true;
 }
 function after(){
   const r=room;
   if(r?.queued){const m=r.queued;r.queued=null;receive(r,m)}
   if(r&&!active())netStatus(r);
 }
 function maybeNext(r){
   if(r.want&&r.other&&r.host&&state.win&&!r.closed){startRound(r,r.round+1);sync(r)}
 }
 function rematch(){
   if(!room||room.closed||!state.win){return}
   room.want=true;sync(room);endLabel();maybeNext(room);
 }
 function endLabel(){
   if(modalKind!=='result')return;
   const msg=$('#rematch'),btn=$('#again');
   if(room?.closed||!room){btn.disabled=true;msg.hidden=false;msg.textContent='相手はすでに退出しました。';return}
   btn.disabled=room.want;msg.hidden=false;
   msg.textContent=room.want?'相手の返事を待っています…':room.other?'相手が再戦を希望しています。':'ふたりが再戦を選ぶと先手を交代します。';
 }
 function info(){
   const r=room;if(!r)return;
   openDialog('info',heading+'<p>'+(!r.closed?'あなたは'+colorNames[me]+'です。':'この対局は終了しました。')+'</p><p class="notice">通信中継　'+name(r.code)+'　'+(r.closed?'切断':active()?'接続中':'再接続中')+'</p><div class="group"><button class="secondary" id="backToGame">盤に戻る</button><button class="secondary danger" id="goOff">退出する</button></div>');
   $('#backToGame').onclick=()=>closeDialog();$('#goOff').onclick=()=>{closeDialog(false);$('#reset').click()};
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted){cancel();leave()}});
 window.addEventListener('online',()=>{if(room&&!room.closed)sync(room)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room&&!room.closed)sync(room)});
 return {menu,active,origin:()=>room?.origin||'net',move,after,info,cancel,leave,endLabel,rematch};
})();
