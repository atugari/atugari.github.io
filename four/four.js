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
  if(dateLabel){
   dateLabel.replaceChildren();
   const stamp=/^(\d{4}-\d{2}-\d{2})@(\d{2}):(\d{2})$/.exec(data.publicationId||'');
   dateLabel.textContent=data.date?('（'+data.date+(stamp?' '+stamp[2]+':'+stamp[3]:'')+'）'):'';
   if(stamp&&!requested){
    const link=document.createElement('a');
    link.href='?date='+stamp[1]+'&time='+stamp[2]+stamp[3];
    link.textContent='この回を固定する';
    dateLabel.append(' ',link);
   }
  }
  status.textContent='';
  list.innerHTML='';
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
   }else if(q.family==='puzzlebook'&&q.play&&q.play.slug&&q.play.id){
    /* パズル帳 questions run the puzzle-books player itself, embedded via
       pb-play.html (same stock/engine/game/addon files as the work pages). */
    const mount=document.createElement('div');mount.className='play-mount';
    const frame=document.createElement('iframe');
    frame.className='pb-frame';
    frame.src='pb-play.html?slug='+encodeURIComponent(q.play.slug)+'&id='+encodeURIComponent(q.play.id);
    frame.title=q.title+'の問題';
    frame.loading='lazy';
    mount.appendChild(frame);
    const link=document.createElement('p');link.className='note';
    link.innerHTML='パズル帳の「<a href="/puzzle-books/'+esc(q.play.slug)+'/">'+esc(q.title)+'</a>」から出題しています。';
    mount.appendChild(link);
    section.appendChild(mount);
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
 /* Embedded puzzle-books players (pb-play.html) report their content
    height; resize the matching iframe so nothing scrolls inside it. */
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||!e.data||typeof e.data.pbPlayHeight!=='number')return;
  for(const f of document.querySelectorAll('iframe.pb-frame'))
   if(f.contentWindow===e.source)f.style.height=Math.ceil(e.data.pbPlayHeight)+'px';
 });
 /* Schedule-driven selection: schedule.json maps 'YYYY-MM-DD' to
    {'HHMM': 'data/<file>.json'}. The current set is chosen in the visitor's
    browser from the Asia/Tokyo clock, so the page switches at the slot
    boundary even when a site deploy is delayed. If anything in this path
    fails, the page falls back to data.json exactly as before. */
 const JST_MS=9*60*60*1000;
 function jstNow(ms){
  const d=new Date(ms+JST_MS),p=n=>String(n).padStart(2,'0');
  return {date:d.getUTCFullYear()+'-'+p(d.getUTCMonth()+1)+'-'+p(d.getUTCDate()),
   time:p(d.getUTCHours())+p(d.getUTCMinutes())};
 }
 function slotStartMs(date,slot){
  const a=date.split('-').map(Number);
  return Date.UTC(a[0],a[1]-1,a[2],Number(slot.slice(0,2)),Number(slot.slice(2)))-JST_MS;
 }
 function pickSlot(schedule,nowMs){
  const now=jstNow(nowMs);let best=null;
  for(const date of Object.keys(schedule).sort()){
   const slots=schedule[date];if(!slots||typeof slots!=='object')continue;
   for(const slot of Object.keys(slots).sort()){
    if(date<now.date||(date===now.date&&slot<=now.time)){
     if(!best||date>best.date||(date===best.date&&slot>best.slot))best={date:date,slot:slot,file:slots[slot]};
    }
   }
  }
  return best;
 }
 function nextBoundaryMs(schedule,nowMs){
  let best=null;
  for(const date of Object.keys(schedule)){
   const slots=schedule[date];if(!slots||typeof slots!=='object')continue;
   for(const slot of Object.keys(slots)){
    const ms=slotStartMs(date,slot);
    if(ms>nowMs&&(best===null||ms<best))best=ms;
   }
  }
  return best;
 }
 let currentKey=null,timer=null;
 function showFallback(){
  fetch('data.json').then(r=>r.ok?r.json():Promise.reject(Error('load'))).then(data=>{
   currentKey='data.json';render(data);
  }).catch(()=>{status.textContent='今日の問題を読み込めませんでした。時間をおいて開き直してください。';});
 }
 function armTimer(schedule){
  if(timer)clearTimeout(timer);
  const next=schedule?nextBoundaryMs(schedule,Date.now()):null;
  /* No known future boundary (e.g. tomorrow's sets are not in the schedule
     yet): re-check in 30 minutes so a page left open still picks them up. */
  const delay=next===null?30*60*1000:Math.min(Math.max(1000,next-Date.now()+1000),30*60*1000);
  timer=setTimeout(()=>load(true),delay);
 }
 function load(isRollover){
  fetch('schedule.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(Error('schedule'))).then(schedule=>{
   const pick=pickSlot(schedule,Date.now());
   if(!pick){if(!isRollover&&!currentKey)showFallback();armTimer(schedule);return;}
   const key=pick.date+'@'+pick.slot;
   if(key===currentKey){armTimer(schedule);return;}
   fetch(pick.file).then(r=>r.ok?r.json():Promise.reject(Error('load'))).then(data=>{
    currentKey=key;render(data);armTimer(schedule);
   }).catch(()=>{if(!isRollover&&!currentKey)showFallback();armTimer(schedule);});
  }).catch(()=>{if(!currentKey)showFallback();else armTimer(null);});
 }
 // Old links only have a date. Select the latest published set on
 // that date and still support dated files from before the schedule.
 const params=new URLSearchParams(location.search);
 const requested=params.get('date'),time=params.get('time');
 if(/^\d{4}-\d{2}-\d{2}$/.test(requested||'')){
  (async()=>{
   const now=jstNow(Date.now());
   const latest=requested===now.date?now.time:'2359';
   if(requested>now.date||time&&(!/^\d{4}$/.test(time)||time>latest))throw Error('not published');
   const plan=await fetch('schedule.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}));
   const slots=plan[requested]||{};
   // The first date-only link was shared before the 21:00 schedule began.
   const legacy=!time&&requested==='2026-12-01';
   const slot=time||Object.keys(slots).filter(k=>k<=latest).sort().pop();
   if(!slot&&Object.keys(slots).length)throw Error('not published');
   const res=await fetch(!legacy&&slots[slot]||'data/'+requested+'.json');
   if(!res.ok)throw Error('missing');
   const data=await res.json();
   if(time&&data.publicationId!==requested+'@'+time.slice(0,2)+':'+time.slice(2))throw Error('missing');
   render(data);
  })().catch(()=>{
   const link=document.createElement('a');link.href='/four/';link.textContent='最新の4問を開く';
   status.replaceChildren('指定した回を開けませんでした。',link);
  });
  return;
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(true);});
 load(false);
})();
