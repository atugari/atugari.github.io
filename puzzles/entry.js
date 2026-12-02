(()=>{'use strict';
const frame=document.getElementById('game'),status=document.getElementById('status'),game=document.body.dataset.game;
const targets={shirupure:'shirupure.html',wado:'wado-play.html',crossword:'crossword.html',cross:'index.html',tenbin:'tenbin.html',paths:'index.html',studio:'index.html',workshop:'index.html','magic-square':'magic-square.html'};
let timer,attempts=0,initialized=false,base='';
function fail(){status.hidden=false;status.replaceChildren(document.createTextNode('読み込めませんでした。通信を確認して、'));
 const retry=document.createElement('button');retry.type='button';retry.textContent='もう一度読み込む';retry.onclick=()=>location.reload();status.append(retry,document.createTextNode('。保存済みの記録はそのままです。'));frame.hidden=true;}
function launch(w){
 if(!['cross','paths','studio','workshop'].includes(game))return true;
 if(!w.NanpureAppTest||!w.NPWebsiteTool||!w.NPPrototype)return false;
 if(game==='cross'){
  w.NPWebsiteTool('open-notebook');const b=w.document.createElement('button');b.type='button';b.dataset.action='pick-kind';b.dataset.kind='cross';b.hidden=true;w.document.getElementById('app').append(b);b.click();b.remove();
  if(w.NanpureAppTest.getConfig().kind!=='cross')throw Error('rule');
 }else{
  w.NPWebsitePrototype();if(game!=='workshop'){
   const button=w.document.querySelector('[data-proto="category"][data-page="'+(game==='paths'?'paths':'rooms')+'"]');if(!button)throw Error('page');button.click();
  }
 }
 return true;
}
function wire(w){
 const d=w.document;if(d.documentElement.dataset.pareEntry)return;d.documentElement.dataset.pareEntry=game;
 if(game==='wado'){const st=w.document.createElement('style');st.textContent='.play-header .back,.play-header strong{display:none!important}.play-header .header-tools{margin-left:auto}#play-settings label:has(>#play-count),#play-settings label:has(>#play-size){display:none!important}.setting-shortcut{display:none!important}.setting-shortcut{border:1px solid #acbdb0!important;background:#fffefa!important;border-radius:12px;padding:11px 15px;min-height:48px;color:#285849;justify-content:space-between;font-size:.92em}';(w.document.head||w.document.documentElement).append(st);for(const id of['play-count','play-size']){const sel=w.document.getElementById(id),lab=sel&&sel.closest('label');if(lab)lab.style.display='none'}}
 if(game==='crossword'){
  // Crossword home rework (2026-12-02): trim the header (in-app
  // back/help bar, tagline, big title, subtitle, profiles / people
  // entry buttons) and replace the settings card with one-tap
  // combination buttons, one per size x word level x clue level x
  // genre. Display and wiring only: the app's own controls stay in
  // the DOM and each combination button drives them exactly like a
  // user would (size button, selects, then the generate button), so
  // stored settings, profiles, people and play records keep loading
  // and saving as before. The black-cell count setting is gone:
  // every combination clears it, so puzzles are generated with the
  // automatic count, same as an untouched form. Generation itself
  // can stochastically fail for narrow word pools (the app's own
  // message asks the user to try again), so a combination tap
  // retries the generate button up to two extra times when a
  // failure notice appears, still with the same settings.
  if(!d.getElementById('pare-cw-cleanup')){
   const cst=d.createElement('style');cst.id='pare-cw-cleanup';
   cst.textContent='.pare-home-top,#app>.eyebrow,#app>h1,#app>h1+.muted,#app [data-action="profiles"],#app [data-recovery="people"],#app>section.card{display:none!important}'
    +'.pare-combos{display:grid;gap:12px;margin:0 0 14px}.pare-combos h2{margin:6px 0 0;font-size:1.05em}'
    +'.pare-combo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px}'
    +'.pare-combo-grid button{min-height:52px;padding:9px 10px;border:1px solid #bbcfc1;border-radius:10px;background:#fffefa;color:#285849;font:inherit;font-size:.92em;line-height:1.45;cursor:pointer}'
    +'.pare-combo-grid button:active{background:#dcefe2}'
    +'.pare-bp-open{display:block;width:100%;min-height:52px;margin:0 0 12px;padding:11px;border:1px solid #bbcfc1;border-radius:10px;background:#edf2e8;color:#285849;font:inherit;cursor:pointer}'
    +'#pare-bp-panel{width:calc(100% - 24px);max-width:560px;max-height:92vh;overflow:auto;border:1px solid #bdcfc3;border-radius:18px;padding:20px;color:#273d3b;background:#fffefa}'
    +'#pare-bp-panel h2{margin:0 0 8px}#pare-bp-panel fieldset{border:1px solid #bbcfc1;border-radius:10px;margin:10px 0;padding:8px 12px}'
    +'#pare-bp-panel fieldset label{display:block;padding:5px 0}#pare-bp-panel .pare-bp-list{max-height:30vh;overflow:auto;border:1px solid #dde8dd;border-radius:10px;padding:6px 10px;margin:8px 0}'
    +'#pare-bp-panel .pare-bp-list label{display:block;padding:5px 0;border-bottom:1px solid #eef3ee}#pare-bp-panel .pare-bp-list label:last-child{border-bottom:0}'
    +'#pare-bp-panel .pare-bp-list small{color:#5a6b5e}#pare-bp-panel button{min-height:48px;padding:10px 14px;border:1px solid #bbcfc1;border-radius:10px;background:#fffefa;color:#285849;font:inherit;cursor:pointer}'
    +'#pare-bp-panel button.primary{background:#285849;color:#fffefa}#pare-bp-panel button:disabled{opacity:.45;cursor:default}'
    +'.pare-bp-summary{background:#edf2e8;border-radius:10px;padding:10px 12px;line-height:1.6}'
    +'#pare-bp-root{position:absolute;top:0;left:0;right:0;z-index:80;background:#dfe7df;padding:14px 8px 40px;display:none}'
    +'body.pare-bp-show #pare-bp-root{display:block}'
    +'.pare-bp-tools{position:sticky;top:0;z-index:2;display:flex;gap:8px;justify-content:center;padding:8px;background:#dfe7df}'
    +'.pare-bp-tools button{min-height:48px;padding:10px 16px;border:1px solid #bbcfc1;border-radius:10px;background:#fffefa;color:#285849;font:inherit;cursor:pointer}'
    +'.pare-bp-tools button.primary{background:#285849;color:#fffefa}'
    +'.pare-bp-sheet{background:#fff;margin:0 auto 16px;box-shadow:0 2px 10px rgba(0,0,0,.18);box-sizing:border-box;padding:10mm}'
    +'.pare-bp-ruler{width:100mm;height:9mm;position:relative;margin:0 0 4mm;border-bottom:.3mm solid #333;background:repeating-linear-gradient(to right,#333 0,#333 .25mm,transparent .25mm,transparent 1mm),repeating-linear-gradient(to right,#333 0,#333 .25mm,transparent .25mm,transparent 10mm);background-size:100mm 2.5mm,100mm 5mm;background-repeat:no-repeat;background-position:bottom left}'
    +'.pare-bp-ruler span{position:absolute;bottom:5.5mm;font-size:2.6mm;transform:translateX(-50%);color:#333}'
    +'.pare-bp-grid{display:grid;gap:6mm}'
    +'.pare-bp-block{break-inside:avoid}'
    +'.pare-bp-block h3{margin:0 0 2mm;font-size:11pt;text-align:center}'
    +'.pare-bp-board{display:grid;border:.55mm solid #222;margin:0 auto}'
    +'.pare-bp-cell{border:.22mm solid #8a8a8a;position:relative;background:#fff;box-sizing:border-box}'
    +'.pare-bp-cell.black{background:#222;border-color:#222}'
    +'.pare-bp-cell i{position:absolute;top:0;left:.3mm;font-style:normal;font-size:2.4mm;line-height:1.1;color:#333}'
    +'.pare-bp-cell b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:400}'
    +'.pare-bp-clues{display:grid;grid-template-columns:1fr 1fr;gap:0 4mm;margin-top:3mm;line-height:1.55}'
    +'.pare-bp-clues h4{margin:0 0 1mm;font-size:1.05em}.pare-bp-clues p{margin:0 0 1mm}'
    +'.pare-bp-credit{font-size:7.5pt;color:#555;margin-top:5mm;line-height:1.5}'
    +'@media print{body.pare-bp-printing>*:not(#pare-bp-root){display:none!important}body.pare-bp-printing #pare-bp-root{position:static;display:block;background:#fff;padding:0}.pare-bp-tools{display:none!important}.pare-bp-sheet{box-shadow:none;margin:0;padding:0;width:auto!important;page-break-after:always}.pare-bp-sheet:last-child{page-break-after:auto}}';
   (d.head||d.documentElement).append(cst);
  }
  let pendingCombo=null;
  const applyCombo=ds=>{
   const sizeBtn=d.querySelector('#app [data-action="size"][data-size="'+ds.size+'"]');
   const pressed=d.querySelector('#app [data-action="size"][aria-pressed="true"]');
   if(sizeBtn&&pressed!==sizeBtn)sizeBtn.click();
   const bc=d.getElementById('black-count');if(bc)bc.value='';
   const wl=d.getElementById('word-level'),cl=d.getElementById('clue-level'),wg=d.getElementById('word-genre');
   if(wl)wl.value=ds.level;if(cl)cl.value=ds.clue;if(wg)wg.value=ds.genre;
   (wg||wl||cl)?.dispatchEvent(new w.Event('change',{bubbles:true}));
   pendingCombo={tries:1,until:Date.now()+120000,status:(d.getElementById('status')||{}).textContent||''};
   const nb=d.querySelector('#app [data-action="new"]');
   if(nb&&!nb.disabled)nb.click();else pendingCombo=null;
  };
  const retryCombo=()=>{
   if(!pendingCombo)return;
   if(d.getElementById('cw-play')){pendingCombo=null;return}
   if(Date.now()>pendingCombo.until){pendingCombo=null;return}
   const st=(d.getElementById('status')||{}).textContent||'';
   if(st===pendingCombo.status||!/作れませんでした|見つけられませんでした/.test(st))return;
   if(pendingCombo.tries>=3){pendingCombo=null;return}
   const nb=d.querySelector('#app [data-action="new"]');
   if(!nb||nb.disabled)return;
   pendingCombo.tries++;pendingCombo.status=st;
   nb.click();
  };
  const tidyHome=()=>{
   const app=d.getElementById('app');if(!app)return;
   const exitBtn=app.querySelector('[data-action="exit"]');
   const top=exitBtn&&exitBtn.closest('.top');
   if(top)top.classList.add('pare-home-top');
   if(app.querySelector('.pare-combos'))return;
   const card=app.querySelector(':scope>section.card');if(!card)return;
   const sizes=[...card.querySelectorAll('[data-action="size"]')].map(b=>({i:b.dataset.size,name:(b.querySelector('b')||{}).textContent||'',dim:(b.querySelector('small')||{}).textContent||''}));
   const opts=id=>{const sel=card.querySelector('#'+id);return sel?[...sel.options].map(o=>({v:o.value,t:o.textContent})):[]};
   const levels=opts('word-level'),clues=opts('clue-level'),genres=opts('word-genre');
   if(!sizes.length||!levels.length||!clues.length||!genres.length)return;
   const wrap=d.createElement('div');wrap.className='pare-combos';
   for(const sz of sizes){
    const hd=d.createElement('h2');hd.textContent=(sz.name+' '+sz.dim).trim()+'の問題';wrap.append(hd);
    const grid=d.createElement('div');grid.className='pare-combo-grid';
    for(const lv of levels)for(const cl of clues)for(const gn of genres){
     const b=d.createElement('button');b.type='button';
     b.textContent=lv.t+'／'+cl.t+'／'+gn.t;
     b.dataset.size=sz.i;b.dataset.level=lv.v;b.dataset.clue=cl.v;b.dataset.genre=gn.v;
     b.setAttribute('aria-label',(sz.name+' '+sz.dim).trim()+'・'+lv.t+'・'+cl.t+'・'+gn.t+'で問題を作る');
     b.addEventListener('click',()=>applyCombo(b.dataset));
     grid.append(b);
    }
    wrap.append(grid);
   }
   card.after(wrap);
  };
  // Batch print (2026-12-02): on the saved-puzzles screen a
  // "まとめて印刷" button opens a panel where several saved puzzles
  // are picked, paper (A4/A3), puzzle size and clue font size are
  // chosen, and the puzzles are laid out automatically (columns x
  // rows per sheet derived from paper, count and size). The panel
  // shows each puzzle's real printed size in cm, the clue size in
  // points, and every sheet carries a 10cm ruler so the printed
  // size can be checked with a real ruler. Rendering only: puzzles
  // are read from the app's own store (CrosswordStore) and drawn
  // here; generation and saving are untouched.
  const bpEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bpPapers={a4:{w:210,h:297,label:'A4'},a3:{w:297,h:420,label:'A3'}};
  const bpCells={big:{mm:10,label:'大'},mid:{mm:8,label:'中'},small:{mm:6,label:'小'}};
  const bpFonts={big:{pt:12,label:'大'},mid:{pt:10,label:'中'},small:{pt:8.5,label:'小'}};
  const bp={paper:'a4',cell:'mid',font:'mid',answers:false,selected:new Set(),panel:null,root:null,pageStyle:null};
  const bpLoad=()=>{try{return w.CrosswordStore?.load()?.list||[]}catch{return[]}};
  const bpBlock=(p,cellMm,pt,width)=>{
   const board=p.n*cellMm;
   const colW=(width-4)/2,charW=pt*0.3528,perLine=Math.max(4,Math.floor(colW/charW));
   let cluesH=0;
   for(const dir of[0,1]){
    let lines=0;
    for(const e of p.entries.filter(x=>x.d===dir))lines+=Math.max(1,Math.ceil(((e.clue||'').length+String(e.num).length+5)/perLine));
    cluesH=Math.max(cluesH,6+lines*pt*0.3528*1.5);
   }
   return{board,width,height:6+board+2+cluesH+2};
  };
  const bpLayout=sel=>{
   const paper=bpPapers[bp.paper],cellMm=bpCells[bp.cell].mm,pt=bpFonts[bp.font].pt;
   const usableW=paper.w-20,usableH=paper.h-20-13;
   const maxBoard=Math.max(...sel.map(p=>p.n*cellMm));
   // Try every column count and keep the arrangement that fits the
   // most puzzles per sheet: a wider block gives the clues room and
   // can make a sheet fit at all, a narrower one packs more across.
   let best={cols:0,rows:0,per:0,blockW:0,blockH:0};
   for(let cols=6;cols>=1;cols--){
    const blockW=Math.floor((usableW-(cols-1)*6)/cols);
    if(blockW<Math.max(maxBoard,50))continue;
    const blockH=Math.max(...sel.map(p=>bpBlock(p,cellMm,pt,blockW).height));
    const rows=Math.floor((usableH+6)/(blockH+6));
    if(rows<1)continue;
    const per=cols*rows;
    if(per>best.per||(per===best.per&&cols>best.cols))best={cols,rows,per,blockW,blockH};
   }
   return{cols:best.cols,rows:best.rows,per:best.per,sheets:best.per?Math.ceil(sel.length/best.per):0,cellMm,pt,paper};
  };
  const bpSummaryText=sel=>{
   if(!sel.length)return '問題を選んでください。';
   const L=bpLayout(sel);
   const cms=[...new Set(sel.map(p=>(p.n*L.cellMm/10).toFixed(1)))].sort((a,b)=>a-b);
   const sizeTxt=cms.length===1?cms[0]+'cm × '+cms[0]+'cm':cms[0]+'cm 〜 '+cms[cms.length-1]+'cm（問題ごとに表示）';
   if(!L.per)return 'この用紙と大きさでは1枚に入りません。問題の大きさを小さくするか、大きい用紙を選んでください。';
   return '選択 '+sel.length+'問 ／ 盤面1問 '+sizeTxt+'（1マス '+L.cellMm+'mm）／ ヒント '+L.pt+'pt ／ 1枚に '+L.per+'問（'+L.cols+'列 × '+L.rows+'段）／ 印刷 '+L.sheets+'枚'+(bp.answers?'（＋解答 '+L.sheets+'枚）':'');
  };
  const bpRefreshPanel=()=>{
   if(!bp.panel)return;
   const list=bpLoad();
   bp.selected=new Set([...bp.selected].filter(id=>list.some(p=>p.id===id)));
   const sel=list.filter(p=>bp.selected.has(p.id));
   bp.panel.querySelector('.pare-bp-summary').textContent=bpSummaryText(sel);
   bp.panel.querySelector('[data-bp="show"]').disabled=!sel.length||!bpLayout(sel).per;
   bp.panel.querySelector('.pare-bp-count').textContent='保存した問題 '+list.length+'問から選ぶ（選択中 '+sel.length+'問）';
  };
  const bpOpenPanel=()=>{
   const list=bpLoad();
   if(!bp.panel){
    const dlg=d.createElement('dialog');dlg.id='pare-bp-panel';
    dlg.innerHTML='<h2>まとめて印刷</h2>'
     +'<p class="pare-bp-count"></p><div class="pare-bp-list">'
     +(list.length?list.map(p=>'<label><input type="checkbox" data-bp-id="'+bpEsc(p.id)+'"> <b>'+p.n+'×'+p.n+'</b> '+bpEsc(p.id)+' <small>'+p.entries.length+'語 · '+(p.done?'完成':'未完成')+'</small></label>').join(''):'<p>保存した問題がありません。</p>')
     +'</div><p><button type="button" data-bp="all">すべて選ぶ</button> <button type="button" data-bp="none">すべて外す</button></p>'
     +'<fieldset><legend>用紙</legend>'+Object.entries(bpPapers).map(([k,v])=>'<label><input type="radio" name="pare-bp-paper" value="'+k+'"'+(bp.paper===k?' checked':'')+'> '+v.label+'（'+v.w+'mm × '+v.h+'mm）</label>').join('')+'</fieldset>'
     +'<fieldset><legend>問題の大きさ（1マスの大きさ）</legend>'+Object.entries(bpCells).map(([k,v])=>'<label><input type="radio" name="pare-bp-cell" value="'+k+'"'+(bp.cell===k?' checked':'')+'> '+v.label+'（1マス '+v.mm+'mm）</label>').join('')+'</fieldset>'
     +'<fieldset><legend>ヒントの文字の大きさ</legend>'+Object.entries(bpFonts).map(([k,v])=>'<label><input type="radio" name="pare-bp-font" value="'+k+'"'+(bp.font===k?' checked':'')+'> '+v.label+'（'+v.pt+'pt）</label>').join('')+'</fieldset>'
     +'<label><input type="checkbox" data-bp="answers"'+(bp.answers?' checked':'')+'> 解答も後ろに印刷する</label>'
     +'<p class="pare-bp-summary" role="status"></p>'
     +'<p><button type="button" class="primary" data-bp="show">印刷レイアウトを表示</button> <button type="button" data-bp="close">閉じる</button></p>';
    d.body.append(dlg);bp.panel=dlg;
    dlg.addEventListener('change',e=>{
     const t=e.target;
     if(t.dataset.bpId!==undefined&&t.type==='checkbox'){t.checked?bp.selected.add(t.dataset.bpId):bp.selected.delete(t.dataset.bpId)}
     else if(t.name==='pare-bp-paper')bp.paper=t.value;
     else if(t.name==='pare-bp-cell')bp.cell=t.value;
     else if(t.name==='pare-bp-font')bp.font=t.value;
     else if(t.dataset.bp==='answers')bp.answers=t.checked;
     bpRefreshPanel();
    });
    dlg.addEventListener('click',e=>{
     const b=e.target.closest('[data-bp]');if(!b)return;
     if(b.dataset.bp==='close')bpClosePanel();
     if(b.dataset.bp==='all'){bpLoad().forEach(p=>bp.selected.add(p.id));dlg.querySelectorAll('[data-bp-id]').forEach(c=>c.checked=true);bpRefreshPanel()}
     if(b.dataset.bp==='none'){bp.selected.clear();dlg.querySelectorAll('[data-bp-id]').forEach(c=>c.checked=false);bpRefreshPanel()}
     if(b.dataset.bp==='show'){bpClosePanel();bpShowLayout()}
    });
   }else{
    // Rebuild the puzzle list in case saves changed since last open.
    const box=bp.panel.querySelector('.pare-bp-list');
    box.innerHTML=list.length?list.map(p=>'<label><input type="checkbox" data-bp-id="'+bpEsc(p.id)+'"'+(bp.selected.has(p.id)?' checked':'')+'> <b>'+p.n+'×'+p.n+'</b> '+bpEsc(p.id)+' <small>'+p.entries.length+'語 · '+(p.done?'完成':'未完成')+'</small></label>').join(''):'<p>保存した問題がありません。</p>';
   }
   bpRefreshPanel();
   if(!bp.panel.open){if(bp.panel.showModal)bp.panel.showModal();else bp.panel.open=true}
  };
  const bpClosePanel=()=>{if(!bp.panel)return;if(bp.panel.close)bp.panel.close();else bp.panel.open=false};
  const bpBlockHtml=(p,L,answers)=>{
   const cellMm=L.cellMm,boardMm=p.n*cellMm;
   const starts=new Map();
   for(const e of p.entries){try{const cells=w.Crossword?.cells(p,e);if(cells&&cells.length)starts.set(cells[0],e.num)}catch{}}
   let cellsHtml='';
   for(let k=0;k<p.n*p.n;k++){
    const letter=p.grid[k];
    if(!letter){cellsHtml+='<div class="pare-bp-cell black"></div>';continue}
    cellsHtml+='<div class="pare-bp-cell">'+(starts.has(k)?'<i>'+starts.get(k)+'</i>':'')+(answers?'<b style="font-size:'+(cellMm*0.52)+'mm">'+bpEsc(letter)+'</b>':'')+'</div>';
   }
   const clueCol=dir=>'<div><h4>'+(dir?'タテ':'ヨコ')+'のカギ</h4>'+p.entries.filter(e=>e.d===dir).map(e=>'<p><b>'+e.num+'.</b> '+bpEsc(e.clue)+'（'+e.answer.length+'文字）'+(answers?'：'+bpEsc(e.answer):'')+'</p>').join('')+'</div>';
   return '<section class="pare-bp-block"><h3>クロスワード '+p.n+'×'+p.n+'（'+(boardMm/10).toFixed(1)+'cm × '+(boardMm/10).toFixed(1)+'cm）　'+bpEsc(p.id)+'</h3>'
    +'<div class="pare-bp-board" style="width:'+boardMm+'mm;height:'+boardMm+'mm;grid-template-columns:repeat('+p.n+','+cellMm+'mm);grid-template-rows:repeat('+p.n+','+cellMm+'mm)">'+cellsHtml+'</div>'
    +'<div class="pare-bp-clues">'+clueCol(0)+clueCol(1)+'</div></section>';
  };
  const bpSheetsHtml=(sel,L,answers)=>{
   const ruler='<div class="pare-bp-ruler">'+[0,1,2,3,4,5,6,7,8,9,10].map(i=>'<span style="left:'+(i*10)+'mm">'+i+'</span>').join('')+'</div>';
   const credit='<p class="pare-bp-credit">語彙出典：Japanese Wordnet (v1.1) © 2009-2011 NICT, 2012-2015 Francis Bond and 2016-2024 Francis Bond, Takayuki Kuribayashi ／ 上の目盛りは10cmです。印刷後に定規で確かめられます。</p>';
   let html='';
   for(let i=0;i<sel.length;i+=L.per){
    const chunk=sel.slice(i,i+L.per);
    html+='<section class="pare-bp-sheet" style="width:'+L.paper.w+'mm;font-size:'+L.pt+'pt">'+ruler
     +'<div class="pare-bp-grid" style="grid-template-columns:repeat('+L.cols+',1fr)">'+chunk.map(p=>bpBlockHtml(p,L,answers)).join('')+'</div>'+credit+'</section>';
   }
   return html;
  };
  const bpShowLayout=()=>{
   const list=bpLoad(),sel=list.filter(p=>bp.selected.has(p.id));
   if(!sel.length)return;
   const L=bpLayout(sel);if(!L.per)return;
   if(!bp.root){
    const root=d.createElement('div');root.id='pare-bp-root';d.body.append(root);bp.root=root;
    root.addEventListener('click',e=>{
     const b=e.target.closest('[data-bp]');if(!b)return;
     if(b.dataset.bp==='back'){d.body.classList.remove('pare-bp-show');bpOpenPanel()}
     if(b.dataset.bp==='exit'){d.body.classList.remove('pare-bp-show')}
     if(b.dataset.bp==='print'){
      if(!bp.pageStyle){bp.pageStyle=d.createElement('style');bp.pageStyle.id='pare-bp-page';(d.head||d.documentElement).append(bp.pageStyle)}
      bp.pageStyle.textContent='@media print{@page{size:'+bpPapers[bp.paper].label+' portrait;margin:10mm}}';
      d.body.classList.add('pare-bp-printing');
      const done=()=>{d.body.classList.remove('pare-bp-printing');w.removeEventListener('afterprint',done)};
      w.addEventListener('afterprint',done);setTimeout(done,60000);
      w.print();
     }
    });
   }
   bp.root.innerHTML='<div class="pare-bp-tools"><button type="button" class="primary" data-bp="print">印刷する</button><button type="button" data-bp="back">設定に戻る</button><button type="button" data-bp="exit">閉じる</button></div>'
    +bpSheetsHtml(sel,L,false)+(bp.answers?bpSheetsHtml(sel,L,true):'');
   d.body.classList.add('pare-bp-show');
   if(bp.root.scrollIntoView)bp.root.scrollIntoView();
  };
  const tidyBook=()=>{
   const app=d.getElementById('app');if(!app)return;
   const records=app.querySelector('#records');if(!records)return;
   if(app.querySelector('.pare-bp-open'))return;
   const b=d.createElement('button');b.type='button';b.className='pare-bp-open';b.textContent='選んでまとめて印刷';
   b.addEventListener('click',bpOpenPanel);
   records.before(b);
  };
  let comboQueued=false;
  new w.MutationObserver(()=>{if(comboQueued)return;comboQueued=true;w.requestAnimationFrame(()=>{comboQueued=false;tidyHome();retryCombo();tidyBook()})}).observe(d.body,{childList:true,subtree:true});
  tidyHome();
 }
 const levelNames=['とても簡単','かなり簡単','簡単','少し簡単','普通','少し難しい','難しい','かなり難しい','とても難しい','激ムズ'];
 const renameLevels=()=>{const sel=w.document.getElementById('play-level');if(!sel||!sel.options.length)return false;[...sel.options].forEach((o,i)=>{if(levelNames[i])o.textContent=(i+1)+' · '+levelNames[i]});return true};
 const pd=w.document;
 const panelTitle=pd.createElement('div');panelTitle.id='pare-level-panel';panelTitle.style.cssText='display:grid;margin:10px 0 18px;gap:8px';
 const panelGame=pd.createElement('div');panelGame.id='pare-level-panel-game';panelGame.style.cssText='display:none;margin:10px 0 18px;gap:8px';
 const markPanel=p=>{const sel=pd.getElementById('play-level');for(const b of p.children){const on=!!sel&&b.dataset.level===sel.value;b.style.background=on?'#dcefe2':'';b.style.borderColor=on?'#285849':''}};
 const markAll=()=>{markPanel(panelTitle);markPanel(panelGame)};
 const chooseLevel=v=>{const sel=pd.getElementById('play-level');if(!sel)return;sel.value=v;sel.dispatchEvent(new w.Event('change',{bubbles:true}));markAll()};
 const fillPanel=(p,onPick)=>{if(p.childElementCount)return;const sel=pd.getElementById('play-level');if(!sel)return;for(const o of sel.options){const b=pd.createElement('button');b.type='button';b.dataset.level=o.value;b.textContent=o.textContent;b.style.cssText='width:100%;text-align:left';b.addEventListener('click',()=>onPick(o.value));p.append(b)}};
 const startNew=()=>{const a=pd.getElementById('play-start'),b=pd.getElementById('play-new-welcome');if(a&&!a.hidden)a.click();else if(b&&!b.hidden)b.click()};
 const setupPanel=()=>{if(!renameLevels())return false;const sc=pd.querySelector('.setting-shortcut');if(!sc||panelTitle.isConnected)return false;sc.after(panelTitle);fillPanel(panelTitle,v=>{chooseLevel(v);startNew()});fillPanel(panelGame,v=>{chooseLevel(v);panelGame.style.display='none'});markAll();return true};
 if(!setupPanel()){const iv=setInterval(()=>{if(setupPanel())clearInterval(iv)},300);setTimeout(()=>clearInterval(iv),20000)}
 pd.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-play-settings]');if(!t)return;e.preventDefault();e.stopPropagation();if(t.classList.contains('setting-shortcut'))return;if(panelGame.style.display!=='none'){panelGame.style.display='none';return}const gt=pd.querySelector('.game-top');if(gt)gt.after(panelGame);panelGame.style.display='grid'},true);
 // All game links back to the old notebook now return to the public hub.
 d.addEventListener('click',e=>{
  const b=e.target.closest?.('a,button');if(!b)return;
  const action=b.dataset.action||b.dataset.act||b.dataset.proto;
  const proto=w.NPPrototype?.getRoute?.();
  const atPrototypeRoot=proto&&!proto.id&&((game==='paths'&&proto.page==='paths')||(game==='studio'&&proto.page==='rooms')||(game==='workshop'&&proto.page==='menu'));
  if(b.dataset.proto==='back'&&atPrototypeRoot){e.preventDefault();e.stopImmediatePropagation();saveAndGo('/plaza.html');return}
  if(b.tagName==='A'){
   const url=new URL(b.getAttribute('href')||'',w.location.href);
   if(url.origin===location.origin&&[base+'index.html','/plaza.html'].includes(url.pathname)){
    e.preventDefault();e.stopImmediatePropagation();saveAndGo('/plaza.html');return;
   }
  }
  if(action==='exit'){e.preventDefault();e.stopImmediatePropagation();saveAndGo('/plaza.html');return}
  if(game==='cross'&&['home','hub','open-notebook'].includes(action)){
   e.preventDefault();e.stopImmediatePropagation();void Promise.resolve(w.appPause?.()).then(()=>{initialized=false;ready()});
  }
 },true);
 function labels(){const translated=w.NPI18n?.t('‹ パレあそび')||'‹ パレあそび';d.querySelectorAll('[data-action="exit"]').forEach(b=>{b.setAttribute('data-i18n-skip','');if(b.textContent!==translated)b.textContent=translated});d.querySelectorAll('a[href]').forEach(a=>{const url=new URL(a.getAttribute('href'),w.location.href);if(url.origin!==location.origin||![base+'index.html','/plaza.html'].includes(url.pathname))return;a.setAttribute('data-i18n-skip','');if(a.getAttribute('href')!=='/plaza.html')a.setAttribute('href','/plaza.html');if(a.textContent!==translated)a.textContent=translated;if(a.getAttribute('aria-label')!==(w.NPI18n?.t('パレあそびに戻る')||'パレあそびに戻る'))a.setAttribute('aria-label',w.NPI18n?.t('パレあそびに戻る')||'パレあそびに戻る')});}
 let queued=false;new w.MutationObserver(()=>{if(queued)return;queued=true;w.requestAnimationFrame(()=>{queued=false;labels()})}).observe(d.body,{childList:true,subtree:true});labels();w.addEventListener('np-language-change',labels);window.NPReadingTools?.sync();
 if(game==='crossword'){
  // One scroll for the whole page: on the game's flow screens (home,
  // saved list, print preview) stretch the frame to the child document's
  // height so the child never scrolls on its own and a flick no longer
  // stops at the frame's edge. The play screen is sized to the visible
  // area by the game itself (body.cw-playing), so it keeps the shell's
  // fixed height. An open dialog also returns to the fixed height so
  // the dialog stays inside the visible area.
  let savedScroll=null,wasPlaying=false;
  const frameTop=()=>Math.max(0,frame.getBoundingClientRect().top+window.scrollY);
  const apply=()=>{
   const playing=d.body.classList.contains('cw-playing');
   const dialogOpen=!!d.querySelector('dialog[open]');
   if(playing&&!wasPlaying){savedScroll=null;window.scrollTo(0,frameTop())}
   wasPlaying=playing;
   if(playing||dialogOpen){
    if(!playing&&dialogOpen&&savedScroll===null)savedScroll=window.scrollY;
    if(frame.style.height)frame.style.height='';
    if(!playing&&dialogOpen)window.scrollTo(0,frameTop());
    return;
   }
   const h=Math.ceil(d.body.getBoundingClientRect().height);
   if(h>40)frame.style.height=h+'px';
   if(savedScroll!==null){const y=savedScroll;savedScroll=null;window.scrollTo(0,y)}
  };
  let cwQueued=false;const queueApply=()=>{if(cwQueued)return;cwQueued=true;w.requestAnimationFrame(()=>{cwQueued=false;apply()})};
  new w.MutationObserver(queueApply).observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','class']});
  if(w.ResizeObserver)new w.ResizeObserver(queueApply).observe(d.body);
  window.addEventListener('resize',queueApply);
  window.addEventListener('beforeprint',()=>{frame.style.height=''});
  window.addEventListener('afterprint',queueApply);
  apply();
 }
 const oldBack=w.appBack;if(oldBack)w.appBack=()=>{
  const screen=w.ShirupureCourse?.getScreen?.()||w.NPTenbin?.getScreen?.()||w.NPCrossword?.getScreen?.();
  if(screen==='home')saveAndGo('/plaza.html');else oldBack();
 };
 if(game==='cross'){
  const style=d.createElement('style');style.textContent='[data-kind]:not([data-kind="cross"]),[data-web-kind]:not([data-web-kind="cross"]){display:none!important}';d.head.append(style);
 }
}
async function saveAndGo(url){try{const saved=await frame.contentWindow?.appPause?.();if(saved===false)throw Error();await frame.contentWindow?.NPStorage?.flush?.();location.assign(url)}catch{status.hidden=false;status.textContent='途中の状態を保存できませんでした。画面を閉じる前に保存を確認してください。'}}
function ready(){try{
 const w=frame.contentWindow;if(!w||w.location.href==='about:blank')return;
 if(!w.document.querySelector('main'))throw Error('document');
 if(!initialized){if(!launch(w)){if(++attempts<150){timer=setTimeout(ready,200);return}throw Error('startup')}initialized=true}
 wire(w);status.hidden=true;frame.hidden=false;
 }catch{fail()}}
frame.addEventListener('load',()=>{clearTimeout(timer);attempts=0;ready()});
document.querySelector('[data-hub]')?.addEventListener('click',e=>{e.preventDefault();void saveAndGo('/plaza.html')});
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
 if(e.data?.type==='np-notebook-playing')(window.NPSiteAudio||frame.contentWindow.NPSiteAudio)?.setActive(!!e.data.playing);
 if(e.data?.type==='np-site-open'&&e.data.panel==='audio')showAudio();
 if(e.data?.type==='np-notebook-route')onRoute(e.data.key,!!e.data.freshDocument,e.data.intent);
});
// Browser Back steps back through the game's screens: the child posts
// its route on every screen change, and one Back press is one appBack.
let routeStack=[],routeDepth=-1,syncingHistory=false;
try{history.replaceState({pz:0},'')}catch{}
function onRoute(key,fresh,intent){
 if(fresh||routeDepth<0){routeStack=[key];routeDepth=0;try{history.replaceState({pz:0},'')}catch{}return}
 if(key===routeStack[routeDepth])return;
 const ix=routeStack.indexOf(key);
 if(intent==='back'||(ix>=0&&ix<routeDepth)){
  if(ix<0){routeStack=[key];routeDepth=0;try{history.replaceState({pz:0},'')}catch{}return}
  const delta=ix-routeDepth;routeStack.length=ix+1;routeDepth=ix;
  if(delta<0){syncingHistory=true;history.go(delta)}
  return;
 }
 routeStack.length=routeDepth+1;routeStack.push(key);routeDepth++;
 try{history.pushState({pz:routeDepth},'')}catch{}
}
window.addEventListener('popstate',e=>{
 if(syncingHistory){syncingHistory=false;return}
 const target=e.state&&typeof e.state.pz==='number'?e.state.pz:null;
 if(target===null||target>=routeDepth)return;
 routeDepth=target;routeStack.length=target+1;
 frame.contentWindow?.appBack?.();
 // If appBack only closed a sub-step inside the same screen, the route
 // key does not change and no route message arrives. Re-arm one history
 // step so the next Back press keeps stepping instead of leaving.
 setTimeout(()=>{
  try{
   const w=frame.contentWindow;if(!w||w.location.href==='about:blank')return;
   const route=w.NPTenbin?.getScreen?.()||w.NPCrossword?.getScreen?.()||w.ShirupureCourse?.getScreen?.()||w.document.body?.dataset?.screen||'home';
   const key=w.location.pathname+':'+route;
   if(key===routeStack[routeDepth])return;
   if(routeStack.indexOf(key)>=0)return;
   routeStack.length=routeDepth+1;routeStack.push(key);routeDepth++;
   history.pushState({pz:routeDepth},'');
  }catch{}
 },450);
});
const audioDialog=document.createElement('dialog');audioDialog.className='audio-dialog';audioDialog.setAttribute('aria-label','音の設定');document.body.append(audioDialog);
function showAudio(){
 const a=window.NPSiteAudio||frame.contentWindow?.NPSiteAudio;if(!a)return;const p=a.get();
 audioDialog.innerHTML='<form method="dialog"><h2>音の設定</h2><label><input data-audio="music" type="checkbox" '+(p.music?'checked':'')+'> BGM</label><label>BGM音量 <input data-audio="musicVolume" type="range" min="0" max="100" value="'+p.musicVolume+'"></label><label>曲 <select data-audio="track">'+['cozy-puzzle-1','cozy-puzzle-2','cozy-puzzle-3','magic-puzzle-1'].map((t,i)=>'<option value="'+t+'" '+(p.track===t?'selected':'')+'>BGM '+(i+1)+'</option>').join('')+'</select></label><label><input data-audio="effects" type="checkbox" '+(p.effects?'checked':'')+'> 効果音</label><label>効果音量 <input data-audio="effectsVolume" type="range" min="0" max="100" value="'+p.effectsVolume+'"></label><label>効果音 <select data-audio="style">'+['paper','soft','glass'].map(t=>'<option value="'+t+'" '+(p.style===t?'selected':'')+'>'+({paper:'紙',soft:'やわらか',glass:'ガラス'}[t])+'</option>').join('')+'</select></label><p data-audio-status role="status"></p><div class="audio-actions"><button type="button" data-preview>BGMを試聴</button><button type="button" data-effect>効果音を試聴</button><button>閉じる</button></div></form>';
 audioDialog.querySelectorAll('[data-audio]').forEach(el=>el.addEventListener('input',()=>{a.unlock();a.set({[el.dataset.audio]:el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value})}));
 audioDialog.querySelector('[data-preview]').onclick=()=>a.preview(!a.isPreview());audioDialog.querySelector('[data-effect]').onclick=()=>{a.unlock();a.effect('input',true)};
 if(!audioDialog.open)audioDialog.showModal();
}
audioDialog.addEventListener('close',()=>(window.NPSiteAudio||frame.contentWindow?.NPSiteAudio)?.preview(false));document.querySelector('[data-sound]')?.addEventListener('click',showAudio);
async function open(){try{
 const response=await fetch('/nanpure/version.json',{cache:'no-store'});if(!response.ok)throw Error('version');const {version}=await response.json();
 if(!/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(version)||!targets[game])throw Error('version');base='/nanpure/releases/'+version+'/notebook/';
 const audio=document.createElement('script');audio.src='/nanpure/releases/'+version+'/site-audio.js';await new Promise(resolve=>{audio.onload=audio.onerror=resolve;document.head.append(audio)});
 if(game==='wado'){try{const raw=localStorage.getItem('np-wado-v1');if(raw){const d=JSON.parse(raw);if(d&&d.preferences&&(d.preferences.wordCount!==4||d.preferences.uiSize!=='normal')){d.preferences.wordCount=4;d.preferences.uiSize='normal';localStorage.setItem('np-wado-v1',JSON.stringify(d))}}}catch{}}
  frame.src=base+targets[game];
 }catch{fail()}}
open();
})();
