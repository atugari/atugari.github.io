(() => {
  'use strict';
  const M=globalThis.LanternMap,C=globalThis.LanternCombat;
  const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false}),mini=$('map').getContext('2d');
  let lampPool;
  let key='',terrain,miniBase,width=0,height=0,scale=1,cam={x:0,y:0},fx=[],lastEvent=0,clock=0,shake=0,miniAt=0,screenScale=1;
  let quality=1,slowFrames=0,fastFrames=0;
  function resize(){width=canvas.clientWidth||innerWidth;height=canvas.clientHeight||innerHeight;
    screenScale=quality*Math.min(devicePixelRatio||1,1.65,Math.sqrt(1500000/(width*height)));
    canvas.width=Math.round(width*screenScale);canvas.height=Math.round(height*screenScale);scale=Math.max(.74,Math.min(1.48,width/535,height/370));}
  function adapt(dt){
    if(dt>.028){slowFrames++;fastFrames=0;}else if(dt>0&&dt<.019){fastFrames++;slowFrames=Math.max(0,slowFrames-1);}else{fastFrames=0;slowFrames=Math.max(0,slowFrames-1);}
    if(slowFrames>=8&&quality>.6){quality=Math.max(.6,quality-.2);slowFrames=0;resize();}
    if(fastFrames>=240&&quality<1){quality=Math.min(1,quality+.2);fastFrames=0;resize();}
  }
  function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function rebuild(g){
    const m=M.generate(g.seed,g.depth),theme=(g.stage-1)%3;
    const sheet=typeof OffscreenCanvas==='function'?new OffscreenCanvas(M.W*48,M.H*48):surface(M.W*48,M.H*48);
    const c=sheet.getContext('2d',{alpha:false});
    miniBase=surface(M.W*5,M.H*5);const b=miniBase.getContext('2d');b.fillStyle='#0a191c';b.fillRect(0,0,miniBase.width,miniBase.height);
    for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){const i=y*M.W+x,on=m.cells[i],edge=!on&&[i-1,i+1,i-M.W,i+M.W,i-M.W-1,i-M.W+1,i+M.W-1,i+M.W+1].some(j=>m.cells[j]);
      const type=on?'floor':edge?'wall':'void',v=(Math.imul(x+37,7919)^Math.imul(y+3,2861)^g.seed)>>>0;
      if(window.LanternArt?.tile)window.LanternArt.tile(c,type,x*48,y*48,48,v,theme);
      else {c.fillStyle=on?'#375256':edge?'#26383e':'#0b171d';c.fillRect(x*48,y*48,48,48);}
      if(on){b.fillStyle='#406462';b.fillRect(x*5,y*5,5,5);}else if(edge){b.fillStyle='#243b40';b.fillRect(x*5,y*5,5,5);}
    }
    terrain?.close?.();
    terrain=sheet.transferToImageBitmap?.()||sheet;
    key=g.seed+'/'+g.depth;fx=[];miniAt=0;
  }
  function watch(g,handler){
    for(const e of g.events){if(e.id<=lastEvent)continue;if(e.at>g.t)break;lastEvent=e.id;handler?.(e);
      if(['slash','flare','lance','ward','dash','hurt','hit','death','level','slam','loot','block'].includes(e.type))fx.push({...e,age:0,life:({hit:.66,hurt:.62,flare:.48,ward:.65,level:.95,death:.4,loot:.65}[e.type]||.3)});
      if(e.type==='flare'||e.type==='slam'||e.type==='hurt')shake=Math.max(shake,e.type==='slam'?6:3.3);
    }
    if(fx.length>90)fx.splice(0,fx.length-90);
  }
  function paintFX(c,e,still){
    const t=e.age/e.life,a=1-t;c.save();c.translate(e.x,e.y);c.globalAlpha=a;
    if(e.type==='hit'||e.type==='hurt'){c.font='bold '+(e.crit?20:15)+'px system-ui';c.textAlign='center';c.lineWidth=3.6;c.strokeStyle='#11232a';c.fillStyle=e.type==='hurt'?'#ff8c78':e.crit?'#ffda81':'#fcf4d0';const x=(e.id%3-1)*8,y=-34-t*(still?8:26);c.strokeText(e.n,x,y);c.fillText(e.n,x,y);}
    else if(e.type==='slash'){c.rotate(e.angle);c.strokeStyle='#ffe4ae';c.lineWidth=6*a+1;c.beginPath();c.ellipse(0,-4,42+t*12,35+t*9,0,-1.1+t*.45,1.06+t*.3);c.stroke();}
    else if(['flare','slam','ward','level','loot','block'].includes(e.type)){
      const r=(e.type==='flare'?143:e.type==='slam'?90:e.type==='level'?55:35)*(.15+.85*t);c.strokeStyle=e.type==='ward'||e.type==='block'?'#8ff5db':e.type==='slam'?'#f68382':'#ffcf77';c.fillStyle=c.strokeStyle;c.lineWidth=4*a+1;c.beginPath();c.ellipse(0,-4,r,r*.78,0,0,Math.PI*2);c.stroke();
      if(!still)for(let j=0;j<10;j++){const ang=j*Math.PI/5+e.id;const x=Math.cos(ang)*r,y=Math.sin(ang)*r*.8-3;c.fillRect(x,y,2+2*a,3+3*a);}
    }else if(!still){c.fillStyle=e.type==='death'?'#8abdb0':'#ffcf89';for(let j=0;j<7;j++){const ang=j*.898+e.id;c.fillRect(Math.cos(ang)*t*27,Math.sin(ang)*t*20-10-9*t,3,3);}}
    c.restore();
  }
  function draw(g,id,dt,opts={}){
    if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize();else adapt(dt);const h=g.heroes[id];if(!h)return;
    const swapped=key!==g.seed+'/'+g.depth;if(swapped)rebuild(g);
    const m=M.generate(g.seed,g.depth),ww=width/scale,wh=height/scale;
    const bound=(p,d,total)=>d>total?total/2:Math.max(d/2,Math.min(total-d/2,p));
    const cx=bound(h.x,ww,terrain.width),cy=bound(h.y,wh,terrain.height);
    const k=swapped?1:1-Math.exp(-dt*12);cam.x+=(cx-cam.x)*k;cam.y+=(cy-cam.y)*k;
    clock+=dt;shake=Math.max(0,shake-dt*17);const jig=opts.motion!==false?shake:0;
    ctx.setTransform(screenScale,0,0,screenScale,0,0);ctx.fillStyle='#0a171c';ctx.fillRect(0,0,width,height);ctx.save();
    ctx.translate(width/2+(jig?Math.sin(clock*69)*jig:0),height/2+(jig?Math.cos(clock*57)*jig:0));ctx.scale(scale,scale);ctx.translate(-cam.x,-cam.y);
    const left=Math.max(0,Math.floor(cam.x-ww/2)-8),top=Math.max(0,Math.floor(cam.y-wh/2)-8);
    const sw=Math.min(terrain.width-left,Math.ceil(ww)+16),sh=Math.min(terrain.height-top,Math.ceil(wh)+16);
    if(sw>0&&sh>0)ctx.drawImage(terrain,left,top,sw,sh,left,top,sw,sh);
    if(!lampPool){lampPool=surface(200,140);const light=lampPool.getContext('2d');light.scale(1,.7);const glow=light.createRadialGradient(100,100,4,100,100,98);glow.addColorStop(0,'rgba(244,185,108,.18)');glow.addColorStop(.42,'rgba(246,171,84,.075)');glow.addColorStop(1,'rgba(246,171,84,0)');light.fillStyle=glow;light.fillRect(0,0,200,200);}
    for(const p of Object.values(g.heroes))if(p.hp>0)ctx.drawImage(lampPool,p.x-100,p.y-71);
    const art=window.LanternArt;
    if(art?.gate)art.gate(ctx,m.gate.x,m.gate.y,g.gateOpen,clock);else{ctx.fillStyle=g.gateOpen?'#e9c785':'#69837b';ctx.fillRect(m.gate.x-13,m.gate.y-12,26,24);}
    for(const d of g.drops){const it=globalThis.LanternGear.info(globalThis.LanternGear.item('drop',d.seed,d.depth,d.boss));if(art?.loot)art.loot(ctx,d.x,d.y,it.slot,it.rarity,clock);else{ctx.fillStyle='#fff1ac';ctx.fillRect(d.x-5,d.y-5,10,10);}}
    const party=Object.values(g.heroes),actors=[...g.enemies,...party].sort((a,b)=>a.y-b.y);
    for(const a of actors){const isHero=!a.kind;if(Math.abs(a.x-cam.x)>ww/2+60||Math.abs(a.y-cam.y)>wh/2+110)continue;
      if(a.wind>0){const radius=a.kind==='boss'?(a.cast?46:92):a.kind==='seer'?26:35;ctx.strokeStyle='#ff9b78';ctx.fillStyle='#e8695530';ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(a.x,a.y,radius,radius*.77,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
      if(isHero&&a.shield>0){ctx.strokeStyle='#87e4cd';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(a.x,a.y-11,21,27,0,0,Math.PI*2);ctx.stroke();}
      let above=42;
      if(art?.actor)above=art.actor(ctx,isHero?'hero':a.kind,a.x,a.y,{state:a,time:g.t,motion:opts.motion!==false,party:isHero&&party.length>1,moving:isHero?a.walking:a.move,facing:a.face,hit:isHero?(a.inv>.27?1:0):a.hit/.15,down:a.hp<=0,color:isHero?['#df9764','#71d3c6','#ba98ec','#e8cb74'][a.idx]:null,attacking:isHero?a.swing/.2:a.wind})||above;
      else {ctx.fillStyle=isHero?'#e9b168':a.kind==='boss'?'#bb7059':'#94b7a6';ctx.fillRect(a.x-11,a.y-22,22,24);}
      if(a.hp<a.maxHp&&a.hp>0&&!isHero){ctx.fillStyle='#172225';ctx.fillRect(a.x-13,a.y-above,26,3);ctx.fillStyle='#f49c88';ctx.fillRect(a.x-13,a.y-above,26*a.hp/a.maxHp,3);}
      if(isHero&&party.length>1){ctx.textAlign='center';ctx.fillStyle=a.id===id?'#ffeeab':'#a9f5e1';ctx.font='bold 12px sans-serif';ctx.fillText(a.name,a.x,a.y-above);}
    }
    for(const s of g.shots){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));ctx.fillStyle=s.kind==='hex'?'#ed87ce':'#ffe1a0';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-4);ctx.lineTo(-13,0);ctx.lineTo(-5,4);ctx.fill();ctx.restore();}
    for(const e of fx){e.age+=dt;if(e.age<e.life)paintFX(ctx,e,opts.motion===false);}fx=fx.filter(e=>e.age<e.life);ctx.restore();
    if(clock-miniAt>.13){miniAt=clock;mini.drawImage(miniBase,0,0);for(const e of g.enemies){mini.fillStyle=e.kind==='boss'?'#ff99be':'#e68876';mini.fillRect(e.x/48*5-1,e.y/48*5-1,3,3);}
      mini.strokeStyle=g.gateOpen?'#ffe493':'#af947c';mini.lineWidth=1.5;mini.strokeRect(m.gate.x/48*5-3,m.gate.y/48*5-3,6,6);for(const p of Object.values(g.heroes)){mini.fillStyle=p.id===id?'#fff1a8':'#8ff0e0';mini.beginPath();mini.arc(p.x/48*5,p.y/48*5,2.7,0,Math.PI*2);mini.fill();}}
  }
  function aim(x,y,h){return Math.atan2((y-height/2)/scale+cam.y-h.y,(x-width/2)/scale+cam.x-h.x);}
  function reset(serial=0){lastEvent=serial;key='';fx=[];shake=0;}
  globalThis.LanternView={draw,aim,reset,watch,resize};
})();
