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
box.oncancel=e=>{e.preventDefault();askExit()};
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
 btn('joinTable','部屋に入る',true)+'<div role="status" id="roomError"></div>'+btn('leaveTable','戻る'));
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
function render(){
 const relay=s.kind==='relay',lobby=s.phase==='lobby';
 if(s.phase!==phase||round!==s.round){
  cancelAnimationFrame(frameId);phase=s.phase;exiting=false;
  if(round!==s.round){round=s.round;board=null;selected=-1;pending=0}
  let content=lobby?'<p id="rule"></p><label for="tableLink">友達にリンクを送ろう</label><input readonly id="tableLink">'+
   '<div class="duobtn">'+btn('copyLink','コピー')+(navigator.share?btn('shareLink','共有'):'')+'</div>'+btn('startTable','スタート',true):
   '<div class="boardArea"><canvas id="battle" width="840" height="956" tabindex="0" aria-label="おやつをタップ。矢印キーで選びEnterで抜く"></canvas><strong id="signal" hidden></strong></div>'+
   '<div id="controls"><strong id="whose" role="status"></strong><span id="leftTime"></span></div>'+
   (phase==='end'?btn('againTable','もう一度対戦',true):relay?'':btn('bankTable','確保',true));
  show('<div class="tableHead"><h2>'+(relay?'リレー対戦':'リアルタイム対戦')+'</h2><button id="leaveTable">退出</button></div>'+
   '<div id="seats"></div><div id="connection" role="status"></div>'+content+
   '<div id="confirmOut" hidden>退出すると未確保の得点を失い、リレーでは負けになります。'+btn('stayIn','対戦に戻る',true)+btn('quitNow','退出する')+'</div>');
  bind('stayIn',askExit);bind('quitNow',leave);
  if(lobby){
   $('#rule').textContent=relay?'順番に1手ずつ。20秒以内に抜いてね。プリンを落とすか時間切れで負け。':'同じ塔から30秒で多く取ろう。落とせば0個。途中で確保するか、最後まで守れば自動で確保。';
   $('#tableLink').value=link();
   bind('copyLink',async()=>{const b=$('#copyLink');try{await navigator.clipboard.writeText(link());b.textContent='コピー済み'}catch{if(b.isConnected){$('#tableLink').select();b.textContent=document.execCommand('copy')?'コピー済み':'選択中'}}});
   bind('shareLink',()=>navigator.share({title:'プリンだけは落とすな！',url:link()}).catch(()=>{}));
   bind('startTable',()=>submit('start'))
  }else{
   canvas=$('#battle');context=canvas.getContext('2d');context.scale(2,2);
   canvas.onpointerdown=e=>{if(e.button===0){const b=hit(e);if(b)take(b.id);canvas.focus({preventScroll:true})}};
   canvas.onpointermove=e=>{if(e.pointerType==='mouse')selected=hit(e)?.id??-1};
   canvas.onpointerleave=()=>selected=-1;
   canvas.onkeydown=keyMove;
   bind('bankTable',()=>{if(canAct())submit('bank')});bind('againTable',()=>submit('again'));
   frameId=requestAnimationFrame(animate);
   if(phase==='run')canvas.focus({preventScroll:true})
  }
 }
 $('#connection').textContent=s.error||'';
 $('#seats').innerHTML=s.seats.map((p,i)=>'<div class="seat seat'+i+(i===s.me?' mine':'')+(relay&&phase==='run'&&i===s.turn?' turn':'')+'"><b>'+flag[i]+'</b><span>'+(p.online||phase==='end'?(lobby?(i===s.me?'あなた':i===0?'主催':'参加中'):p.points+'個'):'通信待ち')+'</span><small>'+(p.ready?'再戦希望':({fell:'落下',bank:'確保',left:'退出',timeout:'時間切れ'})[p.status]||(i===s.me&&!lobby?'あなた':''))+'</small></div>').join('');
 if(lobby){
  const b=$('#startTable'),count=s.seats.filter(x=>x.online).length;
  const host=s.seats.findIndex(p=>p.online)===s.me;
  b.disabled=!host||count<2;
  b.textContent=!host?'開始を待っています':count<2?'あと1人でスタートできます':count+'人でスタート';
  return
 }
 const m=s.moves;
 if(!board||board.moves.length>m.length||board.moves.some((x,i)=>x!==m[i])||m.length>board.moves.length+1){
  board=Oven.tower(s.seed,s.seed%8,1.4);board.replay(m)
 }else if(m.length===board.moves.length+1){
  while(board.running)board.tick();
  board.take(m.at(-1));selected=-1;mixer.play('light')
 }
 if(phase==='end'){
  const loser=s.seats.findIndex(p=>p.status);
  const contenders=s.seats.filter(p=>p.status==='bank'),best=Math.max(0,...contenders.map(p=>p.points));
  const wins=s.seats.flatMap((p,i)=>p.status==='bank'&&p.points===best?[flag[i]]:[]);
  const outcome=relay?(s.reason==='clear'?'全員で取り切った！':loser<0?'対戦終了':flag[loser]+({timeout:'が時間切れ',left:'が退出',fell:'が落下'})[s.reason]+'で負け'):
   !wins.length?'全員0個！':wins.length>1?best+'個で同点！':wins[0]+'が'+best+'個で勝利！';
  $('#whose').textContent=outcome;
  $('#leftTime').textContent=relay?'合計 '+s.seats.reduce((n,p)=>n+p.points,0)+'個':'';
  const b=$('#againTable');b.disabled=s.seats[s.me].ready;
  if(s.seats.filter(p=>p.online).length<2){b.disabled=true;b.textContent='相手の参加を待っています'}
  else b.textContent=b.disabled?'みんなの再戦を待っています':'もう一度対戦';
 }
 tick()
}
function canAct(){
 return phase==='run'&&!connecting&&!pending&&!exiting&&!board?.running&&clock()>=s.start&&clock()<s.end&&
  !s.seats[s.me].status&&(s.kind==='race'||s.turn===s.me)
}
function tick(){
 if(pending&&performance.now()-pending>4500){pending=0;socket?.close()}
 if(phase!=='run')return;
 const now=clock(),left=Math.max(0,Math.ceil((s.end-now)/1000)),wait=Math.ceil((s.start-now)/1000);
 if(!left&&roundEnd!==s.end){roundEnd=s.end;send({k:'sync'})}
 const me=s.seats[s.me],bank=$('#bankTable');
 const line=wait>0?'準備してね':!left?'判定中…':s.kind==='relay'?(s.me===s.turn?'あなたの番！':flag[s.turn]+'の番'):
   me.status==='fell'?'落下！ 結果を待とう':me.status?'確保済み！':'おやつを抜こう！';
 if($('#whose').textContent!==line)$('#whose').textContent=line;
 $('#leftTime').textContent=wait>0?'':left+'秒';$('#leftTime').classList.toggle('urgent',left<=5);
 const signal=$('#signal');signal.hidden=wait<=0;signal.textContent=wait;
 if(bank){bank.disabled=!canAct()||!me.points;bank.textContent=me.status?'ほかの人を待っています':me.points?me.points+'個で確保':'おやつを確保'}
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
 if(!board||!box.open)return;
 if(board.running||t-last>48){
  let steps=Math.min(10,Math.max(1,Math.round((t-last)*.18)));
  while(steps--&&board.running)board.tick();
  const prior=[game,c,highlight,mode,burst,fx];
  try{game=board;highlight=selected;mode='match';burst=0;fx=[];draw(t,context)}
  finally{[game,c,highlight,mode,burst,fx]=prior}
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
