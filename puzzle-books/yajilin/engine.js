(function(){const M={"engines/yajilin.js":function(require,module,exports){
/* Yajilin generator, solver and interchange API. MIT, 2026. No dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Yajilin=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='1.0.0', MASKS=[0,3,5,9,6,10,12], BIT=[1,2,4,8];
const DIR=['U','R','D','L'], DELTA=[[-1,0],[0,1],[1,0],[0,-1]];
const pop=x=>{let n=0;for(;x;x&=x-1)n++;return n;};
const singleton=x=>x>0&&(x&(x-1))===0;
const allowed=BIT.map(b=>MASKS.reduce((a,m,k)=>a|((m&b)?1<<k:0),0));
class LimitError extends Error {constructor(message){super(message);this.name='LimitError';}}
function random(seed){let x=2166136261;for(const c of String(seed))x=Math.imul(x^c.charCodeAt(0),16777619);return()=>{x+=0x6D2B79F5;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function validatePuzzle(p){
 if(!p||p.type!=='yajilin'||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<2||p.height<2||p.width>20||p.height>20||!Array.isArray(p.clues))throw new TypeError('Invalid puzzle dimensions/type/clues');
 const used=new Set();for(const c of p.clues){if(!c||!Number.isInteger(c.cell)||c.cell<0||c.cell>=p.width*p.height||used.has(c.cell)||!DIR.includes(c.direction)||!Number.isInteger(c.count)||c.count<0||c.count>Math.max(p.width,p.height))throw new TypeError('Invalid or duplicate clue');used.add(c.cell);}
 return p;
}
function model(p){validatePuzzle(p);const w=p.width,h=p.height,N=w*h,clue=new Set(p.clues.map(c=>c.cell));
 const adj=Array.from({length:N},(_,i)=>DELTA.map(([dr,dc])=>{const r=Math.floor(i/w)+dr,c=i%w+dc;return r<0||r>=h||c<0||c>=w?-1:r*w+c;}));
 const domains=new Uint8Array(N);for(let i=0;i<N;i++){if(clue.has(i)){domains[i]=128;continue;}let d=127;for(let k=0;k<4;k++)if(adj[i][k]<0)d&=~allowed[k];domains[i]=d;}
 const arrows=p.clues.map(c=>{const ray=[];let j=adj[c.cell][DIR.indexOf(c.direction)];while(j>=0){if(!clue.has(j))ray.push(j);j=adj[j][DIR.indexOf(c.direction)];}return {ray,count:c.count};});
 return {w,h,N,clue,adj,arrows,domains};
}
function budget(options={}){return {deadline:Date.now()+(options.timeoutMs??10000),max:options.maxNodes??200000,nodes:0,passes:0,cuts:0};}
function tick(b){if(++b.nodes>b.max||Date.now()>b.deadline)throw new LimitError('検証の制限に達しました。未検証の問題は出力しません。');}
// Fixed-point deductions: edge agreement, black adjacency, arrow cardinality,
// premature cycle prevention, possible-loop connectivity.
function propagate(m,d,b,strength=1){
 let again=true;while(again){again=false;b.passes++;if((b.passes&63)===0&&Date.now()>b.deadline)throw new LimitError('検証時間の上限です');
 const narrow=(i,v)=>{if(v!==d[i]){d[i]=v;again=true;}return v!==0;};
 for(let i=0;i<m.N;i++){
  if(!d[i])return false;if(d[i]===128)continue;
  for(let k=0;k<4;k++){const j=m.adj[i][k];if(j<0)continue;const a=allowed[k],z=allowed[(k+2)%4];let v=d[i];
   if(!(d[j]&z))v&=~a;if(!(d[j]&~z))v&=a;if(d[j]===1)v&=~1;
   if(!narrow(i,v))return false;
  }
 }
 for(const {ray,count} of m.arrows){let lo=0,hi=0;for(const i of ray){if(d[i]===1)lo++;if(d[i]&1)hi++;}if(count<lo||count>hi)return false;
  if(count===lo||count===hi)for(const i of ray)if(d[i]!==1&&(d[i]&1)){if(!narrow(i,count===lo?d[i]&~1:1))return false;}
  // Enumerate independent-set patterns along this arrow, respecting gaps at clues.
  if(strength>0){let patterns=0,any=0,all=(1<<ray.length)-1;
  function line(a,n,mask){if(n>count||n+ray.length-a<count)return;if(a===ray.length){if(n===count){patterns++;any|=mask;all&=mask;}return;}
   const i=ray[a],v=d[i];if(v!==1)line(a+1,n,mask);
   const touches=a>0&&m.adj[i].includes(ray[a-1]);if((v&1)&&!(touches&&(mask&(1<<(a-1)))))line(a+1,n+1,mask|(1<<a));}
  line(0,0,0);if(!patterns)return false;for(let a=0;a<ray.length;a++){const i=ray[a];if(!(any&(1<<a))){if(!narrow(i,d[i]&~1))return false;}else if(all&(1<<a)){if(!narrow(i,1))return false;}}}

 }
 if(again)continue;
 if(strength===0)return true;
 const forced=Array.from({length:m.N},()=>[]), possible=new Uint8Array(m.N);let required=0,start=-1;
 for(let i=0;i<m.N;i++)if(d[i]!==128&&(d[i]&126)){possible[i]=1;if(!(d[i]&1)){required++;start=i;}for(let k=0;k<4;k++)if((d[i]&allowed[k])&&!(d[i]&~allowed[k]))forced[i].push(m.adj[i][k]);}
 // A completed forced cycle is only legal if all other cells can be black.
 const visited=new Uint8Array(m.N);
 for(let i=0;i<m.N;i++)if(forced[i].length&&!visited[i]){const stack=[i],comp=[];visited[i]=1;let closed=true;
  while(stack.length){const v=stack.pop();comp.push(v);if(forced[v].length!==2)closed=false;for(const j of forced[v])if(!visited[j]){visited[j]=1;stack.push(j);}}
  if(closed){const s=new Set(comp);for(let j=0;j<m.N;j++)if(d[j]!==128&&!s.has(j)){if(!narrow(j,d[j]&1))return false;}}
  else if(comp.length>=3){const ends=comp.filter(v=>forced[v].length===1);if(ends.length===2){const [a,c]=ends,k=m.adj[a].indexOf(c);if(k>=0){let outside=false;const s=new Set(comp);for(let j=0;j<m.N;j++)if(d[j]!==128&&!(d[j]&1)&&!s.has(j)){outside=true;break;}if(outside){if(!narrow(a,d[a]&~allowed[k])||!narrow(c,d[c]&~allowed[(k+2)%4]))return false;}}}
  }
 }
 if(again)continue;
 if(start>=0&&required>1){const seen=new Uint8Array(m.N),q=[start];seen[start]=1;for(let a=0;a<q.length;a++){const i=q[a];for(let k=0;k<4;k++){const j=m.adj[i][k];if(j>=0&&!seen[j]&&possible[j]&&(d[i]&allowed[k])&&(d[j]&allowed[(k+2)%4])){seen[j]=1;q.push(j);}}}
  for(let i=0;i<m.N;i++)if(possible[i]&&!seen[i]){if(!(d[i]&1))return false;if(!narrow(i,1))return false;}
 }
 }
 return true;
}
function decoded(m,d){const cells=Array.from(d,v=>v===128?-1:MASKS[Math.log2(v)]);return {cells};}
function validateSolution(p,s){
 try{validatePuzzle(p);const N=p.width*p.height;if(!s||!Array.isArray(s.cells)||s.cells.length!==N)return {valid:false,reason:'解答の形式'};
 const clue=new Set(p.clues.map(c=>c.cell)),loop=[];for(let i=0;i<N;i++){
  const x=s.cells[i];if(clue.has(i)){if(x!==-1)return {valid:false,reason:'ヒントマスへの入力'};continue;}
  if(!MASKS.includes(x))return {valid:false,reason:'線の分岐・不正な値'};
  const r=Math.floor(i/p.width),c=i%p.width;
  for(let k=0;k<4;k++){const [dr,dc]=DELTA[k],rr=r+dr,cc=c+dc,j=rr*p.width+cc,inside=rr>=0&&rr<p.height&&cc>=0&&cc<p.width;
   if(x===0&&inside&&s.cells[j]===0)return {valid:false,reason:'黒マスの隣接'};
   if(x&BIT[k]){if(!inside||s.cells[j]<0||!(s.cells[j]&BIT[(k+2)%4]))return {valid:false,reason:'線の不一致'};}
  }if(x>0)loop.push(i);
 }
 if(loop.length<4)return {valid:false,reason:'輪がない'};
 const seen=new Set([loop[0]]),q=[loop[0]];for(let a=0;a<q.length;a++){const i=q[a];for(let k=0;k<4;k++)if(s.cells[i]&BIT[k]){const [dr,dc]=DELTA[k],j=i+dr*p.width+dc;if(!seen.has(j)){seen.add(j);q.push(j);}}}if(seen.size!==loop.length)return {valid:false,reason:'輪が複数'};
 for(const c of p.clues){const [dr,dc]=DELTA[DIR.indexOf(c.direction)];let r=Math.floor(c.cell/p.width)+dr,col=c.cell%p.width+dc,n=0;for(;r>=0&&r<p.height&&col>=0&&col<p.width;r+=dr,col+=dc)if(s.cells[r*p.width+col]===0)n++;if(n!==c.count)return {valid:false,reason:'矢印の数が不一致'};}
 return {valid:true};}catch(e){return {valid:false,reason:e.message};}
}
function choose(m,d){let best=-1,score=Infinity;for(let i=0;i<m.N;i++)if(d[i]!==128&&!singleton(d[i])){const n=pop(d[i])*10-m.adj[i].filter(j=>j>=0&&singleton(d[j])).length;if(n<score){score=n;best=i;}}return best;}
function solve(p,options={}){
 const m=model(p),b=budget(options),solutions=[],limit=options.limit??2,rng=options.rng;
 if(!Number.isInteger(limit)||limit<1||limit>100)throw new TypeError('Invalid solution limit');
 function dfs(d){tick(b);if(!propagate(m,d,b))return;const i=choose(m,d);if(i<0){const s=decoded(m,d);if(validateSolution(p,s).valid)solutions.push(s);return;}
  let bits=[];for(let k=0;k<7;k++)if(d[i]&(1<<k))bits.push(1<<k);if(rng)shuffle(bits,rng);for(const bit of bits){const next=d.slice();next[i]=bit;dfs(next);if(solutions.length>=limit)return;}
 }
 try{dfs(m.domains.slice());return {status:'complete',count:solutions.length,solutions,nodes:b.nodes,passes:b.passes};}catch(e){if(e instanceof LimitError)return {status:'limit',count:solutions.length,solutions,nodes:b.nodes,passes:b.passes};throw e;}
}
// Lowest successful deduction tier, solved from clues only.
// 0: local rules; 1: independent-set arrows and global loop rules; 2: contradiction deductions.
function rate(p,options={}){
 const m=model(p),b=budget(options),trace=[],initial=m.domains.slice();let eliminations=0;
 function recordPropagation(d,strength=1){const before=d.slice();const ok=propagate(m,d,b,strength);if(ok)for(let i=0;i<m.N;i++)if(d[i]!==before[i])trace.push({rule:'direct',cell:i,before:before[i],after:d[i]});return ok;}
 function deduce(d,level){
  let changed=true;while(changed){tick(b);if(!recordPropagation(d,level===0?0:1))return false;
   changed=false;if(level<=1)return true;
   for(let i=0;i<m.N;i++)if(d[i]!==128&&!singleton(d[i])){
    const groups=[];if((d[i]&1)&&(d[i]&126))groups.push(1,d[i]&126);
    if(level>=2)for(let k=1;k<7;k++)if(d[i]&(1<<k))groups.push(1<<k);
    for(const mask of groups){const trial=mask&d[i];if(!trial||trial===d[i])continue;const next=d.slice();next[i]=trial;tick(b);
     if(!propagate(m,next,b)){const old=d[i];d[i]&=~trial;trace.push({rule:pop(trial)>1||trial===1?'black-white-contradiction':'track-contradiction',cell:i,before:old,after:d[i],rejected:trial});eliminations++;changed=true;if(!d[i]||!recordPropagation(d))return false;}
    }
   }
  }return true;
 }
 try{for(let level=0;level<=2;level++){const d=initial.slice();trace.length=0;eliminations=0;if(!deduce(d,level))return {status:'invalid'};if(choose(m,d)<0){const s=decoded(m,d);if(!validateSolution(p,s).valid)return {status:'invalid'};return {status:'rated',level,difficulty:['easy','normal','hard'][level],method:['基本ルールの推論','矢印の配置・輪の大域推論','仮置きの矛盾検証'][level],eliminations,trace,solution:s,nodes:b.nodes,passes:b.passes};}}
  return {status:'beyond',nodes:b.nodes};
 }catch(e){if(e instanceof LimitError)return {status:'limit',nodes:b.nodes};throw e;}
}
function makeLoop(w,h,rng,coverage=.56){
 const cells=new Int8Array(w*h),edge=(a,b)=>{const diff=b-a,k=diff===1?1:diff===-1?3:diff===w?2:0;cells[a]^=BIT[k];cells[b]^=BIT[(k+2)%4];};
 // Rectangle seed, then topology-preserving elementary face flips.
 for(let c=0;c<w-1;c++){edge(c,c+1);edge((h-1)*w+c,(h-1)*w+c+1);}for(let r=0;r<h-1;r++){edge(r*w,(r+1)*w);edge(r*w+w-1,(r+1)*w+w-1);}
 let minimum=4;const connected=()=>{const active=[];for(let i=0;i<cells.length;i++){if(cells[i]&&pop(cells[i])!==2)return false;if(cells[i])active.push(i);}if(active.length<minimum||active.length>Math.max(2*(w+h)-2,Math.ceil(w*h*coverage)))return false;
  const seen=new Set([active[0]]),q=[active[0]];for(let x=0;x<q.length;x++){const i=q[x];for(let k=0;k<4;k++)if(cells[i]&BIT[k]){const j=i+DELTA[k][0]*w+DELTA[k][1];if(!seen.has(j)){seen.add(j);q.push(j);}}}if(seen.size!==active.length)return false;minimum=Math.min(Math.ceil(w*h*.42),Math.max(minimum,active.length-4));return true;};
 for(let t=0;t<w*h*75;t++){const r=Math.floor(rng()*(h-1)),c=Math.floor(rng()*(w-1)),a=r*w+c,b=a+1,d=a+w,e=d+1,pairs=[[a,b],[b,e],[e,d],[d,a]];
  for(const [i,j] of pairs)edge(i,j);if(!connected())for(const [i,j] of pairs)edge(i,j);
 }
 return Array.from(cells);
}
function candidate(w,h,rng,profile='hard'){const cells=makeLoop(w,h,rng,profile==='easy'?.48:profile==='normal'?.54:.56),free=shuffle(cells.map((v,i)=>v===0?i:-1).filter(i=>i>=0),rng),black=new Set();
 for(const i of free){const r=Math.floor(i/w),c=i%w;if(![i-w,i+w,c?i-1:-1,c<w-1?i+1:-1].some(j=>black.has(j))&&rng()<(profile==='easy'?.48:.65))black.add(i);}
 const clues=free.filter(i=>!black.has(i)).map(cell=>{cells[cell]=-1;return {cell,direction:'U',count:0};});
 if(black.size<2||clues.length<2||clues.length>w*h*.40)return null;
 const choices=clues.map(c=>DIR.map((direction,k)=>{let r=Math.floor(c.cell/w)+DELTA[k][0],col=c.cell%w+DELTA[k][1],count=0,length=0;for(;r>=0&&r<h&&col>=0&&col<w;r+=DELTA[k][0],col+=DELTA[k][1]){length++;if(black.has(r*w+col))count++;}return {cell:c.cell,direction,count,length};}).filter(x=>x.length>0));
 for(let i=0;i<clues.length;i++){const opts=choices[i];const weights=opts.map(x=>1+x.length*.3+(x.count?2:0)),total=weights.reduce((a,b)=>a+b,0);let v=rng()*total,k=0;while(v>weights[k]&&k<opts.length-1)v-=weights[k++];clues[i]={cell:opts[k].cell,direction:opts[k].direction,count:opts[k].count};}
 return {puzzle:{type:'yajilin',width:w,height:h,clues:clues.sort((a,b)=>a.cell-b.cell)},solution:{cells},choices};
}
// Canonical form includes clue directions after all 8 square symmetries.
function canonical(p){validatePuzzle(p);const forms=[];for(let t=0;t<8;t++){const sw=t&1,w=sw?p.height:p.width,h=sw?p.width:p.height;
  const xy=(r,c)=>{let a=r,b=c;if(sw)[a,b]=[b,a];if(t&2)a=h-1-a;if(t&4)b=w-1-b;return[a,b];};
  const clues=p.clues.map(c=>{const r=Math.floor(c.cell/p.width),col=c.cell%p.width,[a,b]=xy(r,col),[dr,dc]=DELTA[DIR.indexOf(c.direction)],[u,v]=xy(r+dr,col+dc),k=DELTA.findIndex(([x,y])=>x===u-a&&y===v-b);return [a*w+b,DIR[k],c.count];}).sort((a,b)=>a[0]-b[0]);forms.push(JSON.stringify([w,h,clues]));
 }return forms.sort()[0];}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(16).padStart(8,'0');}
function generate(){throw new Error('作者用の生成器はサイトに含まれていません');}
return {VERSION,DIR,MASKS,LimitError,random,validatePuzzle,validateSolution,solve,rate,canonical,generate};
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

}},cache={};function require(k){if(cache[k])return cache[k].exports;const m={exports:{}};cache[k]=m;M[k](require,m,m.exports);return m.exports;}window.RULE_ENGINE=Object.fromEntries(Object.entries(require("engines/yajilin.js")).filter(([k])=>k!=="generate"));window.BOARD_CORE=require("core.js");})();