(function(){const M={"engines/lits.js":function(require,module,exports){
(function(root,f){const x=f(typeof module==='object'&&module.exports?require("core.js"):root.PuzzleCore);if(typeof module==='object'&&module.exports)module.exports=x;else root.LITS=x;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';const {LimitError}=C,VERSION='1.0.0',cache=new Map();
function shapes(){const bases={I:[[0,0],[0,1],[0,2],[0,3]],L:[[0,0],[1,0],[2,0],[2,1]],T:[[0,0],[0,1],[0,2],[1,1]],S:[[0,1],[0,2],[1,0],[1,1]]},result=[];for(const [shape,points] of Object.entries(bases)){const seen=new Set();for(let t=0;t<8;t++){let p=points.map(([a,b])=>{if(t&1)[a,b]=[b,a];if(t&2)a=-a;if(t&4)b=-b;return[a,b];});const ar=Math.min(...p.map(x=>x[0])),ac=Math.min(...p.map(x=>x[1]));p=p.map(([r,c])=>[r-ar,c-ac]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const key=JSON.stringify(p);if(!seen.has(key)){seen.add(key);result.push({shape,points:p});}}}return result;}
const SHAPES=shapes();
function placements(w,h){const key=w+','+h;if(cache.has(key))return cache.get(key);const a=[];for(const {shape,points} of SHAPES){const rh=Math.max(...points.map(x=>x[0]))+1,cw=Math.max(...points.map(x=>x[1]))+1;for(let r=0;r<=h-rh;r++)for(let c=0;c<=w-cw;c++){const cells=points.map(([dr,dc])=>(r+dr)*w+c+dc).sort((a,b)=>a-b);a.push({shape,cells,key:cells.join(','),uid:a.length});}}a.sort((a,b)=>a.key.localeCompare(b.key));cache.set(key,a);return a;}
function model(p){C.dims(p,'lits');const m=C.partition(p),all=placements(m.w,m.h),candidates=p.rooms.map(()=>[]);for(const x of all){const owner=m.owner[x.cells[0]];if(x.cells.every(i=>m.owner[i]===owner))candidates[owner].push(x);}const squares=[];for(let r=0;r<m.h-1;r++)for(let c=0;c<m.w-1;c++){const i=r*m.w+c;squares.push([i,i+1,i+m.w,i+m.w+1]);}const adjacent=Array.from({length:p.rooms.length},()=>new Set());for(let i=0;i<m.N;i++)for(const j of m.adj[i])if(j>=0&&m.owner[i]!==m.owner[j])adjacent[m.owner[i]].add(m.owner[j]);return {...m,p,candidates,squares,adjacent,compatibility:new Map(),squareAt:Array.from({length:m.N},(_,i)=>squares.filter(q=>q.includes(i)))};}
function touch(a,b,adj){const set=new Set(b.cells);return a.cells.some(i=>adj[i].some(j=>set.has(j)));}
function compatible(a,b,m){const key=a.uid*100000+b.uid;if(m.compatibility.has(key))return m.compatibility.get(key);let valid=!(a.shape===b.shape&&touch(a,b,m.adj));if(valid){const both=new Set([...a.cells,...b.cells]);valid=!a.cells.some(i=>m.squareAt[i].some(q=>q.every(j=>both.has(j))));}m.compatibility.set(key,valid);return valid;}
function validateSolution(p,s){try{const m=model(p),a=s?.cells;if(!Array.isArray(a)||a.length!==m.N||a.some(v=>v!==0&&v!==1))return {valid:false,reason:'解答形式'};const pieces=[];for(let k=0;k<p.rooms.length;k++){const cells=p.rooms[k].cells.filter(i=>a[i]);if(cells.length!==4||!C.connected(cells,m.adj))return {valid:false,reason:'部屋のテトロミノ'};const found=m.candidates[k].find(x=>x.cells.every(i=>a[i]));if(!found)return {valid:false,reason:'2×2のテトロミノ'};pieces.push(found);}for(let k=0;k<pieces.length;k++)for(const j of m.adjacent[k])if(j>k&&pieces[k].shape===pieces[j].shape&&touch(pieces[k],pieces[j],m.adj))return {valid:false,reason:'同形ピースの接触'};for(let r=0;r<m.h-1;r++)for(let c=0;c<m.w-1;c++){const i=r*m.w+c;if(a[i]&&a[i+1]&&a[i+m.w]&&a[i+m.w+1])return {valid:false,reason:'2×2の黒マス'};}if(!C.connected(a.map((v,i)=>v?i:-1).filter(i=>i>=0),m.adj))return {valid:false,reason:'黒マスの分断'};return {valid:true};}catch(e){return {valid:false,reason:e.message};}}
function propagate(m,d,b,level=1){let changed=true;while(changed){if(++b.passes%8===0&&Date.now()>b.deadline)throw new LimitError();changed=false;const filter=(k,pred)=>{const a=d[k].filter(pred);if(a.length!==d[k].length){d[k]=a;changed=true;}return a.length>0;};for(const a of d)if(!a.length)return false;
 const possible=new Uint8Array(m.N),forced=new Uint8Array(m.N);for(let k=0;k<d.length;k++){const frequency=new Uint16Array(m.N);for(const j of d[k])for(const i of m.candidates[k][j].cells)frequency[i]++;for(const i of m.p.rooms[k].cells){possible[i]=frequency[i]>0?1:0;forced[i]=frequency[i]===d[k].length?1:0;}}
 for(const q of m.squares){const n=q.reduce((s,i)=>s+forced[i],0);if(n===4)return false;if(n===3){const i=q.find(i=>!forced[i]),k=m.owner[i];if(!filter(k,j=>!m.candidates[k][j].cells.includes(i)))return false;}}
 for(let k=0;k<d.length;k++)for(const l of m.adjacent[k]){
  if(level===0&&d[l].length!==1)continue;
  if(!filter(k,j=>d[l].some(a=>compatible(m.candidates[k][j],m.candidates[l][a],m))))return false;
 }
 if(changed)continue;
 if(level>=1){const required=[];for(let i=0;i<m.N;i++)if(forced[i])required.push(i);if(required.length){const reach=(omit=-1)=>{const q=[required[0]],seen=new Uint8Array(m.N);seen[q[0]]=1;for(let a=0;a<q.length;a++)for(const j of m.adj[q[a]])if(j>=0&&j!==omit&&possible[j]&&!seen[j]){seen[j]=1;q.push(j);}return seen;};const seen=reach();if(required.some(i=>!seen[i]))return false;for(let k=0;k<d.length;k++)if(!filter(k,j=>m.candidates[k][j].cells.every(i=>seen[i])))return false;
   if(!changed&&required.length>1)for(let i=0;i<m.N;i++)if(possible[i]&&!forced[i]){const seen=reach(i);if(required.some(j=>!seen[j])){const k=m.owner[i];if(!filter(k,j=>m.candidates[k][j].cells.includes(i)))return false;}}
  }
  const regionGraph=Array.from({length:d.length},()=>[]);for(let k=0;k<d.length;k++)for(const l of m.adjacent[k])if(d[k].some(j=>d[l].some(a=>{const u=m.candidates[k][j],v=m.candidates[l][a];return u.shape!==v.shape&&touch(u,v,m.adj)&&compatible(u,v,m);})))regionGraph[k].push(l);if(!C.connected(d.map((_,i)=>i),regionGraph))return false;
 }
 }return true;}
function decode(m,d){const cells=new Array(m.N).fill(0);for(let k=0;k<d.length;k++)for(const i of m.candidates[k][d[k][0]].cells)cells[i]=1;return {cells};}
function initial(m){return m.candidates.map(a=>a.map((_,j)=>j));}
function solve(p,o={}){const m=model(p),b=C.budget(o),solutions=[],limit=o.limit??2;if(!Number.isInteger(limit)||limit<1||limit>100)throw new TypeError('limitは1〜100');function dfs(d){C.tick(b);if(!propagate(m,d,b))return;let k=-1;for(let i=0;i<d.length;i++)if(d[i].length>1&&(k<0||d[i].length<d[k].length))k=i;if(k<0){const s=decode(m,d);if(validateSolution(p,s).valid)solutions.push(s);return;}const choices=o.rng?C.shuffle([...d[k]],o.rng):d[k];for(const j of choices){const next=d.map(a=>[...a]);next[k]=[j];dfs(next);if(solutions.length>=limit)return;}}try{dfs(initial(m));return {status:'complete',count:solutions.length,solutions,nodes:b.nodes};}catch(e){if(e instanceof LimitError)return {status:'limit',count:solutions.length,solutions,nodes:b.nodes};throw e;}}
function rate(p,o={}){const m=model(p),b=C.budget(o);try{for(let level=0;level<=2;level++){const d=initial(m),trace=[];const run=()=>{const before=d.map(a=>[...a]),ok=propagate(m,d,b,Math.min(level,1));if(ok)for(let i=0;i<d.length;i++)if(before[i].length!==d[i].length)trace.push({rule:'direct',room:i,before:before[i],after:[...d[i]]});return ok;};let change=true;while(change){C.tick(b);change=false;if(!run())return {status:'invalid'};if(level===2)for(let i=0;i<d.length;i++)if(d[i].length>1)for(const j of [...d[i]]){const next=d.map(a=>[...a]);next[i]=[j];C.tick(b);if(!propagate(m,next,b,1)){const before=[...d[i]];d[i]=d[i].filter(x=>x!==j);trace.push({rule:'contradiction',room:i,before,after:[...d[i]],rejected:j});change=true;if(!d[i].length||!run())return {status:'invalid'};}}}
  if(d.every(a=>a.length===1)){const solution=decode(m,d);if(!validateSolution(p,solution).valid)return {status:'invalid'};return {status:'rated',level,difficulty:['easy','normal','hard'][level],method:['確定ピース・2×2の推論','候補同士の整合・連結推論','候補ピースの矛盾検証'][level],trace,solution};}
 }return {status:'beyond'};}catch(e){if(e instanceof LimitError)return {status:'limit'};throw e;}}
function candidate(n,rng){const g=C.grid(n,n),all=placements(n,n),chosen=[],black=new Set(),owner=new Int16Array(g.N).fill(-1),target=Math.floor(g.N*.64/4);
 for(let step=0;step<target;step++){const valid=[];for(const p of all){if(p.cells.some(i=>black.has(i)))continue;if(chosen.length&&!chosen.some(x=>touch(p,x,g.adj)))continue;if(chosen.some(x=>x.shape===p.shape&&touch(p,x,g.adj)))continue;const added=new Set([...black,...p.cells]);let square=false;for(const i of p.cells){const r=Math.floor(i/n),c=i%n;for(const dr of [-1,0])for(const dc of [-1,0]){const rr=r+dr,cc=c+dc;if(rr>=0&&cc>=0&&rr<n-1&&cc<n-1){const a=rr*n+cc;if([a,a+1,a+n,a+n+1].every(j=>added.has(j)))square=true;}}}if(!square)valid.push(p);}
  if(!valid.length)break;const p=valid[Math.floor(rng()*valid.length)],k=chosen.length;chosen.push(p);for(const i of p.cells){black.add(i);owner[i]=k;}
 }
 if(chosen.length<Math.max(3,target-2))return null;const frontier=[];for(const i of black)for(const j of g.adj[i])if(j>=0&&owner[j]<0)frontier.push([j,owner[i]]);
 while(frontier.length){const a=Math.floor(rng()*frontier.length),[i,k]=frontier[a];frontier[a]=frontier.at(-1);frontier.pop();if(owner[i]>=0)continue;owner[i]=k;for(const j of g.adj[i])if(j>=0&&owner[j]<0)frontier.push([j,k]);}
 const rooms=chosen.map(()=>({cells:[]}));for(let i=0;i<g.N;i++)rooms[owner[i]].cells.push(i);if(rooms.some(r=>r.cells.length>22)||rooms.filter(r=>r.cells.length===4).length>chosen.length*.5)return null;
 return {puzzle:{type:'lits',width:n,height:n,rooms},solution:{cells:Array.from({length:g.N},(_,i)=>black.has(i)?1:0)}};
}
function refine(g,rng,deadline){const p=g.puzzle,grid=C.grid(p.width,p.height),past=new Set();
 for(let step=0;step<120&&Date.now()<deadline;step++){
  const s=solve(p,{maxNodes:15000,timeoutMs:Math.min(1000,deadline-Date.now())});if(s.status!=='complete')return null;if(s.count===1)return s;if(!s.count)return null;
  if(step%4===3)g.solution=s.solutions[Math.floor(rng()*s.solutions.length)];
  const owner=new Int16Array(grid.N);p.rooms.forEach((r,k)=>r.cells.forEach(i=>owner[i]=k));past.add(Array.from(owner).join(','));const moves=[];
  for(let i=0;i<grid.N;i++)if(!g.solution.cells[i]&&s.solutions.some(a=>a.cells[i])){const from=owner[i],q=[i],previous=new Map([[i,-1]]),destinations=new Map();
   for(let a=0;a<q.length;a++){const v=q[a];for(const j of grid.adj[v])if(j>=0){if(owner[j]!==from){if(!destinations.has(owner[j]))destinations.set(owner[j],v);}else if(!g.solution.cells[j]&&!previous.has(j)){previous.set(j,v);q.push(j);}}}
   for(const [to,end] of destinations){const moved=new Set();for(let v=end;v>=0;v=previous.get(v))moved.add(v);const remaining=p.rooms[from].cells.filter(j=>!moved.has(j)),black=remaining.find(j=>g.solution.cells[j]),reach=new Set([black]),queue=[black];
    for(let a=0;a<queue.length;a++)for(const j of grid.adj[queue[a]])if(owner[j]===from&&!moved.has(j)&&!reach.has(j)){reach.add(j);queue.push(j);}
    for(const j of remaining)if(!reach.has(j))moved.add(j);if([...moved].some(j=>g.solution.cells[j]))continue;
    for(const j of moved)owner[j]=to;const key=Array.from(owner).join(',');for(const j of moved)owner[j]=from;if(past.has(key))continue;
    const remove=[...moved],score=s.solutions.reduce((v,a)=>v+remove.reduce((z,j)=>z+a.cells[j],0),0);moves.push({remove,from,to,priority:score*3-remove.length*.15+rng()*.3});
   }
  }
  if(!moves.length){g.solution=s.solutions[Math.floor(rng()*s.solutions.length)];if(step%4===3)return null;continue;}
  moves.sort((a,b)=>b.priority-a.priority);const {remove,from,to}=moves[0],set=new Set(remove);p.rooms[from].cells=p.rooms[from].cells.filter(j=>!set.has(j));p.rooms[to].cells.push(...remove);p.rooms[to].cells.sort((a,b)=>a-b);
 }return null;
}
function simplify(g,rng,deadline){const p=g.puzzle,grid=C.grid(p.width,p.height);
 for(let step=0;step<p.rooms.length;step++){const rr=rate(p,{timeoutMs:Math.min(1500,deadline-Date.now())});if(rr.status==='rated'&&rr.level===0)return rr;if(p.rooms.filter(r=>r.cells.length===4).length>=p.rooms.length*.6)return null;let done=false;
  for(const k of C.shuffle(p.rooms.map((_,k)=>k),rng)){const room=p.rooms[k];if(room.cells.length===4)continue;const white=new Set(room.cells.filter(i=>!g.solution.cells[i])),components=[];while(white.size){const q=[white.values().next().value];white.delete(q[0]);for(let a=0;a<q.length;a++)for(const j of grid.adj[q[a]])if(white.has(j)){white.delete(j);q.push(j);}components.push(q);}
   const owner=new Int16Array(grid.N);p.rooms.forEach((r,k)=>r.cells.forEach(i=>owner[i]=k));const assignments=[];let feasible=true;for(const comp of components){const dest=[...new Set(comp.flatMap(i=>grid.adj[i].filter(j=>j>=0&&owner[j]!==k).map(j=>owner[j])))];if(!dest.length){feasible=false;break;}assignments.push([comp,dest[Math.floor(rng()*dest.length)]]);}if(!feasible)continue;
   const old=p.rooms.map(r=>({cells:[...r.cells]}));room.cells=room.cells.filter(i=>g.solution.cells[i]);for(const [comp,to] of assignments){p.rooms[to].cells.push(...comp);p.rooms[to].cells.sort((a,b)=>a-b);}const s=solve(p,{timeoutMs:Math.min(1500,deadline-Date.now())});if(s.status==='complete'&&s.count===1){g.solution=s.solutions[0];done=true;break;}p.rooms=old;
  }if(!done)return null;
 }return null;
}
function canonical(p){model(p);return C.canonical(p,cell=>p.rooms.map(r=>r.cells.map(cell).sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]));}
function generate(){throw new Error('作者用の生成器はサイトに含まれていません');}
return {VERSION,generate,solve,rate,canonical,validateSolution,model,SHAPES};
});

},"core.js":function(require,module,exports){
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.PuzzleCore=x;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='1.0.0';class LimitError extends Error{constructor(message='検証の制限に達しました。未検証の問題は返しません。'){super(message);this.name='LimitError';}}
function random(seed){let a=2166136261;for(const c of String(seed))a=Math.imul(a^c.charCodeAt(0),16777619);return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function budget(o={}){return {deadline:Date.now()+(o.timeoutMs??10000),max:o.maxNodes??200000,nodes:0,passes:0};}
function tick(b){if(++b.nodes>b.max||Date.now()>b.deadline)throw new LimitError();}
function grid(w,h){const N=w*h,adj=Array.from({length:N},(_,i)=>{const r=Math.floor(i/w),c=i%w;return [r?i-w:-1,c<w-1?i+1:-1,r<h-1?i+w:-1,c?i-1:-1];});return {w,h,N,adj};}
function connected(vertices,adj){if(!vertices.length)return false;const set=new Set(vertices),q=[vertices[0]],seen=new Set(q);for(let k=0;k<q.length;k++)for(const j of adj[q[k]])if(set.has(j)&&!seen.has(j)){seen.add(j);q.push(j);}return seen.size===vertices.length;}
function dims(p,type){if(!p||p.type!==type||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<2||p.height<2||p.width>16||p.height>16)throw new TypeError('盤面形式が不正です');return grid(p.width,p.height);}
function partition(p,rect=false){const g=grid(p.width,p.height),owner=new Int16Array(g.N).fill(-1);if(!Array.isArray(p.rooms)||!p.rooms.length)throw new TypeError('部屋がありません');p.rooms.forEach((room,k)=>{if(!Array.isArray(room.cells)||!room.cells.length)throw new TypeError('部屋の形式が不正です');for(const i of room.cells){if(!Number.isInteger(i)||i<0||i>=g.N||owner[i]>=0)throw new TypeError('部屋の重複または範囲外です');owner[i]=k;}if(!connected(room.cells,g.adj))throw new TypeError('部屋が分断されています');if(rect){const rows=room.cells.map(i=>Math.floor(i/g.w)),cols=room.cells.map(i=>i%g.w);if((Math.max(...rows)-Math.min(...rows)+1)*(Math.max(...cols)-Math.min(...cols)+1)!==room.cells.length)throw new TypeError('部屋が長方形ではありません');}});if(owner.some(x=>x<0))throw new TypeError('部屋に属さないマスがあります');return {...g,owner};}
function canonical(p,extra){const forms=[];for(let t=0;t<8;t++){const swap=t&1,w=swap?p.height:p.width,h=swap?p.width:p.height;const xy=(r,c)=>{let a=r,b=c;if(swap)[a,b]=[b,a];if(t&2)a=h-1-a;if(t&4)b=w-1-b;return[a,b];},cell=i=>{const [r,c]=xy(Math.floor(i/p.width),i%p.width);return r*w+c;};forms.push(JSON.stringify([p.type,w,h,extra(cell,xy)]));}return forms.sort()[0];}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(16).padStart(8,'0');}
function options(o){const n=o.width??6;if(![4,5,6,7,8,9,10,11,12,13,14,15,16].includes(n)||(o.height??n)!==n||!['easy','normal','hard'].includes(o.difficulty??'easy'))throw new TypeError('サイズ6/8/10/12、難しさeasy/normal/hardを指定してください');return {n,difficulty:o.difficulty??'easy',seed:String(o.seed??Date.now()+'-'+Math.random()),deadline:Date.now()+(o.timeoutMs??30000)};}
function roomKey(p,cell){return p.rooms.map(r=>[r.cells.map(cell).sort((a,b)=>a-b),r.count??null]).sort((a,b)=>a[0][0]-b[0][0]);}
return {VERSION,LimitError,random,shuffle,budget,tick,grid,connected,dims,partition,canonical,hash,options,roomKey};
});

}},cache={};function require(k){if(cache[k])return cache[k].exports;const m={exports:{}};cache[k]=m;M[k](require,m,m.exports);return m.exports;}window.RULE_ENGINE=Object.fromEntries(Object.entries(require("engines/lits.js")).filter(([k])=>k!=="generate"));window.BOARD_CORE=require("core.js");})();