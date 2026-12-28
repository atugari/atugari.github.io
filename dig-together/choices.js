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
 gift=i;qty=n;const w=state,p=person();
 popup('donate','寄付先を選ぶ',bank()+fine('1口 25 G　進み具合は同じ鉱山の全員で共有します。')+'<div id="options"></div><div id="amounts"></div><div id="confirmChoice"></div>'+btn('skipGive','寄付せずに戻る')+'<div id="giftPreview"></div>'+fine('寄付機能の追加後の合計　'+numberG(p.donated||0)+'。寄付しなくても同じ効果を受けられます。'));
 const details=['1口で全員の採掘力が0.5％上がります。','1口で全員の売値が0.5％上がります。','4口集まるたび全員に研究1 pt。','建設が遅れている方へ。両方完成したら研究に回します。'];
 const projects=state.district?Forge.district(w):[];
 projects.forEach(d=>details.push((d.n?d.hint+'。':'')+(d.goal?'次は '+(d.goal-d.funds).toLocaleString('ja-JP')+' 口で '+['晶砂の追加間隔が短縮','発見率＋0.4ポイント','採掘経験値＋3％'][projects.indexOf(d)]:'最大まで発展！')));
 targets.slice(0,4+projects.length).forEach((name,k)=>{
  const b=el('button','','fundTarget');b.setAttribute('aria-pressed',k===i);const d=projects[k-4];b.disabled=k<2&&w.works[k]>=100||d&&!d.goal;
  const t=el('b',name+(d?' Lv.'+d.n:''));t.append(el('small',d&&!d.n?d.hint+'。'+details[k]:details[k]));b.append(t,el('span',k<2?w.works[k]+'%':k===2?state.choices.pot+'/4口':d?d.funds+' / '+(d.goal||d.funds)+'口':''));
  b.onclick=()=>focusAgain(()=>donate(k,k===i?n:1));$('#options').append(b)
 });
 const choices=i>=4?[1,2,4,20,100,400,1000]:[1,2,4],row=radio(choices.map(v=>numberG(v*25)),choices.indexOf(n),v=>focusAgain(()=>donate(i,choices[v])));
 [...row.children].forEach((e,k)=>e.disabled=p.coins<choices[k]*25||i>=4&&w.district[i-4]+choices[k]>Mine.thresholds.at(-1));
 $('#amounts').append(row);
 const ok=i>=0&&choices.includes(n)&&n*25<=p.coins&&(i<4||w.district[i-4]+n<=Mine.thresholds.at(-1))&&!(i<2&&w.works[i]+n>100);
 const action=el('button',i===-1?'寄付先を選んでください':p.coins<n*25?'Gが足りません':!ok?'少ない金額を選んでください':targets[i]+'に '+n*25+' G 寄付する','btn main');
 action.disabled=!ok;
 action.id='confirmGift';action.onclick=()=>send({k:'donate',target:i,n});
 $('#confirmChoice').append(action);bind('skipGive',wallet);townPreview()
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
