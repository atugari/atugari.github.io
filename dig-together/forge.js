window.Forge=(()=>{
 'use strict';
 const dyes=['#bfd3eb','#87f4b0','#5ccfff','#d0a2ff','#ffbc4c','#ff8cab'];
 const colorsets=[
  ['#ffc933','#dc7424','#5098c0','#294369','#ef5841','#ad6736'],
  ['#65e5f4','#238799','#5397b9','#174366','#ffb858','#f2b858'],
  ['#ff7456','#ba323c','#c4553c','#62334d','#ffcf68','#572234'],
  ['#9973cb','#5b4786','#b495ee','#544488','#ff90c1','#eee3ff'],
  ['#f95861','#832e56','#bde08e','#406744','#f64549','#ffe8a3'],
  ['#e6f9ff','#8596c0','#7ea5c5','#384e7e','#ef4b66','#cfcff2'],
  ['#464766','#2d2b47','#4576b7','#1c2f55','#fd9052','#ffce57'],
  ['#9a6aff','#513694','#a172e0','#372f64','#6afbea','#ffc568'],
  ['#97ce5a','#367460','#44b899','#205a56','#ffb45a','#c68e63'],
  ['#ea5255','#812454','#a53039','#592744','#ffcc51','#ff893e'],
  ['#ffd34f','#c8791f','#faf0cc','#933853','#ed3947','#febf3d'],
  ['#4d84d0','#27316a','#3465a2','#222656','#77fcea','#88faf2']
 ];
 const tails=[
  '', '...KKK.../.KKSSSKK./KSSAASSAK/KSASSASKK/KSSAAASK./.KSSSSK../..KKKK...', 
  'KK........../KAKKK......./.KAAAKKK..../.KSAASAAKKK./KSSSSSSSAASK/KSSSAAASSSSK/KAAAASSSSKK./.KKKKKKK....',
  '...KKK./..KSSSK/..KSKSK/..KKKSK/....KSK/K..KSSK/KSKSSK./.KKKK..',
  '...KKK.../.KKAAAKK./KASAASAAK/KAAAAASAK/.KKSSSKK./..KSSSK../..KSSSK../..KKKKK..',
  '...KKK.../.KKSSSKK./KSSSAASSK/KSASASASK/KSAAAAASK/.KSASASK./..KSSSK../...KSK.../....K....',
  'KKKKKKK/KSSSSSK/KAASAAK/KAASAAK/KSSSSSK/KAKAKAK/KSSSSSK/KKKKKKK',
  '...K...../..KSK..K./.KSSKKKSK/.KASKKSK./KASSKSK../KSSSSK.../.KAAK..../..KK.....',
  'K........./KSKK....../.KSSKKK.../.KAAAASKK./..KSSSSSAK/..KAASSSK./...KSSSK../....KSK.../.....K....',
  'K......K.../KSK...KSK../KASKKKSAKK./KAAASSAAKSK/.KAAAAAASKK/.KASAKAAK../..KSK.KAK../..KK...KK..',
  '...KKK..../..KAAAK.../.KSSSSSK../KSSSAASSK./KSSAAAASK./KSSSAASSK./KSSSSSSSSK/KAAAAAAAAK/.KKKKKKKK.',
  '..K..../.KSK.../KSSK.K./.KSKKSK/..KSKK./..KASK./.KASSK./..KSK../...K...'
 ];
 const crests=['',
  '....KKKKKKKKKK..../...KAAAASSSSAAK.../..KASKKKKKKKKSAK../..KSK........KSK..',
  '.........KKK..../......KKKSSSK.../.....KSSSWSSK.../....KSSWWKKK..../....KSWKK.......',
  'KK.............KK/KSK...........KSK/KASK.........KSAK/KAPSK.......KSPAK/KAPASKKKKKKKSAPAK/KSSSSSSSSSSSSSSSK',
  '.....KKKKKKKK...../...KKSSSWWSSSKK.../..KSWSSSWWSSSWK.../.KSWWSSSSSSSSWWK../KSSSSSWSSSWSSSSSK./KKAAAAAAAAAAAAAKK.',
  '...KKKKKKKK..../..KPPPPPPPPK.../.KPPPKKKKPPPK../.KPPK....KKK.../..KK...........',
  '..KKKKKKKKKKKK../.KSSSSSSSSSSSSK./.KSSSSAAAAASSSK./..KAAAAAAAAAAK../..KKKKKKKKKKKK..',
  '........KKKKKKK.../.......KSSSSAAK.../......KSSSKKKK..../.....KSSSSSK....../....KSSSWSSSK...../...KSSSPPPSSSK..../..KAAASWPWAAASK.../.KSSSSSSSSSSSSSK../KKKKKKKKKKKKKKKKK.',
  'K...............K/KSK...........KSK/.KSSKK.....KKSSK./.KAAASKKKKKSAAAK./..KSSSSSSSSSSSK..',
  'K...............K/KWK...........KWK/KWWK.........KWWK/.KWWKK.....KKWWK./.KAAASKKKKKSAAAK./..KSSSSSSSSSSSK..',
  '........K......../.K.....KSK.....K./KSK...KSWPK...KSK/KSSKKKSSWSSKKKSSK/KSSSSSSSPSSSSSSSK/.KASSPSSSSSPSSAK./.KAAAAAAAAAAAAAK.',
  '.....KK....KK..../....KPPK..KPPK.../...KPWWPKKPWWPK../..KPPPPPPPPPPPPK./.KSSSSSSSSSSSSSSK/KAAAAASSSSAAAAAAK'
 ];
 const lookOf=p=>p?.look||p?.craft?.look||[0,0];
 const gradeOf=p=>p?.shine??p?.craft?.grade?.[p.use]??0;
 function dress(p,t,draw){
  const [h,b]=lookOf(p),grade=gradeOf(p),[Y,O]=colorsets[h],[,,S,D,R,H]=colorsets[b];
  if(tails[b])stamp(-16,-14,tails[b],{K:ink,A:H,S:b===10?'#c82f61':S});
  draw({k:ink,Y,O,W:light,S,D,R,H,N:'#ffce92',B:'#743834'});
  if(b){box(-4,-10,7,2,H);box(-1,-10,2,3,light);box(-5,-6,9,1,D);box(-1,-6,2,1,H)}
  if(h)stamp(-10,-28-[0,2,4,5,2,5,2,7,4,5,6,4][h],crests[h],{K:ink,A:O,S:Y,W:'#fff6d2',P:h===5?'#f04e64':h===3?'#ffafbc':h===10?'#ff4646':'#76fffc'});
  if(h===1||h===8||h===11){
   box(-8,-18,14,5,ink);box(-7,-17,12,3,h===1?'#55cede':h===11?'#6de9cf':'#cf6f34');
   box(-6,-17,3,1,light);box(1,-17,2,1,light);if(h===8)box(-1,-18,2,5,ink)
  }
  if(h===6||h===10)glitter(0,-24,light);
  if(grade>=3){const side=(Math.floor(t/490)%2)?1:-1;glitter(side*12,-22,dyes[grade])}
 }
 function tool(grade){
  stamp(0,0,icons.pick,{K:ink,W:light,S:grade?dyes[grade]:'#9ed6ea',A:'#904630',O:grade>=4?'#ffce48':'#e78632'});
  if(grade>0){box(6,4,3,2,ink);box(7,4,1,1,dyes[grade]);if(grade>=3)glitter(3,2,dyes[grade]);if(grade>=5)glitter(12,8,light)}
 }
 function portrait(canvas,p){
  const g=canvas.getContext('2d'),old=c;c=g;
  try{
   g.imageSmoothingEnabled=false;g.clearRect(0,0,48,46);slope(0,0,48,46,'#172337','#3b5077');
   for(let i=0;i<17;i++)box(i*11%47,2+i*7%35,1,1,i%3?'#436080':'#749ab5');
   box(1,41,46,5,'#161829');box(4,40,40,2,'#96704d');box(10,39,28,1,'#ffc86d');
   miner(22,39,0,0,p)
  }finally{c=old}
 }
 function miniature(p){
  const el=document.createElement('canvas');el.width=48;el.height=46;el.className='wardIcon';
  el.setAttribute('aria-hidden','true');portrait(el,p);return el
 }
 function district(w){
  return Mine.facilities.map((name,i)=>{
   const n=Mine.facility(w,i),goal=Mine.thresholds[n+1],funds=w.district?.[i]||0;
   const hint=['晶砂を追加で1粒。発掘'+(12-n)+'個ごと','発見率 ＋'+(n*.4).toFixed(1)+'ポイント','採掘経験値 ＋'+(n*3)+'％'][i];
   return {name,n,goal,funds,hint:n?hint:['発掘時の晶砂が増える','ラッキー発見率が上がる','採掘経験値が増える'][i]}
  })
 }
 function paintDistrict(w,t){
  if(!w.district)return;
  for(let i=0;i<3;i++){
   const n=Mine.facility(w,i);if(!n)continue;
   c.save();c.translate(40+65*i,91);let top=-15-n*3;
   const wall=['#743655','#265563','#5a4474'][i],roof=['#ed8552','#60dbc6','#9d85f3'][i];
   box(-20,top,40,-top,ink);box(-18,top+2,36,-top-2,wall);
   for(let j=0;j<n;j++)box(-16+(j%5)*7,top+6+Math.floor(j/5)*8,4,5,'#ffe0a3');
   if(!i){
    for(const x of [-15,9]){
     box(x,top-14,8,16,ink);box(x+1,top-12,6,12,roof);box(x,top-9,8,2,ink);
     for(let j=0;j<3;j++)dot(x+3+j*2,top-18-(j*5+t*.008)%15,2+j,'#fff5d291')
    }
    box(-21,top-2,43,6,ink);box(-20,top-1,41,3,roof);box(-6,top-7,12,11,ink);dot(0,top-1,4,'#ffb74b')
   }else if(i===1){
    for(let j=0;j<13;j++){let a=Math.round(Math.sqrt(1-(j/13)**2)*20);box(-a,top-j,a*2,2,ink);box(1-a,top-j+1,2*a-2,1,roof)}
    for(let x of [-10,0,10])box(x,top-9,2,11,wall);
    glitter(0,top-12,'#effffd')
   }else{
    for(let j=0;j<12;j++){box(-23+j,top-j,46-j*2,3,ink);box(-21+j,top-j+1,42-j*2,1,roof)}
    box(-5,top-19,11,15,ink);box(-4,top-18,9,13,roof);dot(0,top-12,3,light);
    box(0,top-25,1,7,ink);box(1,top-25,7,4,yellow)
   }
   if(n===10){glitter(18,top-6,light);glitter(-16,top-9,yellow)}
   c.restore()
  }
 }

 const fmt=n=>n.toLocaleString('ja-JP'),nm=['つるはし','自動ドリル','選鉱機','横掘りノミ','縦掘りランス'];
 const powerLabel=['基本威力','自動の威力','売値','左右の威力','上下の威力'];
 const paint=(s,g)=>'<span class="tier" style="--r:'+dyes[g]+'">'+s+'</span>';
 const tag=(p,i)=>p.craft&&p.tool[i]?paint(Mine.grades[p.craft.grade[i]],p.craft.grade[i])+' ':'';
 const foot=s=>'<p class="fine">'+s+'</p>';
 const pro=(n,m)=>'<div class="track"><i style="width:'+Math.floor(100*Math.min(1,n/m))+'%"></i></div>';
 const wallet=()=>'<div class="mineFunds"><b>晶砂 '+fmt(state.p.craft.sand)+'</b><b>'+fmt(state.p.coins)+' G</b><b>'+fmt(state.p.sp)+' pt</b></div>';
 const choice=(id,info,label,can=true)=>'<button type="button" class="labRow" id="'+id+'" '+(can?'':'disabled')+'><span>'+info+'</span><strong>'+label+'</strong></button>';
 const title=(s,d)=>'<b>'+s+'</b><small>'+d+'</small>';
 let route=0,pick=[0,0],piece=0,waiting=false,showId=0;
 const acts=['smith','labMore','lucky','closet','supplies'];
 const pages=[smith,labMore,lucky,closet,supplies];
 const headings=['道具の昇級','追加研究','ラッキーアイテム','衣装室','納品所'];
 const bag=x=>x.items.reduce((n,a)=>n+a,0);
 function links(){
  if(!state?.p.craft)return '';
  return '<div class="craftLinks">'+['昇級','研究','アイテム '+bag(state.p.craft),'衣装','納品'].map((label,j)=>'<button id="path'+j+'" aria-pressed="'+(pop===acts[j])+'">'+label+'</button>').join('')+'</div>'
 }
 function wire(){
  for(let i=0;i<acts.length;i++)bind('path'+i,()=>open(i))
 }
 function open(i){
  if(!state?.p.craft)return;
  if(i===3){pick=lookOf(state.p).slice();piece=0}
  pages[i]()
 }
 function navigate(i,desc,html){
  popup(acts[i],headings[i],'<div class="craftPanel">'+wallet()+hint(desc)+html+btn('backForge','工房へ')+'</div>');
  const panel=$('.craftPanel');
  panel.insertAdjacentHTML('afterbegin',links());wire();bind('backForge',()=>shop())
 }
 function act(k,data){
  if(network!=='server')return flash('接続を確認しています');
  if(waiting||pending.length>=4)return flash('処理中です。少し待ってね');
  waiting=true;run({k,seq:state.p.craft.seq,...data})
 }
 function refresh(){
  const idx=acts.indexOf(pop);if(!dlg.open||idx<0||!state.p.craft)return;
  const y=dlg.scrollTop,key=document.activeElement?.id;
  pages[idx]();if(key)document.getElementById(key)?.focus({preventScroll:true});dlg.scrollTop=y
 }
 function smith(){
  const p=state.p,x=p.craft;
  navigate(0,'昇級は必ず成功。道具のレベルとは別に強くなります。',nm.map((s,i)=>{
   const r=x.grade[i],price=Mine.price(p,i),have=p.tool[i];
   const info=title(nm[i]+'　Lv.'+have,tag(p,i)+powerLabel[i]+' ＋'+Mine.buffs[r]+'％'+(price&&have?'<br>→ '+paint(Mine.grades[r+1],r+1)+' ＋'+Mine.buffs[r+1]+'％':''));
   return choice('grade'+i,info,!have?'未購入':!price?'最高ランク':'晶砂 '+fmt(price.sand)+'<br>'+fmt(price.g)+' G',!!(have&&price&&x.sand>=price.sand&&p.coins>=price.g))
  }).join('')+foot('費用を満たした道具を選ぶと晶砂とGを使って昇級します。晶砂は岩の発掘と納品で入手。転生してもレアリティは残り、道具の再購入で効果が戻ります。')+btn('orderNow','鉱石を納品して晶砂を集める',true));
  nm.forEach((_,i)=>bind('grade'+i,()=>act('forgeTool',{i})));bind('orderNow',supplies)
 }
 function labMore(){
  const p=state.p,x=p.craft;
  const tabs='<div class="labTabs">'+['破砕','発見','生産'].map((name,i)=>'<button aria-pressed="'+(i===route)+'" id="school'+i+'">'+name+'</button>').join('')+'</div>';
  navigate(1,'追加研究　'+x.deep.reduce((n,a)=>n+a,0)+' / 120 段階。上から順に解放。',tabs+
   Mine.tech.slice(route*4,route*4+4).map(([name,detail],j)=>{
    const i=j+4*route,{cost,locked,max}=Mine.lesson(p,i);
    return choice('tech'+i,title(name+'　'+x.deep[i]+'/10',detail)+pro(x.deep[i],10),locked?'前を研究':max?'最大':cost+' pt',!locked&&!max&&p.sp>=cost)
   }).join('')+foot('説明は1段階分の効果です。研究ポイントは基礎研究と共通です。')+(p.archive?btn('fieldLab','専門研究　16種',true):'')+btn('normalLab','基礎研究に戻る'));
  for(let j=0;j<3;j++)bind('school'+j,()=>{route=j;labMore()});
  for(let i=route*4;i<route*4+4;i++)bind('tech'+i,()=>act('studyDeep',{i}));
  bind('fieldLab',()=>Depth.lab());bind('normalLab',research)
 }
 function drawItem(field,i){
  let old=c;c=field.getContext('2d');
  try{
   const col=['#fd7153','#ffcf50','#44dbf1','#bd95ff','#9ff1b1','#ed98ef'][i];
   slope(0,0,32,32,'#2a3155','#12192d');
   for(let j=0;j<4;j++)box(7*j+3,j*5%9+3,1,1,'#899dd1');
   if(i===0){
    for(let j=0;j<11;j++){box(4+j,14-j,13,12,ink);box(5+j,15-j,11,9,col);box(5+j,15-j,3,5,light)}
    box(6,22,12,3,'#ac3046')
   }else if(i===1){
    for(let j=0;j<12;j++){box(13+j,13+j,5,5,ink);box(14+j,14+j,3,3,col)}
    dot(12,12,10,ink);dot(12,12,9,col);dot(12,12,6,'#5da8c6');glitter(10,10,light)
   }else if(i===2||i===5){
    for(let j=0;j<2;j++)for(let k=0;k<19;k++){const w=Math.min(6,1+k,19-k),y=k+(j===1?8:4),x=j*10+11;
     box(x-w,y,w*2+1,1,ink);box(x-w+1,y,w*2-1,1,i===2?col:['#ff7080','#ffd365','#8cfdac','#88b4fd',col][Math.floor(k/4)]);box(x-w+1,y,2,1,light)}
   }else if(i===3){
    dot(16,19,10,ink);dot(16,19,8,col);box(11,4,10,10,ink);box(12,5,8,4,'#f69551');box(12,10,8,3,col);
    stamp(12,12,'....WWWW/...WWWW./..WWWW../.WWWW.../WWWWWWW./...WWW../..WWW.../.WWW..../.WW...../W.......',{W:light})
   }else{
    box(6,4,20,24,ink);box(7,6,17,20,light);box(9,4,17,20,'#388a67');box(11,4,2,20,col);box(15,7,8,4,light);box(19,22,4,6,'#ff7452')
   }
   glitter(25,6,light)
  }finally{c=old}
 }
 function lucky(){
  const p=state.p,x=p.craft;
  navigate(2,'発見 '+fmt(x.found)+' 回　次は遅くともあと '+Math.min(15-x.miss,x.rocks<3?3-x.rocks:15)+' 個',Mine.gifts.map((n,i)=>{
   const on=x.active[i]||0;
   return choice('consume'+i,'<canvas width="32" height="32" id="itemPic'+i+'"></canvas>'+title(n+' ×'+x.items[i],Mine.giftText(p,i)+(on?'<br><em>あと '+on+(i?' 個':' 打')+'</em>':'')),i===3&&p.gauge===10?'満タン':x.items[i]?'使う':'未所持',!!x.items[i]&&(i!==3||p.gauge<10))
  }).join('')+foot('岩を壊したときの基本発見率 '+(Mine.odds(state,p)/10).toFixed(1)+'％。一緒に掘った全員にチャンスがあります。発見から15個目までには必ず出ます。効果が残っているときは回数を足します。'));
  Mine.gifts.forEach((_,i)=>{drawItem($('#itemPic'+i),i);bind('consume'+i,()=>act('useFind',{i}))})
 }
 function closet(){
  const p=state.p,all=Mine.outfits(p,state),same=lookOf(p).join()===pick.join();
  const head='<div class="fitting"><canvas width="48" height="46" id="lookPreview"></canvas><div><b>'+all[pick[0]][0]+'</b><small>帽子</small><b>'+all[pick[1]][0]+'</b><small>服</small></div></div>'+(p.archive?'<div class="depthInfo">'+(same?'発動中':'試着中')+'　'+[...new Set(pick)].map(i=>Mine.perk(p,i,pick)).join('<br>')+'</div>':'');
  navigate(3,'帽子と服を別々に試せます。着替えると仲間にも見えます。',head+
   '<div class="labTabs">'+['一式','帽子','服'].map((n,i)=>'<button id="choosePart'+i+'" aria-pressed="'+(piece===i)+'">'+n+'</button>').join('')+'</div>'+
   '<button class="btn main" id="wear" '+(same?'disabled':'')+'>'+(same?'この衣装で採掘中':'この衣装に着替える')+'</button>'+
   '<div class="ward">'+all.map(([n,mode,have,need,unit],i)=>{
    const locked=have<need,selected=piece?pick[piece-1]===i:pick.every(z=>z===i);
    return '<button class="garment" aria-pressed="'+selected+'" id="style'+i+'" '+(locked?'disabled':'')+'><canvas width="48" height="46" id="wearPic'+i+'"></canvas>'+n+'<small>'+(locked?mode+' '+fmt(have)+' / '+fmt(need)+unit:selected?'選択中':'試着する')+'</small>'+(p.archive?'<small>'+Mine.perk(p,i,piece?[i]:[i,i])+'</small>':'')+'</button>'
   }).join('')+'</div>'+foot('帽子と服の効果は合計されます。「着替える」で効果が発動。「発掘」は衣装室の追加後に自分が掘った岩の数です。'));
  portrait($('#lookPreview'),{look:pick,shine:gradeOf(p)});
  for(let i=0;i<3;i++)bind('choosePart'+i,()=>{piece=i;refresh()});
  all.forEach((o,i)=>{
   const next=piece?pick.map((z,j)=>j===piece-1?i:z):[i,i];
   portrait($('#wearPic'+i),{look:next,shine:gradeOf(p)});
   bind('style'+i,()=>{pick=next;refresh();dlg.scrollTop=0;$('#wear').focus({preventScroll:true})})
  });
  bind('wear',()=>act('dress',{look:pick.slice()}))
 }
 function supplies(){
  const p=state.p,x=p.craft,o=Mine.order(p),n=p.bag[o.ore];
  navigate(4,'街からの依頼　第'+fmt(x.orders+1)+'便','<div class="parcel"><canvas width="40" height="40" id="sample"></canvas><b>'+Mine.ores[o.ore]+' × '+o.qty+'</b><small>所持 '+fmt(n)+' 個</small></div>'+pro(n,o.qty)+
   '<p class="notice">お礼　晶砂 '+o.sand+' 粒と'+Mine.gifts[o.bonus]+' 1個</p><button class="btn main" id="shipOre" '+(n<o.qty?'disabled':'')+'>'+(n<o.qty?'あと '+(o.qty-n)+' 個':Mine.ores[o.ore]+'を '+o.qty+' 個 納品する')+'</button>'+
   foot('必要な分だけ鉱石を渡します。図鑑の記録は残ります。次の依頼は納品するとすぐ届きます。')+
   '<p class="notice">これまでの納品　'+fmt(x.orders)+' 回</p>'+btn('gearUp','道具の昇級へ'));
  let old=c;try{c=$('#sample').getContext('2d');gem(o.ore,20,20)}finally{c=old}
  bind('shipOre',()=>act('deliverOre',{}));bind('gearUp',smith)
 }
 function notice(s,a,old){
  if(!s.p.craft)return;
  const x=s.p.craft,prev=old?.p.craft;
  if(Mine.craftActions.includes(a.k)){waiting=false;refresh()}
  else if(a.k==='view'&&dlg.open&&acts.includes(pop)&&prev&&(x.seq!==prev.seq||x.rocks!==prev.rocks||s.p.sp!==old.p.sp||s.p.coins!==old.p.coins))refresh();
  const alert=$('#loot');
  if(alert){
   const count=bag(x);alert.hidden=!count&&!x.found;alert.title='ラッキーアイテムを使う';
   $('#bagCount').textContent=count>999?'999+':count;
  }
  if(!prev||prev.found>=x.found)return;
  const msg='発見！ '+Mine.gifts[x.lucky]+(x.found-prev.found>1?' ほか'+(x.found-prev.found-1)+'個':'');
  announce(msg);
  if(!quiet&&alert)alert.animate([{transform:'scale(1)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],{duration:320})
 }
 function announce(msg){
  const box=$('#discovery');
  if(!box)return;
  box.textContent=msg;box.hidden=false;clearTimeout(showId);showId=setTimeout(()=>box.hidden=true,2600);
 }
 bind('outfitNow',()=>open(3));bind('loot',()=>open(2));
 return {drawItem,announce,wire,open,links,tag,notice,reset(){waiting=false},paintDistrict,district,miniature,dress,tool,gradeOf}
})();

