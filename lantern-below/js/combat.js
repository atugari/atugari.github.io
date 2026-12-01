(() => {
  "use strict";
  const M=globalThis.LanternMap;
  const ENEMIES={
    wisp:{hp:26,speed:73,hit:6,reach:27,xp:6,hz:1.24,beats:1,pulse:0.14,wind:0.3}, hound:{hp:31,speed:121,hit:8,reach:31,xp:8,hz:1.77,beats:1,pulse:0.9,wind:0.3},
    guard:{hp:75,speed:56,hit:12,reach:40,xp:11,hz:0.92,beats:2,pulse:0.49,wind:0.52}, seer:{hp:37,speed:62,hit:8,reach:226,xp:10,hz:0.8,beats:1,pulse:0.45,wind:0.57},
    boss:{hp:330,speed:59,hit:18,reach:78,xp:70,hz:0.68,beats:2,pulse:0.68,wind:0.86}
  };
  const HERO_STRIDE=68;
  // Integral of the velocity curve. Distance per bound stays consistent at every tick rate.
  function travel(kind,phase){
    const cfg=ENEMIES[kind],angle=2*Math.PI*cfg.beats;
    return phase-cfg.pulse*Math.sin(phase*angle)/angle;
  }
  const ACTIONS={slash:0,flare:1,lance:2,ward:3,dash:4};
  const COST=[0,15,12,22,0], COOL=[.34,4.4,2.9,8,1.65];
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const xpNeed=l=>24+12*l;
  function random(g){g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return g.rng/4294967296;}
  function event(g,type,x,y,data={}){g.events.push({id:++g.serial,at:g.t,type,x,y,...data});if(g.events.length>45)g.events.shift();}
  function hero(id,s,i){
    return {id,idx:i,name:(s.name||'燈守').slice(0,14),x:0,y:0,face:0,hp:s.hp||105,maxHp:s.hp||105,
      mp:s.mp||65,maxMp:s.mp||65,atk:s.atk||15,speed:s.speed||175,armor:s.armor||2,crit:s.crit||.06,
      level:s.level||1,xp:s.xp||0,focus:s.focus||0,cd:[0,0,0,0,0],inv:0,dash:0,
      dashAngle:0,shield:0,lastHit:-9,walking:false,swing:0,kills:0,gait:0,walkDir:0,usedAt:-9,used:0};
  }
  function create(seed,tier,players){
    const g={seed:seed>>>0,tier:clamp(tier|0,1,90),depth:0,stage:0,t:0,rng:(seed^0x795b4537)>>>0,
      heroes:{},enemies:[],shots:[],drops:[],prizes:[],events:[],serial:0,uid:0,kills:0,xp:0,phase:'play',bossSpawned:false};
    players.forEach((p,i)=>{g.heroes[p.id]=hero(p.id,p.stats||{},i);});floor(g);return g;
  }
  function enemy(g,type,x,y){
    const b=ENEMIES[type],co=Object.keys(g.heroes).length,scale=1+(g.depth-1)*.12;
    const hp=Math.round(b.hp*scale*(1+.36*(co-1)));return {id:++g.uid,kind:type,x,y,hp,maxHp:hp,
      speed:b.speed*(1+Math.min(.22,(g.depth-1)*.015)),power:Math.round(b.hit*(1+.1*(g.depth-1))),
      wait:random(g)*.75,wind:0,face:0,hit:0,move:false,mode:'idle',cast:0,aim:0,target:'',homeX:x,homeY:y,turn:0,gait:(g.uid*.61803398875)%1,attackAt:-9};
  }
  function floor(g){
    g.stage++;g.depth=(g.tier-1)*3+g.stage;g.floorTime=0;g.bossSpawned=false;g.gateOpen=false;g.shots=[];g.drops=[];g.enemies=[];
    const m=M.generate(g.seed,g.depth);
    Object.values(g.heroes).forEach((h,i)=>{h.x=m.start.x+(i%2)*14-5;h.y=m.start.y+Math.floor(i/2)*16;
      if(g.stage>1){h.hp=Math.max(h.maxHp*.5,Math.min(h.maxHp,h.hp+h.maxHp*.33));h.mp=h.maxMp;h.inv=1;h.dash=0;}});
    const candidates=m.floor.filter(i=>distance({x:(i%M.W+.5)*48,y:(Math.floor(i/M.W)+.5)*48},m.start)>165);
    const number=6+g.stage*2+Math.min(5,g.tier-1)+Object.keys(g.heroes).length*2;
    for(let i=0;i<number;i++){
      const at=Math.floor(random(g)*candidates.length),pos=candidates.splice(at,1)[0];
      const kind=i<2?'wisp':['wisp','hound','guard','seer'][Math.floor(random(g)*4)];
      g.enemies.push(enemy(g,kind,(pos%M.W+.5)*48,(Math.floor(pos/M.W)+.5)*48));
    }
    event(g,'floor',m.start.x,m.start.y,{n:g.depth});
  }
  function target(g,h,max=500){
    let pick=null,best=max;for(const e of g.enemies){let d=distance(e,h);if(e.hp>0&&d<best){best=d;pick=e;}}return pick;
  }
  function hurt(g,h,amount,angle){
    if(h.hp<=0||h.inv>0)return;
    const dmg=Math.max(1,Math.round(amount-h.armor*.55));
    if(h.shield>0){h.shield=0;h.inv=.5;event(g,'block',h.x,h.y,{owner:h.id});return;}
    h.hp=Math.max(0,h.hp-dmg);h.inv=.38;h.lastHit=g.t;event(g,'hurt',h.x,h.y,{n:dmg,owner:h.id,angle});
    if(!h.hp)event(g,'down',h.x,h.y,{owner:h.id});
  }
  function damage(g,e,h,power){
    if(e.hp<=0)return;
    const crit=random(g)<h.crit,n=Math.max(1,Math.round(power*(.91+random(g)*.19)*(crit?1.85:1)));
    e.hp-=n;e.hit=.15;e.hitAt=g.t;event(g,'hit',e.x,e.y,{n,crit,owner:h.id,kind:e.kind});
    if(e.hp>0)return;
    g.kills++;h.kills++;const xp=ENEMIES[e.kind].xp;g.xp+=xp;
    for(const a of Object.values(g.heroes)){
      a.xp+=xp;if(a.hp>0)a.hp=Math.min(a.maxHp,a.hp+1.8);
      while(a.xp>=xpNeed(a.level)&&a.level<99){a.xp-=xpNeed(a.level);a.level++;a.atk+=2;a.maxHp+=7;if(a.hp>0)a.hp=Math.min(a.maxHp,a.hp+25);event(g,'level',a.x,a.y,{owner:a.id,n:a.level});}
    }
    event(g,'death',e.x,e.y,{kind:e.kind,victim:e.id});
    if(g.kills===1||e.kind==='boss'||random(g)<.24){
      const seed=Math.floor(random(g)*4294967295)>>>0;
      g.drops.push({id:++g.uid,x:e.x,y:e.y,seed,boss:e.kind==='boss',depth:g.depth});
    }
  }
  function collect(g,drop,h){
    g.prizes.push({seed:drop.seed,depth:drop.depth,boss:drop.boss,id:drop.id});
    event(g,'loot',drop.x,drop.y,{owner:h.id,seed:drop.seed,depth:drop.depth,boss:drop.boss});
  }
  function action(g,h,i,input,map){
    if(h.hp<=0||h.cd[i]>0||h.mp<COST[i])return;
    const aim=target(g,h), dx=input.x||0,dy=input.y||0;
    const ang=i===4&&(dx||dy)?Math.atan2(dy,dx):Number.isFinite(input.aim)?input.aim:aim?Math.atan2(aim.y-h.y,aim.x-h.x):h.face;
    h.face=ang;h.cd[i]=COOL[i];h.mp-=COST[i];h.swing=.2;h.used=i;h.usedAt=g.t;
    event(g,['slash','flare','lance','ward','dash'][i],h.x,h.y,{owner:h.id,angle:ang});
    if(i===4){h.dash=.15;h.inv=.26;h.dashAngle=ang;return;}
    if(i===3){h.hp=Math.min(h.maxHp,h.hp+h.maxHp*.20+4);h.shield=2.4;return;}
    if(i===2){for(const spread of [-.17,0,.17])g.shots.push({id:++g.uid,born:g.t,owner:h.id,x:h.x,y:h.y,vx:Math.cos(ang+spread)*390,vy:Math.sin(ang+spread)*390,ttl:.86,damage:h.atk*(1.25+h.focus*.05),kind:'light'});return;}
    const radius=i===0?78:143;
    for(const e of g.enemies){
      const d=distance(e,h),a=Math.atan2(e.y-h.y,e.x-h.x);
      if(d<=radius&&M.sight(map,h,e)&&(i===1||d<26||Math.cos(a-ang)>-.12))damage(g,e,h,h.atk*(i===1?2.4+h.focus*.09:1.26));
    }
  }
  function control(g,h,input,dt,map){
    h.cd=h.cd.map(v=>Math.max(0,v-dt));h.inv=Math.max(0,h.inv-dt);h.shield=Math.max(0,h.shield-dt);h.swing=Math.max(0,h.swing-dt);
    if(h.hp<=0){h.walking=false;return;}
    h.mp=Math.min(h.maxMp,h.mp+(4.8+h.focus*.2)*dt);
    let x=clamp(Number(input.x)||0,-1,1),y=clamp(Number(input.y)||0,-1,1),len=Math.hypot(x,y);
    if(len>1){x/=len;y/=len;}h.walking=len>.04;
    if(h.walking)h.face=Math.atan2(y,x);
    if(Number.isFinite(input.aim))h.face=input.aim;
    if(input.held)action(g,h,0,input,map);
    const bits=input.bits|0;for(let i=0;i<5;i++)if(bits&(1<<i))action(g,h,i,input,map);
    if(h.dash>0){const slice=Math.min(dt,h.dash);M.move(map,h,Math.cos(h.dashAngle)*575*slice,Math.sin(h.dashAngle)*575*slice);h.dash-=slice;h.walking=false;}
    else if(h.walking){
      const startX=h.x,startY=h.y;
      M.move(map,h,x*h.speed*dt,y*h.speed*dt);
      const dx=h.x-startX,dy=h.y-startY,moved=Math.hypot(dx,dy);
      h.walking=moved>.001;
      if(h.walking){h.lastStep=g.t;h.walkDir=Math.atan2(dy,dx);h.gait=(h.gait||0)+moved/HERO_STRIDE;}
    }
  }
  function foe(g,e,dt,map,alive){
    if(!alive.length||e.hp<=0)return;
    const h=alive.reduce((a,b)=>distance(e,a)<distance(e,b)?a:b),d=distance(e,h),cfg=ENEMIES[e.kind];
    e.hit=Math.max(0,e.hit-dt);e.wait-=dt;e.move=false;
    if(e.wind>0){
      if(!Number.isFinite(e.attackAt))e.attackAt=g.t-dt-(cfg.wind-e.wind);
      e.wind=Math.max(0,e.wind-dt);if(e.wind>0)return;e.mode='idle';
      if(e.kind==='seer'||(e.kind==='boss'&&e.cast===1)){
        const spread=e.kind==='boss'?[-.42,-.21,0,.21,.42]:[0];
        for(const a of spread)g.shots.push({id:++g.uid,born:g.t,kind:'hex',owner:'',x:e.x,y:e.y,vx:Math.cos(e.aim+a)*165,vy:Math.sin(e.aim+a)*165,damage:e.power,ttl:2.25});
      }else{
        const radius=e.kind==='boss'?92:cfg.reach+10;
        for(const p of alive)if(distance(p,e)<radius&&M.sight(map,e,p))hurt(g,p,e.power,e.aim);
        if(e.kind==='boss')event(g,'slam',e.x,e.y);
      }
      e.wait=e.kind==='boss'?1.3:e.kind==='seer'?2.1:1.02;return;
    }
    if(d>450&&g.floorTime<14)return;
    const line=M.sight(map,e,h);
    const canFire=e.kind==='boss'?(d<80||(d<250&&e.turn%2===1)):d<cfg.reach;
    if(e.wait<=0&&line&&canFire){
      e.aim=e.face=Math.atan2(h.y-e.y,h.x-e.x);e.turn++;e.cast=e.kind==='boss'&&d>=76?1:0;
      e.attackAt=g.t;e.wind=cfg.wind;e.mode='wind';return;
    }
    if(d<cfg.reach*.74&&line&&e.kind!=='boss')return;
    const unit=M.direction(map,e,h),startX=e.x,startY=e.y;
    const phase=e.gait??(e.id*.61803398875)%1,rate=cfg.hz*e.speed/cfg.speed,next=phase+dt*rate;
    const step=e.speed/rate*(travel(e.kind,next)-travel(e.kind,phase));
    const drift=e.kind==='wisp'&&line&&d>50?.30*Math.sin((phase+next)*Math.PI):0;
    M.move(map,e,(unit.x-unit.y*drift)*step,(unit.y+unit.x*drift)*step,e.kind==='boss'?13:8);
    const dx=e.x-startX,dy=e.y-startY;e.move=Math.abs(dx)+Math.abs(dy)>.0001;
    if(e.move){e.face=Math.atan2(dy,dx);e.gait=next;e.lastStep=g.t;}
  }
  function tick(g,inputs,dt){
    if(g.phase!=='play')return;dt=clamp(dt,0,.08);g.t+=dt;g.floorTime+=dt;
    const map=M.generate(g.seed,g.depth),heroes=Object.values(g.heroes);
    for(const h of heroes)control(g,h,inputs[h.id]||{},dt,map);
    const alive=heroes.filter(h=>h.hp>0);
    for(const e of g.enemies)foe(g,e,dt,map,alive);
    g.enemies=g.enemies.filter(e=>e.hp>0);
    for(const s of g.shots){
      s.ttl-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(!M.walkable(map,s.x,s.y)){s.ttl=0;continue;}
      if(s.owner){const h=g.heroes[s.owner];if(h){const e=g.enemies.find(o=>o.hp>0&&distance(o,s)<(o.kind==='boss'?29:19));if(e){damage(g,e,h,s.damage);s.ttl=0;}}}
      else {const h=alive.find(o=>distance(o,s)<16);if(h){hurt(g,h,s.damage,0);s.ttl=0;}}
    }
    g.shots=g.shots.filter(s=>s.ttl>0);g.enemies=g.enemies.filter(e=>e.hp>0);
    g.drops=g.drops.filter(o=>{const p=alive.find(h=>distance(h,o)<48);if(p)collect(g,o,p);return !p;});
    if(!heroes.some(h=>h.hp>0)){g.phase='defeat';return;}
    if(!g.enemies.length&&!g.gateOpen){
      if(g.stage===3&&!g.bossSpawned){g.bossSpawned=true;g.enemies.push(enemy(g,'boss',map.gate.x,map.gate.y));event(g,'boss',map.gate.x,map.gate.y);}
      else {g.gateOpen=true;event(g,'open',map.gate.x,map.gate.y);}
    }
    if(g.gateOpen&&alive.some(h=>distance(h,map.gate)<65&&inputs[h.id]?.gate)){
      for(const o of g.drops)collect(g,o,alive[0]);g.drops=[];
      if(g.stage===3)g.phase='victory';else floor(g);
    }
  }
  globalThis.LanternCombat={create,tick,action,enemy,target,hero,ENEMIES,ACTIONS,COOL,COST,HERO_STRIDE,travel,xpNeed,distance,clamp};
})();
