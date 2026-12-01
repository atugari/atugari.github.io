(() => {
  "use strict";
  const TILE = 48, W = 29, H = 23, cache = new Map();
  function generator(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function generate(seed, depth) {
    const key = seed + "/" + depth;
    if (cache.has(key)) return cache.get(key);
    const rnd = generator((seed ^ Math.imul(depth, 0x7f4a7c15)) >>> 0);
    const int = (a,b) => a + Math.floor(rnd() * (b-a+1));
    const cells = new Uint8Array(W * H), rooms = [];
    const carve = (x,y) => { if(x>0 && y>0 && x<W-1 && y<H-1) cells[y*W+x]=1; };
    for(let i=0;i<4;i++){
      const w=int(8,11), h=int(6,9), left=1+(i%2)*14+int(0,12-w), top=1+(i>>1)*11+int(0,9-h);
      for(let y=top;y<top+h;y++) for(let x=left;x<left+w;x++) carve(x,y);
      rooms.push({x:left+Math.floor(w/2),y:top+Math.floor(h/2),left,top,w,h});
    }
    const edges=[[0,1],[0,2],[1,3],[2,3]], omit=int(0,5);
    for(let i=0;i<4;i++){
      if(i===omit) continue;
      const [from,to]=edges[i], a=rooms[from], b=rooms[to];
      let x=a.x,y=a.y;
      function horizontal(){while(x!==b.x){carve(x,y);carve(x,y+1);x+=Math.sign(b.x-x);}carve(x,y);carve(x,y+1);}
      function vertical(){while(y!==b.y){carve(x,y);carve(x+1,y);y+=Math.sign(b.y-y);}carve(x,y);carve(x+1,y);}
      if(rnd()<.5){horizontal();vertical();}else{vertical();horizontal();}
    }
    const startIndex=int(0,3), start=rooms[startIndex], end=rooms[3-startIndex];
    const point=r=>({x:(r.x+.5)*TILE,y:(r.y+.5)*TILE});
    const floor=[];
    for(let i=0;i<cells.length;i++) if(cells[i]) floor.push(i);
    const map={cells,rooms,floor,start:point(start),gate:point(end),fields:new Map()};
    if(cache.size>20) cache.delete(cache.keys().next().value);
    cache.set(key,map);return map;
  }
  function walkable(map,x,y){ const col=Math.floor(x/TILE),row=Math.floor(y/TILE);return col>=0&&col<W&&row>=0&&row<H&&map.cells[row*W+col]===1; }
  function fits(map,x,y,r){return walkable(map,x-r,y-r)&&walkable(map,x+r,y-r)&&walkable(map,x-r,y+r)&&walkable(map,x+r,y+r);}
  function move(map,body,dx,dy,r=10){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/12));
    for(let i=0;i<steps;i++){if(fits(map,body.x+dx/steps,body.y,r))body.x+=dx/steps;if(fits(map,body.x,body.y+dy/steps,r))body.y+=dy/steps;}
  }
  const cellAt=(x,y)=>Math.floor(y/TILE)*W+Math.floor(x/TILE);
  function field(map,goal){
    if(map.fields.has(goal)) return map.fields.get(goal);
    const d=new Int16Array(W*H);d.fill(-1);const queue=[goal];d[goal]=0;
    for(let j=0;j<queue.length;j++){const t=queue[j];for(const n of [t-1,t+1,t-W,t+W]) if(map.cells[n]&&d[n]===-1){d[n]=d[t]+1;queue.push(n);}}
    if(map.fields.size>20)map.fields.delete(map.fields.keys().next().value);map.fields.set(goal,d);return d;
  }
  function direction(map,a,b){
    const here=cellAt(a.x,a.y), there=cellAt(b.x,b.y), d=field(map,there);
    let x=b.x,y=b.y;
    if(d[here]>1){
      let next=here;
      for(const n of [here-1,here+1,here-W,here+W]) if(d[n]>=0 && d[n]<d[next]) next=n;
      x=(next%W+.5)*TILE;y=(Math.floor(next/W)+.5)*TILE;
    }
    const dx=x-a.x,dy=y-a.y,mag=Math.hypot(dx,dy)||1;return {x:dx/mag,y:dy/mag};
  }
  function sight(map,a,b){
    const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/18);
    for(let i=1;i<n;i++)if(!walkable(map,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    return true;
  }
  globalThis.LanternMap={TILE,W,H,generate,generator,walkable,move,cellAt,field,direction,sight};
})();
