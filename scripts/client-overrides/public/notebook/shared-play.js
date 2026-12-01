/* Open a puzzle handed over through localStorage by a share link or the daily-four page.
   The handoff carries givens only; the answer is recomputed here with the multi solver,
   stored as a normal library row, and opened through the same buttons a user would press. */
(function(){
 'use strict';
 const KEY='np-shared-play-v1';
 let raw=null;
 try{raw=localStorage.getItem(KEY);if(raw)localStorage.removeItem(KEY);}catch(_){}
 if(!raw)return;
 let data=null;
 try{data=JSON.parse(raw);}catch(_){}
 if(!data||data.v!==1||!Array.isArray(data.clues)||!data.clues.every(n=>Number.isInteger(n)&&n>=0&&n<=25))return;
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function singleLayout(rule){
  const cells=[];for(let y=0;y<9;y++)for(let x=0;x<9;x++)cells.push({x,y});
  const board={x:0,y:0,n:9,blockRows:3,blockCols:3,map:Array.from({length:81},(_,i)=>i)};
  if(rule)board.rule=rule;
  return {width:9,height:9,cells,boards:[board]};
 }
 function solve(clues,layout){
  const p={puzzle:clues.slice(),linked:layout},logical=window.NanpureMulti.solve(p);
  if(logical&&logical.solved)return logical.grid;
  const exact=window.NanpureMulti.exact(p,30000);
  if(exact&&!exact.timeout&&exact.count>=1&&Array.isArray(exact.solution))return exact.solution;
  throw Error('この問題の答えを確認できませんでした。');
 }
 function buildRow(){
  const clues=data.clues,layout=data.layout||null,level=Number.isInteger(data.level)&&data.level>=1?data.level:1;
  const base={uid:'shared-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),id:'',level,created:Date.now(),elapsed:0,completed:false,notes:{}};
  if(!layout){
   if(clues.length!==81)throw Error('問題のマス数が正しくありません。');
   const solution=solve(clues,singleLayout(null));
   return {...base,kind:'normal',n:9,puzzle:clues.slice(),grid:clues.slice(),solution};
  }
  if(!Array.isArray(layout.boards)||!layout.boards.length||!Array.isArray(layout.cells))throw Error('盤面の形が正しくありません。');
  if(layout.boards.length===1){
   const board=layout.boards[0],puzzle=board.map.map(i=>clues[i]),solvedCells=solve(clues,layout);
   const solution=board.map.map(i=>solvedCells[i]),kind=board.rule||'normal';
   const row={...base,kind,n:board.n,puzzle,grid:puzzle.slice(),solution};
   if(board.rule){row.variantVersion=2;row.clues=[];}
   return row;
  }
  const sizes=layout.boards.map(b=>b.n),rules=layout.boards.map(b=>b.rule||'normal');
  const links=layout.boards.slice(1).map(b=>({parent:0,dx:b.x-layout.boards[0].x,dy:b.y-layout.boards[0].y}));
  const linked=window.NanpureMulti.mixedLayout('custom',sizes,links,rules);
  const minX=Math.min(...layout.boards.map(b=>b.x)),minY=Math.min(...layout.boards.map(b=>b.y));
  const byPos=new Map(layout.cells.map((c,i)=>[(c.x-minX)+','+(c.y-minY),clues[i]]));
  const puzzle=linked.cells.map(c=>byPos.get(c.x+','+c.y));
  if(puzzle.some(v=>v===undefined))throw Error('盤面の対応が正しくありません。');
  const solution=solve(puzzle,linked);
  return {...base,kind:'multi',multiVersion:2,n:Math.max(...sizes),linked,puzzle,grid:puzzle.slice(),solution};
 }
 async function waitFor(fn,timeout){
  const end=Date.now()+timeout;
  for(;;){const value=fn();if(value)return value;if(Date.now()>end)return null;await sleep(200);}
 }
 async function start(){
  const ready=await waitFor(()=>window.NanpureAppTest&&window.NPStorage&&window.NP&&window.NanpureMulti&&
   document.querySelector('[data-action="open-notebook"],[data-action="start"]'),60000);
  if(!ready)return;
  let row=null;
  try{row=buildRow();window.NP.sanitizeProgress(row);window.NP.validate(row);}catch(_){return;}
  const lib=window.NanpureAppTest.getLibrary();
  let target=null;
  // The app may still be settling right after boot; retry the import a few
  // times instead of dropping the puzzle on a transient storage failure.
  for(let attempt=0;attempt<5&&!target;attempt++){
   try{
    const candidates=lib.filter(item=>item.kind===row.kind),full=await window.NPStorage.materialize(candidates);
    target=full.find(item=>JSON.stringify(item.puzzle)===JSON.stringify(row.puzzle)&&
     (row.kind!=='multi'||JSON.stringify(item.linked&&item.linked.boards)===JSON.stringify(row.linked.boards)))||null;
   }catch(_){}
   if(target)break;
   lib.unshift(row);
   try{await window.NPStorage.save(lib);target=row;}
   catch(_){const at=lib.indexOf(row);if(at>=0)lib.splice(at,1);await sleep(800);}
  }
  if(!target)return;
  const uid=target.uid,pick=()=>document.querySelector('[data-action="pick-play"][data-id="'+uid+'"]');
  const deadline=Date.now()+60000;
  while(!pick()&&Date.now()<deadline){
   const startButton=document.querySelector('[data-action="start"][data-flow="play"]'),hub=document.querySelector('[data-action="open-notebook"]');
   if(startButton){startButton.click();await sleep(600);}
   else if(hub){hub.click();await sleep(600);}
   else await sleep(200);
  }
  const pickButton=pick();
  if(!pickButton)return;
  pickButton.click();
  const begin=await waitFor(()=>document.querySelector('[data-action="begin-play"]'),10000);
  if(begin)begin.click();
 }
 start().catch(()=>{});
})();
