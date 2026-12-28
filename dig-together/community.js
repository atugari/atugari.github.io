// Project the mine's own activity stream into the existing controls.
window.MineHub=(()=>{
 'use strict';
 const stamps=['👋','⛏️','💎','👏','👍','🎉'];
 const phrases=['よろしく！','ここを掘ろう','手伝って！','ありがとう！','おつかれさま！','ナイス発掘！'];
 const tags=['今日','今週','累計'];
 const labels=['あいさつ','つるはし','宝石','拍手','いいね','お祝い'];
 const mutedKey='mine.quiet.'+(room||'open');
 const muted=new Map(read(mutedKey,[]));
 const sentReports=new Set();
 let feed={rev:-1,items:[]},period=0,sort='points',rosterKey='',until=0,tab='chat',draft='';
 const active=page=>dlg.open&&pop==='miners'&&tab===page;
 const fmt=n=>n.toLocaleString('ja-JP');
 const isPost=m=>['text','stamp','phrase'].includes(m.type);
 const visible=()=>feed.items.filter(m=>!muted.has(m.uid)&&!sentReports.has(m.id));
 function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  el.textContent=text??'';
  return el;
 }
 function action(text,fn,cls='crewSmall'){
  const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;
 }
 function remember(){
  if($('#say'))draft=$('#say').value;
 }
 function near(end){return end.scrollHeight-end.scrollTop-end.clientHeight<45}
 function updateLog(force=false){
  const log=$('#chatLog');
  if(!log)return;
  const bottom=force||near(log),old=log.scrollTop;
  const frag=document.createDocumentFragment();
  for(const item of visible()){
   const mine=item.uid===state.p.id;
   const wrap=node('div','post '+(mine?'self ':'')+item.type);
   const title=node('div','postHead');
   const time=new Date(item.at).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'});
   title.append(node('b','',mine?'自分':item.nick),node('time','',time));
   if(isPost(item)&&!mine){
    const options=action('•••',()=>optionsFor(item));
    options.setAttribute('aria-label',item.nick+'さんの発言を通報・ミュート');
    title.append(options);
   }
   if(isPost(item)){
    wrap.append(title,node('span','statement',item.text+(item.pin?'　地下'+item.pin.f*10+'m '+(1+Math.floor(item.pin.i/7))+'段 '+(1+item.pin.i%7)+'列':'')));
   }else{
    wrap.textContent=time+'　'+(item.type==='depth'?item.text:item.nick+'さんが'+item.text);
   }
   frag.append(wrap);
  }
  if(!frag.childNodes.length)frag.append(node('p','note','同じ鉱山にいる人に声をかけよう。'));
  log.replaceChildren(frag);
  log.scrollTop=bottom?log.scrollHeight:old;
 }
 function toggleMute(id,nick){
  if(muted.has(id))muted.delete(id);
  else muted.set(id,nick);
  save(mutedKey,[...muted]);paint();
 }
 function optionsFor(m){
  remember();popup('report','発言への対応',hint('この鉱山での発言とお知らせを非表示にできます。')+
    '<p class="quote"></p>'+btn('silence','この人をミュート')+
    '<p>通報する理由を選んでください</p><div class="reasons"></div>'+note('通報すると対象の発言と理由が運営に届きます。相手に通報者の名前は表示されません。')+btn('cancelFlag','戻る'));
  $('.quote').textContent=m.nick+'　'+m.text;
  const back=()=>open('chat');
  bind('cancelFlag',back);
  bind('silence',()=>{toggleMute(m.uid,m.nick);back()});
  ['迷惑行為','個人情報','不適切な発言','その他'].forEach((title,reason)=>{
   $('.reasons').append(action(title,()=>{
    $('#caption').textContent='「'+title+'」として通報しますか？';
    $('.reasons').replaceChildren(action('通報する',()=>{
     if(network!=='server'){flash('再接続後にお試しください');return}
     run({k:'report',post:m.id,reason});
    },'btn main'),action('やめる',back,'btn'));
   },'btn'));
  });
 }
 function send(type,i){
  if(network!=='server')return flash('再接続後にお試しください');
  if(Date.now()<until)return flash('少し待ってから送ってね');
  const text=type==='text'?$('#say').value.trim():undefined;
  if(type==='text'&&!text)return flash('メッセージを入力してください');
  until=Date.now()+1800;run({k:'chat',type,i,text});
 }
 function chat(){
  $('#minePage').innerHTML='<div id="chatLog" role="log" aria-label="鉱山の会話"></div>'+
   '<form id="speech"><input type="text" maxlength="80" id="say" aria-label="メッセージ" placeholder="メッセージ（80文字まで）" autocomplete="off"><button type="submit">送信</button></form>'+
   '<div id="stamps"></div><div id="phrases"></div>'+note('同じ鉱山の全員に見えます。本名や連絡先は書かないでね。「•••」から通報・ミュートできます。直近24時間の最大60件を表示します。');
  $('#say').value=draft;
  $('#say').oninput=remember;
  $('#speech').onsubmit=e=>{e.preventDefault();send('text')};
  stamps.forEach((s,i)=>{
   const b=action(s,()=>send('stamp',i));b.setAttribute('aria-label',labels[i]+'のスタンプ');$('#stamps').append(b);
  });
  phrases.forEach((s,i)=>$('#phrases').append(action(s,()=>i===1?Expedition.startPin():send('phrase',i))));
  for(const [id,name] of muted)$('#minePage').append(action(name+' さんのミュートを解除',()=>{toggleMute(id);chat()},'btn'));
  updateLog(true);
 }
 function roster(force=false){
  const box=$('#minePage');
  const players=[state.p,...state.others];
  const key=players.map(p=>p.id+p.name+p.f+':'+(p.look||p.craft?.look||[]).join()+':'+(p.shine??p.craft?.grade?.[p.use]??0)+':'+p.job+':'+p.inventor+':'+(p.position??p.hit??-1)).join('/');
  if(!force&&rosterKey===key)return;
  rosterKey=key;
  const focused=document.activeElement?.dataset.person;
  const frag=document.createDocumentFragment();
  frag.append(node('p','note',room?'「合流」で相手の階に移動します。':'招待なしで誰でも参加できます。全員が同じ階にいます。「合流」で仲間の掘る場所に水色の枠が付きます。'));
  players.forEach((v,i)=>{
   const row=node('div','minerRow');
   const at=v.position??v.hit;
   const pos=at>=0?'　'+(1+Math.floor(at/7))+'段目・'+(1+at%7)+'列目':'';
   const name=node('div','minerName',v.name+(i?'':'（自分）'));
   if(window.Forge&&state.p.craft)name.prepend(Forge.miniature(v));
   if(v.inventor)name.append(node('small','honor','鉱山発明家'));
   if(v.job)name.append(node('small','',Mine.jobs[v.job]));
   name.append(node('small','', '地下 '+fmt(v.f*10)+' m'+pos));row.append(name);
   if(i){
    const join=action('合流',()=>run({k:'rally',id:v.id}),'meet');
    join.dataset.person=v.id;
    row.append(join,action(muted.has(v.id)?'解除':'ミュート',()=>{toggleMute(v.id,v.name);roster(true)}));
   }
   frag.append(row);
  });
  if(players.length===1)frag.append(node('p','note',room?'貸切リンクを渡した人だけが参加できます。':'今はあなたが最初の1人です。次に来た人もここから掘り始めます。'));
  frag.append(action('応援・巨大岩・共同建設',team,'btn'),action('鉱山の切り替え・表示名',switcher,'btn'));
  box.replaceChildren(frag);
  if(focused)Array.from(box.querySelectorAll('.meet')).find(b=>b.dataset.person===focused)?.focus({preventScroll:true});
 }
 function ranksView(){
  const box=$('#minePage');
  box.innerHTML='<div class="periods"></div><div class="sorts"></div><div id="rankBody" aria-live="polite">集計中…</div>'+
    note(({points:'岩1マスの1,000点を壊れた時にダメージの割合で分配します。',giant:'巨大岩と巨大鉱脈へのダメージがそのまま点になります。',support:'応援で仲間のダメージが増えた分が点になります。',funds:'地下鉄・大展望塔・共同研究に出したGの合計です。'})[sort]+' 表示中は自動で更新。集計は日本時間の0時と月曜0時に切り替わります。');
  tags.forEach((s,i)=>{
   const b=action(s,()=>{period=i;ranksView()});b.setAttribute('aria-pressed',period===i);$('.periods').append(b);
  });
  ['points','giant','support','funds'].forEach((key,i)=>{
   const b=action(['採掘貢献度','巨大岩・鉱脈','応援','寄付額'][i],()=>{sort=key;ranksView()});b.setAttribute('aria-pressed',sort===key);$('.sorts').append(b);
  });
  run({k:'ranking',period,sort});
 }
 function showRanks(r){
  if(!active('ranks')||r.period!==period||r.sort!==sort)return;
  const box=$('#rankBody'),unit=sort==='funds'?' G':'点';
  const total=r.totals[sort],own=r.own;
  const ratio=n=>!n||!total?'0%':n/total<.0001?'0.01%未満':(100*n/total).toFixed(2)+'%';
  box.replaceChildren(node('div','myRank','自分　'+(own.rank?own.rank+'位':'未参加')+'　'+fmt(own[sort])+unit+' ／ '+ratio(own[sort])),
    node('div','note',tags[period]+'の鉱山全体　'+fmt(total)+unit+'　上位30人'));
  r.top.forEach(row=>{
   const line=node('div','rankLine'+(row.me?' myself':''));
   line.append(node('b','',row.rank+'位'),node('span','',row.me?'自分':row.nick),node('span','',fmt(row[sort])+unit),node('small','',ratio(row[sort])));
   box.append(line);
  });
  if(!r.top.length)box.append(node('p','note',({points:'岩を壊す',giant:'巨大岩か巨大鉱脈を叩く',support:'応援で仲間のダメージが増える',funds:'寄付する'})[sort]+'とここに記録されます。'));

 }
 function open(which){
  if(!state?.community)return flash('接続を確認しています');
  tab=which;
  popup('miners',(room?'貸切鉱山':'共同鉱山')+'　'+state.players+'人','<div class="crewTabs"></div>'+hint('')+'<section id="minePage"></section>');
  ['chat','people','ranks'].forEach((key,i)=>{
   const b=action(['チャット','参加者','貢献度'][i],()=>open(key));
   b.setAttribute('aria-pressed',key===tab);$('.crewTabs').append(b);
  });
  if(tab==='chat')chat();else if(tab==='people')roster(true);else ranksView();
 }
 function switcher(){
  if(!state)return;
  const saved=read('mine.ownRoom','');
  popup('connection',room?'貸切鉱山':'共同鉱山',
   hint(room?'このリンクを知っている人だけが参加できます。':'招待なしで誰でも参加できます。全員が同じ階を掘っています。')+
   (room?btn('openMine','みんなの共同鉱山へ戻る',true):'')+
   (saved&&saved!==room?btn('myMine','前に作った貸切鉱山へ',true):'')+
   btn('newMine','ひとりで掘る貸切鉱山を作る',!room&&!saved)+
   note('鉱山ごとに別の記録です。ひとりで遊ぶなら貸切リンクを渡さずに保管してください。最後に作った貸切鉱山はこのブラウザから開けます。')+
   '<label>今の鉱山のリンク<input readonly id="addr"></label>'+btn('copy','リンクをコピー')+
   '<p><label>表示名<input id="nick" maxlength="10" autocomplete="off"></label></p>'+note('同じ鉱山で公開されます。本名や連絡先は入力しないでください。')+btn('rename','名前を保存')+btn('friends','協力メニュー'));
  $('#nick').value=state.p.name;$('#addr').value=location.href;
  bind('rename',()=>run({k:'name',name:$('#nick').value}));
  bind('friends',team);bind('openMine',()=>location.hash='');bind('myMine',()=>location.hash='room='+saved);
  bind('copy',async()=>{
   try{await navigator.clipboard.writeText(location.href);$('#copy').textContent='コピーしました'}
   catch{$('#addr').select();flash('リンクを選択しました。コピーしてください。')}
  });
  bind('newMine',async()=>{
   const b=$('#newMine');b.disabled=true;
   try{
    const r=await requestGame('rooms',{});
    if(!r.room)throw Error();
    save('mine.ownRoom',r.room);
    if(b.isConnected&&dlg.open)location.hash='room='+r.room;
   }catch{flash('少し待ってからもう一度お試しください。')}
   finally{b.disabled=false}
  });
 }
 let lastMap='';
 function map(){
  const {p,l}=state;
  lastMap=[p.f,l.cleared,l.door].join('/');
  popup('map','共同鉱山の地図',hint('地下 '+fmt(p.f*10)+' m　全員でこの階を掘っています。')+
   Expedition.chests()+
   '<p>'+Mine.place(p.f)+'　'+l.cleared+' / 35マス</p><div class="oreMap" aria-label="現在の階の様子"></div>'+
   note('水色は採掘済み、黄色は今掘れる岩。開通すると全員で次の階に進みます。')+
   note(Mine.rule(p.f))+btn('roster','仲間に合流',true)+btn('own','貸切で自由に階を選ぶ'));
  for(let i=0;i<35;i++)$('.oreMap').append(node('i',!l.hp[i]?'gone':Mine.ok(l,i)?'ready':''));
  bind('door',()=>Expedition.chest());bind('roster',()=>open('people'));bind('own',switcher);
 }
 function paint(){
  const live=state?.community;
  $('#crew').hidden=$('#chatter').hidden=!live;
  if(!live)return;
  $('#mineMode').textContent=room?'貸切鉱山で採掘中':'招待なしで誰でも参加';
  $('#mineSwitch').textContent=room?'共同へ戻る':'貸切で掘る';
  const m=visible().filter(n=>n.type!=='join'||n.uid!==state.p.id).at(-1);
  $('#bulletin').textContent=m?(m.type==='depth'?m.text:m.nick+(isPost(m)?'　':'さんが')+m.text):room?'貸切リンクで仲間を招待できます':state.players>1?'仲間に声をかけよう':'次に来た人もここで一緒に掘れます';
  $('#chatter').classList.toggle('discovery',m?.type==='rare');
 }
 function receive(s,a){
  if(s.feed)feed=s.feed;
  if(a.k==='report'&&!s.err){
   sentReports.add(a.post);
   if(dlg.open&&pop==='report')open('chat');
  }
  if(a.k==='chat'&&!s.err&&a.type==='text'&&draft.trim()===a.text){draft='';if($('#say'))$('#say').value=''}
  if(active('chat')&&(s.feed||a.k==='report'))updateLog(a.k==='chat');
  if(active('people'))roster();
  if(s.ranks)showRanks(s.ranks);
  if(dlg.open&&pop==='miners')$('#modTitle').textContent=(room?'貸切鉱山':'共同鉱山')+'　'+s.players+'人';
  if(dlg.open&&pop==='map'&&s.unified&&a.k==='view'&&$('.oreMap')&&lastMap!==[s.p.f,s.l.cleared,s.l.door].join('/')){
   const top=dlg.scrollTop,focus=document.activeElement.id;map();dlg.scrollTop=top;
   if(focus)document.getElementById(focus)?.focus({preventScroll:true});
  }
 }
 const people=()=>open('people'),ranks=()=>open('ranks');
 bind('chatter',()=>open('chat'));bind('crewInfo',people);
 bind('mineSwitch',()=>room?location.hash='':switcher());
 const links=()=>'<div class="crewTabs"><button id="seeChat">チャット</button><button id="seePals">参加者</button><button id="seeRanks">貢献度</button></div>';
 const bindLinks=()=>{bind('seeChat',()=>open('chat'));bind('seePals',people);bind('seeRanks',ranks)};
 if('mediaSession' in navigator&&window.MediaMetadata){
  const setArt=()=>{try{
   navigator.mediaSession.metadata=new MediaMetadata({title:'みんなで採掘',artist:'パレあそび',artwork:[192,512].map(n=>({src:'/assets/pareasobi-'+n+'.png',type:'image/png',sizes:n+'x'+n}))});
  }catch{}};
  setArt();mixer.song.addEventListener('play',setArt);
 }
 if(state){receive(state,{});paint()}
 return {watch:()=>active('ranks')?{watchRanks:true,period,sort}:null,
  markers:(time,f)=>feed.items.filter(m=>m.pin&&m.pin.f===f&&time-m.at<20000&&!muted.has(m.uid)&&!sentReports.has(m.id)).slice(-5),
  isMuted:uid=>muted.has(uid),revision:()=>feed.rev,receive,paint,people,ranks,map,switcher,links,bindLinks};
})();
