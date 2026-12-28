// Board controls share the same confirmed mine state as the normal rock grid.
window.Expedition=(()=>{
 'use strict';
 const bar=$('#outcrop');
 let placing=false,seen=0,reference=0,refreshAt=0,lastTick=-1;
 const now=()=>reference+performance.now();
 function stopPin(){
  placing=false;$('#cancelPin').hidden=true;
 }
 function startPin(){
  dlg.close();release();armed=false;placing=true;
  $('#cancelPin').hidden=false;cv.focus({preventScroll:true});
 }
 function select(i){
  if(!placing)return false;
  if(!Mine.ok(state.l,i)){flash('明るい岩を選んでください');return true}
  stopPin();release();
  run({k:'chat',type:'phrase',i:1,cell:i,f:state.p.f});
  return true;
 }
 bind('cancelPin',stopPin);
 function paint(t){
  if(!state.crew)return;
  const markers=MineHub.markers(now(),state.p.f);
  const done=new Set();
  for(const {pin,uid} of markers){
   if(done.has(pin.i)||!Mine.ok(state.l,pin.i))continue;
   done.add(pin.i);
   const x=pin.i%7*30,y=67+Math.floor(pin.i/7)*30,color=uid===state.p.id?'#80fff4':'#fff16f';
   c.save();c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(x+2,y+2,26,26);
   c.strokeStyle=color;c.lineWidth=1;c.strokeRect(x+2,y+2,26,26);
   const up=y+2+Math.round(t?Math.sin(t/130):0);
   for(let n=0;n<6;n++){box(x+8+n,up+n,14-n*2,2,ink);box(x+9+n,up+n,12-n*2,1,color)}
   c.restore();
  }
 }
 function burst(kind){
  if(quiet)return;
  const b=$(kind==='vein'?'#veinRock':'#bigRock');
  b.querySelector('canvas').animate([{transform:'translate(0,1px)'},{transform:'translate(-3px,2px) rotate(-8deg)'},{transform:'translate(2px,0)'},{transform:'none'}],{duration:160});
 }
 function receive(s,a,prev){
  if(!s.crew)return;
  reference=s.crew.now-performance.now();
  if(placing&&prev?.p.f!==s.p.f)stopPin();
  bar.hidden=false;
  for(const e of s.crew.effects){
   if(e.seq<=seen)continue;
   seen=e.seq;
   if(!prev||e.id===s.p.id||MineHub.isMuted(e.id)||s.crew.now-e.t>1450)continue;
   if(e.damage){burst(e.kind);continue}
   if(e.f!==s.p.f||quiet)continue;
   for(const [i,o,cleared,team] of e.hits){
    if(chips.length>110)break;
    confetti({i,o});
    if(cleared)chips.push({x:Math.max(29,Math.min(181,i%7*30+15)),y:82+Math.floor(i/7)*30,age:0,life:850,text:Mine.ores[o]+(team?' 連携！':' ×1')});
   }
  }
  if(a.k==='job'&&dlg.open&&pop==='jobs')jobs();
  if(a.k==='chat'&&!s.err&&a.type==='phrase'&&a.i===1)flash('仲間に目印を送りました');
  if(!s.err&&s.damage&&dlg.open&&pop==='team')teamLive();
  if(a.k==='room'&&s.err&&dlg.open&&pop==='room')mapMenu();
  if(s.msg&&a.k==='room'&&!s.err&&dlg.open&&pop==='room')popup('received','宝箱を開けた！',hint(s.msg)+btn('goDig','鉱山に戻る',true));
  if(pop==='received')bind('goDig',()=>dlg.close());
  const unopened=s.p.chests?.length||0;
  $('#chestCount').hidden=!unopened;
  $('#chestCount').textContent=unopened||'';
  update();
 }
 function chests(){
  const p=state.p,list=p.chests?.slice()||[];
  if(state.l.door&&!p.rooms[p.f]&&!list.includes(p.f))list.push(p.f);
  if(!list.length)return '';
  return '<div class="owed"><b>未開封の宝箱　'+list.length+' 個</b>'+btn('door','地下 '+list[0]*10+' m の宝箱を開く',true)+note('次の階に進んでも地図から順番に受け取れます。')+'</div>';
 }
 function chest(){secretRoom(state.p.chests?.[0]??state.p.f)}
 function jobs(){
  const p=state.p;
  const descriptions=['職業の効果を使わず自由に遊ぶ','岩を掘ると採掘力が上がります。','仲間のダメージを増やすと応援時間が延びます。','寄付するとお礼のGが増えます。'];
  const lines=['','採掘力 ＋'+Mine.level(p,1),'応援 '+(60+Mine.level(p,2)*6)+' 秒','1口につき ＋'+Mine.level(p,3)+' G'];
  popup('jobs','職業を選ぶ',hint('いつでも無料で変更できます。元の職業に戻るとレベルも戻ります。')+
   (p.inventor?'<div class="honor">称号　鉱山発明家</div>':'')+
   [1,2,3,0].map(j=>{
    const lv=Mine.level(p,j),xp=p.workXP[j],on=p.job===j;
    const desc=['','岩の発掘か巨大岩・鉱脈への一打で1','応援が効いた一打で1','25 G の寄付で4'][j];
    return '<button id="job'+j+'" class="btn job" aria-pressed="'+on+'"><strong>'+Mine.jobs[j]+(j?'　Lv.'+lv:'')+(on?'　選択中':'')+'</strong><span>'+lines[j]+'</span><small>'+descriptions[j]+'</small>'+
     (j?(lv<10?'<progress value="'+xp%20+'" max="20"></progress><small>'+desc+'　'+xp%20+'/20</small>':'<small>最高レベル</small>'):'')+'</button>';
   }).join('')+note('どの職業でも採掘・応援・寄付ができます。選んだ職業だけが育ちます。')+btn('returnMine','採掘に戻る',true));
  for(let j=0;j<4;j++)bind('job'+j,()=>run({k:'job',i:j}));
  bind('returnMine',()=>dlg.close());
 }
 function eventInfo(){
  popup('event','巨大鉱脈',hint('毎時00・10・20・30・40・50分から3分間')+
   '<p>時間内にみんなで金色の鉱脈をタップ！ 残りを0にすると合計360 Gをダメージに応じて分配します。掘った人はそれぞれ研究2 ptも獲得。</p>'+
   note('参加は自由です。画面を閉じても次回はまた参加できます。')+btn('eventBack','採掘に戻る',true));
  bind('eventBack',()=>dlg.close());
 }
 function rockArt(canvas,gold,ratio){
  const g=canvas.getContext('2d');g.clearRect(0,0,36,30);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const pal=gold?['#903934','#e97730','#ffbd39','#fff68f']:['#3c347b','#7953ce','#ad8aff','#e6dcff'];
  // Pixel facets follow each slab. The fissure branches as the rock breaks.
  function plane(pts,col){
   for(let y=0;y<30;y++){
    const xs=[];let last=pts.at(-1);
    for(const p of pts){
     if((p[1]>y)!==(last[1]>y))xs.push(Math.round(p[0]+(y-p[1])*(last[0]-p[0])/(last[1]-p[1])));
     last=p;
    }
    xs.sort((a,b)=>a-b);
    for(let j=1;j<xs.length;j+=2)fill(xs[j-1],y,xs[j]-xs[j-1]+1,1,col)
   }
  }
  const rim='#0f1025';
  fill(2,25,32,3,rim);fill(5,28,24,1,rim);
  plane([[1,23],[6,13],[12,11],[14,6],[22,3],[32,13],[35,23],[29,27],[7,27]],rim);
  plane([[3,23],[8,14],[16,11],[22,5],[31,14],[33,23],[29,25],[8,25]],'#5f6383');
  plane([[3,22],[8,15],[16,13],[11,20],[9,24]],'#adb8c9');
  plane([[11,24],[21,12],[31,15],[33,22],[28,25]],'#303550');
  for(const [x,y,r] of [[26,12,5],[17,4,7],[10,14,4]]){
   plane([[x-r-1,y+4],[x,y-2],[x+r+1,y+4],[x+r-1,21],[x,25],[x-r+1,20]],rim);
   plane([[x-r,y+5],[x,y],[x+r,y+5],[x+r-2,19],[x,23],[x-r+2,19]],pal[1]);
   plane([[x-r,y+5],[x,y],[x,22],[x-r+2,19]],pal[2]);
   plane([[x-r,y+5],[x,y],[x+2,y+5]],pal[3]);
   plane([[x+2,y+6],[x+r,y+5],[x+r-2,19],[x,22]],pal[0]);
   fill(x-2,y+5,1,6,'#fff6c1');
  }
  if(ratio<.7)for(const [x,y] of [[14,10],[16,12],[18,14],[16,16],[17,18],[18,20],[17,22]])fill(x,y,3,2,rim);
  if(ratio<.35){fill(10,15,8,2,rim);fill(22,14,3,3,rim);fill(19,16,4,2,rim)}
  fill(28,2,1,7,pal[3]);fill(25,5,7,1,'white');fill(5,10,3,1,'white');
 }
 function meter(b,name,value,hp,max,gold){
  b.querySelector('b').textContent=name;
  b.querySelector('small').textContent=value;
  b.querySelector('i').style.width=100*hp/max+'%';
  const cv=b.querySelector('canvas'),phase=hp/max<.35?2:hp/max<.7?1:0;
  if(cv.dataset.phase!==String(phase)){cv.dataset.phase=phase;rockArt(cv,gold,hp/max)}
 }
 function update(){
  if(!state?.crew||document.hidden)return;
  const b=state.boss,v=state.crew.seam,t=now(),live=v.active&&t<v.until;
  const remain=Math.max(0,Math.ceil(((live?v.until:v.next)-t)/1000));
  const time=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0');
  meter($('#bigRock'),'巨大岩 '+b.n,b.hp+' / '+b.max,b.hp,b.max,false);
  $('#veinRock').classList.toggle('live',live);
  meter($('#veinRock'),live?'鉱脈 '+v.hp+'/180':v.hp?'巨大鉱脈':'鉱脈突破！',live?'残り '+time:'次まで '+time,live?v.hp:0,180,true);
  if((t>=v.next||v.active&&t>=v.until)&&t>refreshAt&&!busy&&network==='server'){refreshAt=t+1500;run({k:'view'})}
 }
 function hit(k){
  if(!state?.crew||network!=='server'||dlg.open||pending.length>1||placing)return;
  const v=state.crew.seam;
  if(k==='vein'&&(!v.active||now()>=v.until)){eventInfo();return}
  lastHand=performance.now();burst(k);mixer.play('light');
  run(k==='boss'?{k,n:state.boss.n}:{k,slot:v.slot});
 }
 for(const [id,key] of [['#bigRock','boss'],['#veinRock','vein']]){
  const b=$(id);let timer;
  const stop=()=>clearTimeout(timer);
  b.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   b.setPointerCapture(e.pointerId);stop();
   const n=state?.boss?.n,slot=state?.crew?.seam.slot;
   function repeat(){
    if(dlg.open||document.hidden||!state||state.boss.n!==n&&key==='boss'||key==='vein'&&(state.crew.seam.slot!==slot||!state.crew.seam.active))return;
    hit(key);timer=setTimeout(repeat,190);
   }
   hit(key);if(!dlg.open)timer=setTimeout(repeat,425);
  };
  b.onclick=e=>{if(e.detail===0)hit(key)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=stop;
  window.addEventListener('blur',stop);
 }
 setInterval(()=>{const second=Math.floor(now()/1000);if(second!==lastTick){lastTick=second;update()}},400);
 return {receive,select,paint,startPin,stopPin,placing:()=>placing,jobs,eventInfo,chests,chest};
})();
