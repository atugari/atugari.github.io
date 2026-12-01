(() => {
  'use strict';
  // Motifs are drawn in world pixels. Actors use a small, lazily rendered atlas.
  const ink = '#10202a', shadowInk = '#0b1721', bone = '#efdfb8', copper = '#b97b4e', gold = '#ebc780';
  const skins = new Map(), grounds = new Map(), gates = new Map(), spoils = new Map();
  const TAU = Math.PI * 2;
  const themes = [
    {seam:'#20373b',stone:['#394e4b','#354b49','#3a5050','#344a48','#405453'],edge:'#51635b',moss:'#526549',low:'#2a413f',rock:'#203739',top:'#425651',rim:'#55685b',void:'#102326',fire:'#e7b86d'},
    {seam:'#23353f',stone:['#394d58','#354a54','#3d515a','#344951','#41545a'],edge:'#54666a',moss:'#496562',low:'#2e424b',rock:'#22343e',top:'#3c505b',rim:'#53666a',void:'#101e29',fire:'#85cfce'},
    {seam:'#322e3b',stone:['#4b454a','#454348','#44454d','#4d4851','#4a4951'],edge:'#635c59',moss:'#5b5950',low:'#3b3842',rock:'#302c39',top:'#504752',rim:'#665963',void:'#211e2a',fire:'#f4bc83'}
  ];
  function poly(c, points, fill, border, weight=1.25) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(border){c.strokeStyle=border;c.lineWidth=weight;c.lineJoin='round';c.stroke();}
  }
  function line(c,points,color,weight=1){
    c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.strokeStyle=color;c.lineWidth=weight;c.lineCap='round';c.lineJoin='round';c.stroke();
  }
  function ellipse(c,x,y,rx,ry,fill,outline,w=1){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(outline){c.strokeStyle=outline;c.lineWidth=w;c.stroke();}
  }
  function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function glow(c,x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');ellipse(c,0,0,1,1,g);c.restore();
  }
  function stamp(w,h,paint){
    const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');c.lineJoin='round';c.lineCap='round';paint(c);return canvas;
  }
  function shade(hex,scale){
    if(!/^#[a-f\d]{6}$/i.test(hex))return hex;
    return '#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*scale)).toString(16).padStart(2,'0')).join('');
  }
  function seeded(s){let v=(s>>>0)||213;return ()=>(v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296;}
  function slab(c,x,y,w,h,p,r){
    const l=x+1,t=y+1,b=y+h-.65,rt=x+w-.7,cut=.7+r()*1.8;
    poly(c,[l+cut,t,rt-1.0,t,rt,t+1.5,rt,b-1,rt-1.7,b,l+1,b,l,b-1.8,l,t+cut],p.stone[Math.floor(r()*p.stone.length)]);
    line(c,[l,t+cut,l+cut,t,rt-2,t],p.edge,.75);
    line(c,[rt,b-2,rt-2,b,l+2,b],p.low,1.05);
    if(r()<.43){const sx=l+2+r()*Math.max(1,w-11),sy=t+2+r()*Math.max(1,h-5);line(c,[sx,sy,sx+1+r()*4,sy-.3],r()<.5?p.edge:p.low,.52);}
  }
  function ground(c,n,k,theme){
    const p=themes[theme],r=seeded(k*43477+theme*931+2133);
    if(n==='void'){
      rect(c,0,0,48,48,p.void);
      if(k%7===0){line(c,[0,28,9,23,17,26,28,18,39,20],p.rock,.55);rect(c,19,26,2,1,p.rock);}
      return;
    }
    if(n==='floor'){
      rect(c,0,0,48,48,p.seam);
      const stagger=k%2===0?26:17;
      slab(c,0,0,stagger,15,p,r);slab(c,stagger,0,48-stagger,15,p,r);
      slab(c,0,15,stagger-11,17,p,r);slab(c,stagger-11,15,29,17,p,r);slab(c,stagger+18,15,30-stagger,17,p,r);
      slab(c,0,32,stagger+3,16,p,r);slab(c,stagger+3,32,45-stagger,16,p,r);
      if(k%9===3){line(c,[5,0,8,3,7,6,12,8,11,12,15,15],p.seam,.95);line(c,[8,6,5,8,5,10],p.seam,.62);}
      if(k%11===2){for(let i=0;i<12;i++){let x=4+r()*11,y=28+r()*6;line(c,[x,y,x+1.5,y-.5],p.moss,.8);}}
      if(k%17===0){
        ellipse(c,24,24,11,8,undefined,p.low,1.4);ellipse(c,24,24,8,5.7,undefined,p.edge,.65);
        poly(c,[24,19,27,24,24,29,21,24],p.low,p.edge,.55);
        rect(c,12,23,2,1.3,p.edge);rect(c,34,23,2,1.3,p.edge);
      }
      return;
    }
    rect(c,0,0,48,48,p.rock);
    poly(c,[1,2,6,.8,42,.8,47,4,47,24,42,27,4,27,1,23],p.top,p.void,1.2);
    line(c,[2,17,2,5,7,2,42,2],p.rim,1.3);
    line(c,[5,23,42,23,46,20],p.rock,1.1);
    poly(c,[1,24,6,27,42,27,47,24,46,42,40,47,7,47,1,42],p.rock,p.void,1.3);
    line(c,[4,28,43,28],p.rim,.95);
    line(c,[6,29,6,40,10,43,40,43],p.top,1.4);
    line(c,[3,45,9,47,40,47,45,43],p.void,2);
    if(k%5===2){
      poly(c,[16,4,27,3,32,8,31,23,28,29,28,41,16,41,17,27,13,21,13,10],p.rock,p.void,1);
      poly(c,[13,8,26,6,31,9,29,12,15,14,11,11],p.rim,p.rock,.7);
      line(c,[18,14,18,34,17,38],p.rim,1.3);line(c,[23,14,23,36],p.top,1.7);
      poly(c,[14,37,26,36,30,40,29,43,13,43,11,41],p.top,p.void,1);
    }else if(k%13===3){
      glow(c,24,15,20,18,theme===1?'rgba(90,220,220,.34)':'rgba(253,172,64,.31)');
      line(c,[23,26,23,31,26,33,28,32],copper,2);
      poly(c,[18,18,30,18,28,23,22,25],copper,ink,1);
      poly(c,[20,19,19,15,23,10,24,5,28,11,27,14,29,13,28,18,25,20],p.fire);
      poly(c,[23,18,24,13,26,12,26,17,25,19],'#fff0bb');
    }else{
      line(c,[15,6,18,11,17,14,21,15],p.rock,.85);line(c,[27,30,28,35,25,39,26,42],p.void,.85);
      if(k%3===1)line(c,[4,7,6,4,17,4],p.rim,.6);
    }
  }
  function tile(c,type,x,y,size,variant,theme){
    theme=((Number(theme)||0)%3+3)%3;const k=(variant^(variant>>>11))>>>0,cell=k%40,id=type+':'+theme+':'+cell;
    let s=grounds.get(id);if(!s){s=stamp(48,48,ctx=>ground(ctx,type,cell,theme));grounds.set(id,s);}c.drawImage(s,x,y,size,size);
  }
  function boot(c,x,y,w=1){
    poly(c,[x-2.8*w,y-5,x+2*w,y-5,x+2.8*w,y-1,x+5*w,y+1,x+4*w,y+2,x-3*w,y+2],'#392d30',shadowInk,1.05);
    line(c,[x-.8*w,y-.7,x+2*w,y-.2,x+3.5*w,y+.7],'#af8a6a',.85);
  }
  function blade(c,angle,length=26){
    c.save();c.rotate(angle);line(c,[-5,0,2,0],copper,2.6);
    poly(c,[1,-2,5,-3, length-3,-2,length+2,0,length-4,2,2,2],'#acd2ce',ink,1.1);
    line(c,[4,-1.8,length-2,-1,length+1,0],'#fff0cd',1.12);
    line(c,[3,-4,2,-2,2,3,3,4],gold,1.65);ellipse(c,-5,0,1.4,1.4,gold,ink,.6);c.restore();
  }
  function lantern(c,x,y){
    glow(c,x,y-3,9,10,'rgba(254,187,81,.36)');
    line(c,[x-2,y-6,x-2,y-9,x,y-10,x+2,y-8,x+2,y-6],gold,.83);
    poly(c,[x-3.7,y-6,x+3.8,y-6,x+3,y-.5,x,y+2,x-3,y-.5],'#dd9949',ink,1);
    poly(c,[x-1.8,y-4.3,x+2,y-4.3,x+1.3,y-.7,x-.1,y+.2,x-1.5,y-.7],'#ffeb9d');
    line(c,[x-4,y-5.8,x+4,y-5.8],gold,1);
  }
  function hero(c,step,attack,color,back){
    const coat=color||'#df9764',shadeCoat=shade(coat,.6),deep=shade(coat,.42),lit=shade(coat,1.19);
    boot(c,-4,step);boot(c,5,-step);poly(c,[-6,-17,7,-16,8,-4,4,-2,1,-10,-2,-3,-6,-3,-8,-7],'#2a3c41',ink);
    poly(c,[-6,-29,-10,-21,-11,-15,-16,-11,-13,-9,-17,-5,-11,-5,-9,-2,-4,-6,-2,-4,2,-11,4,-23],deep,ink);
    poly(c,[-7,-26,-10,-16,-13,-10,-9,-12,-9,-8,-5,-12,0,-24],shadeCoat);
    poly(c,[-6,-27,1,-31,8,-25,9,-19,6,-11,7,-6,0,-7,-2,-10,-7,-7,-8,-12],coat,ink);
    poly(c,[0,-29,5,-28,9,-23,7,-16,4,-13,2,-16],shadeCoat);
    line(c,[-8,-12,-5,-10,-3,-13],lit,1);line(c,[-6,-14,5,-12],ink,2);
    poly(c,[-1,-15,3,-14,3,-11,-1,-12],gold,ink,.7);
    line(c,[-2,-27,5,-15],'#654a3b',2.3);line(c,[-1,-26,5,-16],gold,.7);
    poly(c,[-8,-26,-10,-30,-7,-36,-2,-39,3,-38,5,-34,8,-31,9,-28,4,-24,-3,-24],coat,ink,1.4);
    poly(c,[-8,-29,-7,-33,-2,-37,1,-37,-4,-32],lit);
    if(back){
      poly(c,[-6,-29,-2,-33,2,-32,5,-28,2,-24,-2,-25],shadeCoat);
      line(c,[-2,-36,3,-30,4,-28],lit,.9);
    }else{
      poly(c,[-4,-31,1,-34,7,-31,8,-29,5,-26,2,-25,-3,-27],'#263038',ink,.9);
      poly(c,[-6,-32,1,-36,6,-32,9,-30,5,-30,1,-32,-3,-30],shadeCoat);
      line(c,[1,-29,3,-29.3],'#ffe5a0',1.1);rect(c,5,-29.8,1.4,1.2,'#fff0ba');
      poly(c,[-6,-27,-2,-26,5,-27,6,-24,1,-22,-6,-24],shadeCoat);
    }
    line(c,[-6,-24,-10,-20,-10,-17],deep,3);lantern(c,-11,-7);
    c.save();c.translate(8,-17);blade(c,attack?-1.0+attack*1.75:-1.04,23);c.restore();
    poly(c,[4,-23,7,-22,10,-19,10,-16,7,-15,6,-18,3,-19],coat,ink,1);
    ellipse(c,9,-16,2.1,1.9,'#826951',ink,.65);
  }
  function wisp(c,step){
    const lift=step*.55;
    poly(c,[-5,-8,-10,-4,-13,-6,-12,-1,-5,-2,0,-7,4,-6,7,-9,4,-12],'#477e87',ink);
    poly(c,[-3,-12,-10,-13,-15,-19,-13,-13,-17,-13,-13,-8,-7,-7,0,-10],'#658c96',ink);
    poly(c,[0,-13,7,-16,14,-22-lift,13,-16,17,-17,14,-11,8,-8,2,-9],'#79a5ab',ink);
    poly(c,[-7,-14,-8,-19,-3,-21,-1,-27,3,-23,4,-19,8,-18,9,-13,5,-9,-2,-8],'#75beab',ink,1.3);
    poly(c,[-5,-17,-2,-21,0,-24,2,-22,-1,-16],'#b9e7bd');
    poly(c,[-5,-14,0,-16,6,-15,6,-12,2,-10,-3,-11],'#18343e',ink,.7);
    line(c,[0,-13.4,3.5,-14.2],'#fff4c4',1.8);line(c,[-12,-13,-8,-10], '#bed7bf',.85);
    rect(c,8,-24,1.7,1.7,'#d2d6a4');rect(c,-8,-20,1,1,'#ded8a4');
  }
  function hound(c,step,attack){
    const nose=attack?2:0;
    poly(c,[-11,-11,-17,-12,-22,-19,-21,-11,-24,-12,-19,-6,-12,-6],'#42586a',ink,1.2);
    poly(c,[-13,-10,-16,-5,-15,step+1,-9,step+1,-10,-1,-9,-5], '#313e4d',ink,1);
    poly(c,[6,-12,10,-9,9,-2-step,13,0-step,11,2-step,6,1-step,4,-5], '#657585',ink,1);
    poly(c,[-17,-10,-12,-17,-4,-19,4,-18,10,-22,14,-21,13,-13,8,-7,2,-6,-4,-8,-9,-5,-16,-5], '#56677c',ink,1.4);
    poly(c,[-14,-13,-7,-19,-2,-18,3,-22,4,-17,10,-21,8,-14,1,-12,-3,-15,-10,-11],'#80909c');
    poly(c,[-11,-6,-9,-8,-5,-7,-9,-1,-12,2-step,-17,2-step,-16,-step,-12,-2], '#607684',ink,1);
    poly(c,[2,-8,5,-8,9,-5,13,-2+step,17,-1+step,17,1+step,11,1+step,8,-2,3,-3], '#839098',ink,1);
    poly(c,[5,-17,6,-26,10,-23,14,-27,14,-21,18,-19,19+nose,-16,23+nose,-15,21+nose,-12,16,-13,15,-10,10,-12], '#627787',ink,1.15);
    poly(c,[7,-23,9,-20,10,-21],'#c88b7a');poly(c,[12,-22,14,-25,13,-21],'#d6a390');
    poly(c,[11,-18,15,-19,18,-17,15,-14,12,-15], '#2a3644');
    line(c,[13,-17.3,16,-17.5],'#ffb26c',1.55);
    poly(c,[17,-14,19,-14,18,-11],'#e5dab9');rect(c,21+nose,-16,2,2,ink);
  }
  function axe(c,x,y,scale=1){
    c.save();c.translate(x,y);c.scale(scale,scale);line(c,[0,6,3,-17],ink,3.7);line(c,[0,5,3,-17],copper,2);
    poly(c,[2,-19,7,-20,10,-23,12,-20,12,-14,9,-11,5,-14,2,-14,-2,-12,-5,-14,-6,-18,-3,-17], '#779291',ink,1);
    line(c,[10,-22,11,-20,11,-15,9,-12],'#cee0cb',1.1);rect(c,1,-18,3,4,gold);c.restore();
  }
  function guard(c,step,attack){
    boot(c,-6,step,1.22);boot(c,6,-step,1.22);
    poly(c,[-8,-16,9,-16,11,-5,7,-1,2,-3,0,-8,-3,-2,-8,-2,-10,-6],'#43575c',ink);
    poly(c,[-11,-25,-5,-30,4,-32,12,-28,15,-21,11,-13,5,-8,-6,-9,-12,-14], '#677f78',ink,1.5);
    poly(c,[-9,-24,-4,-29,1,-29,3,-23,-2,-19,-9,-21], '#91a399',ink,1);
    poly(c,[4,-29,11,-27,14,-22,12,-18,6,-19,2,-22], '#8c9380',ink,1);
    line(c,[-7,-15,8,-14],copper,2.8);rect(c,0,-16,3.5,3.5,gold);
    poly(c,[-7,-29,-8,-34,-5,-38,1,-40,6,-38,9,-32,8,-27,2,-24,-3,-26], '#637d7c',ink,1.4);
    poly(c,[-7,-33,-4,-37,1,-39,4,-37,0,-35,-2,-32], '#a6b4a0');
    poly(c,[-5,-32,8,-34,7,-29,3,-26,-2,-27], '#26373c',ink,.85);line(c,[0,-30,5,-31],'#ffd699',1.5);
    poly(c,[0,-39,2,-45,5,-43,4,-38],copper,ink,.8);
    axe(c,12+(attack?2:0),-13-(attack?2:0),.92);
    poly(c,[-13,-27,-5,-25,-3,-17,-5,-9,-12,-4,-18,-10,-19,-21], '#5f817b',ink,1.5);
    poly(c,[-13,-25,-7,-23,-6,-17,-8,-11,-12,-7,-16,-12,-16,-21], '#446764',gold,.9);
    poly(c,[-12,-22,-9,-17,-12,-10,-15,-17], '#b1a177',ink,.65);ellipse(c,-12,-17,1.6,1.6,'#e3bd75');
  }
  function seer(c,step,attack){
    poly(c,[-7,-27,2,-30,8,-24,7,-18,13,-8,7,-8,11,-2,3,-4,0,1,-5,-4,-11,-2,-9,-11,-14,-6,-11,-18], '#58486d',ink,1.4);
    poly(c,[-3,-22,3,-24,6,-18,4,-13,8,-5,2,-7,-1,-3,-3,-11,-6,-6,-5,-17], '#887697');
    poly(c,[-3,-17,1,-20,3,-12,1,-8,-2,-10], '#b4a7b6');line(c,[-9,-16,-10,-9,-9,-6], '#d2b18b',.9);
    poly(c,[-9,-23,-10,-30,-6,-33,-5,-38,0,-40,2,-35,7,-32,7,-26,2,-22,-3,-21], '#796186',ink,1.3);
    poly(c,[-7,-29,-4,-33,0,-34,5,-31,5,-26,0,-24,-5,-25], '#263742',ink,.85);
    poly(c,[-5,-29,0,-31,6,-29,2,-27,-2,-27], '#ceb3d7');
    line(c,[0,-29,2.2,-29.2], '#fff0c8',1.26);
    line(c,[4,-21,7,-16,12,-19], '#a896a0',2.2);
    const lift=attack?2:0;
    line(c,[10,-1,15,-31-lift],ink,3.1);line(c,[10,-1,15,-31-lift],copper,1.6);
    line(c,[15,-29-lift,11,-33-lift,12,-37-lift],gold,1.2);line(c,[15,-29-lift,19,-33-lift,19,-38-lift],gold,1.2);
    glow(c,15.5,-35-lift,8,8,'rgba(216,155,242,.40)');
    poly(c,[15,-40-lift,18,-35-lift,15,-31-lift,13,-35-lift],'#d395da',ink,.8);
    rect(c,15,-37-lift,1.15,3,'#ffe1f3');
  }
  function boss(c,step,attack){
    boot(c,-10,step,1.8);boot(c,9,-step,1.8);
    poly(c,[-15,-29,13,-29,16,-13,12,-4,6,-4,3,-11,0,-7,-5,-6,-9,-3,-15,-5,-18,-11], '#384752',shadowInk,1.7);
    poly(c,[-18,-42,-11,-48,-1,-48,7,-49,18,-43,22,-30,16,-18,12,-15,4,-14,-2,-16,-12,-13,-20,-21], '#43555d',shadowInk,1.8);
    poly(c,[-18,-37,-24,-37,-27,-29,-25,-22,-20,-19,-16,-23,-13,-31], '#556a6d',shadowInk,1.5);
    poly(c,[16,-37,24,-34,26,-28,24,-21,18,-19,13,-26], '#536970',shadowInk,1.5);
    poly(c,[-24,-36,-25,-44,-20,-42,-17,-47,-13,-44,-8,-47,-3,-43,-6,-37,-14,-32], '#77857c',shadowInk,1.6);
    poly(c,[9,-42,12,-47,15,-45,20,-47,22,-42,26,-42,29,-35,21,-31,14,-33], '#788376',shadowInk,1.6);
    line(c,[-22,-39,-16,-42,-10,-39], '#c4ae82',1.35);line(c,[14,-38,19,-41,24,-37], '#c4ae82',1.3);
    poly(c,[-11,-40,0,-43,12,-40,12,-31,8,-23,1,-17,-7,-22,-12,-31], '#9c7961',shadowInk,1.4);
    poly(c,[-8,-37,-1,-39,9,-37,8,-30,5,-24,0,-21,-5,-25,-9,-31], '#48393f',gold,.85);
    glow(c,0,-30,12,13,'rgba(250,150,71,.43)');
    poly(c,[-3,-25,-6,-30,-2,-34,-2,-38,2,-34,3,-32,6,-34,5,-29,1,-24], '#f4a353',ink,.7);
    poly(c,[-2,-28,0,-32,2,-30,1,-27], '#ffe3a2');
    poly(c,[-12,-20,13,-21,12,-17,-1,-15,-10,-16], '#70564a',shadowInk,.95);rect(c,-1,-20,4.5,3.4,gold);
    for(const x of [-14,14]){
      c.save();c.scale(x<0?-1:1,1);
      poly(c,[4,-47,8,-56,14,-59,19,-63,21,-69,22,-64,20,-58,14,-53,10,-45], '#c5ae89',shadowInk,1.2);
      poly(c,[13,-56,12,-62,9,-66,13,-65,16,-59], '#ddcaa6',shadowInk,.75);
      poly(c,[18,-61,24,-62,28,-66,27,-62,21,-58], '#e1c69c',shadowInk,.8);
      line(c,[7,-49,11,-55,15,-57], '#f4ddb1',.9);c.restore();
    }
    poly(c,[-11,-43,-11,-51,-7,-56,0,-58,8,-55,12,-48,9,-40,3,-35,-4,-36], '#556772',shadowInk,1.65);
    poly(c,[-9,-51,-6,-55,0,-57,4,-55,-3,-52,-4,-49], '#99a59b');
    poly(c,[-9,-47,-4,-50,0,-48,7,-50,10,-47,7,-42,1,-40,-5,-42], '#262d38',shadowInk,1.05);
    line(c,[-6,-46,-2,-44], '#f6bc75',1.85);line(c,[3,-44,7,-46], '#ffe0a0',1.85);
    poly(c,[-2,-43,0,-46,3,-42,1,-39], '#a0a398',ink,.8);
    const lift=attack?3:0;c.save();c.translate(22,-17-lift);c.rotate(attack?.22:-.08);axe(c,2,-3,1.55);c.restore();
    poly(c,[-23,-25,-18,-25,-16,-19,-18,-16,-21,-17,-24,-19], '#8b8372',ink,1.1);
    poly(c,[19,-25,23,-26,26,-23,24,-19,20,-19,18,-21], '#9d8b73',ink,1.1);
  }
  const painters={hero,wisp,hound,guard,seer,boss};
  function actor(c,kind,x,y,o={}){
    const painter=painters[kind];if(!painter)return;
    const t=o.time||0, movement=o.moving?((Math.floor(t*(kind==='hound'?10:7))%4+4)%4):0;
    const step=o.moving?[0,1.6,0,-1.6][movement]:0;
    const float=(kind==='wisp'||kind==='seer')?Math.sin(t*(kind==='wisp'?4.1:2.7)+(x%7))*(kind==='wisp'?2.1:1.15):0;
    const attacking=o.attacking>.05?1:0,back=kind==='hero'&&Math.sin(o.facing||0)<-.66,coat=kind==='hero'?(o.color||'#df9764'):'';
    const key=[kind,step,attacking,back?1:0,coat].join('/');
    let s=skins.get(key);
    if(!s){s=stamp(104,86,ctx=>{ctx.translate(51,76);painter(ctx,step,attacking,coat,back);});if(skins.size>=210)skins.delete(skins.keys().next().value);skins.set(key,s);}
    c.save();c.translate(Math.round(x),Math.round(y));const big=kind==='boss';
    ellipse(c,0,1.6,big?25:kind==='hound'?15:kind==='wisp'?8:12,big?7:4,'rgba(6,14,19,.49)');
    if(o.down){c.rotate(1.35);c.globalAlpha=.65;}
    if(Math.cos(o.facing||0)<-.03)c.scale(-1,1);
    c.translate(0,float+(o.moving?(movement%2?-.65:0):0));
    c.drawImage(s,-51,-76);
    if(o.hit>.14&&!o.down){c.save();c.globalAlpha=Math.min(.51,o.hit*.55);c.globalCompositeOperation='screen';c.drawImage(s,-51,-76);c.restore();}
    c.restore();
  }
  function gateImage(c,active){
    c.translate(34,52);
    const slab='#42575a',edge=active?'#ceac70':'#697b79',a=active?'#f8d48b':'#7e9087',deep=active?'#284845':'#203136';
    ellipse(c,0,0,26,8,'rgba(7,17,22,.58)');
    poly(c,[-23,1,-17,-12,15,-12,22,0,16,6,-17,6],slab,ink,1.5);
    for(let i=0;i<3;i++){const w=18-i*2.3;line(c,[-w,2-i*3,w,2-i*3],i===0?edge:'#6a7970',1.45);}
    poly(c,[-18,-4,-18,-23,-14,-32,-7,-38,0,-41,8,-37,15,-31,18,-22,18,-4,11,-5,10,-22,6,-28,0,-31,-6,-28,-10,-22,-11,-4], '#46595b',ink,1.5);
    poly(c,[-10,-5,-10,-20,-6,-27,0,-30,6,-27,10,-21,10,-5],deep,ink,1);
    line(c,[-16,-7,-16,-23,-12,-31,-5,-36,0,-38,7,-35,13,-29,16,-22,16,-7],edge,1.5);
    for(const v of [[-17,-19,-12,-19],[-15,-28,-10,-25],[-9,-35,-6,-30],[6,-34,4,-30],[14,-29,10,-25],[13,-18,17,-18]])line(c,v,'#1b2e34',1.3);
    poly(c,[-3,-36,0,-40,3,-36,1,-31,-1,-31],a,ink,.8);
    if(active){
      glow(c,0,-16,15,20,'rgba(241,190,98,.36)');
      poly(c,[0,-28,4,-19,1,-20,2,-13,-2,-15,-4,-12,-3,-21,0,-20], '#ffdd94');
      line(c,[-5,-10,0,-14,5,-10],a,1.3);line(c,[-5,-6,0,-10,5,-6],a,1.3);
    }else{line(c,[-6,-22,6,-9],'#68706a',1.6);line(c,[6,-22,-6,-9],'#68706a',1.6);ellipse(c,0,-16,3.4,3.4,'#675b4d',ink,.9);}
  }
  function gate(c,x,y,active,time){
    const key=active?1:0;if(!gates.has(key))gates.set(key,stamp(68,65,g=>gateImage(g,active)));
    c.drawImage(gates.get(key),x-34,y-52);
    if(active){c.save();c.globalAlpha=.5+.28*Math.sin((time||0)*3);line(c,[x-9,y+5,x,y+7,x+9,y+5],'#e6c383',1.15);c.restore();}
  }
  function loot(c,x,y,slot,rarity,time){
    const colors=['#d9dcc3','#8ad6e1','#dfacf0','#ffd07c'],col=colors[rarity]||colors[0];
    const id=slot+'/'+rarity;
    if(!spoils.has(id))spoils.set(id,stamp(34,38,g=>{
      g.translate(17,27);glow(g,0,-5,13,13,col+'44');
      if(slot==='weapon'){g.rotate(-.9);blade(g,0,12);}
      else if(slot==='armor'){
        poly(g,[-7,-9,-4,-12,-2,-9,2,-9,5,-12,8,-8,6,-5,4,-5,5,1,0,4,-5,1,-4,-5,-6,-5],'#50676a',ink,1.1);
        line(g,[-4,-8,0,-5,4,-8],col,1.4);line(g,[-2,-2,0,0,3,-2],col,1);
      }else{
        line(g,[-6,-11,-4,-6,0,-4,4,-6,6,-10],gold,1.25);
        poly(g,[0,-7,5,-2,3,2,0,5,-4,1,-5,-2],col,ink,1.1);
        poly(g,[0,-4,2,-2,0,2,-2,-1], '#4d5961');
      }
    }));
    const bob=Math.sin((time||0)*3.6+x*.05)*1.7;
    c.save();c.translate(x,y);ellipse(c,0,1,8,2.4,'rgba(10,19,24,.4)');c.drawImage(spoils.get(id),-17,-27+bob);c.restore();
  }
  globalThis.LanternField={tile,actor,gate,loot};
})();
