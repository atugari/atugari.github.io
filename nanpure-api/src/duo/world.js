/* Shared by the standalone game and the cooperative server. */
const Mine=(()=>{
 const zones=['こもれび鉱山','青の地底湖','きのこの森','まどろみ遺跡','灼熱の断層','白銀の回廊','紫水晶の宮殿','地底の楽園'];
 const caves=['琥珀の大空洞','青く光る湖底','胞子の温室','沈んだ神殿','火竜のねぐら','氷の大聖堂','紫晶の大広間','虹の地下庭園'];
 const relics=['琥珀のトンボ','透明なサカナ','歩くきのこ','金の石板','火竜のたまご','氷の羽','水晶クラゲ','虹色の花'];
 const ores=['石ころ','銅','銀','金','エメラルド','ルビー','サファイア','ダイヤ','アンモナイト','三葉虫','古代の牙','恐竜の骨','モグラ石','土偶','宝箱','虹のかけら',...relics];
 const colors=['#b1b9c9','#ff9755','#e0ebff','#ffd52e','#53f98c','#ff5167','#599fff','#6df6fc','#ffc381','#b5dfbb','#fff1b6','#e6e1ce','#cd8a62','#eea264','#ffbb28','#f98bff','#fcba4a','#5ce2ff','#ff7287','#ffda5d','#ff6941','#c2ffff','#d78eff','#97ff91'];
 const quota=16;
 const strata=['磁鉄の裂け谷','泡沫の泉','浮石の空洞','残響の採石場','溶岩の川','霜柱の坑道','鏡晶の迷宮','根の都'];
 const traits=['磁極から全ての磁極へ衝撃','泡が上にも左右にも伝わる','浮石は一撃で割れる','反響で左右2マス先も掘る','火口から斜めに火花が飛ぶ','霜柱の下まで一度に叩く','対になる反対側にも衝撃','根を割ると発破が満タン'];
 const markings=['#fcb343','#6cefff','#eee6a2','#ffa6e5','#ff785b','#cefaff','#bdabff','#afff8a'];
 const petSkills=['攻撃＋1','自動収入＋10％','採掘力＋6％','売値＋10％','鉱脈威力＋15％','自動速度＋3％','獲得経験値＋8％','巨大岩への攻撃＋10％','発破＋12％','氷層の威力＋20％','宝石の売値＋8％','相棒の成長＋10％','化石発見＋0.08ポイント','宝石発見＋0.08ポイント','売値＋0.5％','硬い岩への威力＋1％','晶砂＋2粒の間隔が2段階ごとに1個短縮（最大15個短縮）','経験値＋1％','巨大岩・鉱脈の威力＋1％','ラッキー発見＋0.1ポイント'];
 const food=[1,2,3,4,1,6,2,3,5,6,7,4,8,4,3,1,0,2,6,7];
 function region(f){
  if(f<40)return -1;
  let wave=Math.floor(f/40)-1;return (Math.floor(f/5)*[1,3,5,7][wave%4]+wave*3+Math.floor(wave/4))%8
 }
 function mark(f,i){
  let v=region(f);if(v<0)return false;
  let x=i%7,y=Math.floor(i/7),r=Math.floor(f/40);
  switch(v){
   case 0:return x===(f+y*2)%7||x===(f+3+y)%7;
   case 1:return (x*x+3*y+f)%5<2;
   case 2:return (x+y*2+f)%4===0;
   case 3:return x===2||x===4;
   case 4:return x===Math.round(3+2*Math.sin(y+f))||y===2&&x%2===0;
   case 5:return x===(f+1)%7||x===(f+4)%7;
   case 6:return x!==3&&(Math.abs(x-3)+y+r)%2===1;
   case 7:return x===3||x===(y+r)%7
  }
 }
 function special(f){return f>=40&&f%10===0}
 function rule(f){
  let s=rules[zone(f)],r=region(f);
  return (r>=0?traits[r]+'。':'')+s+(special(f)?'。金枠をすべて掘ると開通':'')
 }
 function left(l,f){return special(f)?l.hp.reduce((n,h,i)=>n+(h&&mark(f,i)?1:0),0):0}
 function friend(p){return p.companion>=0&&p.pets[p.companion]?p.companion:p.pets.findIndex(n=>n>0)}
 function needPet(lv){return 12+lv*6}
 function grow(p,i,n){
  if(p.pets[i]>=30)return;
  p.bond[i]+=n;
  while(p.pets[i]<30&&p.bond[i]>=needPet(p.pets[i])){p.bond[i]-=needPet(p.pets[i]);p.pets[i]++}
  if(p.pets[i]===30)p.bond[i]=0
 }
 const jobs=['自由','採掘師','応援団長','建築士'];
 function level(p,j=p.job){return j?Math.min(10,1+Math.floor((p.workXP?.[j]||0)/20)):0}
 function train(p,j,n=1){if(p.job===j)p.workXP[j]=Math.min(180,p.workXP[j]+n)}
 // One window per ten minutes, shared by all players in this mine.
 function seam(w,now){
  const slot=Math.floor(now/600000),until=slot*600000+180000;
  const b=w.seam?.slot===slot?w.seam:{slot,hp:180,max:180,shares:{}};
  return {slot,hp:b.hp,max:b.max,people:Object.keys(b.shares).length,active:now<until&&b.hp>0,until,next:(slot+1)*600000};
 }
 // The same tables drive the server, previews, rewards and tooltips.
 const grades=['ノーマル','上質','レア','エピック','伝説','神話'];
 const buffs=[0,10,25,45,70,100];
 const facilities=['大鍛冶場','水晶温室','地底図書館'];
 const thresholds=[0,8,24,60,140,300,600,1200,2400,4800,9600];
 const gifts=['赤熱の砥石','金のルーペ','双子の結晶','雷の小瓶','地質ノート','虹の原石'];
 const tech=[
  ['超硬刃','つるはしの基礎威力 ＋5％'],['速射装置','自動ドリルの威力 ＋8％'],['整形発破','発破の威力 ＋10％'],['巨岩解析','巨大岩・巨大鉱脈への威力 ＋8％'],
  ['探知機','ラッキーアイテムの発見率 ＋0.5ポイント'],['長持ち加工','砥石・ルーペ・結晶の効果 ＋2回'],['結晶精製','虹の原石から得る晶砂 ＋3'],['回収網','岩1個につき晶砂が1粒増える確率 ＋5ポイント'],
  ['買い手開拓','岩の売値 ＋3％'],['改良歯車','放置収入 ＋8％'],['野外実習','採掘の経験値 ＋5％'],['精密鍛造','昇級に必要なG −3％']
 ];
 const craftActions=['forgeTool','studyDeep','useFind','dress','deliverOre','fieldStudy','counterSale','identify','collectSet','displayCase','petMeal','petDen'];
 function craft(p){
  return p.craft??={grade:z(5),deep:z(12),sand:0,items:z(6),used:z(6),active:z(3),found:0,miss:0,rocks:0,
   seq:0,look:[0,0],orders:0,lucky:-1}
 }
 const lv=(p,i)=>p.craft?.deep[i]||0;
 const boost=(p,i)=>p.tool[i]?buffs[p.craft?.grade[i]||0]/100:0;
 const facility=(w,i)=>thresholds.reduce((n,cost,j)=>(w.district?.[i]||0)>=cost?j:n,0);
 const odds=(w,p)=>80+lv(p,4)*5+facility(w,1)*4+Math.round(10*worn(p,4))+(p.pets[19]||0);
 function price(p,i){
  let r=craft(p).grade[i];
  if(r===grades.length-1)return null;
  return {sand:[20,90,320,1200,3800][r],g:Math.round([120,800,5500,32000,160000][r]*(1-.03*lv(p,11)))}
 }
 function lesson(p,i){
  const v=lv(p,i);
  return {cost:2+v*2,locked:!!(i%4&&!lv(p,i-1)),max:v>=10}
 }
 function giftText(p,i){
  const n=2*lv(p,5);
  return ['次の手掘り・発破 '+(12+n)+' 打の威力が2倍','次の '+(10+n)+' 個の売値が2倍','次の '+(8+n)+' 個の鉱石の入手数が2倍','発破を満タンにする','研究 ＋5 pt','晶砂 ＋'+(24+lv(p,6)*3)+' 粒'][i]
 }
 // Conditions depend only on permanent progress. Purchase and rebirth cannot lock a costume again.
 function outfits(p,w){
  const x=craft(p),high=Math.max(...x.grade);
  return [
   ['鉱山の作業着','最初から',1,1],['深海の潜水士','最初から',1,1],['赤い探検家','最初から',1,1],
   ['猫耳の整備士','発掘',x.rocks,30,'個'],['幸運のキノコ','ラッキー発見',x.found,12,'回'],
   ['銀の騎士','レア以上の道具',Number(high>=2),1,'本'],['街の機関士','通算寄付',p.donated||0,3000,' G'],
   ['水晶の魔女','追加研究',x.deep.reduce((a,b)=>a+b,0),25,'段階'],['緑の飛行士','納品',x.orders,10,'回'],
   ['火竜の番人','伝説以上の道具',Number(high>=4),1,'本'],['白銀の王様','神話の道具',x.grade.filter(v=>v===5).length,5,'本'],
   ['夜光の旅人','発掘',x.rocks,5000,'個']
  ]
 }
 function order(p){
  const m=craft(p).orders,round=Math.floor(m/6);
  return {ore:[0,1,2,3,1,0][m%6],qty:[18,8,5,4,12,30][m%6]+Math.min(round,20),sand:Math.round((18+Math.min(32,round*2)+3*study(p,13))*(1+worn(p,8)/100)),bonus:m%6}
 }
 function specialAction(w,p,a){
  const x=craft(p),{k,i}=a,bad=err=>({err}),valid=n=>Number.isInteger(i)&&i>=0&&i<n;
  if(a.seq!==x.seq)return bad('内容が変わりました。もう一度選んでください。');
  let msg='';
  if(k==='forgeTool'){
   if(!valid(5)||!p.tool[i])return bad('先に工房で道具を買おう');
   const cost=price(p,i);
   if(!cost)return bad('最高のレアリティです');
   if(p.coins<cost.g||x.sand<cost.sand)return bad('Gか晶砂が足りません');
   x.sand-=cost.sand;p.coins-=cost.g;x.grade[i]++;msg=grades[x.grade[i]]+' に昇級！';
  }else if(k==='studyDeep'){
   if(!valid(tech.length))return bad('研究を選んでください');
   const l=lesson(p,i);
   if(l.locked||l.max||p.sp<l.cost)return bad('前の研究と必要なポイントを確認しよう');
   p.sp-=l.cost;x.deep[i]++;msg=tech[i][0]+' Lv.'+x.deep[i]+' に到達！';
  }else if(k==='useFind'){
   if(!valid(6)||!x.items[i])return bad('持っていないアイテムです');
   if(i<3)x.active[i]+=[12,10,8][i]+2*lv(p,5);
   if(i===3){if(p.gauge>=10)return bad('すでに満タンです');p.gauge=10}
   if(i===4)p.sp+=5;
   if(i===5)x.sand+=24+lv(p,6)*3;
   x.items[i]--;x.used[i]++;msg=gifts[i]+'を使った！ '+giftText(p,i);
  }else if(k==='dress'){
   const all=outfits(p,w),ok=i=>Number.isInteger(i)&&i>=0&&i<all.length&&all[i][2]>=all[i][3];
   if(!Array.isArray(a.look)||a.look.length!==2||!ok(a.look[0])||!ok(a.look[1]))return bad('解放した衣装を選ぼう');
   x.look=a.look.slice();msg='着替えました！';
  }else if(k==='deliverOre'){
   const o=order(p);
   if(p.bag[o.ore]<o.qty)return bad('納品する鉱石が足りません');
   p.bag[o.ore]-=o.qty;x.orders++;x.sand+=o.sand;x.items[o.bonus]++;
   msg='納品完了！ 晶砂 ＋'+o.sand+'、'+gifts[o.bonus]+' ＋1';
  }else return bad('操作を確認してください');
  x.seq++;checkPets(p);return {msg}
 }
 function breakRewards(w,q,event){
  const x=craft(q);
  x.rocks++;
  x.sand+=1+(x.rocks%Math.max(2,12-facility(w,0))===0?1:0)+(lv(q,7)&&Math.random()*20<lv(q,7)?1:0);
  // Each participant rolls once, including a contributor who left before the final strike.
  if(++x.miss>=15||x.rocks===3||Math.random()*1000<odds(w,q)){
   const i=Math.floor(Math.random()*6);
   x.items[i]++;x.lucky=i;x.found++;x.miss=0;
   if(event)event.find=i;
  }
 }

 // Workshop, field notebook and permanent displays. Owned by one miner per mine.
 const pages=['波打ち際','古代の森','太古の海','竜の谷','春の原石','夕焼け','夜の水晶','七色の光'];
 const specimens=['巻き貝','ウニの殻','サンゴの枝','二枚貝','シダの葉','樹皮の化石','松ぼっくり','トンボの羽','古代魚','海ユリ','サメの歯','ウミサソリ','足跡の石','恐竜の卵','背びれの骨','翼竜のくちばし','ペリドット','ひすい','アクアマリン','孔雀石','ガーネット','シトリン','サンストーン','紅玉髄','月長石','アメジスト','ラピスラズリ','黒曜石','オパール','トルマリン','スピネル','アレキサンドライト'];
 const studies=[
  ['岩質調査','硬い岩への威力 ＋8％'],['打ち込み','手掘り ＋6％'],['芯抜き','自動ドリルの威力 ＋5％'],['連続発破','発破の威力 ＋7％'],
  ['年代測定','化石の発見率 ＋0.3ポイント'],['結晶探索','宝石の発見率 ＋0.3ポイント'],['鑑定眼','指定鑑定の費用 −4％'],['複製技術','発掘した標本がもう1個増える確率 ＋5ポイント'],
  ['相棒の訓練','お手伝いに必要な岩 −1個'],['栄養管理','成長の基礎値 ＋10％'],['道具袋','お手伝いの晶砂 ＋1粒'],['観察日記','お手伝いの研究 ＋1 pt'],
  ['仕入れ','売店の品物 −3％'],['長距離輸送','納品の晶砂 ＋3粒'],['展示照明','展示室の改装費 −4％'],['職人技','衣装の効果 ＋10％']
 ];
 const perks=['手掘り','化石発見','売値','自動ドリルの威力','ラッキー発見','硬い岩への威力','放置収入','採掘経験値','納品の晶砂','発破の威力','巨大岩・鉱脈の威力','宝石発見'];
 const weights=[2,1,4,6,1,12,8,7,12,10,8,1.5];
 const newActions=['fieldStudy','counterSale','identify','displayCase','collectSet','petMeal','petDen'];
 const prices=[1200,1600,1800,950,3600,2800];
 const denGoals=['発掘 20個','発掘 100個','納品 5回','標本 8種類','標本 16種類','追加研究 40段階','展示 4組','標本 32種類'];
 const sumOf=q=>q.reduce((x,y)=>x+y,0);
 const study=(p,i)=>p.archive?.lab[i]||0;
 const worn=(p,i,look=p.craft?.look||[0,0])=>weights[i]*look.filter(v=>v===i).length*(1+.1*study(p,15));
 function perk(p,i,look){return perks[i]+' ＋'+Number(worn(p,i,look).toFixed(2))+([1,4,11].includes(i)?'ポイント':'％')}
 const exhibit=p=>sumOf(p.archive?.cases||[]);
 function fieldData(p){
  p.archive??={lab:z(16),samples:z(32),best:z(32),cases:z(8),claimed:z(8),den:0,assist:0,helps:0,seq:0,missing:[0,0],last:-1,finds:0};
  while(p.pets.length<20)p.pets.push(0);
  while(p.bond.length<20)p.bond.push(0);
  return p.archive
 }
 function progressPet(p){
  const a=p.archive,x=p.craft,n=a.samples.filter(Boolean).length;
  return [x.rocks>=20,x.rocks>=100,x.orders>=5,n>=8,n>=16,sumOf(x.deep)>=40,sumOf(a.claimed)>=4,n===32]
 }
 function checkPets(p){
  const goals=progressPet(p),added=[];
  goals.forEach((b,i)=>{if(b&&!p.pets[i+12]){p.pets[i+12]=1;added.push(pets[i+12])}});
  if(added.length)mail(p,added.join('・')+' が仲間になった！');
  return added
 }
 function nextStudy(p,i){
  const n=study(p,i);
  return {pt:5+5*n,g:250*(1+n)**2,lock:i%4>0&&study(p,i-1)<2,max:n>=10}
 }
 const sale=(p,i)=>Math.round(prices[i]*(1-.03*study(p,12)));
 const budget=(p,i)=>Math.round((2500+750*Math.floor(i%4)+p.archive.samples.slice(i*4,i*4+4).filter(Boolean).length*1800)*(1-.04*study(p,6)));
 const completeSet=(p,i)=>p.archive.samples.slice(4*i,4*i+4).every(Boolean);
 const casePrice=(p,i)=>Math.round(5000*(p.archive.cases[i]+1)**2*(1-.04*study(p,14)));
 const denPrice=p=>8000*(p.archive.den+1)**2;
 const meal=(p,i)=>200*(p.pets[i]+1)**2;
 const petSpeed=p=>Math.max(5,30-study(p,8)-Math.floor((p.pets[friend(p)]||0)/5)-p.archive.den);
 function catalog(p,k,size){
  const a=p.archive;
  a.samples[k]++;a.best[k]=Math.max(a.best[k],size);a.finds++;a.last=k
 }
 function fieldAction(p,a){
  let {i,k}=a,db=p.archive,x=p.craft,msg='',cost=0;
  const bad=err=>({err}),valid=n=>Number.isInteger(i)&&i>=0&&i<n,pay=g=>{cost=g;if(p.coins<g)return false;p.coins-=g;return true};
  if(a.seq!==db.seq)return bad('内容が変わりました。選び直してください。');
  if(k==='fieldStudy'&&valid(16)){
   const info=nextStudy(p,i);
   if(info.lock||info.max||p.sp<info.pt||!pay(info.g))return bad('必要な研究段階・G・ptを確認してください');
   p.sp-=info.pt;db.lab[i]++;msg=studies[i][0]+' Lv.'+db.lab[i]+'　−'+info.pt+' pt'
  }else if(k==='counterSale'&&valid(6)){
   if(!pay(sale(p,i)))return bad('Gが足りません');
   x.items[i]++;msg=gifts[i]+'を1個購入　所持 '+x.items[i]+'個'
  }else if(k==='identify'&&valid(8)){
   const rel=db.samples.slice(i*4,i*4+4).findIndex(v=>!v);
   if(rel<0||!pay(budget(p,i)))return bad('未発見の標本とGを確認してください');
   const n=i*4+rel;catalog(p,n,1);msg=specimens[n]+'を鑑定！　図鑑に登録'
  }else if(k==='collectSet'&&valid(8)){
   if(!completeSet(p,i)||db.claimed[i])return bad('未受取のそろった展示を選ぼう');
   db.claimed[i]=1;p.sp+=25;x.sand+=150;msg=pages[i]+' 完成！ 晶砂＋150　研究＋25 pt'
  }else if(k==='displayCase'&&valid(8)){
   if(!db.claimed[i]||db.cases[i]>=10||!pay(casePrice(p,i)))return bad('展示の完成と費用を確認してください');
   db.cases[i]++;msg=pages[i]+' 展示 Lv.'+db.cases[i]+'　売値と経験値に反映'
  }else if(k==='petMeal'&&valid(20)){
   if(!p.pets[i]||p.pets[i]>=30||!pay(meal(p,i)))return bad('仲間のレベルとGを確認してください');
   p.pets[i]++;if(p.pets[i]===30)p.bond[i]=0;msg=pets[i]+'に特製ごはん　Lv.'+p.pets[i]
  }else if(k==='petDen'){
   if(db.den>=10||!pay(denPrice(p)))return bad('小屋のレベルとGを確認してください');
   db.den++;msg='飼育小屋 Lv.'+db.den+'　相棒が1個早くお手伝い'
  }else return bad('項目を選び直してください');
  db.seq++;const newBuddies=checkPets(p);
  return {msg:msg+(cost?'　−'+cost.toLocaleString('ja-JP')+' G':'')+(newBuddies.length?'　仲間入り '+newBuddies.join('・'):'')}
 }
 const hardRock=(f,j)=>f>=40&&((f*13+j*7)%11)<Math.min(5,2+Math.floor(f/220));
 const rebirthGoal=p=>50+5*Math.min(10,p.stars);
 const extraLoad=p=>Math.min(30,3*(p.stars||0));
 function resistance(p){
  return 1+Math.min(2.5,Math.max(0,p.tool[0]+.4*p.tool[1]-15)*.004)+extraLoad(p)/100
 }
 function findRate(p,category){
  return 2+study(p,category+4)*.3+worn(p,category?11:1)+.08*(p.pets[category+12]||0)
 }
 function fieldDrop(p,o,f,event){
  const db=p.archive,x=p.craft,buddy=friend(p);
  if(buddy>=0&&++db.assist>=petSpeed(p)){
   db.assist=0;db.helps++;
   const sand=3+study(p,10)+Math.floor(p.pets[buddy]/5),pt=1+study(p,11);
   x.sand+=sand;p.sp+=pt;
   if(event)event.helper=buddy
  }
  // Every miner has two separate discovery counters; either family can drop on ordinary rock.
  for(let k=0;k<2;k++){
   const source=k?(o>=4&&o<=7):(o>=8&&o<=11);
   if(++db.missing[k]<60&&Math.random()*100>=findRate(p,k)+(source?12:0)&&!(x.rocks===5&&!k))continue;
   db.missing[k]=0;
   const roll=Math.random(),row=roll<.48?0:roll<.76?1:roll<.93?2:3;
   const n=16*k+row*4+Math.floor(Math.random()*4);
   catalog(p,n,2+Math.floor(Math.random()*99));
   if(Math.random()*100<5*study(p,7))db.samples[n]++;
   if(event)event.sample=n
  }
  if(x.rocks%Math.max(4,20-Math.floor(p.pets[16]/2))===0&&p.pets[16])x.sand+=2;
  checkPets(p)
 }

 function normalize(p){
  craft(p);
  p.chests??=[];p.job??=0;p.workXP??=[0,0,0,0];
  while(p.pets.length<12)p.pets.push(0);
  p.bond??=z(12);fieldData(p);checkPets(p);p.companion??=-1;p.favour??=0;
 }
 function zone(f){return Math.floor(f/5)%8}
 function isCave(f){return f%5===4}
 function place(f){return f>=40?(special(f)?'◆':'')+strata[region(f)]+(isCave(f)?'・秘境':''):(isCave(f)?caves:zones)[zone(f)]}
 function rng(x){let n=Math.imul(x+253,1664525)+1013904223;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
 function ore(f,id){
  let r=rng(937*f+91*id);r();let a=r();
  if(isCave(f)&&id===24)return 16+zone(f);
  if(vein(f,id))return 3+(f%5);
  if(f===0&&id<7)return [0,1,0,3,0,4,0][id];
  if(id===22+f%5)return 8+(f%8);
  if(a<.05)return 8+Math.floor(8*r());
  if(a<.075)return 7;
  if(a<.18)return 4+Math.floor(3*r());
  if(a<.24)return 3;
  if(a<.33)return 2;
  if(a<.47)return 1;
  return 0
 }
 const rules=['土の層は長押しで連掘り','水流が真下に伝わる','胞子の力で発破の充電が倍','秘宝と化石の売値が3倍','岩を割ると左右に火花','氷に最初の一撃が3倍','宝石を割ると周囲にも衝撃','掘るたび素材が2倍'];
 const skillNames=['力こぶ','柄の補強','急所突き','反動利用','粉砕術','大地割り','歯車','発電機','圧縮','冷却','連動掘り','超伝導','目利き','研磨','検品','相場読み','宝石商','王室御用達','耳すまし','爆薬調合','地層学','化石学','発掘術','探検王'];
 const effects=['攻撃＋1','攻撃＋10％','4打に1回 威力＋50％','発破の威力＋50％','岩盤への攻撃＋40％','採掘時に左右へ追加攻撃','自動速度＋10％','収入＋15％','自動威力＋25％','ドリル代−5％','ロボット威力＋30％','自動で同時にもう1マス','売値＋5％','上質品＋15％','鉱石の素材＋1','石の売値＋1 G','宝石の売値＋15％','秘宝の売値＋50％','経験値＋10％','3打ごとに発破充電＋1','鉱脈の売値＋25％','化石の追加部位＋1','隠し部屋の報酬＋25％','大空洞の攻撃＋50％'];
 const pets=['岩もぐら','水玉スライム','羽根トカゲ','こはく竜','磁石ガニ','泡くらげ','岩わし','音叉コウモリ','ほのお狐','雪うさぎ','晶石かめ','緑の精','骨さがし犬','宝石ヤモリ','商人たぬき','鋼のサイ','砂リス','本の妖精','岩角うし','虹の羽竜'],gear=['銅の手袋','銀のゴーグル','金のベルト'],bots=['砕石ロボ','回収ロボ'],base=['発電所','精錬所','訓練場'];
 const landmarks=[10,40,100,200,500,1000,1500,2000,3000,4000];
 const quality=['並','上質','極上','幻'],rarity=['普通','珍品','希少','伝説'];
 const z=n=>Array(n).fill(0),day=t=>Math.floor((t+32400000)/864e5),week=t=>Math.floor((day(t)+3)/7);
 function vein(f,i){let j=8+f%4;return f%3===1&&[j,j+1,j+2,j+8,j+15].includes(i)}
 function secret(f){return f%3===0?15+(f*5%12):-1}
 function spec(f,i){
  let o=ore(f,i),r=rng(f*773+i*79);r();let v=r(),size=1+Math.floor(r()**2*99),q=v>.985?3:v>.92?2:v>.7?1:0,star=Math.min(3,(o>=16?3:o>=7?2:o>2?1:0)+(q>1?1:0));
  if(f===0&&i===5)return {q:0,size:18,star:1};return {q,size,star}
 }
 function maxhp(f,i){let o=ore(f,i);return Math.ceil((1+Math.floor(i/14)+(o>0?1:0)+(o>3?1:0)+(o>=8?1:0))*(1+f*.32+f*f*.0004)*(hardRock(f,i)?2+Math.min(6,Math.floor(f/100)):1))}
 function create(){return {top:0,levels:{},journal:[],total:0,finds:0,members:{},works:[0,0],boss:{hp:120,max:120,n:1,shares:{}},week:-1,weekly:0}}
 function player(now=Date.now(),id='me'){return {id,name:'鉱夫'+(id==='me'?'さん':id.slice(0,4)),f:0,coins:0,tool:[1,0,0,0,0],use:0,book:{},bag:z(24),best:{},gauge:0,hits:0,count:0,t:now,bank:0,auto:true,next:false,peak:0,xp:0,sp:0,medals:0,skills:z(24),gear:z(3),bots:z(2),base:z(3),pets:z(12),bond:z(12),companion:-1,favour:0,bones:z(8),stars:0,mail:[],rooms:{},aid:0,seen:{},cheer:0,credit:0}}
 function floor(w,n){return w.levels[n]??={hp:Array.from({length:35},(_,i)=>maxhp(n,i)),cleared:0,open:false,shares:{},door:false}}
 function adj(i){return [i>=7?i-7:-1,i<28?i+7:-1,i%7?i-1:-1,i%7!==6?i+1:-1].filter(a=>a>=0)}
 function ok(l,i){return Number.isInteger(i)&&i>=0&&i<35&&l.hp[i]>0&&(i<7||adj(i).some(a=>l.hp[a]===0))}
 function goal(l,f){
  if(l.open)return '次の階へ進めます';
  if(l.cleared<quota)return 'あと '+(quota-l.cleared)+' マス掘ろう';
  if(left(l,f))return '金枠をあと '+left(l,f)+' マス';
  if(!l.hp.slice(28).includes(0))return '最下段まで掘ろう';
  return '中央下の秘宝を発掘しよう'
 }
 function basePower(p){let x=p.tool[0],s=p.skills;return (p.job===1?level(p):0)+Math.floor((1+Math.floor((x-1)*1.35)+Math.floor(x*x/30)+s[0]+p.gear[0]*2+p.pets[0])*(1+p.stars*.4+s[1]*.1+p.base[2]*.12))}
 function power(p){
  const value=basePower(p);
  return value+Math.ceil(value*(boost(p,0)+lv(p,0)*.05))
 }
 function rate(p){return p.tool[1]*.02*(1+p.skills[7]*.15+p.base[0]*.25+p.pets[1]*.1+p.stars*.1)*(1+lv(p,9)*.08)*(1+worn(p,6)/100)}
 function cost(p,k){let v=p.tool[k]-(k===0?1:0);return Math.round([16,27,55,65,100][k]*(1+v*.94+v*v*.39)*(k===1?1-.05*p.skills[9]:1))}
 function delay(p){return 2500/(1+.13*p.tool[1]+.1*p.skills[6]+.16*p.bots[0]+.03*p.pets[5])}
 function interval(p){return Math.max(340,delay(p))}
 function target(l,f){
  let best=-1,value=-1;
  for(let i=0;i<35;i++)if(ok(l,i)){
   let v=ore(f,i),w=20*Math.floor(i/7)+(v>=16?200:v===0?0:v+10)-Math.abs(3-i%7);
   if(special(f)&&mark(f,i))w+=180;if(w>value){value=w;best=i}
  }return best
 }
 function share(values,amount){
  const ids=Object.keys(values),total=Object.values(values).reduce((a,b)=>a+b,0),res={};let left=amount;
  for(let id of ids){let n=Math.floor(amount*values[id]/total);res[id]=n;left-=n}
  ids.sort((a,b)=>(values[b]*amount%total)-(values[a]*amount%total));
  for(let j=0;j<left;j++)res[ids[j]]++;return res
 }
 function tasks(p,t){
  if(p.daily?.date!==day(t))p.daily={date:day(t),count:0,claim:false};
  if(p.weekly?.date!==week(t))p.weekly={date:week(t),count:0,claim:false,team:false,helped:0}
 }
 function mail(p,t){p.mail.unshift(t);p.mail.length=Math.min(5,p.mail.length)}
 function gain(p,n){p.xp+=n;while(p.xp>=20){p.xp-=20;p.sp++}}
 function update(w,p,now){
  tasks(p,now);
  if(w.week!==week(now)){w.week=week(now);w.weekly=0}
  let elapsed=Math.max(0,(now-p.t)/1000),seconds=Math.min(600,elapsed)+Math.max(0,Math.min(28800,elapsed)-600)*.12,n=seconds*rate(p)+p.bank,g=Math.floor(n+1e-9);
  p.coins+=g;p.bank=n-g;p.t=Math.max(p.t,now);
  const prev=p.seen;
  return {elapsed,from:prev.top??w.top,to:w.top,giants:w.boss.n-(prev.giants??w.boss.n),veins:(w.veins||0)-(prev.veins??(w.veins||0)),research:Math.floor((w.units||0)/4)-(prev.research??Math.floor((w.units||0)/4)),gain:g,total:w.total-(prev.total??w.total),meters:(w.top-(prev.top??w.top))*10,finds:w.finds-(prev.finds??w.finds),payout:p.credit-(prev.credit??p.credit),works:w.works.map((x,i)=>x-(prev.works?.[i]??x))}
 }
 function pack(w,p,now=Date.now()){
  const l=floor(w,p.f),others=Object.values(w.members).filter(v=>v.id!==p.id&&now-v.t<20000).map(v=>({id:v.id,name:v.name,f:v.f,hit:now-v.last<2600?v.hit:-1}));
  const {top,total,finds,works,journal,weekly,boss}=w;
  return {district:w.district||[0,0,0],p,l:{hp:l.hp,cleared:l.cleared,open:l.open,door:l.door,first:l.first},top,total,finds,works,journal,weekly,boss:{hp:boss.hp,max:boss.max,n:boss.n,you:boss.shares[p.id]||0,people:Object.keys(boss.shares).length},others,players:others.length+1,boost:p.aid>now,cheerWait:Math.max(0,Math.ceil((p.cheer-now)/1000))}
 }
 function act(w,p,a,now=Date.now(),onBreak,drillHits=1){
  normalize(p);w.members[p.id]=p;
  let idle=update(w,p,now),events=[],msg='',err='',fresh=false,f=p.f,l=floor(w,f),s=p.skills,k=a.k,i=a.i,valid=n=>Number.isInteger(i)&&i>=0&&i<n,bonus=0;
  let damage=0,help=0,linked=0,clearedBoss='',redirected=false;
  const end=()=>{p.seen={giants:w.boss.n,veins:w.veins||0,research:Math.floor((w.units||0)/4),top:w.top,total:w.total,finds:w.finds,credit:p.credit,works:w.works.slice()};return {idle,events,msg,err,fresh,damage,help,linked,clearedBoss,redirected}};
  const fail=t=>{err=t;return end()};
  const pay=v=>{if(p.coins<v)return false;p.coins-=v;return true};
  if(k==='view')return end();
  if(craftActions.includes(k)){
   const r=newActions.includes(k)?fieldAction(p,a):specialAction(w,p,a);if(r.err)return fail(r.err);msg=r.msg;return end()
  }
  if(k==='job'){
    if(!valid(4))return fail('職業を選んでください。');
    p.job=i;msg=jobs[i]+'に変更しました'
  }else if(k==='name'){p.name=String(a.name??'').replace(/[^ぁ-んァ-ヴー一-龥a-zA-Z0-9０-９]/g,'').slice(0,10)||p.name;msg='名前を保存しました'}
  else if(k==='travel'){
    if(!valid(w.top+1))return fail('まだ開通していません');
    p.f=i;p.peak=Math.max(p.peak,i);p.hit=-1;floor(w,i);msg=region(i)<0?rules[zone(i)]:special(i)?'金枠の岩もすべて掘ろう！':traits[region(i)]
  }else if(k==='toggle'){p.auto=!p.auto;msg=p.auto?'自動採掘を開始':'自動採掘を停止'}
  else if(k==='next'){p.next=!p.next;msg=p.next?'開通したら自動で移動':'開通したらその階で待機'}
  else if(k==='buy'&&valid(5)){
    if(p.tool[i]>=500)return fail('最大レベルです');
    if(!pay(cost(p,i)))return fail('お金が足りません');
    p.tool[i]++;msg='道具を強化しました'
  }else if(k==='use'&&[0,3,4].includes(i)&&p.tool[i]){p.use=i;msg=['つるはし','','','横掘りノミ','縦掘りランス'][i]+'を装備'}
  else if(k==='skill'&&valid(24)){
    if(s[i]>=3||i%6&&s[i-1]===0)return fail('前の研究を先に解放しよう');
    if(p.sp<s[i]+1)return fail('研究ポイントが足りません');
    p.sp-=s[i]+1;s[i]++;msg=skillNames[i]+'を研究した！'
  }else if(k==='partner'&&valid(20)&&p.pets[i]){
    p.companion=i;msg=pets[i]+' と一緒に出発！'
  }else if(k==='snack'&&valid(20)&&p.pets[i]){
    const v=food[i];if(p.pets[i]>=30)return fail('最大レベルです');
    if(!p.bag[v])return fail(ores[v]+' が必要です');
    p.bag[v]--;grow(p,i,Math.ceil(needPet(p.pets[i])*.55));msg=pets[i]+' が喜んでいる！'
  }else if(['base','bots','gear','pets'].includes(k)&&valid(p[k].length)){
    let v=p[k][i];if(v>=30)return fail('最大レベルです');
    if(k==='pets'&&!v)return fail('まだ見つかっていません');
    if(k==='gear'||k==='pets'){
     let o=k==='pets'?0:i+1,n=k==='pets'?4*v:2*(v+1);
     if(p.bag[o]<n)return fail(ores[o]+'が足りません');
     p.bag[o]-=n
    }else if(!pay((k==='base'?70:45)*(v+1)**2))return fail('お金が足りません');
    p[k][i]++;msg=[gear,pets,bots,base][['gear','pets','bots','base'].indexOf(k)][i]+' Lv.'+p[k][i]
  }else if(k==='claim'&&valid(3)){
    let task=i===0?p.daily:p.weekly,tag=i===2?'team':'claim';
    if(task[tag]||(i===2?w.weekly:task.count)<[20,150,500][i]||i===2&&!task.helped)return fail('受け取り条件を確認してください');
    task[tag]=true;p.coins+=[60,500,1500][i];p.sp+=[1,3,6][i];msg='報酬を受け取りました！'
  }else if(k==='room'){
    const found=a.floor??f;
    if(!Number.isSafeInteger(found)||found<0||!valid(3)||p.rooms[found]||!(p.chests.includes(found)||(found===f&&l.door)))
     return fail('この宝箱は受け取れません。地図から未開封の宝箱を確認してください。');
    p.rooms[found]=true;p.chests=p.chests.filter(x=>x!==found);
    let n=Math.round((found+1)*[16,28,40][Math.floor(rng(found*775+i*389)()*3)]*(1+s[22]*.25));
    p.coins+=n;p.bag[i+1]+=5;msg='隠し部屋で '+n+' G と '+ores[i+1]+' × 5 を発見！'
  }else if(k==='medal'){
    if(p.medals>=landmarks.length||p.peak<landmarks[p.medals])return fail('まだその深さには到達していません');
    const n=landmarks[p.medals];p.medals++;p.sp+=2;p.coins+=n*10;msg=(n*10).toLocaleString()+' m 達成！ ＋'+(n*10)+' G と研究2 pt'
  }else if(k==='rebirth'){
    if(p.peak<10*(p.stars+1)||p.count<rebirthGoal(p))return fail('必要な深さと採掘数に届いていません');
    p.stars++;p.coins=0;p.tool=[1,0,0,0,0];p.use=0;p.count=0;p.gauge=0;p.f=0;p.next=false;p.hit=-1;msg='転生！ 永久に攻撃力＋40％'
  }else if(k==='cheer'){
    let q=Object.values(w.members).find(v=>v.id===a.id&&v!==p&&now-v.t<20000);
    if(!q||now<p.cheer)return fail('応援先か待ち時間を確認してください');
    if(q.aid>now&&q.guide!==p.id)return fail('すでに応援中です。ほかの仲間を応援できます。');
    const duration=60+(p.job===2?level(p)*6:0);
    q.aid=now+duration*1000;q.guide=p.id;p.cheer=now+30000;
    mail(q,p.name+'から'+duration+'秒の応援！');msg=q.name+'を'+duration+'秒間応援します'
  }else if(k==='build'&&valid(2)){
    if(w.works[i]>=100)return fail('建設済みです');
    const qty=Math.min([10,100].includes(a.qty)?a.qty:1,100-w.works[i]);
    if(!pay(qty*25))return fail((qty*25)+' G が必要です');
    w.works[i]+=qty;msg=w.works[i]===100?(i?'大展望塔':'地下鉄')+'が完成！':'建設が'+qty+'％進みました'
  }else if(k==='boss'||k==='vein'){
    const timed=k==='vein',ev=seam(w,now),label=timed?'巨大鉱脈':'巨大岩';
    if(timed&&(!ev.active||a.slot!==ev.slot))return fail('今回の巨大鉱脈は終了しました。');
    if(!timed&&a.n!=null&&a.n!==w.boss.n)return fail('この巨大岩は突破済みです。');
    if(timed&&w.seam?.slot!==ev.slot)w.seam={slot:ev.slot,hp:ev.max,max:ev.max,shares:{}};
    const b=timed?w.seam:w.boss;
    const base=Math.max(Math.ceil(b.max/60),Math.floor(power(p)*(1+s[4]*.4+p.pets[7]*.1)*(1+lv(p,3)*.08+(p.pets[18]+worn(p,10))/100)));
    damage=Math.min(b.hp,base*(p.aid>now?2:1));help=Math.max(0,damage-base);
    b.hp-=damage;b.shares[p.id]=(b.shares[p.id]||0)+damage;msg=label+'に '+damage+' ダメージ！';
    train(p,1);
    if(!b.hp){
      const shares=share(b.shares,timed?360:300*b.n),pt=timed?2:1;
      for(const [id,n] of Object.entries(shares)){
       const q=w.members[id];q.coins+=n;if(id!==p.id)q.credit+=n;q.sp+=pt;
       mail(q,label+'を突破！ ＋'+n+' G と研究'+pt+' pt')
      }
      clearedBoss=label;msg=label+'突破！ ＋'+shares[p.id]+' G と研究'+pt+' pt';
      if(timed)w.veins=(w.veins||0)+1;
      else{
       const strength=Object.keys(b.shares).reduce((best,id)=>Math.max(best,w.members[id]?.tool[0]||1),1);
       const rank=Math.min(10,Math.floor(strength/25));
       // Keep the current giant intact. Scale only the next one from actual contributors.
       const max=120*(b.n+1)+rank*(48*(b.n+1)+60*rank);
       w.boss={hp:max,max,n:b.n+1,shares:{}}}
    }
  }else if(['dig','blast','auto'].includes(k)){
   if(f!==a.f)return fail('階が変わりました');
   const auto=k==='auto',blast=k==='blast';
   // Always retarget after each stroke. A batch ends at the current floor.
   for(let stroke=0;stroke<(auto?drillHits:1);stroke++){
   if(auto){
    if(!p.auto||!p.tool[1]||l.open)break;i=target(l,f)
   }
   if(!ok(l,i)&&k==='dig'&&a.assist===true&&valid(35)&&!l.hp[i]){
    let target=-1,dist=100;
    for(let j=0;j<35;j++){
     if(!ok(l,j))continue;
     let d=Math.abs(j%7-i%7)+Math.abs(Math.floor(j/7)-Math.floor(i/7));
     if(d<dist){dist=d;target=j}
    }
    if(target>=0){i=target;redirected=true;msg='仲間が先に発掘！ 近くを掘りました'}
   }
   if(!ok(l,i))return fail(l.cleared>=35?'この階はすべて採掘済みです':'掘れる岩を選ぼう');
   if(blast&&p.gauge<10)return fail('発破は充電中です');
   p.hits++;p.hit=i;p.last=now;
   p.gauge=blast?0:Math.min(10,p.gauge+(zone(f)===2?2:1)+(p.hits%3?0:s[19]));
   let force=power(p)*(p.aid>now?2:1)*(1+p.pets[2]*.06+w.works[0]*.005+(p.hits%4?0:s[2]*.5)+(isCave(f)?s[23]*.5:0));
   if(auto)force*=(1+p.tool[1]*.1+s[8]*.25+p.bots[0]*.2*(1+s[10]*.3))*(1+boost(p,1)+lv(p,1)*.08+study(p,2)*.05+worn(p,3)/100);
   else if(p.craft.active[0]){force*=2;p.craft.active[0]--}
   if(!auto&&!blast)force*=1+study(p,1)*.06+worn(p,0)/100;
   if(blast)force*=(4+s[3]*.5+p.gear[2]*.3)*(1+p.pets[8]*.12)*(1+lv(p,2)*.1+study(p,3)*.07+worn(p,9)/100);
   if(vein(f,i))force*=1+p.pets[4]*.15;
   if(zone(f)===5)force*=1+p.pets[9]*.2;
   const reg=region(f);
   let impacts=new Map();
   function add(j,n){if(j>=0&&j<35&&l.hp[j])impacts.set(j,Math.max(impacts.get(j)||0,n))}
   let adjac=adj(i);add(i,force);
   if(blast)adjac.forEach(j=>add(j,force));
   if(!auto&&!blast&&p.use)adjac.filter(j=>Math.abs(j-i)===(p.use===3?1:7)).forEach(j=>add(j,force*(.3+p.tool[p.use]*.2)*(1+boost(p,p.use))));
   if(s[5])adjac.filter(j=>Math.abs(j-i)===1).forEach(j=>add(j,force*.25*s[5]));
   if(auto&&s[11])adjac.slice(0,s[11]).forEach(j=>add(j,force*.5));
   if(zone(f)===1)add(i+7,force*.6);
   if(mark(f,i)){
    switch(reg){
     case 0:for(let j=0;j<35;j++)if(mark(f,j))add(j,force*.6);break;
     case 1:adjac.forEach(j=>add(j,force*.8));break;
     case 2:add(i,l.hp[i]);break;
     case 3:add(i-2,force);add(i+2,force);break;
     case 4:for(let a of [-8,-6,6,8])if(Math.abs((i+a)%7-i%7)===1)add(i+a,force*.75);break;
     case 5:for(let j=i+7;j<35;j+=7)add(j,force*.6);break;
     case 6:add(i+6-2*(i%7),force);break;
    }
   }
   if(vein(f,i))for(let j=0;j<35;j++)if(vein(f,j))add(j,force*.45);
   for(let [j,amount] of impacts){
    if(!l.hp[j])continue;
    const o=ore(f,j),max=maxhp(f,j),r=spec(f,j);
    const tough=hardRock(f,j),drilling=study(p,0)*8+worn(p,5)+p.pets[15];
    const armor=tough?resistance(p):1+extraLoad(p)/100;
    const scaled=amount*(zone(f)===5&&max===l.hp[j]?3:1)*(tough?1+drilling/100:1)/armor;
    // A hard seam resists the first blow even with a powerful tool. Newcomers can always help.
    const cap=tough&&!(reg===2&&mark(f,i)&&i===j)?Math.ceil(max*Math.min(1,(.49+.005*drilling)/Math.sqrt(armor))):max;
    const extraHits=tough?Math.max(0,1+Math.floor(armor-1)-Math.floor(drilling/30)):0;
    const floorDamage=Math.ceil(max/Math.round((6+extraHits)*(1+extraLoad(p)/100)));
    const unboosted=Math.min(cap,Math.max(1,Math.floor(scaled/2),floorDamage));
    const dmg=Math.min(l.hp[j],cap,Math.max(1,Math.floor(scaled),floorDamage));
    if(p.aid>now)help+=Math.max(0,dmg-unboosted);
    l.hp[j]-=dmg;let ledger=l.shares[j]??={};ledger[p.id]=(ledger[p.id]||0)+dmg;
    let event={i:j,o,value:0,first:false,major:false};events.push(event);
    if(l.hp[j])continue;
    if(zone(f)===4||zone(f)===6&&o>=4)for(let a of adj(j))if(!impacts.has(a)&&(zone(f)===6||Math.abs(a-j)===1))add(a,force*.5);
    if(reg===7&&mark(f,j))p.gauge=10;
    l.cleared++;w.total++;w.weekly++;if(o>=4)w.finds++;
    const worth=Math.ceil(([2,5,8,10,13,15,17,24,25,25,28,30,32,34,38,45][o]||80)*(1+f*.45+f*f*.001)*(1+.5*r.q+Math.floor(r.size/25)*.1)*(zone(f)===3&&o>=8?3:1));
    const team=Object.keys(ledger).length>1;
    if(team){event.team=true;linked++}
    let split=share(ledger,worth);
    if(onBreak)onBreak(share(ledger,1000),o,r.star);
    for(let [id,gold] of Object.entries(split)){
     const q=w.members[id],h=q.skills;
     normalize(q);tasks(q,now);q.daily.count++;q.weekly.count++;q.weekly.helped++;q.count++;
     const n=(team?2:0)+Math.round((gold+(o?0:h[15]))*(1+q.tool[2]*.1+h[12]*.05+(r.q?h[13]*.15:0)+(o>=4&&o<=7?h[16]*.15+q.pets[10]*.08:0)+(o>=16?h[17]*.5:0)+(vein(f,j)?h[20]*.25:0)+q.base[1]*.1+q.bots[1]*.12+q.pets[3]*.1+q.gear[1]*.15+w.works[1]*.005)*(1+boost(q,2)+lv(q,8)*.03+(worn(q,2)+.5*q.pets[14]+exhibit(q))/100)*(q.craft.active[1]?2:1));
     train(q,1);q.coins+=n;q.bag[o]+=(1+(o?h[14]:0))*(zone(f)===7?2:1)*(q.craft.active[2]?2:1);
     const x=q.craft;
     if(x.active[1])x.active[1]--;if(x.active[2])x.active[2]--;
     if(!w.preview)breakRewards(w,q,q===p?event:null);
     const xp=Math.ceil((o?5:2)*(1+h[18]*.1+q.pets[6]*.08));
     x.xpPart=(x.xpPart||0)+xp*(lv(q,10)*5+facility(w,2)*3+worn(q,7)+exhibit(q)+q.pets[17]);
     if(!w.preview)fieldDrop(q,o,f,q===p?event:null);
     gain(q,xp+Math.floor(x.xpPart/100));x.xpPart%=100;
     let companion=friend(q);
     if(companion>=0){
      let lv=q.pets[companion];q.favour+=10+q.pets[11]+study(q,9)+(o>=4?10:0);
      grow(q,companion,Math.floor(q.favour/10));q.favour%=10;
      if(lv<q.pets[companion])mail(q,pets[companion]+' が Lv.'+q.pets[companion]+' に成長！')
     }
     if(reg>=0&&(mark(f,j)||o>=16)&&!q.pets[reg+4]){
      q.pets[reg+4]=1;mail(q,pets[reg+4]+'が仲間になった！');if(q===p)msg=pets[reg+4]+'が仲間になった！'
     }
     if(q===p){event.value=n;event.first=!q.book[o];event.major=o>=14||r.q>=2||o>=7&&event.first;bonus+=n}
     else{q.credit+=n;mail(q,ores[o]+' ＋'+n+' G（連携＋2 G込み）')}
     q.book[o]=(q.book[o]||0)+1;
     const old=q.best[o];q.best[o]={size:Math.max(old?.size||0,r.size),q:Math.max(old?.q||0,r.q),star:Math.max(old?.star||0,r.star)};
     if(o>=8&&o<=11)for(let a=0;a<=h[21];a++)q.bones[(f+j+a)%8]++;
     if(j===secret(f)||o>=16||o===12){
      const b=(Math.floor(f/3)+(o===12?1:0))%4;if(!q.pets[b]){q.pets[b]=1;mail(q,pets[b]+'が仲間になった！');if(q===p)msg=pets[b]+'が仲間になった！'}
     }
    }
    if(j===secret(f)){l.door=true;msg='隠し部屋を発見！ 地図を開こう'}
    if(o>=16){w.journal.unshift({f,name:p.name,o});w.journal.length=Math.min(40,w.journal.length);l.first=p.name;msg=p.name+' が '+ores[o]+' を初発見！'}
    delete l.shares[j]
   }
   if(!l.open&&l.cleared>=quota&&!left(l,f)&&l.hp.slice(28).includes(0)&&(!isCave(f)||!l.hp[24])){
    l.open=true;w.top=Math.max(w.top,f+1);fresh=true;msg||='地下 '+w.top*10+' m へ開通！'
   }
   }
   if(linked)msg+=(msg?'　':'')+'連携ボーナス 各＋'+(linked*2)+' G';
  }else return fail('今はできません');
  return end()
 }
 return {jobs,level,train,seam,region,mark,markings,traits,strata,special,rule,left,friend,food,petSkills,needPet,landmarks,create,player,act,pack,ore,maxhp,quota,colors,adj,ok,goal,rng,place,zone,isCave,ores,zones,gear,base,pets,bots,skillNames,effects,quality,rarity,rules,vein,spec,power,cost,rate,delay,interval,target,share,floor,grades,buffs,facilities,thresholds,gifts,tech,facility,price,lesson,order,odds,giftText,outfits,craftActions,pages,specimens,studies,perks,study,worn,perk,exhibit,nextStudy,sale,budget,denGoals,completeSet,casePrice,denPrice,meal,petSpeed,hardRock,rebirthGoal,extraLoad,resistance,findRate,newActions}
})();
export default Mine;
