(function(){const M={"engines/heteromino.js":function(require,module,exports){
(function(root,f){const x=f(typeof module==='object'&&module.exports?require("core.js"):root.PuzzleCore,typeof module==='object'&&module.exports?require("exact-cover.js"):root.PuzzleExactCover);if(typeof module==='object'&&module.exports)module.exports=x;else root.Heteromino=x;})(typeof globalThis!=='undefined'?globalThis:this,function(C,E){
'use strict';const VERSION='1.0.0';
function input(p){const g=C.dims(p,'heteromino');if(!Array.isArray(p.blocked)||new Set(p.blocked).size!==p.blocked.length||p.blocked.some(i=>!Number.isInteger(i)||i<0||i>=g.N))throw new TypeError('黒マスが不正です');return {...g,p,blocked:new Set(p.blocked)};}
function signature(cells,w){const rs=cells.map(i=>Math.floor(i/w)),cs=cells.map(i=>i%w),r=Math.min(...rs),c=Math.min(...cs);return cells.map(i=>[Math.floor(i/w)-r,i%w-c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(p=>p.join(',')).join(';');}
function pieces(g){const out=[],seen=new Set();for(let i=0;i<g.N;i++)if(!g.blocked.has(i))for(const j of g.adj[i])if(j>=0&&!g.blocked.has(j))for(const k of [...g.adj[i],...g.adj[j]])if(k>=0&&k!==i&&k!==j&&!g.blocked.has(k)){const cells=[i,j,k].sort((a,b)=>a-b),key=cells.join(',');if(seen.has(key))continue;seen.add(key);out.push({cells,shape:signature(cells,g.w)});}return out;}
function conflict(g,a,b){return a.shape===b.shape&&a.cells.some(i=>g.adj[i].some(j=>b.cells.includes(j)));}
function model(p){const g=input(p);return E.prepare({...g,pieces:pieces(g),universe:Array.from({length:g.N},(_,i)=>i).filter(i=>!g.blocked.has(i)),extraConflict:(a,b)=>conflict(g,a,b)});}
function decode(m,d){const cells=new Array(m.N).fill(-1);m.pieces.filter((_,k)=>d[k]===2).sort((a,b)=>a.cells[0]-b.cells[0]).forEach((p,k)=>p.cells.forEach(i=>cells[i]=k));return {cells};}
function validateSolution(p,s){try{const g=input(p),a=s?.cells;if(!Array.isArray(a)||a.length!==g.N)return {valid:false,reason:'解答形式'};const groups=new Map();for(let i=0;i<g.N;i++){if(g.blocked.has(i)){if(a[i]!==-1)return {valid:false,reason:'黒マスへの分割'};continue;}if(!Number.isInteger(a[i])||a[i]<0)return {valid:false,reason:'領域の欠落'};if(!groups.has(a[i]))groups.set(a[i],[]);groups.get(a[i]).push(i);}const shapes=new Map();for(const [k,cells] of groups){if(cells.length!==3||!C.connected(cells,g.adj))return {valid:false,reason:'連結した3マスの領域'};shapes.set(k,signature(cells,g.w));}for(let i=0;i<g.N;i++)if(!g.blocked.has(i))for(const j of g.adj[i])if(j>=0&&!g.blocked.has(j)&&a[i]!==a[j]&&shapes.get(a[i])===shapes.get(a[j]))return {valid:false,reason:'形と向きの同じ領域の隣接'};return {valid:true};}catch(e){return {valid:false,reason:e.message};}}
function solve(p,o={}){return E.solve(model(p),s=>validateSolution(p,s).valid,decode,o);}
function rate(p,o={}){const r=E.rate(model(p),s=>validateSolution(p,s).valid,decode,o);if(r.status==='rated')r.method=['3マス領域の候補・同じ形と向きの隣接禁止','領域候補と未分割マスの整合性','領域候補の矛盾検証'][r.level];return r;}
function canonical(p){input(p);return C.canonical(p,cell=>p.blocked.map(cell).sort((a,b)=>a-b));}
function generate(){throw new Error('作者用の生成器はサイトに含まれていません');}
return {VERSION,generate,solve,rate,canonical,validateSolution,model};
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

},"exact-cover.js":function(require,module,exports){
(function(root,f){const x=f(typeof module==='object'&&module.exports?require("core.js"):root.PuzzleCore);if(typeof module==='object'&&module.exports)module.exports=x;else root.PuzzleExactCover=x;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';
// m: universe cells, candidate pieces, per-cell coverage, conflicts and optional
// numerical constraints. The original puzzle is kept outside this shared search.
function prepare(m){m.cover=Array.from({length:m.N},()=>[]);m.pieces.forEach((p,k)=>p.cells.forEach(i=>m.cover[i].push(k)));m.conflictCache=new Map();m.clauses=m.clauses??[];return m;}
function conflicts(m,a,b){if(a===b)return false;const lo=Math.min(a,b),hi=Math.max(a,b),key=lo*m.pieces.length+hi;if(m.conflictCache.has(key))return m.conflictCache.get(key);const x=m.pieces[a],y=m.pieces[b],v=x.cells.some(i=>y.cells.includes(i))||!!m.extraConflict?.(x,y);m.conflictCache.set(key,v);return v;}
function propagate(m,d,b,level=1){let changed=true;while(changed){if(++b.passes%8===0&&Date.now()>b.deadline)throw new C.LimitError();changed=false;const put=(i,v)=>{if(d[i]!==v){d[i]=v;changed=true;}return true;};
 const chosen=[];for(let i=0;i<d.length;i++)if(d[i]===2)chosen.push(i);for(let a=0;a<chosen.length;a++)for(let z=a+1;z<chosen.length;z++)if(conflicts(m,chosen[a],chosen[z]))return false;
 for(let i=0;i<d.length;i++)if(d[i]===1&&chosen.some(j=>conflicts(m,i,j)))put(i,0);
 for(const cell of m.universe){const a=m.cover[cell].filter(i=>d[i]);if(!a.length)return false;if(a.length===1&&d[a[0]]!==2)put(a[0],2);}
 for(const clause of m.clauses){let min=0,max=0;const uncertain=[];for(const cell of clause.cells){const a=m.cover[cell].filter(i=>d[i]);if(!a.length)return false;const values=a.map(i=>clause.value(m.pieces[i],cell));const lo=Math.min(...values),hi=Math.max(...values);min+=lo;max+=hi;if(lo!==hi)uncertain.push(cell);}if(clause.count<min||clause.count>max)return false;if(clause.count===min||clause.count===max){for(const cell of uncertain){const a=m.cover[cell].filter(i=>d[i]),values=a.map(i=>clause.value(m.pieces[i],cell)),wanted=clause.count===min?Math.min(...values):Math.max(...values);for(const i of a)if(clause.value(m.pieces[i],cell)!==wanted){if(d[i]===2)return false;put(i,0);}}}}
 if(m.directPrune)for(const i of m.directPrune(m,d,level)){if(d[i]===2)return false;put(i,0);}
 if(changed)continue;if(level>=1)for(let i=0;i<d.length;i++)if(d[i]===1){const piece=m.pieces[i];for(const cell of m.universe)if(!piece.cells.includes(cell)){if(!m.cover[cell].some(j=>d[j]&&!conflicts(m,i,j))){put(i,0);break;}}}
 }return true;}
function complete(m,d){return m.universe.every(cell=>m.cover[cell].some(i=>d[i]===2));}
function choice(m,d){let out=null;for(const cell of m.universe){if(m.cover[cell].some(i=>d[i]===2))continue;const a=m.cover[cell].filter(i=>d[i]);if(out===null||a.length<out.length)out=a;}return out;}
function solve(m,validate,decode,o={}){const b=C.budget(o),solutions=[],limit=o.limit??2;if(!Number.isInteger(limit)||limit<1||limit>100)throw new TypeError('Invalid limit');function dfs(d){C.tick(b);if(!propagate(m,d,b,1))return;if(complete(m,d)){const solution=decode(m,d);if(validate(solution))solutions.push(solution);return;}let candidates=choice(m,d);if(o.rng)candidates=C.shuffle([...candidates],o.rng);for(const i of candidates){const next=d.slice();next[i]=2;dfs(next);if(solutions.length>=limit)return;}}try{dfs(new Uint8Array(m.pieces.length).fill(1));return {status:'complete',count:solutions.length,solutions,nodes:b.nodes};}catch(e){if(e instanceof C.LimitError)return {status:'limit',count:solutions.length,solutions,nodes:b.nodes};throw e;}}
function rate(m,validate,decode,o={}){const b=C.budget(o);try{for(let level=0;level<=2;level++){const d=new Uint8Array(m.pieces.length).fill(1),trace=[];const run=()=>{const prev=d.slice(),ok=propagate(m,d,b,Math.min(level,1));if(ok)for(let i=0;i<d.length;i++)if(prev[i]!==d[i])trace.push({rule:'direct',piece:i,before:prev[i],after:d[i]});return ok;};let changed=true;while(changed){C.tick(b);changed=false;if(!run())return {status:'invalid'};if(level===2)for(let i=0;i<d.length;i++)if(d[i]===1){const next=d.slice();next[i]=2;C.tick(b);if(!propagate(m,next,b,1)){trace.push({rule:'contradiction',piece:i,before:d[i],after:0});d[i]=0;changed=true;if(!run())return {status:'invalid'};}}}
 if(complete(m,d)){const solution=decode(m,d);if(!validate(solution))return {status:'invalid'};return {status:'rated',level,difficulty:['easy','normal','hard'][level],method:['確定候補・数字・白辺の推論','領域候補同士の整合性','領域候補の矛盾検証'][level],trace,solution};}}
 return {status:'beyond'};}catch(e){if(e instanceof C.LimitError)return {status:'limit'};throw e;}}
return {prepare,conflicts,propagate,solve,rate,complete};
});

}},cache={};function require(k){if(cache[k])return cache[k].exports;const m={exports:{}};cache[k]=m;M[k](require,m,m.exports);return m.exports;}window.RULE_ENGINE=Object.fromEntries(Object.entries(require("engines/heteromino.js")).filter(([k])=>k!=="generate"));window.BOARD_CORE=require("core.js");})();