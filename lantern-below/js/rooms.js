(() => {
  'use strict';
  const N=LanternNet,S=LanternSave,M=LanternMap,A=()=>LanternApp;
  let room=null,timer=0,epoch=0,seq=0,failures=0,oldVisual=null,lastServer=null,previous=null,snapAt=0,carry=null,busy=false;
  const id=s=>document.getElementById(s);
  function cancel(){epoch++;clearTimeout(timer);room=null;failures=0;oldVisual=previous=lastServer=null;carry=null;busy=false;}
  let lastRoomCode='';
  function remember(j){if(j.code!==lastRoomCode){lastRoomCode=j.code;S.put('room',{code:j.code});}}
  function forgotten(){lastRoomCode='';S.put('room',null);}
  function completed(){clearTimeout(timer);forgotten();room=null;carry=null;}
  function leave(){const code=room?.code;cancel();forgotten();if(code)N.request('rooms/leave',{code}).catch(()=>{});}
  function exitLobby(){if(room?.mode==='lobby')leave();}
  function lobby(){
    if(room?.mode==='lobby'){showRoom();return;}
    const a=A(),saved=S.read('room',null);
    a.panel('協力プレイ','<div class="stack"><p>同じ部屋の仲間と、同じ敵と戦います。2〜4人で出発できます。</p><label>燈守の名前<input id="room-name" maxlength="14" value="'+a.esc(a.profile().name)+'"></label><button id="create-room" class="primary">部屋を作る</button><label>友達の部屋コード<input id="room-code" inputmode="text" maxlength="6" placeholder="英数字6文字" autocapitalize="characters" autocomplete="off"></label><button id="join-room" class="secondary">部屋に入る</button>'+(saved?.code?'<button class="secondary" id="rejoin-room">前の部屋に再接続</button>':'')+'<p id="room-error" class="hint" role="status"></p></div>','lobby');
    a.button('create-room',()=>join('create',''));a.button('join-room',()=>join('join',id('room-code').value));a.button('rejoin-room',()=>join('join',saved.code));
  }
  async function join(op,code){
    if(busy)return;busy=true;const stamp=epoch,p=A().profile(),out=id('room-error');if(out)out.textContent='接続中…';
    const name=id('room-name')?.value.trim();if(name){p.name=name;S.put('profile',p);}
    try{const j=await N.request('rooms/'+op,{code:code.trim().toUpperCase(),profile:p});
      if(stamp!==epoch||A().tag()!=='lobby'){N.request('rooms/leave',{code:j.code}).catch(()=>{});return;}
      seq=Math.max(0,j.sequence??0);accept(j);schedule();
    }catch(e){if(out)out.textContent=e.message;}finally{busy=false;}
  }
  function showRoom(){
    const a=A(),r=room;if(!r)return;const host=r.self===r.host;
    const p=a.panel('協力ロビー','<div class="stack"><div>部屋コード　<strong class="room-code">'+a.esc(r.code)+'</strong></div><button id="copy-room" class="secondary">部屋コードをコピー</button><div>'+r.members.map((m,i)=>'<div class="slot-row"><span>'+a.icon('party')+' '+a.esc(m.name)+'</span><small>'+(m.id===r.host?'部屋主':i+1+'P')+'</small></div>').join('')+'</div>'+(host?'<label>開始階層<select id="room-tier">'+Array.from({length:r.maxTier},(_,i)=>'<option value="'+(i+1)+'">地下'+(i*3+1)+'〜'+(i*3+3)+'階</option>').join('')+'</select></label><button id="room-start" class="primary" '+(r.members.length<2?'disabled':'')+'>全員で出発</button>':'<p>部屋主の出発を待っています。</p>')+'<p class="hint" id="room-msg">'+r.members.length+' / 4 人</p><button id="room-leave" class="secondary">部屋を出る</button></div>','lobby');
    a.button('copy-room',async()=>{try{await navigator.clipboard.writeText(r.code);id('room-msg').textContent='コピーしました。';}catch{id('room-msg').textContent='部屋コードを長押ししてコピーできます。';}});
    a.button('room-leave',()=>{leave();lobby();});a.button('room-start',async()=>{const b=id('room-start');b.disabled=true;
      try{const j=await N.request('rooms/start',{code:r.code,tier:Number(id('room-tier').value)});if(room?.code===r.code){accept(j);schedule();}}
      catch(e){if(id('room-msg'))id('room-msg').textContent=e.message;b.disabled=false;}});
  }
  function accept(j){
    if(room?.game&&j.mode==='lobby')return;
    if(room?.game&&j.game&&j.game.t<room.game.t)return;
    const prev=room,changed=!prev||j.members.map(m=>m.id).join()!==prev.members.map(m=>m.id).join()||prev.host!==j.host;
    room=j;failures=0;remember(j);
    if(j.game){
      const same=prev?.run===j.run&&lastServer?.depth===j.game.depth;
      if(!same){oldVisual=previous=null;}
      if(!same||lastServer.t!==j.game.t){
        previous=same?{game:lastServer,foes:new Map(lastServer.enemies.map(e=>[e.id,e]))}:null;
        snapAt=performance.now();
      }
      lastServer=j.game;A().networkState(j.game,j.self,j.run);
    }else if(changed||A().tag()!=='lobby')showRoom();
  }
  function schedule(){clearTimeout(timer);if(!room||room.mode==='done')return;const e=epoch;
    timer=setTimeout(()=>poll(e),document.hidden?1700:room.mode==='lobby'?1350:200+Math.random()*55);}
  async function poll(e){
    if(e!==epoch||!room)return;
    const r=room,live=r.mode==='play';
    if(live&&!carry){const input=A().packet();carry={seq:++seq,input};}
    const sent=carry;
    try{const j=await N.request('rooms/state',{code:r.code,...(sent||{})},5500);
      if(e!==epoch||!room)return;if(sent===carry)carry=null;accept(j);
    }catch(err){if(e!==epoch)return;
      if([403,404].includes(err.status)){const playing=A().isOnline();cancel();forgotten();if(playing)A().lost(err.message);else{lobby();if(id('room-error'))id('room-error').textContent=err.message;}return;}
      failures++;if(failures===2)A().notify('部屋に再接続しています。');
    }
    if(failures>1){timer=setTimeout(()=>poll(e),Math.min(4500,failures*650));}else schedule();
  }
  function visual(g,self,dt,cmd){
    if(g!==lastServer)return g;
    const elapsed=Math.max(0,(performance.now()-snapAt)/1000),prev=previous?.game;
    oldVisual??={self:null,t:prev?.t??g.t};
    const span=prev?g.t-prev.t:0,delay=Math.min(.34,span);
    const t=Math.max(oldVisual.t,Math.min(g.t,g.t-delay+elapsed));oldVisual.t=t;
    const mix=span>0?Math.max(0,Math.min(1,(t-prev.t)/span)):1;
    const lerp=(a,b,k=mix)=>a+(b-a)*k,heroes={},map=M.generate(g.seed,g.depth);
    for(const h of Object.values(g.heroes)){
      const before=prev?.heroes[h.id]||h,show={...h};
      if(h.usedAt>t){show.usedAt=before.usedAt;show.used=before.used;}
      if(h.id===self&&h.hp>0){
        const target={x:h.x,y:h.y},len=Math.max(1,Math.hypot(cmd.x,cmd.y)),lead=h.speed*Math.min(.22,elapsed)/len;
        M.move(map,target,cmd.x*lead,cmd.y*lead);
        const at=oldVisual.self,k=1-Math.exp(-dt*16);
        if(at&&Math.hypot(target.x-at.x,target.y-at.y)<130){
          show.x=at.x;show.y=at.y;M.move(map,show,(target.x-at.x)*k,(target.y-at.y)*k);
          const dx=show.x-at.x,dy=show.y-at.y,moved=Math.hypot(dx,dy);
          show.walking=(h.walking||Math.abs(cmd.x)+Math.abs(cmd.y)>.04)&&moved>dt*4;
          show.gait=(at.gait||0)+(show.walking&&h.dash<=0?moved/LanternCombat.HERO_STRIDE:0);
          if(show.walking)show.walkDir=Math.atan2(dy,dx);
        }
        if(Number.isFinite(cmd.aim))show.face=cmd.aim;
        oldVisual.self={x:show.x,y:show.y,gait:show.gait};
      }else{
        show.x=lerp(before.x,h.x);show.y=lerp(before.y,h.y);show.gait=lerp(before.gait||0,h.gait||0);
        show.walking=mix<1?(h.gait||0)>(before.gait||0):h.walking;
        if(show.walking&&mix<1)show.walkDir=Math.atan2(h.y-before.y,h.x-before.x);
      }
      heroes[h.id]=show;
    }
    const enemies=g.enemies.map(e=>{
      const old=previous?.foes.get(e.id)||e,from=old.gait??0,to=e.gait??from,gait=lerp(from,to);
      let along=mix;
      if(to>from+.00001){
        const travel=LanternCombat.travel,start=travel(e.kind,from);
        along=(travel(e.kind,gait)-start)/(travel(e.kind,to)-start);
      }
      const pose=e.attackAt>t?old:e,since=t-pose.attackAt,duration=LanternCombat.ENEMIES[e.kind].wind;
      const wind=Number.isFinite(since)?(since>=0?Math.max(0,duration-since):0):pose.wind;
      return {...e,x:lerp(old.x,e.x,along),y:lerp(old.y,e.y,along),gait,move:mix<1?to>from:e.move,
        attackAt:pose.attackAt,cast:pose.cast,face:pose.face,wind};
    });
    if(previous&&t<g.t)for(let i=g.events.length-1;i>=0;i--){
      const e=g.events[i];if(!(e.at>t))break;
      if(e.type==='death'&&previous.foes.has(e.victim))enemies.push(previous.foes.get(e.victim));
    }
    const shots=g.shots.filter(s=>!(s.born>t)).map(s=>({...s,x:s.x-s.vx*(g.t-t),y:s.y-s.vy*(g.t-t)}));
    return {...g,t,heroes,enemies,shots};
  }
  Object.assign(N,{lobby,exitLobby,leave,completed,visual});
})();
