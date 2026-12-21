'use strict';
function boardNeighbors(w,h,i){let r=i/w|0,c=i%w;return [r?i-w:-1,c<w-1?i+1:-1,r<h-1?i+w:-1,c?i-1:-1];}
function regionBits(p,a){return a.map((v,i)=>v<0?-1:boardNeighbors(p.width,p.height,i).reduce((s,j,d)=>s|((j<0||a[j]!==v)?1<<d:0),0));}
function encodeAnswer(p,s,mode){if(mode==='vertex')return s.vertices.slice();if(mode==='region')return regionBits(p,s.cells);return s.cells.slice();}
let pencilModelKey=null,pencilModel=null;
function decodeInput(p,a,mode){if(mode==='vertex'){const geom=BOARD_CORE.grid(p.width,p.height);return {cells:RULE_ENGINE.attributes(geom,a).depth,vertices:a.slice()};}if(p.type==='herugolf'){const paths=[];for(const ball of p.balls){let at=ball.cell,previous=-1,length=ball.count,stops=[],guard=0;while(!p.holes.includes(at)&&length>0&&guard++<ball.count){let direction=boardNeighbors(p.width,p.height,at).findIndex((j,d)=>j>=0&&j!==previous&&(a[at]&(1<<d)));if(direction<0)throw Error('ボールからホールまで線をつないでください。');for(let step=0;step<length;step++){const next=boardNeighbors(p.width,p.height,at)[direction];if(next<0||!(a[at]&(1<<direction)))throw Error('打つ距離が足りません。');previous=at;at=next;}stops.push(at);length--;}paths.push({ball:ball.cell,stops});}return {cells:a.slice(),paths};}if(mode!=='region')return {cells:a.slice()};
 const labels=a.map(()=>-1);let id=0;for(let i=0;i<a.length;i++)if(a[i]>=0&&labels[i]<0){let todo=[i];labels[i]=id;for(const u of todo)boardNeighbors(p.width,p.height,u).forEach((v,d)=>{if(v<0||a[v]<0)return;if(!!(a[u]&(1<<d))!==!!(a[v]&(1<<((d+2)%4))))throw Error('境界線が両側で一致していません。');if(!(a[u]&(1<<d))&&labels[v]<0){labels[v]=id;todo.push(v);}});id++;}
 if(p.type==='pencils'){const m=pencilModelKey===p.id?pencilModel:(pencilModelKey=p.id,pencilModel=RULE_ENGINE.model(p)),groups=Array.from({length:id},(_,v)=>labels.map((k,i)=>k===v?i:-1).filter(i=>i>=0));const selected=[];for(const cells of groups){const piece=m.pieces.findIndex(z=>z.cells.length===cells.length&&z.cells.every(i=>labels[i]===labels[cells[0]]));if(piece<0)throw Error('鉛筆の軸・芯・線が作れる区切りになっていません。');selected.push(piece);}return RULE_ENGINE.decode(m,m.pieces.map((_,i)=>selected.includes(i)?2:1));}
 return {cells:labels};}
function formatLabel(p){if(p.extensionProfile){if(p.frameShape==='diamond')return 'ひし形の有効範囲';if(p.type==='statue-park'&&p.fleet?.length===4)return 'L・I・T・Sの4枚';if(p.type==='honey-islands')return `六角盤・${p.islandSize}マスの島${p.islandCount}個`;if(p.type==='kropki'&&p.rooms)return '小ブロックあり';if(p.type==='star-battle')return `各${p.stars}個の星`;return p.width===p.height?'正方形（追加サイズ）':'長方形';}
 if(p.type==='honey-islands')return `六角盤・${p.islandSize}マスの島${p.islandCount}個`;if(p.type==='star-battle')return `各${p.stars}個の星`;if(p.type==='soulmates')return p.distanceMode==='empty-cells'?'距離＝間の空白数':'距離＝辺の数';if(p.type==='polyominous')return p.variant==='area'?'面積の数字版':'ペントミノ';return p.width===p.height?'正方形':'長方形';}
function fixedCells(p,mode){const m=new Map();
 // Black clue cells are outside the white regions. This also repairs saved games from the old board.
 if(p.type==='shakashaka')for(const {cell} of p.blocks)m.set(cell,-1);
 if(mode==='number'&&p.type==='shugaku')for(const c of p.pillars||[])m.set(c.cell,9);
 if(mode==='binary')for(const c of p.givens||[])if(c.value===0||c.value===1)m.set(c.cell,c.value);
 if(mode==='number'||mode==='ice')for(const key of ['givens','clues'])for(const c of p[key]||[]){if(c.cell!==undefined&&c.direction===undefined&&c.count!==undefined&&typeof c.count==='number'&&!['kakuro','slovak-sums'].includes(p.type))m.set(c.cell,c.count);}
 if(p.type==='slovak-sums')for(const c of p.clues||[])m.set(c.cell,0);
 if(mode==='binary'){
  for(const c of p.clues||[])if(c.cell!==undefined){if(c.color==='black')m.set(c.cell,1);else if(c.color==='white'||['kurodoko','cave','nurikabe','tapa'].includes(p.type))m.set(c.cell,0);}
  for(const i of p.blocked||[])m.set(i,1);
 }
 return m;}
