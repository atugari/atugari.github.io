'use strict';
window.Variants=(()=>{
const cache=new Map(),shapeNames={square:'正方形',rectangle:'長方形',hole:'穴あき盤',cut:'四隅欠け盤',hex:'六角マス盤'},ruleNames={standard:'基本ルール',parity:'偶奇ヒント',tree:'輪なし',king:'斜めも離す'};
const key=(x,y)=>x+','+y;
function graph(q){const w=q.w,h=q.h,shape=q.shape,ck=[w,h,shape].join('|');if(cache.has(ck))return cache.get(ck);let active=[],polys={},vertices=[],edges={},neighbors=Array.from({length:w*h},()=>[]),xy=[],pitch=48;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let keep=true;if(shape==='hole')keep=!(Math.abs(2*x-(w-1))<=1&&Math.abs(2*y-(h-1))<=1);if(shape==='cut')keep=Math.min(x,w-1-x)+Math.min(y,h-1-y)>=2;if(shape==='hex'){let r=w>>1;keep=Math.max(Math.abs(x-r),Math.abs(y-r),Math.abs(x+y-2*r))<=r}if(keep)active.push(y*w+x)}
 const aset=new Set(active);
 if(shape==='hex'){
  let coords=new Map(),raw={};const r=w>>1,offs=[[1,-1],[1,1],[0,2],[-1,1],[-1,-1],[0,-2]];
  for(const i of active){let x=i%w,y=Math.floor(i/w),X=2*(x-r)+(y-r),Y=3*(y-r);raw[i]=offs.map(([dx,dy])=>[X+dx,Y+dy]);for(const [x,y] of raw[i])coords.set(key(x,y),[x,y]);neighbors[i]=[[x+1,y],[x-1,y],[x,y+1],[x,y-1],[x+1,y-1],[x-1,y+1]].filter(([x,y])=>x>=0&&x<w&&y>=0&&y<h&&aset.has(y*w+x)).map(([x,y])=>y*w+x)}
  vertices=[...coords.values()].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);const ids=new Map(vertices.map((v,i)=>[key(...v),i]));for(const i of active){polys[i]=raw[i].map(v=>ids.get(key(...v)));edges[i]=[0,1,2].map(k=>[polys[i][k],polys[i][k+3]])}xy=vertices.map(([x,y])=>[x*Math.sqrt(3)*12,y*12]);pitch=Math.sqrt(3)*24;
 }else{
  for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)vertices.push([x,y]);xy=vertices.map(([x,y])=>[x*48,y*48]);for(const i of active){let x=i%w,y=Math.floor(i/w),a=y*(w+1)+x;polys[i]=[a,a+1,a+w+2,a+w+1];edges[i]=[[a,a+w+2],[a+1,a+w+1]];neighbors[i]=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([x,y])=>x>=0&&x<w&&y>=0&&y<h&&aset.has(y*w+x)).map(([x,y])=>y*w+x)}
 }
 let minx=Math.min(...xy.map(v=>v[0])),miny=Math.min(...xy.map(v=>v[1]));xy=xy.map(([x,y])=>[x-minx+18,y-miny+18]);let width=Math.max(...xy.map(v=>v[0]))+18,height=Math.max(...xy.map(v=>v[1]))+18;const incident=Array.from({length:vertices.length},()=>[]);for(const i of active)edges[i].forEach((e,k)=>e.forEach(v=>incident[v].push([i,k+1])));let result={active,aset,polys,vertices,edges,neighbors,xy,width,height,pitch,incident};cache.set(ck,result);return result;
}
function validPuzzle(q){if(q.format!==3||q.kind!==CONFIG.kind||!Number.isInteger(q.w)||!Number.isInteger(q.h)||q.w<3||q.h<3||q.w>30||q.h>30||!shapeNames[q.shape]||!["standard",{slant:'parity',sukoro:'tree',putteria:'king'}[q.kind]].includes(q.rule)||!Number.isInteger(q.level)||q.level<1||q.level>5||!new RegExp('^'+q.kind+'-[0-9a-f]{12}$').test(q.id))return false;if(q.shape==='hex'&&(q.w!==q.h||q.w%2===0||q.kind==='putteria'&&q.rule==='king'))return false;
 const g=graph(q),n=q.w*q.h;if(!Array.isArray(q.active)||JSON.stringify(q.active)!==JSON.stringify(g.active))return false;
 if(q.kind==='putteria'){if(!Array.isArray(q.regions)||!q.regions.length||!q.regions.every(r=>Array.isArray(r)&&r.length>0&&r.every(i=>Number.isInteger(i)&&g.aset.has(i)))||!Array.isArray(q.blocked)||!q.blocked.every(i=>g.aset.has(i)))return false;let flat=q.regions.flat();return flat.length===g.active.length&&new Set(flat).size===flat.length&&new Set(q.blocked).size===q.blocked.length&&q.regions.every(r=>connected(new Set(r),g.neighbors))}
 if(!q.clues||Array.isArray(q.clues)||typeof q.clues!=='object')return false;for(const [k,v]of Object.entries(q.clues)){if(!/^(0|[1-9][0-9]*)$/.test(k)||!Number.isInteger(v)||v<0)return false;if(q.kind==='slant'?(+k>=g.vertices.length||v>g.incident[k].length):(!g.aset.has(+k)||v>g.neighbors[k].length))return false}
 if(q.rule==='parity'&&(!q.parity||Object.keys(q.parity).length<2))return false;for(const [k,v]of Object.entries(q.parity||{}))if(!/^(0|[1-9][0-9]*)$/.test(k)||!g.incident[k]?.length||!(v===0||v===1))return false;return true;
}
function connected(cells,nb){if(!cells.size)return false;const first=cells.values().next().value,seen=new Set([first]),todo=[first];while(todo.length)for(const j of nb[todo.pop()])if(cells.has(j)&&!seen.has(j)){seen.add(j);todo.push(j)}return seen.size===cells.size}
function initial(q){const g=graph(q);return Array.from({length:q.w*q.h},(_,i)=>!g.aset.has(i)?0:q.kind==='sukoro'&&Object.hasOwn(q.clues,i)?q.clues[i]:q.kind==='putteria'&&q.blocked.includes(i)?0:-1)}
function validState(a,q){if(!Array.isArray(a)||a.length!==q.w*q.h||!a.every(Number.isInteger))return false;let g=graph(q),owner={};if(q.regions)q.regions.forEach(r=>r.forEach(i=>owner[i]=r.length));return a.every((v,i)=>!g.aset.has(i)?v===0:q.kind==='slant'?(v===-1||v>=1&&v<=g.edges[i].length):q.kind==='sukoro'?(v>=-1&&v<=(q.shape==='hex'?6:4)&&(!Object.hasOwn(q.clues,i)||v===q.clues[i])):((v===-1||v===0||v===owner[i])&&(!q.blocked.includes(i)||v===0)))}
function check(q,a){if(!validState(a,q))return false;let g=graph(q),nb=g.neighbors,w=q.w;
 if(q.kind==='slant'){let counts=Array(g.vertices.length).fill(0),par=counts.map((_,i)=>i);const root=x=>{while(par[x]!==x)x=par[x];return x};for(const i of g.active){if(a[i]<1)return false;let [x,y]=g.edges[i][a[i]-1];counts[x]++;counts[y]++;x=root(x);y=root(y);if(x===y)return false;par[x]=y}return Object.entries(q.clues).every(([k,v])=>counts[k]===v)&&Object.entries(q.parity||{}).every(([k,v])=>counts[k]%2===v)}
 if(q.kind==='sukoro'){if(g.active.some(i=>a[i]<0))return false;let filled=new Set(g.active.filter(i=>a[i]>0));if(!connected(filled,nb)||[...filled].some(i=>a[i]!==nb[i].filter(j=>filled.has(j)).length||nb[i].some(j=>a[j]===a[i])))return false;return q.rule!=='tree'||[...filled].reduce((s,i)=>s+nb[i].filter(j=>filled.has(j)).length,0)/2===filled.size-1}
 let chosen=[];for(const r of q.regions){let one=r.filter(i=>a[i]>0);if(one.length!==1||a[one[0]]!==r.length)return false;chosen.push(one[0])}return chosen.every((x,i)=>chosen.slice(0,i).every((y,j)=>{let X=x%w,Y=Math.floor(x/w),xx=y%w,yy=Math.floor(y/w);return !nb[x].includes(y)&&!(q.rule==='king'&&Math.max(Math.abs(X-xx),Math.abs(Y-yy))<=1)&&!(q.regions[i].length===q.regions[j].length&&(X===xx||Y===yy||q.shape==='hex'&&X+Y===xx+yy))}))
}
function sizeLabel(q){const g=graph(q);return q.shape==='hex'?`半径${q.w>>1}・${g.active.length}マス`:`${q.w}×${q.h}${g.active.length<q.w*q.h?'・有効'+g.active.length+'マス':''}`}
function hexExample(kind){
 const polygon=(x,y,r)=>Array.from({length:6},(_,k)=>{let a=(-30+60*k)*Math.PI/180;return [x+r*Math.cos(a),y+r*Math.sin(a)].join(',')}).join(' ');
 let parts=[];
 if(kind==='slant'){
  for(let k=0;k<3;k++){let x=40+90*k,y=36,r=24,a=(-30+60*k)*Math.PI/180;parts.push(`<polygon points="${polygon(x,y,r)}" fill="white" stroke="#526c62"/><line x1="${x+r*Math.cos(a)}" y1="${y+r*Math.sin(a)}" x2="${x-r*Math.cos(a)}" y2="${y-r*Math.sin(a)}" stroke="#176d60" stroke-width="3"/><text x="${x}" y="84" text-anchor="middle" font-size="16">${k+1}</text>`)}
  return `<svg viewBox="0 0 280 96" style="width:280px;max-width:100%" aria-label="選べる線の向きは3つ">${parts.join('')}</svg>`;
 }
 const cx=135,cy=70,r=20,centers=[[cx,cy],...Array.from({length:6},(_,k)=>[cx+Math.sqrt(3)*r*Math.cos(k*Math.PI/3),cy+Math.sqrt(3)*r*Math.sin(k*Math.PI/3)])];
 centers.forEach(([x,y],k)=>{parts.push(`<polygon points="${polygon(x,y,r)}" fill="white" stroke="#526c62"/>`);if(kind==='sukoro')parts.push(`<text x="${x}" y="${y+6}" text-anchor="middle" font-size="19">${k===0?3:k%2===1?1:'×'}</text>`)});
 if(kind==='putteria')for(let k=0;k<3;k++){let a=k*Math.PI/3;parts.push(`<line x1="${cx-60*Math.cos(a)}" y1="${cy-60*Math.sin(a)}" x2="${cx+60*Math.cos(a)}" y2="${cy+60*Math.sin(a)}" stroke="#176d60" stroke-width="2"/>`)}
 return `<svg viewBox="0 0 270 140" style="width:270px;max-width:100%" aria-label="${kind==='sukoro'?'中心の3は隣に数字が3マスある例':'同じ数字を重ねない3方向の直線'}">${parts.join('')}</svg>`;
}
function info(q){const hex=q.shape==='hex',shape=shapeNames[q.shape],rule=ruleNames[q.rule],size=sizeLabel(q);let text='',example='',operation='',short='';
 if(q.kind==='slant'){text=(hex?'各六角マスに、向かい合う頂点を結ぶ線を1本入れます。向きは3つ。':'使える各マスに＼か／を1本入れます。')+'角の数字は、その点につながる線の本数です。線で輪を作らず、全マスを埋めてください。'+(q.rule==='parity'?(hex?'「偶」は0・2本、「奇」は1・3本です。':'「偶」は0・2・4本、「奇」は1・3本です。'):'')+'穴や欠けた部分には線を引けません。';example=hex?'空欄 → ／ → ＼ → │ → 空欄':'空欄 → ＼ → ／ → 空欄';operation=hex?'タップで3方向を切替。PC：矢印で移動、Enterで切替。':'タップで線を切替。PC：矢印で移動、Enterで切替。';short=q.rule==='parity'?'数字と偶・奇を手がかりに、輪のない斜線を。':'角のヒントに線をつなぎ、輪を作らない。'}
 if(q.kind==='sukoro'){text=(hex?'1〜6の数字を使います。隣とは六角マスの辺を共有する6方向です。':'1〜4の数字を使います。隣とは上下左右です。')+'数字は、隣にある数字マスの個数。同じ数字を隣り合わせず、すべての数字をひとつながりにします。'+(q.rule==='tree'?'さらに数字マスのつながりに輪を作ってはいけません。':'')+'数字を置かない使えるマスには×を入れて確定。下線は固定ヒントです。穴は数えません。';example=hex?'隣は6方向。数字＝隣の数字マス数':'数字＝上下左右の数字マス数';operation=`数字か×を選んでマスをタップ。PC：1〜${hex?6:4}、0は×。`;short=q.rule==='tree'?'数字をつなぎ、輪のないネットワークに。':'隣の数字マスを数え、数字全体をつなごう。'}
 if(q.kind==='putteria'){text='太線の部屋ごとに、そのマス数を表す数字を1つ置きます。数字は自動で入ります。'+(hex?'辺で接する数字は禁止。同じ数字は、六角格子の3方向の一直線に重ねません。':'辺で接する数字は禁止。同じ数字は同じ行・列に重ねません。')+(q.rule==='king'?'この形式では、斜めに接する数字も禁止です。':'')+'丸付き×は禁止マス。×メモは任意です。穴は部屋の面積に含みません。';example=hex?'同じ数字は3方向の直線で重複しない':'部屋の面積を、その部屋のどこか1マスへ';operation='「数字」で配置。同じ部屋の別マスで移動。×はメモ。';short=q.rule==='king'?'数字を置こう。斜めにも接しないように。':'ひと部屋にひとつ。数字を置く場所を見つけよう。'}
 if(hex)example=hexExample(q.kind);return {shape,rule,size,text,example,operation,short,original:q.rule!=='standard'||hex};
}
function svg(q,a,interactive){let g=graph(q),ls=[],reg={};q.regions?.forEach((r,k)=>r.forEach(i=>reg[i]=k));let line=(a,b,color='#b8c8c0',sw=1)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${sw}"/>`,text=(x,y,t,given=false,size=23)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-size="${size}" fill="#183c38" ${given?'font-weight="700"':''}>${t}</text>`+(given?line([x-8,y+15],[x+8,y+15],'#183c38',2):'');
 if(q.shape==='hole')for(let i=0;i<q.w*q.h;i++)if(!g.aset.has(i)){let x=18+i%q.w*48,y=18+Math.floor(i/q.w)*48;ls.push(`<rect x="${x}" y="${y}" width="48" height="48" fill="#dce3e1"/>`);ls.push(line([x+8,y+8],[x+40,y+40],'#889994',2));ls.push(line([x+40,y+8],[x+8,y+40],'#889994',2))}
 const owners=new Map();for(const i of g.active){let vs=g.polys[i];vs.forEach((v,k)=>{let t=vs[(k+1)%vs.length],id=[v,t].sort((a,b)=>a-b).join(',');if(!owners.has(id))owners.set(id,[]);owners.get(id).push(i)})}
 for(const i of g.active){let coords=g.polys[i].map(v=>g.xy[v]),points=coords.map(p=>p.join(',')).join(' '),x=coords.reduce((s,p)=>s+p[0],0)/coords.length,y=coords.reduce((s,p)=>s+p[1],0)/coords.length;ls.push(`<polygon points="${points}" fill="${q.kind==='putteria'&&reg[i]%2?'#eff5ec':'#fff'}"/>`);g.polys[i].forEach((v,k)=>{let t=g.polys[i][(k+1)%coords.length],same=owners.get([v,t].sort((a,b)=>a-b).join(',')),border=same.length===1||q.kind==='putteria'&&same.some(j=>reg[j]!==reg[i]);ls.push(line(g.xy[v],g.xy[t],border?'#36584e':'#b8c8c0',border?2.5:1))});
  let value=a[i];if(q.kind==='slant'&&value>0){let [v,t]=g.edges[i][value-1];ls.push(line(g.xy[v],g.xy[t],'#176d60',3))}else if(q.kind!=='slant'&&value>=0)ls.push(text(x,y,value===0?'×':value,q.kind==='sukoro'&&Object.hasOwn(q.clues,i)));
  if(q.kind==='putteria'&&q.blocked.includes(i))ls.push(`<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#183c38"/>`);
  if(interactive)ls.push(`<polygon class="hit" points="${points}" tabindex="0" role="button" data-i="${i}" aria-label="マス${i+1} ${value<0?'空欄':value}"/>`)
 }
 if(q.kind==='slant')for(const [k,t]of [...Object.entries(q.clues),...Object.entries(q.parity||{}).map(([k,v])=>[k,v?'奇':'偶'])]){let [x,y]=g.xy[+k];ls.push(`<circle cx="${x}" cy="${y}" r="12" fill="white" stroke="#647e73"/>`);ls.push(text(x,y,t,false,typeof t==='string'?17:23))}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.width} ${g.height}" aria-label="${CONFIG.title} ${info(q).shape}">${ls.join('')}</svg>`;
}
return {graph,validPuzzle,initial,validState,check,svg,info,shapeNames,ruleNames,sizeLabel};
})();
