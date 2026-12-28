/* Private tables. Solo progress stays in the underlying board. */
(()=>{
const box=document.createElement('dialog');
box.id='tableRoom';box.setAttribute('aria-label','オンライン対戦');document.body.append(box);
const flag=['ベリー','ソーダ','レモン','ミント'];
const valid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
let socket,room='',s,phase='',board,canvas,context,offset=0,selected=-1,pending=0,attempts=0,lastMsg=0;
let connecting=false,timer,beat,retry,exiting=false,frameId,round=0,roundEnd=0;
const clock=()=>performance.now()+offset;
const link=()=>location.origin+location.pathname+'#match='+room;
const send=a=>{if(socket?.readyState===1){socket.send(JSON.stringify({a}));return true}return false};
function submit(k,i){
 if(!s||pending||connecting)return;
 if(send({k,i,step:s.moves.length,round:s.round}))pending=performance.now();
}
function stop(){
 clearTimeout(retry);clearInterval(timer);clearInterval(beat);cancelAnimationFrame(frameId);
 const old=socket;socket=null;if(old)old.close();
 clearTimeout(fallTimer);fallKey='';clearTimeout(stampTimer);stampTime=0;awardRound=-1;film=null;
 s=null;board=null;room='';round=0;pending=attempts=0;phase='';exiting=connecting=false
}
function leave(){
 send({k:'leave'});stop();box.close();
 if(location.hash.startsWith('#match='))history.replaceState(history.state,'',location.pathname+location.search);
 $('#online').focus({preventScroll:true})
}
function askExit(){
 if(exiting){exiting=false;$('#confirmOut').hidden=true;return}
 if(!s||s.phase!=='run')return leave();
 exiting=true;$('#confirmOut').hidden=false;$('#stayIn').focus();
}
box.oncancel=e=>{e.preventDefault();if($('#stickers')&&!$('#stickers').hidden)return toggleStamps(false);if(film)return stopFilm();askExit()};
function show(html){
 box.innerHTML=html;box.scrollTop=0;
 if(!box.open)box.showModal();
 bind('leaveTable',askExit);
}
function setup(){
 if(game.running||cutoff||playingBack){toast('今のプレイが終わってから開いてね');return}
 if(dlg.open)dlg.close();
 show('<h2>オンライン対戦</h2><p class="subtitle">2〜4人で遊ぶ招待制の部屋</p>'+
 '<button id="relayRoom" class="modeCard"><b>リレー対戦</b><span>1つの塔から交代でおやつを抜こう。落とした人か20秒以内に抜けなかった人が負け。</span></button>'+
 '<button id="raceRoom" class="modeCard"><b>リアルタイム対戦</b><span>同じ配置で同時にスタート。30秒で多く取った人が勝ち。落とすと0個。途中で確保もできます。</span></button>'+
 '<label for="roomLink">招待された人はこちら</label><input id="roomLink" placeholder="招待リンクを貼り付け" autocomplete="off">'+
 btn('joinTable','部屋に入る',true)+'<div role="status" id="roomError"></div>'+menuStats()+btn('leaveTable','戻る'));
 bind('relayRoom',()=>create('relay'));bind('raceRoom',()=>create('race'));
 bind('joinTable',()=>{
  const code=$('#roomLink').value.trim().split('#match=').pop();
  if(valid.test(code))enter(code);else $('#roomError').textContent='招待リンクを確認してね。'
 });
 $('#roomLink').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#joinTable').click()}
}
async function create(kind){
 const err=$('#roomError');err.textContent='部屋を作成中…';
 const buttons=$$('#tableRoom .modeCard');buttons.forEach(b=>b.disabled=true);
 try{
  const res=await requestGame('match',{kind});
  if(!err.isConnected||!box.open)return;
  if(valid.test(res.room))return enter(res.room);
  err.textContent=res.error||'作成できませんでした。'
 }catch{err.textContent='通信できません。もう一度お試しください。'}
 buttons.forEach(b=>b.disabled=false)
}
function error(text){
 stop();show('<h2>対戦に接続できません</h2><p id="roomError"></p>'+btn('leaveTable','戻る'));
 $('#roomError').textContent=text
}
function enter(id){
 if(room||game.running||cutoff||playingBack)return toast('今のプレイが終わってから開いてね');
 if(dlg.open)dlg.close();
 stop();room=id;
 history.replaceState(history.state,'',location.pathname+location.search+'#match='+room);
 show('<h2>オンライン対戦</h2><p id="connection">部屋に接続中…</p>'+btn('leaveTable','戻る'));
 connect();
 timer=setInterval(tick,100);
 beat=setInterval(()=>{if(!room)return;if(performance.now()-lastMsg>19000)socket?.close();else send({k:'sync'})},8000);
}
function connect(){
 clearTimeout(retry);connecting=true;pending=0;lastMsg=performance.now();
 if($('#connection'))$('#connection').textContent=attempts?'再接続しています…':'接続中…';
 const ws=socket=new WebSocket(endpoint.replace('https:','wss:')+'match?room='+room);
 ws.onopen=()=>{if(socket===ws)ws.send(JSON.stringify({key:identity,a:{k:'join'}}))};
 ws.onmessage=e=>{
  if(socket!==ws)return;
  lastMsg=performance.now();
  const msg=JSON.parse(e.data);
  if(msg.denied)return error(msg.denied);
  if(msg.retry){pending=0;send({k:'sync'});return}
  if(msg.me<0)return error('この部屋には参加できません。');
  attempts=0;connecting=false;
  if(msg.ack)pending=0;
  offset=msg.now-performance.now();
  s=msg;render();
 };
 ws.onclose=e=>{
  if(socket!==ws)return;
  if(e.code===4001)return error('別のタブでこの部屋を開きました。');
  if(e.code===4004||++attempts>4)return error('部屋の期限が切れたか通信が切れました。招待リンクと接続を確認してね。');
  connecting=true;
  if($('#connection'))$('#connection').textContent='再接続しています…';
  retry=setTimeout(connect,Math.min(4000,attempts*800))
 }
}
const stamps=['すごい！','危ない！','もう一回！','笑'];
const medals=['初勝利','3連勝','4人対戦で勝利','残り1秒で確保','リレーで合計20個'];
const medalKey='pudding.table.medals';
const earned=()=>medals.map((_,i)=>read(medalKey,[])?.[i]===true);
let fallTimer,fallKey='',watch=-1,highlightMove,film,stampTime=0,stampTimer,viewId=-1,prizes=[],awardRound=-1;
const name=i=>flag[s.seats[i]?.color??i];
const total=()=>s.seats.reduce((n,p)=>n+p.points,0);
const race=()=>s.kind==='race';
const present=()=>s.seats.filter(p=>p.online);
const series=()=>s.length>1?s.gameNo+'／'+s.length+'本目':'';
function menuStats(){
 const list=earned();
 return '<details id="medals"><summary>対戦実績　'+list.filter(Boolean).length+'／5</summary>'+
  medals.map((m,i)=>'<div>'+(list[i]?'★ 達成　':'☆ 未達成　')+m+'</div>').join('')+'<small>このブラウザに記録します</small></details>'
}
function trophy(){
 if(awardRound===s.round)return;
 const list=earned();prizes=[];
 for(const i of s.seats[s.me].badges||[])if(!list[i]){list[i]=true;prizes.push(medals[i])}
 if(prizes.length)save(medalKey,list);
 awardRound=s.round
}
function header(){
 return '<div class="tableHead"><h2>'+(race()?'リアルタイム対戦':'リレー対戦')+'</h2>'+
 '<button id="emote" aria-expanded="false" aria-controls="stickers">スタンプ</button><button id="leaveTable">退出</button>'+
 '<div id="stickers" hidden>'+stamps.map((label,i)=>'<button data-emote="'+i+'">'+label+'</button>').join('')+'</div>'+
 '<div id="bubble" role="status" hidden></div></div>'
}
function toggleStamps(on){
 $('#stickers').hidden=!on;$('#emote').setAttribute('aria-expanded',String(on))
}
function stampUI(){
 bind('emote',()=>toggleStamps($('#stickers').hidden));
 for(const b of $$('[data-emote]'))b.onclick=()=>{
  toggleStamps(false);$('#emote').focus({preventScroll:true});
  if(!pending)submit('stamp',+b.dataset.emote)
 }
}
box.addEventListener('pointerdown',e=>{if($('#stickers')&&!e.target.closest('.tableHead'))toggleStamps(false)});
function receiveStamp(){
 const a=s.stamp;
 if(!a||a.time<=stampTime||!s.seats[a.seat])return;
 stampTime=a.time;
 const b=$('#bubble');b.hidden=false;b.textContent=name(a.seat)+'　'+stamps[a.i];b.className='seat'+s.seats[a.seat].color;
 clearTimeout(stampTimer);stampTimer=setTimeout(()=>b.hidden=true,2100)
}
function layout(lobby){
 const host=s.seats.findIndex(p=>p.online)===s.me;
 if(lobby)return '<p id="rule"></p><label for="tableLink">友達にリンクを送ろう</label><input readonly id="tableLink">'+
 '<div class="duobtn">'+btn('copyLink','コピー')+(navigator.share?btn('shareLink','共有'):'')+'</div>'+
 '<fieldset id="sets" '+(host?'':'hidden')+'><legend>勝負の回数</legend>'+[1,3,5].map(n=>'<label><input type="radio" name="sets" value="'+n+'" '+(n===1?'checked':'')+'>'+n+'本</label>').join('')+'</fieldset>'+
 '<p id="setRule">3本・5本勝負は全試合の勝ち数で決定。人数が変わると仕切り直しです。</p>'+btn('startTable','スタート',true);
 return '<div class="boardArea"><canvas id="battle" width="840" height="956" tabindex="0" aria-label="おやつをタップ。矢印キーで選びEnterで抜く"></canvas>'+
 '<strong id="signal" hidden></strong><div id="banner" hidden></div><div id="podium" hidden></div></div>'+
 '<div id="controls"><strong id="whose" role="status"></strong><span id="leftTime"></span></div>'+
 (phase==='end'?'<div id="againBar"><button id="againTable" class="btn main">もう一度対戦</button><button id="showFilm">3手を見る</button></div>':
 race()?btn('bankTable','確保',true):'<div id="historyBar"></div>')
}
function mount(lobby){
 cancelAnimationFrame(frameId);phase=s.phase;exiting=false;film=null;
 if(round!==s.round){round=s.round;board=null;selected=-1;pending=0;watch=viewId=-1;highlightMove=null}
 show(header()+'<div id="seats"></div><div id="connection" role="status"></div>'+layout(lobby)+
 '<div id="confirmOut" hidden>退出すると未確保の得点を失い、リレーでは負けになります。'+btn('stayIn','対戦に戻る',true)+btn('quitNow','退出する')+'</div>');
 stampUI();bind('stayIn',askExit);bind('quitNow',leave);
 if(lobby){
  $('#rule').textContent=race()?'同じ塔から30秒で多く取ろう。落下は0個。途中で確保するか最後まで守れば自動で確保。全員0個なら引き分け。':'順番に1手ずつ。プリンを落とすか20秒以内に抜けないと負け。ほかの人は全員勝ち。';
  $('#tableLink').value=link();
  bind('copyLink',async()=>{const b=$('#copyLink');try{await navigator.clipboard.writeText(link());b.textContent='コピー済み'}catch{if(b.isConnected){$('#tableLink').select();b.textContent=document.execCommand('copy')?'コピー済み':'選択中'}}});
  bind('shareLink',()=>navigator.share({title:'プリンだけは落とすな！',url:link()}).catch(()=>{}));
  bind('startTable',()=>submit('start',+$('#sets input:checked').value));return
 }
 canvas=$('#battle');context=canvas.getContext('2d');context.scale(2,2);
 canvas.onpointerdown=e=>{if(e.button===0&&canAct()){const b=hit(e);if(b)take(b.id);canvas.focus({preventScroll:true})}};
 canvas.onpointermove=e=>{if(e.pointerType==='mouse'&&canAct())selected=hit(e)?.id??-1};
 canvas.onpointerleave=()=>selected=-1;
 canvas.onkeydown=e=>{if(canAct())keyMove(e)};
 bind('bankTable',()=>{
  if(canAct())submit('bank');
  else if(watch>=0){const ids=available();watch=ids[(ids.indexOf(watch)+1)%ids.length]??-1;render()}
 });
 bind('againTable',()=>submit(s.seats[s.me].ready?'cancel':'again'));
 bind('showFilm',()=>film?stopFilm():startFilm());
 frameId=requestAnimationFrame(animate);
 if(phase==='run')canvas.focus({preventScroll:true})
}
const available=()=>s.boards?s.seats.flatMap((p,i)=>!p.status&&i!==s.me?[i]:[]):[];
function render(){
 const lobby=s.phase==='lobby',fresh=s.phase!==phase||round!==s.round;
 if(fresh)mount(lobby);
 $('#connection').textContent=s.error||'';
 $('#emote').hidden=!s.version;receiveStamp();
 const live=available();
 // Show the decisive pull before moving the camera to a different tower.
 const fell=phase==='run'&&race()&&viewId>=0&&s.seats[viewId]?.status==='fell';
 const key=s.round+'-'+viewId;
 if(!fell){clearTimeout(fallTimer);fallTimer=null}
 if(fell&&fallKey!==key&&s.boards?.[viewId]){
  fallKey=key;
  updateBoard(viewId,s.boards[viewId]);
  fallTimer=setTimeout(()=>{fallTimer=null;if(phase==='run')render()},1350);
 }
 if(fallTimer){tick();return}
 if(!live.includes(watch))watch=live[0]??-1;
 const seatHTML=s.seats.map((p,i)=>{
  const watching=watch===i,active=!race()&&phase==='run'&&i===s.turn;
  const status=p.ready&&p.online?'再戦希望':({fell:'落下',bank:'確保',left:'退出',idle:'未操作',timeout:'時間切れ'})[p.status];
  const who=i===s.me?'あなた':lobby?i===0?'主催':'参加中':'';
  return '<div class="seat seat'+(p.color??i)+(i===s.me?' mine':'')+(active||watching?' turn':'')+'"><b>'+name(i)+'</b><span>'+
   (p.online||phase==='end'?(lobby?who:(i===s.me&&status?'自分 ':'')+p.points+'個'):'通信待ち')+'</span><small>'+(watching?'観戦中':status||(!lobby?who:''))+'</small></div>'
 }).join('');
 if($('#seats').innerHTML!==seatHTML)$('#seats').innerHTML=seatHTML;
 if(lobby){
  const b=$('#startTable'),count=present().length,host=s.seats.findIndex(p=>p.online)===s.me;
  $('#sets').hidden=!host||!s.version;$('#setRule').hidden=!s.version;
  b.disabled=!host||count<2;
  b.textContent=!host?'開始を待っています':count<2?'あと1人でスタートできます':count+'人でスタート';
  return
 }
 if(phase==='end'){
  if(fresh){trophy();stopFilm()}
  rematchUI();return
 }
 updateBoard(watch>=0?watch:s.me,watch>=0?s.boards[watch]:s.moves);
 if(!race()){
  const next=(s.turn+1)%s.seats.length;
  const last=s.history?.at(-1);
  $('#historyBar').textContent=[series(),last?name(last.seat)+'が'+last.gain+'個獲得！':'','次は'+name(next)].filter(Boolean).join('　')
 }
 tick()
}
function tower(){return Oven.tower(s.seed,s.seed%8,1.4)}
function lit(id){
 const b=board.blocks[id];if(!b)return;
 highlightMove={x:b.x,y:b.y,start:performance.now()};board.take(id);selected=-1
}
function updateBoard(id,m){
 if(!board||viewId!==id||board.moves.length>m.length||board.moves.some((x,i)=>x!==m[i])||m.length>board.moves.length+1){
  board=tower();board.replay(m);viewId=id;selected=-1;highlightMove=null
 }else if(m.length===board.moves.length+1){
  while(board.running)board.tick();
  lit(m.at(-1));mixer.play('light')
 }
}
function result(){
 const players=s.seats.map((p,i)=>({...p,i})),loser=players.find(p=>p.status);
 const best=Math.max(...players.map(p=>p.points));
 const leaders=players.filter(p=>p.points===best&&best>0&&p.status==='bank');
 const outcome=race()?(!best?'全員0個で引き分け！':leaders.length>1?best+'個で同点！':name(leaders[0]?.i)+'が'+best+'個で勝利！'):
  s.reason==='clear'?'全員で取り切った！':loser?name(loser.i)+({timeout:'が時間切れ',left:'が退出',fell:'が落下'})[s.reason]+'で負け':'対戦終了';
 $('#whose').textContent=outcome;
 $('#leftTime').textContent=race()?'':'合計 '+total()+'個';
 const score=p=>race()?p.points:+p.won;
 players.sort((a,b)=>score(b)-score(a));
 const ranks=players.map(p=>players.findIndex(q=>score(q)===score(p))+1);
 const draw=race()&&(best===0||leaders.length>1);
 let heading=draw?'引き分け':race()?'おやつ王':s.reason==='clear'?'全員クリア！':'リレー結果';
 const seriesTop=Math.max(...players.map(p=>p.series||0));
 const top=players.filter(p=>p.series===seriesTop);
 if(s.length>1&&s.gameNo===s.length)heading='総合 '+(top.length===1?name(top[0].i)+'が優勝！':'同点 '+top.map(p=>name(p.i)).join('・'));
 const html='<div class="prizeTitle">'+series()+' '+heading+'</div><div class="steps">'+players.map((p,i)=>
  '<div class="step seat'+p.color+(p.i===s.me?' mine':'')+'" style="--place:'+ranks[i]+'">'+
  '<strong>'+(draw&&best===0?'同点':ranks[i]+'位')+'</strong><b>'+name(p.i)+'</b><span>'+p.points+'個</span></div>').join('')+
  '</div><div class="standing">'+players.map(p=>'<div><b>'+name(p.i)+(p.i===s.me?'（自分）':'')+'</b>'+
  (s.length>1?'<span>今回 '+p.series+'勝</span>':'')+'<span>通算 '+p.wins+'勝</span><span>'+(p.streak>=2?p.streak+'連勝':'')+'</span></div>').join('')+
  '</div>'+(prizes.length?'<div class="awards">★ '+prizes.join('・')+'</div>':'');
 const pod=$('#podium');pod.innerHTML=html;pod.hidden=false;pod.scrollTop=0;
 if(race()&&s.boards)for(const [i,step] of [...pod.querySelectorAll('.step')].entries()){
  const player=players[i],moves=s.boards[player.i];
  if(!moves?.length)continue;
  const b=document.createElement('button');
  b.className='filmPlayer';b.textContent='▶ '+name(player.i);
  b.setAttribute('aria-label',name(player.i)+'の最後の'+Math.min(3,moves.length)+'手を再生');
  b.onclick=()=>{startFilm({moves,id:player.i});$('#showFilm').focus({preventScroll:true})};
  step.querySelector('b').replaceWith(b)
 }
 if(!draw){
  const king=document.createElement('canvas');king.width=240;king.height=192;king.className='king';pod.querySelector('.steps').prepend(king);
  if(race())king.style.left=(50/players.length)+'%';
  const prev=c,prevGame=game;
  try{game={lost:false};c=king.getContext('2d');c.translate(120,122);c.scale(1.8,1.8);pudding({a:0},400)}finally{c=prev;game=prevGame}
 }
}
function rematchUI(){
 const b=$('#againTable'),all=present(),ready=all.filter(p=>p.ready).length,mine=s.seats[s.me].ready;
 b.disabled=all.length<2&&!mine;
 b.textContent=b.disabled?'相手を待っています':(mine?'再戦を取り消す':s.gameNo<s.length&&all.length===s.seats.length?'次の対戦へ':'もう一度対戦')+' '+ready+'/'+all.length;
 if(!s.version&&mine)b.disabled=true;
}
function footage(){
 if(!race())return {moves:s.moves,id:-1};
 const boards=s.boards||[];
 const id=s.seats[s.me].status==='fell'?s.me:s.seats.findIndex((p,i)=>p.status==='fell'&&boards[i]?.length);
 const winner=s.seats.findIndex((p,i)=>p.won&&boards[i]?.length);
 const target=id>=0?id:winner>=0?winner:boards.findIndex(m=>m.length);
 return {moves:boards[target]||s.moves,id:target<0?s.me:target}
}
function stopFilm(){
 film=null;board=null;highlightMove=null;$('#banner').hidden=true;
 const b=$('#showFilm'),n=footage().moves.length;
 b.hidden=!n;b.textContent='最後の'+Math.min(3,n)+'手';result()
}
function startFilm({moves,id}=footage()){
 const pos=Math.max(0,moves.length-3);
 board=tower();board.replay(moves.slice(0,pos));selected=-1;
 cancelAnimationFrame(frameId);frameId=requestAnimationFrame(animate);
 film={moves,id,pos,next:performance.now()+400};
 $('#podium').hidden=true;$('#banner').hidden=false;
 $('#banner').textContent='スロー再生';$('#showFilm').textContent='結果へ';
}
function stepFilm(t){
 if(board.running||t<film.next)return;
 if(film.done)return stopFilm();
 if(film.pos>=film.moves.length){
  film.done=true;film.next=t+1300;return
 }
 const h=s.history?.[film.pos];
 $('#banner').textContent='スロー　'+name(h?.seat??film.id)+'　'+(film.pos+1)+'手目';
 lit(film.moves[film.pos++]);film.next=t+1150
}
function canAct(){
 return phase==='run'&&!connecting&&!pending&&!exiting&&!board?.running&&clock()>=s.start&&clock()<s.end&&
  !s.seats[s.me].status&&(race()||s.turn===s.me)
}
function tick(){
 if(pending&&performance.now()-pending>4500){pending=0;socket?.close()}
 if(phase!=='run')return;
 const now=clock(),left=Math.max(0,Math.ceil((s.end-now)/1000)),wait=Math.ceil((s.start-now)/1000);
 if(!left&&roundEnd!==s.end){roundEnd=s.end;send({k:'sync'})}
 const me=s.seats[s.me],bank=$('#bankTable');
 const line=fallTimer?name(viewId)+'が落下！':wait>0?'準備してね':!left?'判定中…':board?.running&&watch<0?'塔が揺れています…':!race()?(s.me===s.turn?'あなたの番！':name(s.turn)+'の番'):
  watch>=0?name(watch)+'を観戦中':me.status==='fell'?'落下！':me.status?'確保済み！':'おやつを抜こう！';
 canvas.setAttribute('aria-busy',String(!!board?.running));
 const text=(race()&&series()?series()+'　':'')+line;
 if($('#whose').textContent!==text)$('#whose').textContent=text;
 $('#leftTime').textContent=wait>0?'':left+'秒';$('#leftTime').classList.toggle('urgent',left<=5);
 const signal=$('#signal');signal.hidden=wait<=0;signal.textContent=wait;
 if(bank){
  const more=!fallTimer&&available().length>1;
  bank.disabled=fallTimer?true:watch>=0?!more:!canAct()||!me.points;
  bank.textContent=me.status?(me.status==='fell'?'落下':'確保済み')+(more?'　次の人を観戦 →':'　結果を待とう'):me.points?me.points+'個で確保':'おやつを確保'
 }
}
function hit(e){
 const [x,y]=point(e,canvas,420,478);
 return board.blocks.findLast(b=>{
  const dx=x-b.x,dy=y-b.y,sn=Math.sin(b.a),cs=Math.cos(b.a);
  return !b.dead&&b.type>=0&&Math.abs(dx*cs+dy*sn)<=b.w/2&&Math.abs(dy*cs-dx*sn)<=b.h/2
 })
}
function take(i){
 if(!canAct())return;
 if(board.blocks[i].tag==='lock'){$('#connection').textContent='鍵つきは直接抜けません';return}
 submit('take',i)
}
function keyMove(e){
 const dirs={ArrowDown:[0,1],ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
 if(e.key==='Enter'||e.key===' '){e.preventDefault();if(selected>=0&&!e.repeat)take(selected);return}
 if(!dirs[e.key])return;
 e.preventDefault();const [u,v]=dirs[e.key],b=board.blocks[selected];
 const rows=board.blocks.filter(z=>!z.dead&&z.type>=0&&z.tag!=='lock');
 if(!b){selected=rows[0]?.id??-1;return}
 let best=Infinity;
 for(const z of rows){let x=z.x-b.x,y=z.y-b.y,d=x*u+y*v,f=d+Math.abs(x*v-y*u)*2;if(d>6&&f<best){best=f;selected=z.id}}
}
let last=0;
function animate(t){
 if(!box.open)return;
 if(film)stepFilm(t);
 if(!board)return;
 if((board.running&&(!film||t-last>=28))||t-last>48){
  let steps=Math.min(170,Math.max(1,Math.round((t-last)*(film ? .032 : .18))));
  if(!film&&highlightMove&&t-highlightMove.start>1000)steps=170;
  while(steps--&&board.running)board.tick();
  const prior=[game,c,highlight,mode,burst,fx];
  try{game=board;highlight=selected;mode='match';burst=0;fx=[];draw(t,context)}
  finally{[game,c,highlight,mode,burst,fx]=prior}
  if(highlightMove){
   const age=t-highlightMove.start;
   if(age>950)highlightMove=null;
   else{
    context.save();context.beginPath();context.arc(highlightMove.x,highlightMove.y,quiet?26:20+age*.023,0,Math.PI*2);
    context.globalAlpha=Math.min(1,(950-age)/360);context.strokeStyle='#aa4931';context.lineWidth=8;context.stroke();
    context.strokeStyle='#fff780';context.lineWidth=5;context.stroke();context.restore()
   }
  }
  last=t
 }
 frameId=requestAnimationFrame(animate)
}
function readLink(){
 if(!location.hash.startsWith('#match='))return;
 const id=location.hash.slice(7);
 if(!valid.test(id))return toast('招待リンクを確認してね。');
 if(!room)enter(id);
 else if(room!==id){history.replaceState(history.state,'',link());if($('#connection'))$('#connection').textContent='別の部屋に入るにはいったん退出してください。'}
}
bind('online',setup);addEventListener('hashchange',readLink);readLink();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)send({k:'sync'})})
})();
