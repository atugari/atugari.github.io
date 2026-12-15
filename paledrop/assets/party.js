// PaleDrop • shared rooms. WebSocket messages carry inputs, never client scores.
window.makeParty = function makeParty(api) {
  const {root, sound, clear} = api;
  const find = s=>root.querySelector(s);
  const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn = (id,label,cls='',disabled=false)=>`<button class="pbtn ${cls}" data-p="${id}" ${disabled?'disabled':''}>${label}</button>`;
  const unpack = str=>str.match(/.{10}/g).map(row=>Array.from(row,c=>c==='.'?null:c));
  const linkCode = new URLSearchParams(location.hash.slice(1)).get('room')||new URLSearchParams(location.search).get('room')||'';
  const sessionKey='paledrop.party.session';
  const save = obj=>{try{if(obj)sessionStorage.setItem(sessionKey,JSON.stringify(obj));else sessionStorage.removeItem(sessionKey)}catch{}};
  const read = ()=>{try{return JSON.parse(sessionStorage.getItem(sessionKey))}catch{return null}};
  const storedName=()=>{try{return localStorage.getItem('paledrop.nickname')||api.name()}catch{return api.name()}};
  let qrLink='', qrImage='', room, me, session, sock, retry, heartbeat, lastReceive, retryAt=0, view='', disconnected=false;
  let role='play', code='', nickname='', data, game, hud, board, seq=0, pending=[], countMark, locked=false;
  let camera='all', picks=[], autoAt=0, rows=new Map(), demo=null, toastTimer, wake, resized;
  const self=()=>room?.members.find(p=>p.id===me);
  const live=()=>view==='play' && !!game && data?.time>=0 && !data.out && !disconnected && !locked;
  const send=m=>{if(sock?.readyState===1)sock.send(JSON.stringify(m))};
  const toast=message=>{
    let el=find('.p-toast');
    if(!el){el=document.createElement('div');el.className='p-toast';el.role='status';root.append(el)}
    el.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.remove(),3100);
  };
  function screen(name,html){
    view=name;clear();locked=false;root.innerHTML=html;root.dataset.party=name;
    resized?.disconnect();
    if(disconnected)status();
    if(name!=='watch' && wake){wake.release().catch(()=>{});wake=null}
  }
  function status(){
    find('.p-off')?.remove();
    if(disconnected) root.insertAdjacentHTML('beforeend','<div class="p-off">再接続中…　試合は進行します</div>');
  }
  function shell(content){
    return `<div class="p-shell"><div class="p-card">${content}</div></div>`;
  }
  function open(error=''){
    api.enter();nickname=nickname||storedName();
    if(window.PALE_PREVIEW){
      screen('entry',shell(`<div class="p-head"><span class="p-label">PALE DROP　/　PREVIEW</span>${btn('exit','戻る','small')}</div>
        <h2>みんなでモード</h2><p>30人分の盤面で観戦を試せます。<br>スマホを横向きにして、気になる盤面をタップ！</p>
        ${btn('demo','▶　観戦デモを始める','primary wide')}
        <p class="p-muted">ピックアップ・2人比較・自動切替に対応。<br>この単体版ではオンライン接続は行いません。</p>
        <p class="p-muted">コントローラーはタイトルの設定から変更できます。<br>ひとり用・CPU対戦でも試せます。</p>`));return;
    }
    screen('entry',shell(`
      <div class="p-head"><span class="p-label">PALE DROP　/　PARTY</span>${btn('exit','戻る','small')}</div>
      <h2>みんなでモード</h2>
      <p class="p-muted">対戦 2〜30人　＋　観戦 2人</p>
      <label class="p-name">表示名<input id="nickname" maxlength="10" autocomplete="off" value="${esc(nickname)}" placeholder="ニックネーム"></label>
      <p class="p-muted">部屋の人に名前が見えます。本名や連絡先は使わないでください。<a href="privacy/#room-data" target="_blank" rel="noopener noreferrer">共有する情報</a></p>
      <div class="p-split">${btn('play','対戦する','role')}${btn('watch','観戦する','role')}</div>
      <p class="p-tip"></p>
      ${btn('create','＋　部屋を作る','primary wide')}
      <div class="p-or">または</div>
      <div class="p-join"><input id="p-code" aria-label="6桁の部屋番号" value="${esc(code)}" maxlength="6" inputmode="numeric" pattern="[0-9]*" placeholder="部屋番号">${btn('join','入室','blue')}</div>
      <p class="p-error" role="alert">${esc(error)}</p>
      ${btn('demo','▶　30人の観戦デモを見る','text wide')}
      `));
    find('#p-code').oninput=e=>e.target.value=e.target.value.normalize('NFKC').replace(/\D/g,'').slice(0,6);
    setRole(role);
  }
  function setRole(type){
    role=type;
    for(const b of root.querySelectorAll('.role'))b.setAttribute('aria-pressed',b.dataset.p===role);
    find('.p-tip').textContent=type==='watch'?'テレビに映す端末はこちら。観戦席からも部屋を作れます。':'3分間の勝ち残り戦。レートは変わりません。';
  }
  function join(create){
    nickname=find('#nickname').value.trim();code=find('#p-code').value;
    try{localStorage.setItem('paledrop.nickname',nickname)}catch{}
    if(!create&&!/^\d{6}$/.test(code)){find('.p-error').textContent='6桁の部屋番号を入力してください';return}
    if(location.protocol==='file:'||window.PALE_PREVIEW){find('.p-error').textContent='単体版では観戦デモをお試しください。オンラインはサーバー接続版で利用できます。';return}
    if(create)code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
    screen('connect',shell('<h2>接続中…</h2>'+btn('cancel','キャンセル')));
    connect({type:'join',create,name:nickname,role,key:api.key});
  }
  function connect(message){
    let ws;
    try{ws=new WebSocket('wss://pare-paledrop.puzzle-hub-4826.workers.dev/party/'+code)}catch{return fail('接続できませんでした')}
    sock=ws;lastReceive=Date.now();
    ws.onopen=()=>{if(sock===ws)send(message||{type:'resume',token:session.token,key:api.key})};
    ws.onmessage=e=>{
      if(sock!==ws)return;
      lastReceive=Date.now();
      const m=JSON.parse(e.data);
      if(m.type==='guest'){
        me=m.id;session={code,token:m.token};save(session);retryAt=0;disconnected=false;status();pending=[];seq=0;board=null;game=null;
      }else if(m.type==='rejected')fail(m.error);
      else if(m.type==='error')toast(m.error);
      else if(m.type==='room')updateRoom(m);
      else if(m.type==='state'&&m.round===room?.round)frame(m);
    };
    ws.onclose=()=>{
      if(sock!==ws)return;
      clearInterval(heartbeat);sock=null;
      if(!session)return fail('接続できませんでした。部屋番号と接続先を確認してください。');
      if(!retryAt)retryAt=Date.now();
      if(Date.now()-retryAt>30000)return fail('再接続できませんでした');
      disconnected=true;clear();status();retry=setTimeout(()=>connect(),850);
    };
    ws.onerror=()=>ws.close();
    heartbeat=setInterval(()=>{if(Date.now()-lastReceive>9000)ws.close();else send({type:'ping'})},3000);
  }
  function cleanup(){
    clearTimeout(retry);clearInterval(heartbeat);save(null);
    send({type:'leave'});const old=sock;sock=null;old?.close();
    wake?.release().catch(()=>{});wake=null;
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    resized?.disconnect();demo=room=me=session=game=data=board=hud=null;
    pending=[];rows.clear();locked=disconnected=false;retryAt=0;seq=0;view='';delete root.dataset.party;clear();
  }
  function fail(msg){cleanup();open(msg)}
  function exit(){
    cleanup();if(linkCode&&location.protocol!=='file:')history.replaceState(null,'',location.pathname);
    api.home();
  }
  function updateRoom(m){
    const prev=room;room=m;
    // Keep enlarged QR codes and exit confirmation open as others join.
    const overlayHTML=locked && prev?.phase===m.phase ? find('.p-cover')?.outerHTML : null;
    const restore=()=>{if(overlayHTML){root.insertAdjacentHTML('beforeend',overlayHTML);locked=true}};
    const mine=self();if(!mine)return;
    role=mine.role;
    if(m.phase==='lobby'){lobby();restore();return}
    if(m.phase==='result'){results();restore();return}
    if(prev?.phase==='play'&&prev.round===m.round&&['watch','play'].includes(view))return;
    clear();pending=[];seq=0;data=game=board=null;countMark=-1;
    if(role==='watch')watch();
    else{
      screen('play','');hud=api.field();
      find('.mode-name').textContent='残り '+room.roster.length+'人';
      const pause=find('[data-do=pause]');pause.removeAttribute('data-do');pause.dataset.p='exit';
      pause.title='退出';pause.setAttribute('aria-label','退出');pause.textContent='×';
      find('.record').innerHTML='<label>送信</label><strong id="p-sent">0</strong>';
    }
  }
  function lobby(){
    const members=room.members,players=members.filter(p=>p.role==='play'),audience=members.filter(p=>p.role==='watch');
    const mine=room.host===me;
    const card=p=>`<div class="person ${p.id===me?'mine':''}">${p.id===room.host?'★ ':''}${esc(p.name)}${p.id===me?'（自分）':''}${p.connected?'':' …'}</div>`;
    const url=new URL(location.pathname,location.origin);url.hash='room='+code;
    if(qrLink!==url.href){qrImage=window.inviteQR(url.href);qrLink=url.href}
    const scroll=find('.p-roster')?.scrollTop||0;
    const oldScroll=find('.p-shell')?.scrollTop||0;
    screen('lobby',shell(`
      <div class="p-head"><b>みんなでモード　<span class="p-label">${mine?'★ 部屋主':'待機中'}</span></b>${btn('exit','退出','small')}</div>
      <div class="p-invite"><button id="invite" data-p="qr" aria-label="QRコードを拡大">${qrImage}</button>
        <div><small>部屋番号</small><strong>${code}</strong>${btn('copy','招待リンクをコピー','small')}</div></div>
      <div class="p-head"><b>対戦 ${players.length} / 30　観戦 ${audience.length} / 2</b>${btn('switch',role==='watch'?'対戦へ':'観戦へ','small')}</div>
      <div class="p-roster"><div class="people">${players.map(card).join('')||'対戦者を募集中'}</div>
      ${audience.length?'<div class="audience">観戦　'+audience.map(card).join('')+'</div>':''}</div>
      <p class="p-muted">3分間の勝ち残り戦。2列以上の同時消しでおじゃまを相殺・送信。時間切れは消した列数、得点の順で決定。</p>
      ${mine?btn('start',players.length<2?'対戦者が2人以上必要です':'全員でスタート','primary wide',players.length<2||players.some(p=>!p.connected)):'<p class="p-label">★ 部屋主のスタートを待っています</p>'}
    `));
    find('.p-roster').scrollTop=scroll;find('.p-shell').scrollTop=oldScroll;
    find('[data-p=copy]').onclick=async()=>{
      try{await navigator.clipboard.writeText(url.href);toast('招待リンクをコピーしました')}
      catch{prompt('招待リンク',url.href)}
    };
  }
  function results(){
    const winner=room.results[0],host=room.host===me;
    if(view!=='result')sound(winner.id===me?'win':'end');
    screen('result',shell(`<div class="p-head"><span class="p-label">RESULT　/　第${room.round}戦</span>${btn('exit','退出','small')}</div>
      <h2>★ ${esc(winner.name)} 優勝</h2>
      <div class="p-roster"><table><thead><tr><th>順位</th><th>名前</th><th>列</th><th>得点</th><th>送信</th></tr></thead>
      <tbody>${room.results.map(p=>`<tr class="${p.id===me?'mine':''}"><td>${p.rank}</td><td>${esc(p.name)}</td><td>${p.lines}</td><td>${p.score}</td><td>${p.sent}</td></tr>`).join('')}</tbody></table></div>
      ${host?btn('lobby','同じ部屋でもう一度','primary wide'):'<p>部屋主の操作を待っています</p>'}`));
  }
  function frame(m){
    data=m;
    const count=Math.ceil(m.remaining/1000);
    if(count!==countMark){if(count||countMark>0)sound('count',count);countMark=count}
    const time=api.clock(Math.ceil((180000-Math.max(0,m.time))/1000)*1000);
    if(view==='watch'){
      for(const delta of m.rows)Object.assign(rows.get(delta.id),delta);
      find('#tv-clock').textContent=count||time;
      find('#tv-alive').textContent=m.count+'人';
      renderTV();
    }else if(view==='play'){
      if(m.game){
        if(m.game.board)board=unpack(m.game.board);
        game={...m.game,board:board.map(r=>r.slice())};
        pending=pending.filter(x=>x.seq>m.ack);seq=Math.max(m.ack,seq);
        for(const x of pending)api.apply(game,x.action);
        if(m.events.length)hud.fx(m.events,game);
      }
      find('#elapsed').textContent=time;find('#p-sent').textContent=m.sent;
      find('.mode-name').textContent='残り '+m.count+'人';
      const notice=find('#notice');
      notice.className=count?'countdown':'';
      notice.textContent=count|| (m.out?'ゲーム終了　結果を待っています':'');
      if(m.out)clear();
    }
  }
  function input(action){
    if(!live()||pending.length>=120)return false;
    const m={type:'input',round:room.round,seq:++seq,action};
    pending.push(m);send(m);const fx=[];
    const ok=api.apply(game,action,fx);
    if(ok&&['left','right','cw','ccw'].includes(action))sound(action==='left'||action==='right'?'move':'turn');
    hud.fx(fx,game);return ok;
  }
  async function keepAwake(){
    try{if(!document.hidden && !wake && view==='watch' && navigator.wakeLock){
      const lock=await navigator.wakeLock.request('screen');
      if(view!=='watch'){lock.release();return}
      wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null});
    }}catch{}
  }
  document.addEventListener('visibilitychange',keepAwake);
  function watch(){
    rows=new Map(room.roster.map(p=>[p.id,{...p}]));
    picks=room.roster.slice(0,2).map(x=>x.id);camera='all';
    screen('watch',`<div class="tv">
      <div class="tv-head"><b class="tv-live">${demo?'DEMO':'● LIVE'}</b><span>${demo?'観戦デモ':code}</span><b id="tv-clock">03:00</b>
      <span>残り <b id="tv-alive">${rows.size}人</b></span>${btn('full','全画面','small')}${btn('exit',demo?'戻る':'退出','small')}</div>
      <div class="tv-stage"></div>
      <div class="tv-bar">${btn('all','全員')}${btn('one','ピックアップ')}${btn('two','2人比較')}${btn('auto','自動')}${btn('prev','◀')}${btn('next','▶')}</div>
      </div>`);
    api.music('duel');keepAwake();layout();
    resized=new ResizeObserver(()=>fit());resized.observe(find('.tv-stage'));
  }
  function layout(){
    const stage=find('.tv-stage');stage.className='tv-stage '+camera;
    const ids=camera==='all'?[...rows.keys()]:picks.slice(0,camera==='two'?2:1);
    const options=id=>[...rows.values()].map(r=>`<option value="${r.id}" ${r.id===id?'selected':''}>#${r.id} ${esc(r.name)}</option>`).join('');
    const card=(id,i)=>`<div class="tv-cell" data-id="${id}">
      ${camera==='all'?`<button data-p="pick" data-id="${id}" aria-label="${esc(rows.get(id).name)}を拡大"><span>${esc(rows.get(id).name)}</span><canvas></canvas></button>`:
      `<select data-slot="${i}" aria-label="注目するプレイヤー">${options(id)}</select>
       <div class="focus-board"><canvas></canvas><div class="side-info"><small>NEXT</small><canvas class="tv-next"></canvas><small>HOLD</small><canvas class="tv-hold"></canvas>
       <small>得点</small><b></b><small>消去列</small><b></b><small>送信</small><b></b><small>受信待ち</small><b></b></div></div>`}
      <em></em></div>`;
    stage.innerHTML=ids.map(card).join('')+(['one','auto'].includes(camera)?'<div class="tv-list"><div>消去列ランキング</div><div id="tv-list"></div></div>':'');
    for(const b of root.querySelectorAll('.tv-bar button'))b.setAttribute('aria-pressed',b.dataset.p===camera);
    for(const el of root.querySelectorAll('[data-slot]'))el.onchange=()=>{selectPlayer(+el.value,+el.dataset.slot)};
    fit();renderTV(true);
  }
  function fit(){
    const stage=find('.tv-stage');if(!stage||camera!=='all')return;
    let best=0,cols=1;
    const w=stage.clientWidth,h=stage.clientHeight;
    for(let i=1;i<=rows.size;i++){
      const size=Math.min(w/i-5,(h/Math.ceil(rows.size/i)-23)/2);
      if(size>best){best=size;cols=i}
    }
    stage.style.setProperty('--cols',cols);
    stage.style.setProperty('--bw',Math.floor(best)+'px');
  }
  function drawBoard(canvas,r){
    const cell=camera==='all'?(rows.size<=6?24:12):32;
    const signature=cell+r.board+JSON.stringify(r.a);
    if(canvas.last===signature)return;
    canvas.last=signature;
    canvas.width=cell*10;canvas.height=cell*20;
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const draw=(k,x,y)=>api.block(ctx,k,x*cell,(y-2)*cell,cell);
    for(let i=20;i<220;i++)if(r.board[i]!=='.')draw(r.board[i],i%10,Math.floor(i/10));
    if(r.a){
      if(camera!=='all'){
        const shadow=api.ghost({board:unpack(r.board),active:r.a});
        ctx.globalAlpha=.28;
        for(const [x,y] of api.cells(shadow))draw(shadow.k,x,y);
        ctx.globalAlpha=1;
      }
      for(const [x,y] of api.cells(r.a))draw(r.a.k,x,y);
    }
  }
  function renderTV(){
    if(view!=='watch')return;
    for(const cell of root.querySelectorAll('.tv-cell')){
      const r=rows.get(+cell.dataset.id);if(!r?.board)continue;
      drawBoard(cell.querySelector('canvas'),r);
      cell.classList.toggle('out',r.out);
      cell.classList.toggle('danger',!r.out&&/[^.]/.test(r.board.slice(20,60)));
      cell.querySelector('em').textContent=r.out?'終了':r.incoming?'＋'+r.incoming:'';
      if(camera!=='all'){
        api.preview(cell.querySelector('.tv-next'),r.next);
        api.preview(cell.querySelector('.tv-hold'),r.held);
        cell.querySelectorAll('.side-info b').forEach((b,i)=>b.textContent=[r.score,r.lines,r.sent,r.incoming][i]);
      }
    }
    const list=find('#tv-list');
    if(list){
      const order=[...rows.values()].sort((a,b)=>(a.out-b.out)||(b.lines-a.lines)||(b.score-a.score));
      const html=order.map((p,i)=>`<button data-p="pick" data-id="${p.id}" class="${picks[0]===p.id?'selected':''}"><span>${i+1}</span><b>${esc(p.name)}</b><strong>${p.out?'終了':p.lines||0}</strong></button>`).join('');
      if(list.last!==html){list.last=html;list.innerHTML=html}
    }
  }
  function selectPlayer(id,slot=0){
    if(picks[1-slot]===id)picks[1-slot]=picks[slot];
    picks[slot]=id;
    if(camera!=='two')camera='one';
    layout();
  }
  function shift(dir,automatic=false){
    const ids=[...rows.keys()].filter(id=>!automatic||!rows.get(id).out);
    if(!ids.length)return;
    const id=ids[(ids.indexOf(picks[0])+dir+ids.length)%ids.length];
    if(automatic){picks=[id,picks.find(x=>x!==id)];layout()}else selectPlayer(id);
  }
  function watchKey(k){
    if(k==='prev'||k==='next')shift(k==='prev'?-1:1);
    else if(['one','two','all','auto'].includes(k)){camera=k;autoAt=performance.now()+5500;layout()}
  }
  function startDemo(){
    const names='ソラ ミント ゆず こはく あんず ハル なぎ もみじ ラムネ いちご ルナ すばる アオ りんご カイ ふうた ポピー つばさ ミカン つきみ うみ すず メロン ほし ひなた サクラ アキ ネオン しろ パレード'.split(' ');
    room={roster:names.map((name,i)=>({id:i+1,name}))};
    demo={start:performance.now(),next:0,index:0};watch();
    for(const r of rows.values()){
      r.g=api.create(r.id*817);
      const kinds='IJLOSTZ';
      for(let y=21;y>21-(r.id*7%11+2);y--){
        const hole=(r.id+Math.floor(y/3))%10;
        r.g.board[y]=Array.from({length:10},(_,x)=>x===hole?null:kinds[(Math.floor(x/3)+y+r.id)%7]);
      }
      r.g.lines=r.id%15;r.g.score=r.g.lines*135;r.sent=r.id%7;r.incoming=0;
      demoRow(r);
    }
    renderTV();
  }
  function demoRow(r){
    const g=r.g;
    Object.assign(r,{a:g.active,board:g.board.map(row=>row.map(x=>x||'.').join('')).join(''),held:g.held,next:g.next[0],score:g.score,lines:g.lines,out:false});
  }
  function demoFrame(t){
    if(t<demo.next)return;
    demo.next=t+120;
    find('#tv-clock').textContent=api.clock(180000-(t-demo.start)%180000);
    for(const r of rows.values()){
      if(r.g.dead)r.g=api.create(r.id);
      api.step(r.g,180);
      if((r.id+demo.index)%12===0){
        for(const a of api.plan(r.g,1))api.apply(r.g,a);
        api.step(r.g,65);
      }else if(!r.g.dead)api.apply(r.g,'soft');
      demoRow(r);
    }
    demo.index++;renderTV();
  }
  function tick(t,dt){
    if(view==='watch'){
      if(demo)demoFrame(t);
      if(camera==='auto' && t>=autoAt && !locked){autoAt=t+5500;shift(1,true)}
    }else if(view==='play'&&game){
      if(data.time>=0&&!data.out&&!disconnected){
        const fx=[];api.step(game,dt,fx);hud.fx(fx,game);
      }
      hud.draw(game,t,data.incoming);
    }
  }
  function overlay(content){
    clear();locked=true;
    root.insertAdjacentHTML('beforeend',`<div class="p-cover"><div class="p-card">${content}${btn('close','戻る','wide')}</div></div>`);
  }
  function back(){
    if(locked){find('.p-cover')?.remove();locked=false}
    else if(demo){cleanup();open()}
    else if(view==='entry')exit();
    else if(view==='connect'){cleanup();open()}
    else overlay('<h2>部屋を退出しますか？</h2>'+(view==='play'?'<p>対戦中に退出すると棄権になります。</p>':'')+btn('leave','退出する','primary wide'));
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-p]');if(!el||el.disabled)return;
    const k=el.dataset.p;if(locked&&!el.closest('.p-cover'))return;sound('click');
    if(k==='exit'||k==='cancel'||k==='close')back();
    else if(k==='leave')exit();
    else if(k==='watch'||k==='play')setRole(k);
    else if(k==='create'||k==='join')join(k==='create');
    else if(k==='demo')startDemo();
    else if(k==='start'||k==='lobby')send({type:k});
    else if(k==='switch')send({type:'role',role:role==='watch'?'play':'watch'});
    else if(k==='qr')overlay('<div class="big-qr">'+el.innerHTML+'</div><h2>'+code+'</h2>');
    else if(k==='pick')selectPlayer(+el.dataset.id);
    else if(k==='full'){
      if(document.fullscreenElement)document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('端末を横向きにしてください'));
      else toast('端末を横向きにしてください');
    }else watchKey(k);
  });
  return {open,back,input,tick,watchKey,get active(){return live()},get watching(){return view==='watch'&&!locked},
    initial(){
      const prev=read();
      if(prev?.token && (!linkCode||linkCode===prev.code)){
        session=prev;code=prev.code;api.enter();screen('connect',shell('<h2>再接続中…</h2>'+btn('cancel','キャンセル')));connect();
      }else if(/^\d{6}$/.test(linkCode)){code=linkCode;open()}
    },
    key(e){
      if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back();return true}
      if(locked && e.code==='Tab'){e.preventDefault();const controls=Array.from(root.querySelectorAll('.p-cover button'));controls[(controls.indexOf(document.activeElement)+1)%controls.length]?.focus();return true}
      if(view==='entry'&&e.code==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();join(false);return true}
      if(view==='watch'&&!locked&&e.target.tagName!=='SELECT'){
        const k={ArrowLeft:'prev',ArrowRight:'next',Digit1:'one',Digit2:'two',Digit0:'all',KeyA:'auto'}[e.code];
        if(k){e.preventDefault();if(!e.repeat)watchKey(k);return true}
      }
      return !live();
    }};
};
