window.Depth=(()=>{
 'use strict';
 const money=n=>n.toLocaleString('ja-JP')+' G',sum=a=>a.reduce((x,y)=>x+y,0),count=a=>a.filter(Boolean).length;
 const logKey='mine.actions2.'+(room||'open');
 let lit=null; let log=read(logKey,[]),last='',menuPage=0,whichLab=0,whichBook=0,point=null;
 if(!Array.isArray(log))log=[];
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const line=r=>'<div class="mineLine '+(r.bad?'bad':'')+'"><time>'+esc(r.time)+'</time><span>'+(r.bad?'× ':'✓ ')+esc(r.msg)+'</span></div>';
 function receipt(msg,bad=false){
  const box=$('#receipt');if(!box)return;
  box.hidden=!msg;box.textContent=msg?(bad?'× ':'✓ ')+msg:'';box.classList.toggle('bad',bad)
 }
 function write(msg,bad){
  const d=new Date(),time=(d.getMonth()+1)+'/'+d.getDate()+' '+[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
  log.unshift({time,msg,bad});log.length=Math.min(30,log.length);save(logKey,log);
  if(dlg.open){
   receipt(msg,bad);
   if($('#caption')?.textContent===msg)$('#caption').textContent=''
  }
  if(dlg.open&&pop==='history')history()
 }
 function history(){
  popup('history','操作履歴',note('この端末での使用・購入・寄付などを新しい順に30件まで表示します。')+
   (log.length?log.map(line).join(''):note('まだ記録がありません。'))+btn('backList','メニューに戻る'));
  bind('backList',menu)
 }
 function light(b){
  if(lit&&lit!==b)lit.classList.remove('mineTap');
  lit=b;
  if(!b)return;
  b.classList.add('mineTap');clearTimeout(b.tapOff);
  b.tapOff=setTimeout(()=>b.classList.remove('mineTap'),920)
 }
 document.addEventListener('pointerdown',e=>{
  const b=e.target.closest?.('button');if(b&&!b.disabled)light(b)
 },true);
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b||b.disabled)return;
  last=b.id||'';light(b);
  if(dlg.open&&b.id==='menuTop')receipt('');
  queueMicrotask(()=>{if(last&&dlg.open)light(document.getElementById(last))})
 },true);
 function entered(id){
  if(pop!==id||!dlg.open||id==='standalone')receipt('');
  $('#menuTop').hidden=!state?.p?.archive||id==='menu'||id==='offline'
 }
 function strike(i,f,ok=true){point={i,f,ok,until:performance.now()+620}}
 function mark(){
  if(!point||point.f!==state.p.f||performance.now()>point.until)return;
  const {i,ok}=point;
  c.save();c.translate(i%7*30,67+Math.floor(i/7)*30);
  for(let j=0;j<4;j++){
   box(0,0,10,4,ink);box(0,0,4,10,ink);
   box(1,1,8,2,ok?'#ffdf5d':'#ff8585');box(1,1,2,8,ok?'#ffdf5d':'#ff8585');
   c.translate(30,0);c.rotate(Math.PI/2)
  }c.restore()
 }
 const targets=['地下鉄','大展望塔','共同研究','おまかせ',...Mine.facilities];
 function message(s,a,old){
  const {i,k}=a,p=s.p,q=old.p,x=p.craft;
  const item=Mine.gifts[i],g=n=>'　−'+money(n);
  if(Mine.newActions.includes(k))return s.msg;
  switch(k){
   case 'buy':return toolNames[i]+' Lv.'+p.tool[i]+g(Mine.cost(q,i));
   case 'forgeTool':{const price=Mine.price(q,i);return toolNames[i]+'を'+Mine.grades[x.grade[i]]+'に昇級　晶砂 −'+price.sand+g(price.g)}
   case 'useFind':return item+'を1個使用　残り'+x.items[i]+'個　'+Mine.giftText(p,i);
   case 'skill':return Mine.skillNames[i]+' Lv.'+p.skills[i]+'　−'+p.skills[i]+' pt';
   case 'studyDeep':return Mine.tech[i][0]+' Lv.'+x.deep[i]+'　−'+Mine.lesson(q,i).cost+' pt';
   case 'dress':return '着替え完了　'+x.look.map((v,j)=>(j?'服 ':'帽子 ')+Mine.outfits(p,s)[v][0]).join('・');
   case 'deliverOre':{const o=Mine.order(q);return Mine.ores[o.ore]+' ×'+o.qty+' '+s.msg}
   case 'donate':return s.msg;
   case 'pets':return Mine.pets[i]+'に石 ×'+q.pets[i]*4+'　Lv.'+p.pets[i];
   case 'snack':return Mine.pets[i]+'に'+Mine.ores[Mine.food[i]]+' ×1';
   case 'gear':return s.msg+'　'+Mine.ores[i+1]+' −'+2*p.gear[i]+'個';
   case 'bots':case 'base':return s.msg+g((k==='bots'?45:70)*p[k][i]**2);
   case 'build':return targets[i]+'に'+money(25*(s.works[i]-old.works[i]))+'寄付';
   case 'blast':return '発破を使用　地下'+a.f*10+' m';
   case 'dice':return s.roll?'サイコロ　'+s.roll.die+'の目　'+(s.roll.won?'＋':'−')+money(s.roll.bet):'';
   case 'lottery':return '三つの宝箱　'+['左','中央','右'][i]+'　'+s.msg;
   case 'claim':return ['今日の採掘','今週の採掘','今週の共同発掘'][i]+'　＋'+money([60,500,1500][i])+'　＋'+[1,3,6][i]+' pt';
   case 'use':case 'job':case 'partner':case 'toggle':case 'next':case 'rebirth':case 'room':case 'medal':return s.msg;
  }
 }
 function actionName(a){
  const i=a.i;
  return ({useFind:Mine.gifts[i],counterSale:Mine.gifts[i],donate:targets[a.target],build:targets[i],fieldStudy:Mine.studies[i]?.[0],studyDeep:Mine.tech[i]?.[0],skill:Mine.skillNames[i],forgeTool:toolNames[i],buy:toolNames[i],dress:'着替え',deliverOre:'納品',petMeal:Mine.pets[i],pets:Mine.pets[i],snack:Mine.pets[i],petDen:'飼育小屋',identify:Mine.pages[i],collectSet:Mine.pages[i],displayCase:Mine.pages[i]})[a.k]||''
 }
 function waiting(a){
  const title=actionName(a);if(!title||!dlg.open)return;
  const box=$('#receipt');box.textContent='… '+title+'　確認中';box.hidden=false;box.classList.remove('bad')
 }
 function notice(s,a,old){
  const p=s.p,d=p.archive,q=old?.p;if(!d||!q?.archive)return;
  const before=q.archive,k=a.k;
  if(dlg.open&&(Mine.newActions.includes(k)||(k==='view'&&(before.seq!==d.seq||p.coins!==q.coins||p.sp!==q.sp||d.finds!==before.finds||p.pets.join()!==q.pets.join())))){
   const redraw=({field:lab,catalog,counter,pets:animalHouse,animal})[pop];
   if(redraw){const y=dlg.scrollTop,key=document.activeElement?.id;redraw();if(key)document.getElementById(key)?.focus({preventScroll:true});dlg.scrollTop=y}
  }
  if(s.err&&!['view','auto','dig','chat','report','ideas','suggest','vote','rally','ranking','flagIdea'].includes(k)){
   write('未実行　'+actionName(a)+'　'+s.err,true)
  }else if(!s.err){
   const msg=message(s,a,old);
   if(msg){if(dlg.open&&$('#caption')?.textContent===s.msg)$('#caption').textContent='';write(msg,false);if(last&&dlg.open)light(document.getElementById(last))}
  }
  if(dlg.open||p.craft.found>q.craft.found)return;
  const index=p.pets.findIndex((n,i)=>n&&!q.pets[i]);
  const info=index>=0?Mine.pets[index]+'が仲間入り！':d.finds>before.finds?'標本 '+Mine.specimens[d.last]+'　'+count(d.samples)+'/32':d.helps>before.helps?Mine.pets[Mine.friend(p)]+'がお手伝い！ 晶砂と研究ptを獲得':'';
  if(info)window.Forge?.announce(info)
 }
 const bar=(all,n,prefix)=>'<div class="depthTabs">'+all.map((label,i)=>'<button id="'+prefix+i+'" aria-pressed="'+(n===i)+'">'+label+'</button>').join('')+'</div>';
 const funds=p=>'<div class="mineFunds"><b>'+money(p.coins)+'</b><b>'+p.sp+' pt</b><b>晶砂 '+p.craft.sand+'</b></div>';
 function menu(page=menuPage){
  if(!Number.isInteger(page))page=menuPage;
  const p=state.p,x=p.craft,d=p.archive,pet=Mine.friend(p),ready=$('#tasks').classList.contains('hot');
  menuPage=page;
  const routes=[
   [
    ['工房','道具の購入・強化',()=>shop()],['アイテム',sum(x.items)+'個所持・使う',()=>Forge.open(2)],
    ['売店','Gでアイテム購入',counter],['寄付','行き先と金額を選ぶ',()=>MineChoices.donate()],
    ['衣装室','試着・効果を確認',()=>Forge.open(3)],['飼育小屋',pet<0?'出会い方を見る':'相棒 '+Mine.pets[pet],animalHouse],
    ['標本図鑑','化石と宝石 '+count(d.samples)+'/32',()=>catalog()],['専門研究',sum(d.lab)+'/160段階',()=>lab()],
    ['任務',ready?'報酬あり！':'今日・今週の目標',tasksMenu],['Gの使い道','買い物・運試し',()=>MineChoices.wallet()]
   ],[
    ['道具の昇級','晶砂でレア度UP',()=>Forge.open(0)],['納品所','鉱石を晶砂に交換',()=>Forge.open(4)],
    ['基礎研究',sum(p.skills)+'/72段階',research],['追加研究',sum(x.deep)+'/120段階',()=>Forge.open(1)],
    ['専門研究',sum(d.lab)+'/160段階',()=>lab()],['職業',Mine.jobs[p.job]+'・転職',()=>Expedition.jobs()],
    ['発掘図鑑','鉱石・化石博物館',collection],['標本図鑑','指定鑑定・展示室',()=>catalog()],
    ['基地','施設・ロボット',home],['転生','条件・残るもの',rebirth]
   ],[
    ['地上の街','建設の進み具合',surface],['寄付','効果を見比べる',()=>MineChoices.donate()],
    ['協力・応援','巨大岩・仲間を応援',team],['巨大鉱脈','参加方法・報酬',()=>Expedition.eventInfo()],
    ['アイデア箱','募集・投票',()=>MineChoices.ideas()],['地図','移動・隠し部屋',mapMenu]
   ],[
    ['自動採掘','ドリル・移動',settings],['音の設定','BGM・効果音',()=>mixer.ui()],
    ['近くを掘る',assist?'ON・混雑時のみ':'OFF・指定した岩だけ',()=>{assist=!assist;save('mine.assist3',assist);menu();write('混雑時に近くを掘る '+(assist?'ON':'OFF'),false)}],
    ['ボタン表示',simple?'シンプル → 全表示':'全表示 → シンプル',()=>{simple=!simple;save('mine.simple3',simple);patch();menu();write('ボタンを'+(simple?'シンプル表示':'すべて表示'),false)}],
    ['遊び方','採掘の基本',help],['操作履歴','使用・購入・寄付',history]
   ]
  ][page];
  const cards=routes.map(([title,sub],i)=>'<button class="depthCard" id="routeD'+i+'"><b>'+title+'</b><small>'+sub+'</small></button>').join('');
  const top='<button id="recentMine"><b>操作履歴 ›</b><span>'+esc(log[0]?.msg||'使ったものを後から確認')+'</span></button>';
  popup('menu','メニュー',funds(p)+top+bar(['よく使う','育成','みんな','設定'],page,'depthTab')+
   (page===2&&state.community?MineHub.links():'')+'<div class="depthGrid">'+cards+'</div>'+
   (page===3?note('「近くを掘る」をONにすると、仲間が先に掘った場合だけ近くの岩を掘ります。発破の位置は変わりません。'):'')+
   btn('continueDig','採掘に戻る',true)+note(Mine.place(p.f)+'　地下 '+p.f*10+' m<br>'+Mine.rule(p.f)+'<br>水色の盾は硬い岩。現在の硬い岩の抵抗は '+Mine.resistance(p).toFixed(2)+' 倍です。'));
  for(let i=0;i<4;i++)bind('depthTab'+i,()=>menu(i));
  bind('recentMine',history);bind('continueDig',()=>dlg.close());
  routes.forEach((r,i)=>bind('routeD'+i,()=>r[2]()));if(page===2&&state.community)MineHub.bindLinks()
 }
 bind('menuTop',()=>shortcuts());
 function action(k,i){
  if(network!=='server'||pending.length>=4)return receipt('接続を確認中です。少し待ってください。',true);
  run({k,i,seq:state.p.archive.seq})
 }
 const purchase=(id,title,sub,price,ok=true)=>'<button class="labRow" id="'+id+'" '+(ok?'':'disabled')+'><span><b>'+title+'</b><small>'+sub+'</small></span><strong>'+price+'</strong></button>';
 function lab(j=whichLab){
  const p=state.p,d=p.archive;
  whichLab=j;
  popup('field','専門研究　'+sum(d.lab)+'/160',funds(p)+bar(['採掘','標本','相棒','商い'],j,'subject')+
   note('効果は1段階分。上の研究がLv.2になると次が開きます。')+
   Mine.studies.slice(j*4,j*4+4).map(([name,detail],m)=>{
    const i=m+j*4,r=Mine.nextStudy(p,i);
    return purchase('studyD'+i,name+'　'+d.lab[i]+'/10',detail,r.max?'最大':r.lock?'上をLv.2へ':r.pt+' pt<br>'+money(r.g),!r.max&&!r.lock&&r.pt<=p.sp&&r.g<=p.coins)
   }).join('')+group([btn('basicD','基礎研究'),btn('moreD','追加研究')]));
  for(let z=0;z<4;z++){const i=z+4*j;bind('subject'+z,()=>lab(z));bind('studyD'+i,()=>action('fieldStudy',i))}
  bind('basicD',research);bind('moreD',()=>Forge.open(1))
 }
 function counter(){
  const p=state.p;
  popup('counter','鉱山の売店',funds(p)+btn('takeD','所持アイテムを使う',true)+note('商品を押すと1個購入します。使うタイミングは自分で選べます。')+
   Mine.gifts.map((name,i)=>purchase('saleD'+i,'<canvas id="salePic'+i+'" width="32" height="32"></canvas>'+name+' ×'+p.craft.items[i],Mine.giftText(p,i),'購入<br>'+money(Mine.sale(p,i)),p.coins>=Mine.sale(p,i))).join('')+
   group([btn('houseD','飼育小屋'),btn('bookD','指定鑑定・展示')]));
  Mine.gifts.forEach((_,i)=>{Forge.drawItem($('#salePic'+i),i);bind('saleD'+i,()=>action('counterSale',i))});
  bind('takeD',()=>Forge.open(2));bind('houseD',animalHouse);bind('bookD',()=>catalog())
 }

 const fossil=[
 'M11 18H6v-2H4V8h2V5h9v2h3v7h-2v2h-6v-2H8v-4h5v2h-3v1h5V9h-2V8H8v1H7v6h2v1h2z',
 'M9 3h3v3h2V4h2v4h3v4h-2v3h2v2h-4v2h-3v-2H9v2H6v-3H3v-3h2v-2H2V9h3V6h2V4h2z M8 9v3h2V9z M13 11v2h2v-2z',
 'M8 19v-6H5v-2H2V6h2v3h3V4h2v7h2V2h3v7h2V6h3v5h-3v2h-4v6z',
 'M8 19L2 9l2-4 4 10L6 4l4-1 1 12 1-12 4 1-2 11 4-10 2 4-6 10z',
 'M4 19l5-7H4l-2-3h7L5 6l1-3 5 6 3-7h3l-2 6 5-1-3 4-6 2-5 7z',
 'M4 3h4v7H6v3h2v6H4z M10 2h3v5h-1v7h2v5h-4z M15 4h3v13h-2v-5h-2V9h1z',
 'M9 2h4v3H9z M6 6h4v3H6z M12 6h4v3h-4z M4 10h4v3H4z M9 10h4v3H9z M14 10h4v3h-4z M6 14h4v3H6z M12 14h4v3h-4z M9 18h4v2H9z',
 'M2 18L15 3h5v5L3 20z M7 15l10-8-1-1z',
 'M2 5l5 4 5-4h4l5 6-6 5h-3l-5-4-5 4 2-5z M14 8v3h2V8z M9 9v4h2V9z',
 'M9 20v-7H7v-2H5V8H3V3h2v4h3V2h2v7h2V3h2v5h2V4h3v5h-3v3h-3v8z',
 'M3 4h5l3 2 4-2h4v5h-4l-4 11-4-11H3z',
 'M9 7H6V5H4l1-3-3 1v5h3v3h3v3h4v3h3v-3h2v4h-3v2h5v-8h-6V9h3V7h3V2h-4v2h2v1h-3v2z',
 'M5 18l2-6-5-7 7 4 2-8 2 8 7-4-5 7 1 6-5 2z',
 'M8 3h6v3h2v3h2v8h-2v2H6v-2H4V9h2V6h2z M6 10l4 3 3-2 3 2-3-4-3 2z',
 'M4 19V8L8 3v12h2V6l4-4v13h2v-5l3-3v12z',
 'M2 18L7 4h7l6 3-9 3-5 8z M9 6v2h2V6z M9 13l10-4-12 8z'
 ];
 const gemColors=['#bcdf52','#3ad9a4','#80f5ff','#38cda0','#e55172','#ffdc62','#ffab64','#ff783d','#e0eaea','#c785ff','#4c90ff','#9989be','#94fff3','#92e08b','#ff8ab5','#c9a0ff'];
 function specimenArt(i,have){
  const col=have?(gemColors[i-16]||['#ffe1ac','#e2da8c','#99e6ec','#ffac8b'][Math.floor(i/4)]):'#516783';
  const outline=['2,8 7,3 15,3 20,8 11,20','4,5 11,2 18,5 18,16 11,20 4,16','11,1 20,11 11,21 2,11','6,2 16,2 20,6 20,16 16,20 6,20 2,16 2,6'][i%4];
  const art=i<16?'<path fill-rule="evenodd" d="'+fossil[i]+'"/>':'<polygon points="'+outline+'"/><path fill="#100d43" opacity=".32" d="M11 18L6 9l10-1-1 6z"/><path fill="white" opacity=".65" d="M5 8l5-4 5 2-6 1-3 5z"/>';
  return '<svg aria-hidden="true" viewBox="0 0 22 22" fill="'+col+'" shape-rendering="crispEdges">'+art+'</svg>'
 }
 function catalog(tab=whichBook){
  const p=state.p,d=p.archive;
  whichBook=tab;
  const known=count(d.samples),bonus=Mine.exhibit(p);
  const family=['化石','宝石'].map((k,i)=>k+' '+count(d.samples.slice(16*i,16*i+16))+'/16');
  let html=bar(family,tab,'family')+funds(p)+note('岩から発見する確率 '+Number(Mine.findRate(p,tab).toFixed(2))+'％。'+(tab?'宝石':'化石')+'の岩ならさらに＋12ポイント。あと'+(60-d.missing[tab])+'個以内に1点以上発見。')+
   '<p class="depthInfo">展示効果　売値・経験値 ＋'+bonus+'％<br>4種で晶砂150粒と25 pt。完成後は改装で効果が1％ずつ上がります。</p>';
  for(let j=0;j<4;j++){
   const i=4*tab+j,items=d.samples.slice(4*i,4*i+4),m=items.findIndex(v=>!v),cost=Mine.budget(p,i),v=Mine.casePrice(p,i),lv=d.cases[i];
   html+='<section class="samples"><h3>'+Mine.pages[i]+'　'+count(items)+' / 4</h3><div class="specGrid">'+items.map((n,r)=>{
    const k=i*4+r;
    return '<button id="sampleD'+k+'">'+specimenArt(k,!!n)+'<b>'+(n?Mine.specimens[k]:'？？？')+'</b><small>'+(n?'×'+n+'<br>'+d.best[k]+' cm':'手がかり')+'</small></button>'
   }).join('')+'</div>';
   if(m>=0)html+=purchase('appraiseD'+i,'指定鑑定','未発見の「'+Mine.specimens[i*4+m]+'」を1点登録',money(cost),p.coins>=cost);
   else if(!d.claimed[i])html+=btn('prizeD'+i,'4種完成！　報酬を受け取る',true);
   else html+=purchase('displayD'+i,'展示室 Lv.'+lv+' / 10','改装で売値・経験値 ＋1％',lv===10?'最大':'改装<br>'+money(v),lv<10&&p.coins>=v);
   html+='</section>'
  }
  popup('catalog','標本図鑑　'+known+' / 32',html+note('表示は発見数と最大サイズ。指定鑑定で手に入る標本は1 cm。自分で掘るともっと大きな標本を見つけられます。')+btn('oldBook','発掘図鑑へ'));
  bind('oldBook',collection);bind('family0',()=>catalog(0));bind('family1',()=>catalog(1));
  for(let i=tab*4;i<tab*4+4;i++){
   bind('appraiseD'+i,()=>action('identify',i));bind('displayD'+i,()=>action('displayCase',i));bind('prizeD'+i,()=>action('collectSet',i));
   for(let k=i*4;k<i*4+4;k++)bind('sampleD'+k,()=>receipt(Mine.specimens[k]+'　'+(d.samples[k]?'発見 '+d.samples[k]+'点　最大 '+d.best[k]+' cm':['よく出る','ときどき出る','珍しい','とても珍しい'][i%4]+'。'+(tab?'宝石':'化石')+'の岩を狙おう')))
  }
 }
 function companion(p){
  const b=Mine.friend(p),d=p.archive,n=Mine.petSpeed(p);
  return '<p class="depthInfo">'+(b<0?'仲間を選ぶと出会い方と能力が分かります。':'相棒　'+Mine.pets[b]+'　あと'+Math.max(1,n-d.assist)+'個でお手伝い<br>晶砂 ＋'+(3+Mine.study(p,10)+Math.floor(p.pets[b]/5))+'粒　研究 ＋'+(1+Mine.study(p,11))+' pt　累計 '+d.helps+'回')+'</p>'+
   purchase('upgradeDen','飼育小屋 Lv.'+d.den,'増築でお手伝いまでの岩 −1個（最短5個）',d.den===10?'最大':'増築<br>'+money(Mine.denPrice(p)),d.den<10&&p.coins>=Mine.denPrice(p))
 }
 function meal(p,i){
  const cost=Mine.meal(p,i);
  return purchase('buyMeal','特製ごはん','1レベル上げる　所持 '+money(p.coins),money(cost),p.coins>=cost)
 }
 return {menu,notice,waiting,receipt,entered,strike,mark,lab,catalog,counter,companion,meal,action}
})();
