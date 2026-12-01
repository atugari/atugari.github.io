/* Daily-four summary page: today's four X questions, each playable on this
   page through a mini player fed with the puzzle payload in data.json.
   Sudoku questions additionally keep the older handoff: a button that passes
   the puzzle to the notebook through the same localStorage box as share
   links (the share format has no jigsaw encoding, so jigsaw is inline-only). */
(function(){
 'use strict';
 const status=document.querySelector('[data-four-status]'),list=document.querySelector('[data-four-list]'),
  dateLabel=document.querySelector('[data-four-date]');
 if(!status||!list)return;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function boardSvg(q){
  const layout=q.layout||{width:9,height:9,cells:Array.from({length:81},(_,i)=>({x:i%9,y:Math.floor(i/9)})),
   boards:[{x:0,y:0,n:9,blockRows:3,blockCols:3,map:Array.from({length:81},(_,i)=>i)}]};
  const cell=40,W=layout.width*cell,H=layout.height*cell,parts=[];
  const hyperCells=new Set();
  for(const b of layout.boards)if(b.rule==='hyper')for(const r of [1,5])for(const c of [1,5])
   for(let dr=0;dr<3;dr++)for(let dc=0;dc<3;dc++)hyperCells.add((b.x+c+dc)+','+(b.y+r+dr));
  layout.cells.forEach((c,i)=>{
   parts.push('<rect x="'+c.x*cell+'" y="'+c.y*cell+'" width="'+cell+'" height="'+cell+'" fill="'+
    (hyperCells.has(c.x+','+c.y)?'#eef4e8':'#fff')+'" stroke="#b0b4b1" stroke-width="0.7"/>');
  });
  for(const b of layout.boards){
   if(b.rule==='diagonal'){
    parts.push('<path d="M'+b.x*cell+' '+b.y*cell+'L'+(b.x+b.n)*cell+' '+(b.y+b.n)*cell+
     'M'+(b.x+b.n)*cell+' '+b.y*cell+'L'+b.x*cell+' '+(b.y+b.n)*cell+'" stroke="#c8a24a" stroke-width="1.6"/>');
   }
   for(let i=0;i<=b.n;i++){
    const bold=i%b.blockCols===0,vertical='<path d="M'+(b.x+i)*cell+' '+b.y*cell+'V'+(b.y+b.n)*cell+'" stroke="#263e35" stroke-width="'+(bold?2.1:0)+'" fill="none"/>';
    if(bold)parts.push(vertical);
    const boldRow=i%b.blockRows===0;
    if(boldRow)parts.push('<path d="M'+b.x*cell+' '+(b.y+i)*cell+'H'+(b.x+b.n)*cell+'" stroke="#263e35" stroke-width="2.1" fill="none"/>');
   }
   parts.push('<rect x="'+b.x*cell+'" y="'+b.y*cell+'" width="'+b.n*cell+'" height="'+b.n*cell+'" fill="none" stroke="#263e35" stroke-width="2.1"/>');
  }
  layout.cells.forEach((c,i)=>{
   if(q.clues[i])parts.push('<text x="'+(c.x*cell+cell/2)+'" y="'+(c.y*cell+cell/2+8)+'" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#202823">'+q.clues[i]+'</text>');
  });
  return '<svg viewBox="-2 -2 '+(W+4)+' '+(H+4)+'" role="img" aria-label="'+esc(q.title)+'の問題">'+parts.join('')+'</svg>';
 }
 function openInNotebook(q){
  try{localStorage.setItem('np-shared-play-v1',JSON.stringify({v:1,clues:q.clues,layout:q.layout||null,level:q.level}));}
  catch(_){status.textContent='問題を渡せませんでした。ブラウザーの保存設定を確認してください。';return;}
  const fallback=()=>{location.href='/nanpure/';};
  fetch('/nanpure/version.json').then(r=>r.ok?r.json():Promise.reject(Error('version'))).then(info=>{
   if(!info||typeof info.version!=='string')return fallback();
   location.href='/nanpure/releases/'+info.version+'/notebook/index.html';
  }).catch(fallback);
 }
 function render(data){
  if(dateLabel)dateLabel.textContent=data.date?('（'+data.date+'）'):'';
  status.textContent='';
  for(const q of data.questions){
   const section=document.createElement('section');section.className='question';
   let html='<h2>'+esc(q.title)+'</h2><p class="meta">難易度：'+esc(q.difficulty||'')+'（Lv.'+esc(q.level)+'）</p>';
   section.innerHTML=html;
   const keyBase=data.publicationId+':'+q.slot;
   if(q.play&&q.family==='sudoku'&&window.FourSudoku){
    const mount=document.createElement('div');mount.className='play-mount';
    section.appendChild(mount);
    window.FourSudoku.mount(mount,q.play,{saveKey:'pareFourSudoku:'+keyBase});
    if(q.share&&q.clues){
     const actions=document.createElement('div');actions.className='actions';
     actions.innerHTML='<button type="button">ナンプレ帳で開く</button>'+
      '<a class="share" href="/nanpure/share.html'+esc(q.share)+'">共有リンクを開く</a>';
     actions.querySelector('button').onclick=()=>openInNotebook(q);
     section.appendChild(actions);
    }
   }else if(q.play&&q.family==='wado'&&window.FourWado){
    const mount=document.createElement('div');mount.className='play-mount';
    section.appendChild(mount);
    window.FourWado.mount(mount,q.play,{saveKey:'pareFourWado:'+keyBase});
   }else if(q.play&&q.family==='crossword'&&window.FourCrossword){
    const mount=document.createElement('div');mount.className='play-mount';
    section.appendChild(mount);
    window.FourCrossword.mount(mount,q.play,{saveKey:'pareFourCrossword:'+keyBase});
   }else if(q.play&&q.family==='shirupure'&&window.FourShirupure){
    const mount=document.createElement('div');mount.className='play-mount sp-play';
    section.appendChild(mount);
    window.FourShirupure.mount(mount,q.play,{saveKey:'pareFourShirupure:'+keyBase});
   }else if(q.share&&q.clues){
    const wrap=document.createElement('div');
    wrap.innerHTML=boardSvg(q)+'<div class="actions"><button type="button">この問題で遊ぶ</button>'+
     '<a class="share" href="/nanpure/share.html'+esc(q.share)+'">共有リンクを開く</a></div>';
    wrap.querySelector('button').onclick=()=>openInNotebook(q);
    section.appendChild(wrap);
   }else{
    const note=document.createElement('p');note.className='note';
    note.textContent='この問題はまだリンク先で遊べません。Xの画像でお楽しみください。';
    section.appendChild(note);
   }
   list.appendChild(section);
  }
 }
 const requested=new URLSearchParams(location.search).get('date');
 const file=/^\d{4}-\d{2}-\d{2}$/.test(requested||'')?'data/'+requested+'.json':'data.json';
 fetch(file).then(r=>r.ok?r.json():Promise.reject(Error('load'))).then(render)
  .catch(()=>{status.textContent='今日の問題を読み込めませんでした。時間をおいて開き直してください。';});
})();
