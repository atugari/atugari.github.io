(function(){const M={"engines/heyawake.js":function(require,module,exports){
(function(root,f){const x=f(typeof module==='object'&&module.exports?require("core.js"):root.PuzzleCore);if(typeof module==='object'&&module.exports)module.exports=x;else root.Heyawake=x;})(typeof globalThis!=='undefined'?globalThis:this,function(C){
'use strict';
const {LimitError}=C,VERSION='1.0.0';
function model(p){C.dims(p,'heyawake');const m=C.partition(p,true);for(const room of p.rooms)if(room.count!==null&&(!Number.isInteger(room.count)||room.count<0||room.count>room.cells.length))throw new TypeError('部屋の数字が不正です');const clauses=[];
 const lines=[];for(let r=0;r<m.h;r++)lines.push(Array.from({length:m.w},(_,c)=>r*m.w+c));for(let c=0;c<m.w;c++)lines.push(Array.from({length:m.h},(_,r)=>r*m.w+c));
 for(const line of lines){const runs=[];for(const i of line){if(!runs.length||m.owner[runs.at(-1)[0]]!==m.owner[i])runs.push([]);runs.at(-1).push(i);}for(let i=0;i+2<runs.length;i++)clauses.push([runs[i].at(-1),...runs[i+1],runs[i+2][0]]);}
 return {...m,p,clauses};
}
function validateSolution(p,s){try{const m=model(p),a=s?.cells;if(!Array.isArray(a)||a.length!==m.N||a.some(x=>x!==0&&x!==1))return {valid:false,reason:'解答形式'};
 for(let i=0;i<m.N;i++)if(a[i]&&m.adj[i].some(j=>j>=0&&a[j]))return {valid:false,reason:'黒マスの隣接'};
 for(const room of p.rooms)if(room.count!==null&&room.cells.reduce((v,i)=>v+a[i],0)!==room.count)return {valid:false,reason:'部屋の黒マス数'};
 // Independently scan maximal white runs, rather than reusing the solver clauses.
 for(const step of [1,m.w]){const lines=step===1?Array.from({length:m.h},(_,r)=>r*m.w):Array.from({length:m.w},(_,c)=>c);for(const first of lines){let prev=-1,rooms=0;const length=step===1?m.w:m.h;for(let k=0;k<length;k++){const i=first+k*step;if(a[i]){prev=-1;rooms=0;}else if(m.owner[i]!==prev){prev=m.owner[i];if(++rooms>=3)return {valid:false,reason:'白マスが3部屋に連続'};}}}}
 if(!C.connected(a.map((x,i)=>x===0?i:-1).filter(i=>i>=0),m.adj))return {valid:false,reason:'白マスの分断'};return {valid:true};}catch(e){return {valid:false,reason:e.message};}}
function propagate(m,d,b,level=1){let change=true;while(change){if(++b.passes%32===0&&Date.now()>b.deadline)throw new LimitError();change=false;const put=(i,v)=>{if(v!==d[i]){d[i]=v;change=true;}return v!==0;};
 for(let i=0;i<m.N;i++){if(!d[i])return false;if(d[i]===2)for(const j of m.adj[i])if(j>=0&&!put(j,d[j]&1))return false;}
 for(const room of m.p.rooms)if(room.count!==null){let black=0,possible=0;for(const i of room.cells){if(d[i]===2)black++;if(d[i]&2)possible++;}if(black>room.count||possible<room.count)return false;if(black===room.count||possible===room.count)for(const i of room.cells)if(d[i]===3&&!put(i,black===room.count?1:2))return false;
  if(level>=1&&room.cells.length<=16){let patterns=0,any=0,all=(1<<room.cells.length)-1;const position=new Map(room.cells.map((i,k)=>[i,k]));function enumerate(a,n,mask){if(n>room.count||n+room.cells.length-a<room.count)return;if(a===room.cells.length){if(n===room.count){patterns++;any|=mask;all&=mask;}return;}const i=room.cells[a];if(d[i]&1)enumerate(a+1,n,mask);if(d[i]&2){let valid=true;for(const j of m.adj[i]){const k=position.get(j);if(k!==undefined&&k<a&&(mask&(1<<k))){valid=false;break;}}if(valid)enumerate(a+1,n+1,mask|(1<<a));}}
   enumerate(0,0,0);if(!patterns)return false;for(let k=0;k<room.cells.length;k++)if(!(any&(1<<k))){if(!put(room.cells[k],1))return false;}else if(all&(1<<k)){if(!put(room.cells[k],2))return false;}
  }
 }
 for(const clause of m.clauses){let candidate=-1,n=0,satisfied=false;for(const i of clause){if(d[i]===2){satisfied=true;break;}if(d[i]&2){candidate=i;n++;}}if(!satisfied){if(!n)return false;if(n===1&&!put(candidate,2))return false;}}
 if(level>=1){const required=[];for(let i=0;i<m.N;i++)if(d[i]===1)required.push(i);if(required.length){const reach=(omit=-1)=>{const q=[required[0]],seen=new Uint8Array(m.N);if(required[0]===omit)return seen;seen[q[0]]=1;for(let k=0;k<q.length;k++)for(const j of m.adj[q[k]])if(j>=0&&j!==omit&&(d[j]&1)&&!seen[j]){seen[j]=1;q.push(j);}return seen;};const visited=reach();if(required.some(i=>!visited[i]))return false;for(let i=0;i<m.N;i++)if((d[i]&1)&&!visited[i]&&!put(i,2))return false;
   if(!change&&required.length>1)for(let i=0;i<m.N;i++)if(d[i]===3){const seen=reach(i);if(required.some(j=>!seen[j])&&!put(i,1))return false;}
  }
 }
 }return true;}
function solve(p,o={}){const m=model(p),b=C.budget(o),solutions=[],limit=o.limit??2;if(!Number.isInteger(limit)||limit<1||limit>100)throw new TypeError('limitは1〜100');
 function dfs(d){C.tick(b);if(!propagate(m,d,b))return;let i=-1,score=-1;for(let j=0;j<m.N;j++)if(d[j]===3){const room=p.rooms[m.owner[j]],s=(room.count!==null?10/room.cells.length:0)+m.adj[j].filter(k=>k>=0&&d[k]!==3).length;if(s>score){score=s;i=j;}}if(i<0){const s={cells:Array.from(d,v=>v===2?1:0)};if(validateSolution(p,s).valid)solutions.push(s);return;}const values=o.rng?C.shuffle([1,2],o.rng):[2,1];for(const v of values){const next=d.slice();next[i]=v;dfs(next);if(solutions.length>=limit)return;}}
 try{dfs(new Uint8Array(m.N).fill(3));return {status:'complete',count:solutions.length,solutions,nodes:b.nodes};}catch(e){if(e instanceof LimitError)return {status:'limit',count:solutions.length,solutions,nodes:b.nodes};throw e;}}
function rate(p,o={}){const m=model(p),b=C.budget(o);try{for(let level=0;level<=2;level++){const d=new Uint8Array(m.N).fill(3),trace=[];let again=true;const run=()=>{const prev=d.slice(),ok=propagate(m,d,b,Math.min(level,1));if(ok)for(let i=0;i<m.N;i++)if(prev[i]!==d[i])trace.push({rule:'direct',cell:i,before:prev[i],after:d[i]});return ok;};
  while(again){C.tick(b);again=false;if(!run())return {status:'invalid'};if(level===2)for(let i=0;i<m.N;i++)if(d[i]===3)for(const v of [1,2]){const trial=d.slice();trial[i]=v;C.tick(b);if(!propagate(m,trial,b,1)){const prev=d[i];d[i]&=~v;trace.push({rule:'contradiction',cell:i,before:prev,after:d[i],rejected:v});again=true;if(!d[i]||!run())return {status:'invalid'};}}}
  if(!d.includes(3)){const solution={cells:Array.from(d,v=>v===2?1:0)};if(!validateSolution(p,solution).valid)return {status:'invalid'};return {status:'rated',level,difficulty:['easy','normal','hard'][level],method:['基本推論','部屋内の配置・白マスの連結推論','仮置きの矛盾検証'][level],trace,solution};}
 }return {status:'beyond'};}catch(e){if(e instanceof LimitError)return {status:'limit'};throw e;}}
function rooms(w,h,rng,maxArea){const result=[];function split(r,c,rh,cw){if(rh*cw<=maxArea&&(rh*cw<=3||rng()<.5)){result.push({cells:Array.from({length:rh*cw},(_,i)=>(r+Math.floor(i/cw))*w+c+i%cw),count:null});return;}const cuts=[];for(let k=1;k<rh;k++)if(k*cw>=2&&(rh-k)*cw>=2)cuts.push([0,k]);for(let k=1;k<cw;k++)if(k*rh>=2&&(cw-k)*rh>=2)cuts.push([1,k]);if(!cuts.length){result.push({cells:Array.from({length:rh*cw},(_,i)=>(r+Math.floor(i/cw))*w+c+i%cw),count:null});return;}const [axis,k]=cuts[Math.floor(rng()*cuts.length)];if(axis===0){split(r,c,k,cw);split(r+k,c,rh-k,cw);}else{split(r,c,rh,k);split(r,c+k,rh,cw-k);}}split(0,0,h,w);return result;}
function canonical(p){model(p);return C.canonical(p,cell=>C.roomKey(p,cell));}
function generate(){throw new Error('作者用の生成器はサイトに含まれていません');}
return {VERSION,model,solve,rate,generate,canonical,validateSolution};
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

}},cache={};function require(k){if(cache[k])return cache[k].exports;const m={exports:{}};cache[k]=m;M[k](require,m,m.exports);return m.exports;}window.RULE_ENGINE=Object.fromEntries(Object.entries(require("engines/heyawake.js")).filter(([k])=>k!=="generate"));window.BOARD_CORE=require("core.js");})();