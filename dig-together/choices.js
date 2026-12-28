window.MineChoices=(()=>{
 'use strict';
 let currentPage=0,draft='',pendingAction='',gift=-1,qty=1,stake=5,previousList='',weekShown=null;
 const hidden=new Set(read('mine.hiddenIdeas.'+(room||'open'),[]));
 const person=()=>state.p;
 const active=where=>dlg.open&&pop===where;
 const bank=()=>'<div class="bank"><span>自分の所持金</span><strong id="balance">'+numberG(person().coins)+'</strong></div>'+hint('');
 const back=()=>btn('toWallet','Gの使い道へ');
 function notify(text){if($('#caption'))$('#caption').textContent=text}
 function send(a){
  if(network!=='server'){notify('接続を確認してください。');return}
  if(pendingAction||pending.length>=4){notify('処理中です。少しお待ちください。');return}
  pendingAction=a.k;notify('確認中…');
  run({...a,page:currentPage,seq:state.p.choiceSeq||0,week:state.choices.week});
 }
 function focusAgain(fn){
  const y=dlg.scrollTop,id=document.activeElement?.id;
  fn();if(id)document.getElementById(id)?.focus({preventScroll:true});dlg.scrollTop=y;
 }
const targets=['地下鉄','大展望塔','共同研究','おまかせ',...Mine.facilities];
const numberG=n=>n.toLocaleString('ja-JP')+' G';
const fine=text=>'<p class="fine">'+text+'</p>';
const el=(tag,t,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=t;return n};
function radio(labels,active,cb){
 const row=el('div','','six');labels.forEach((name,i)=>{
  const b=el('button',name);b.setAttribute('aria-pressed',i===active);b.onclick=()=>cb(i);row.append(b)
 });return row
}
function drawDie(canvas,num){
 const g=canvas.getContext('2d');
 function pix(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 const rim='#10162e',body='#fff4cd';
 pix(3,1,14,19,rim);pix(1,3,18,15,rim);pix(3,3,14,15,'#ffbd56');
 pix(2,4,16,11,body);pix(4,2,12,15,body);pix(5,2,10,2,'#ffffff');
 const dots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][num-1];
 for(const n of dots)pix(4+(n%3)*4,4+Math.floor(n/3)*4,3,3,num===1?'#fc4e54':'#282a4a')
}
function wallet(){
 if(!state?.choices)return;
 const entries=[['pick','自分を強くする','自分の道具を買う・強化する',()=>shop('自分の道具だけが強くなります。')],
 ['map','みんなに寄付する','寄付先と金額を自分で選ぶ',()=>donate()],
 ...(state.p.archive?[
 ['chest','鉱山の売店','ラッキーアイテムを1個ずつ購入',()=>Depth.counter()],
 ['map','標本図鑑','未発見の標本を鑑定・展示室を改装',()=>Depth.catalog()],
 ['pick','専門研究','Gと研究ptで16種類を研究',()=>Depth.lab()],
 ['chest','飼育小屋','相棒の特製ごはん・小屋の増築',animalHouse]]:[]),
 ['dice','鉱夫のサイコロ','1〜3か4〜6かを予想する',()=>dice()],
 ['chest','アイデア箱　'+(state.choices.voting?'投票中':'募集中'),state.choices.voting?'みんなの案に1票を入れる':'提案で20 G。1位に＋100 G',()=>ideas()],
 ['chest','三つの宝箱','5 Gで宝箱を1つ選ぶ',()=>draw()]];
 popup('wallet','Gの使い道',bank()+'<div id="routes"></div>'+btn('saveCoins','今は使わず掘る',true)+fine('寄付も運試しも自由です。自動でGを使うことはありません。'));
 for(const [symbol,title,sub,fn] of entries){
  const b=el('button','','cashCard'),art=el('canvas'),name=el('b',title);
  art.setAttribute('aria-hidden','true');
  if(symbol==='dice'){art.width=art.height=20;drawDie(art,5)}
  else{art.width=art.height=64;art.dataset.icon=symbol;icon(art);c=ctx}
  name.append(el('small',sub));b.append(art,name,el('em','›'));b.onclick=fn;$('#routes').append(b)
 }
 bind('saveCoins',()=>dlg.close());
}
function donate(i=-1,n=1){
 gift=i;qty=n;
 const w=state,p=person(),pot=state.choices.pot,projects=w.district?Forge.district(w):[],cap=Mine.thresholds.at(-1);
 const pct=(v)=>Number(v.toFixed(1))+'％';
 const effect=(j,lv)=>[lv?'発掘'+(12-lv)+'個ごとに晶砂＋1粒':'晶砂の追加なし','ラッキー発見率 ＋'+Number((.4*lv).toFixed(1))+'ポイント','採掘経験値 ＋'+lv*3+'％'][j];
 function desc(t){
  const d=projects[t-4];
  if(d)return [d.name+'　Lv.'+d.n,(d.goal?'次は '+effect(t-4,d.n+1):effect(t-4,d.n)),d.goal?'あと '+numberG((d.goal-d.funds)*25):'完成',d.funds/(d.goal||cap),!d.goal];
  if(t<2)return [targets[t],(t?'売値':'採掘力')+' ＋'+pct(.5*w.works[t])+'　1口で＋0.5％',w.works[t]===100?'完成':w.works[t]+'％',w.works[t]/100,w.works[t]===100];
  if(t===2)return [targets[t],'100 G集まるたびに全員に研究＋1 pt','あと '+numberG((4-pot)*25),pot/4,false];
  return [targets[t],'遅れている建設を優先。両方完成したら共同研究へ','自動配分',null,false]
 }
 const intro=bank()+fine('1口 25 G。効果はこの鉱山のみんなに届きます。');
 if(i<0){
  popup('donate','寄付先を選ぶ',intro+'<div id="grantList">'+[0,1,2,...projects.map((_,k)=>4+k),3].map(k=>{
   const [name,sub,tag,fraction,done]=desc(k);
   return '<button class="grant" id="grant'+k+'" '+(done?'disabled':'')+'><strong>'+name+'</strong><em>'+tag+'</em><small>'+sub+'</small>'+(fraction!==null?'<span class="track"><i style="width:'+100*fraction+'%"></i></span>':'')+'</button>'
  }).join('')+'</div>'+fine('あなたの通算寄付額　'+numberG(p.donated||0)+'。行き先を選ぶと金額と効果を確認できます。')+back());
  for(let j=0;j<targets.length;j++)bind('grant'+j,()=>donate(j,1));
  bind('toWallet',wallet);return
 }
 const choices=i>=4?[1,2,4,20,100,400,1000]:[1,2,4],cost=25*n,rebate=p.job===3?Mine.level(p)*n:0;
 const allowed=v=>v*25<=p.coins&&(i<2?w.works[i]+v<=100:i>=4?w.district[i-4]+v<=cap:true);
 const ok=choices.includes(n)&&allowed(n);
 const [name,sub]=desc(i);
 let preview='';
 if(i>=4){
  const j=i-4,d=projects[j],after=d.funds+n,lv=Mine.thresholds.filter(v=>v<=after).length-1;
  preview=effect(j,d.n)+'<br>→ '+(lv===d.n?'次のLv.'+(lv+1)+'まであと '+numberG(Math.max(0,d.goal-after)*25):'Lv.'+lv+'　'+effect(j,lv))
 }else{
  const a=[0,0,0];
  for(let r=0;r<n;r++){
   let dest=i===3?(w.works[0]+a[0]<=w.works[1]+a[1]?0:1):i;
   if(dest<2&&w.works[dest]+a[dest]>=100)dest=2;
   a[dest]++
  }
  preview=a.map((v,t)=>v?targets[t]+' '+numberG(v*25)+'　'+(t<2?(t?'売値':'採掘力')+' ＋'+pct(.5*w.works[t])+' → ＋'+pct(.5*(w.works[t]+v)):pot+v>=4?'全員に研究＋1 pt':'あと'+numberG((4-pot-v)*25)+'で全員に研究＋1 pt'):'').filter(Boolean).join('<br>')
 }
 popup('donate',name,bank()+fine(sub)+'<div class="amountGrid">'+choices.map(v=>'<button id="giveG'+v+'" aria-pressed="'+(v===n)+'" '+(allowed(v)?'':'disabled')+'>'+numberG(v*25)+'</button>').join('')+'</div>'+
 '<div class="depthInfo">'+(ok?preview+(rebate?'<br>建築士に戻る分 ＋'+numberG(rebate):'')+'<br><b>残高 '+numberG(p.coins)+' → '+numberG(p.coins-cost+rebate)+'</b>':p.coins<cost?'あと '+numberG(cost-p.coins)+' 必要です。':'完成までの残りを確認してください。')+'</div>'+
 '<button class="btn main" id="confirmGift" '+(ok?'':'disabled')+'>'+targets[i]+'に '+numberG(cost)+' 寄付する</button>'+btn('skipGive','寄付先を選び直す')+fine('確定時にほかの人が寄付すると、進み具合やおまかせの配分が変わることがあります。'));
 choices.forEach(v=>bind('giveG'+v,()=>focusAgain(()=>donate(i,v))));
 bind('confirmGift',()=>{if(ok)send({k:'donate',target:i,n})});bind('skipGive',()=>donate())
}
function draw(){
 const last=person().lastDraw;
 popup('draw','三つの宝箱',bank()+fine('ゲーム内の5 Gで1つ開けます。当たりは3つに1つ。15 Gが戻ります。外れたら5 Gを失います。')+
 '<div class="drawRow"></div><p id="drawResult" role="status"></p>'+back());
 const labels=['左','中央','右'];
 labels.forEach((label,i)=>{
  const b=el('button','','btn'),art=el('canvas');
  art.width=art.height=64;art.dataset.icon='chest';icon(art);
  b.id='draw'+i;b.disabled=person().coins<5;
  b.append(art,el('span',label+' 5 G'));b.onclick=()=>send({k:'lottery',i});
  $('.drawRow').append(b);
 });
 $('#drawResult').textContent=last?'前回は'+labels[last.pick]+'を選択。正解は'+labels[last.prize]+'。'+(last.won?'当たり ＋10 G！':'はずれ −5 G'):'好きな宝箱を選ぼう';
 if(person().coins<5)notify('5 G集めてから遊べます。');
 bind('toWallet',wallet);
}
function townPreview(){
 const town=$('#giftPreview');if(!town)return;
 const field=el('canvas','','previewTown');field.width=336;field.height=194;
 field.setAttribute('aria-label','みんなの寄付で成長する街と3つの新施設');
 town.replaceChildren(field,el('small','地下鉄 '+state.works[0]+'%　大展望塔 '+state.works[1]+'%　共同研究 '+state.choices.rounds+' 回'));
 paintTown(field.getContext('2d'),0);if(state.district)town.append(el('small',Forge.district(state).map(d=>d.name+' Lv.'+d.n).join('　')));
}
function dice(bet=5,outcome=state.p.lastRoll){
 stake=bet;
 const p=person();
 popup('dice','鉱夫のサイコロ',bank()+'<div id="diceMat"><canvas width="20" height="20" id="die"></canvas><b role="status" id="face"></b></div>'+
 '<div id="stakes"></div>'+group([btn('low','1〜3 に賭ける',true),btn('high','4〜6 に賭ける',true)])+
 fine('当たる確率はどちらも1/2。正解なら賭けたGの2倍が戻ります。外れたら賭けたGを失います。')+fine('通算 '+ (p.plays||0) +' 回　収支 '+(p.net>0?'＋':'')+numberG(p.net||0)+'。ゲーム内のGだけで遊べます。')+'<h3>この鉱山の出目</h3><div id="throws"></div>'+fine('出目と当たり・はずれが仲間に見えます。所持金と賭けた額は自分だけに表示します。')+back());
 drawDie($('#die'),outcome?.die||1);$('#face').textContent=outcome?'前回の出目 '+outcome.die+'　'+(outcome.won?'当たり！ ＋':'はずれ　−')+numberG(outcome.bet):'出る目を予想しよう';
 const values=[5,10,25],row=radio(values.map(numberG),values.indexOf(bet),j=>dice(values[j],outcome));
 $('#stakes').append(row);
 for(const [i,id] of ['low','high'].entries()){
  const b=document.getElementById(id);b.disabled=p.coins<bet;
  b.onclick=()=>send({k:'dice',side:i,bet});
 }
 if(p.coins<bet)$('#stakes').append(el('p','所持金が足りません。','notice'));
 bind('toWallet',wallet);rolls();
}
function rolls(){
 const box=$('#throws');if(!box)return;
 box.replaceChildren();
 for(const item of state.choices.rolls){
  if(MineHub.isMuted(item.uid))continue;
  const tag=el('span',(item.uid===person().id?'自分':item.name)+'　'+item.die+'　'+(item.won?'当たり':'はずれ'),item.won?'winner':'');
  box.append(tag);
 }
 if(!box.childNodes.length)box.append(el('small','まだ誰も振っていません。'));
}
function ideas(page=0){
 if(!state?.choices)return;
 currentPage=page;previousList='';weekShown=null;
 popup('ideas','アイデア箱',bank()+'<div id="ideasForm"></div><div id="ideaList"></div>'+back());
 bind('toWallet',wallet);notify('読み込み中…');run({k:'ideas',page});
}
function form(board,cal){
 const root=$('#ideasForm');
 const label=[cal.week,cal.voting,board.submitted,board.voted,person().inventor,person().ideasG].join('/');
 if(weekShown===label)return;
 weekShown=label;
 const boundary=new Date(cal.until-1+9*3600000);
 const deadline=(boundary.getUTCMonth()+1)+'月'+boundary.getUTCDate()+'日まで';
 root.innerHTML='<h3>'+(cal.voting?'投票中':'募集中')+'　'+deadline+'</h3>'+
  fine('日本時間で月〜木に1人1案。提案で20 G。金〜日に自分以外の案へ1票。月曜に1票以上の1位全員へさらに100 Gを贈ります。')+
  (room?'':fine('運営が採用した案には300 Gと称号「鉱山発明家」を贈ります。投票結果とは別に決まります。'))+
  (person().inventor?'<div class="honor">称号　鉱山発明家</div>':'')+
  fine('この鉱山での提案報酬　'+numberG(person().ideasG||0)+'　／　'+(room?'貸切鉱山':'共同鉱山'))+
  (cal.voting?fine(board.voted?'今週は投票済みです。':'応援したい案を選んでください。'):board.submitted?fine('今週は提案済みです。金曜日から投票できます。'):
   '<label>鉱山に何があったら楽しい？<textarea id="proposal" maxlength="80" rows="2" placeholder="例　みんなで掘り出す巨大な化石"></textarea></label>'+
   fine('同じ鉱山の全員に名前と案が見えます。本名や連絡先は書かないでね。')+btn('submitIdea','提案する　＋20 G',true));
 const input=$('#proposal');
 if(input){
  input.value=draft;input.oninput=()=>draft=input.value;
  bind('submitIdea',()=>send({k:'suggest',text:input.value}));
 }
}
function flag(v){
 popup('ideaReport','この案を通報',hint('理由を選んでください。')+'<div class="ticket"></div><div class="reasons"></div>'+fine('提案と理由を運営に送ります。あなたの名前は相手には表示されません。')+btn('cancelIdea','戻る'));
 $('.ticket').textContent=v.body;bind('cancelIdea',()=>ideas(currentPage));
 ['迷惑行為','個人情報','不適切な発言','その他'].forEach((title,reason)=>{
  const b=el('button',title,'btn');
  b.onclick=()=>{
   const confirm=el('button','通報する','btn main');
   notify('「'+title+'」として通報しますか？');
   confirm.onclick=()=>send({k:'flagIdea',idea:v.id,reason});
   $('.reasons').replaceChildren(confirm);
  };
  $('.reasons').append(b);
 });
}
function boardList(board,cal){
 if(!active('ideas')||!board)return;
 form(board,cal);
 currentPage=board.page;
 const key=JSON.stringify([board,cal.voting,hidden.size]);
 if(previousList===key)return;
 previousList=key;
 const container=$('#ideaList'),focused=document.activeElement?.id;
 container.replaceChildren(el('h3','今週の提案　'+board.count+'件'));
 function renderRow(v,old){
  if(hidden.has(v.id)||MineHub.isMuted(v.uid))return;
  const mine=v.uid===person().id,box=el('div','','ticket');
  box.append(el('small',(mine?'自分':v.nick)+'　'+(old||cal.voting?v.votes+'票':'')+(v.picked?'　採用 ＋300 G':'')+(v.winner?'　1位 ＋100 G':'')+(board.voted===v.id?'　投票済み':'')),el('p',v.body));
  if(!mine){
   const bar=el('div','','ideaActions');
   if(!old&&cal.voting&&!board.voted){
    const vote=el('button','この案に投票','crewSmall meet');
    vote.id='vote'+v.id;vote.onclick=()=>send({k:'vote',idea:v.id});bar.append(vote);
   }
   const report=el('button','通報','crewSmall');report.id='flag'+v.id;report.onclick=()=>flag(v);bar.append(report);box.append(bar);
  }
  container.append(box);
 }
 board.rows.forEach(v=>renderRow(v,false));
 if(!board.count)container.append(el('p','まだ提案がありません。','fine'));
 if(board.pages>1){
  const bar=el('div','','ideaActions');
  for(const [text,d] of [['前のページ',-1],['次のページ',1]]){
   const b=el('button',text,'crewSmall');b.disabled=currentPage+d<0||currentPage+d>=board.pages;
   b.onclick=()=>ideas(currentPage+d);bar.append(b)
  }
  container.append(bar);
 }
 if(board.last.length){
  container.append(el('h3','先週の結果　上位12件まで'));
  board.last.forEach(v=>renderRow(v,true));
 }
 if(focused)document.getElementById(focused)?.focus({preventScroll:true});
}
function receive(s,a,prev){
 if(pendingAction===a.k)pendingAction='';
 if(!s.choices)return;
 if(a.k==='suggest'&&!s.err)draft='';
 if(a.k==='flagIdea'&&!s.err){
  hidden.add(a.idea);save('mine.hiddenIdeas.'+(room||'open'),[...hidden].slice(-120));
  if(active('ideaReport'))ideas(currentPage);
 }
 if(!dlg.open)return;
 if($('#balance'))$('#balance').textContent=numberG(s.p.coins);
 if(active('wallet')&&prev?.choices?.voting!==s.choices.voting)wallet();
 if(active('donate')){
  if(a.k==='donate'&&s.donation){
   popup('thanks','寄付の結果',bank()+'<div id="giftPreview"></div>'+btn('backGive','街の様子を見る')+btn('finish','採掘に戻る',true)+back());
   townPreview();notify(s.msg);bind('backGive',surface);bind('finish',()=>dlg.close());bind('toWallet',wallet);
  }else if((s.works.join()!==prev?.works.join()||s.district?.join()!==prev?.district?.join())||s.choices.pot!==prev?.choices?.pot||s.p.coins!==prev?.p.coins){
   focusAgain(()=>donate(gift,qty));
  }
 }
 if(active('thanks')&&a.k==='view'&&(s.works.join()!==prev?.works.join()||s.district?.join()!==prev?.district?.join()))townPreview();
 if(active('draw')&&(s.draw||s.p.coins!==prev?.p.coins))focusAgain(draw);
 if(active('dice')){
  if(s.roll||s.p.coins!==prev?.p.coins||s.p.plays!==prev?.p.plays)focusAgain(()=>dice(stake,s.p.lastRoll));
  else rolls();
 }
 if(active('ideas')&&s.board){
  if(a.k==='ideas')notify('');
  boardList(s.board,s.choices);
 }
 if(s.err&&['ideas','donate','dice','lottery','suggest','vote','flagIdea'].includes(a.k))notify(s.err);
}
function buttonsHTML(){
 if(!state?.choices)return '';
 return (state.crew?group([btn('changeJob','職業　'+Mine.jobs[state.p.job]),btn('specialInfo','巨大鉱脈')]):'')+group([btn('walletOpen','Gの使い道',true),btn('ideaOpen',state.choices.voting?'アイデア投票':'アイデア募集')]);
}
function attach(){
 bind('changeJob',()=>Expedition.jobs());bind('specialInfo',()=>Expedition.eventInfo());bind('walletOpen',wallet);bind('ideaOpen',()=>ideas());
}
bind('money',()=>state?.choices?wallet():shop());
return {donate,receive,buttonsHTML,attach,wallet,ideas,page:()=>active('ideas')?currentPage:undefined,disconnected(){pendingAction='';notify('接続を確認中です。残高は再接続後に確認してください。')}};
})();
