(function(w){'use strict';
if(w.NPHomeLayout)return;
const asset=new URL('./',document.currentScript?.src||location.href);
if(!document.querySelector('link[data-home-layout]')){const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('home-layout.css',asset).href;style.dataset.homeLayout='';document.head.append(style)}
const t=text=>w.NPI18n?.t(text)||text;
// The site footer sits after the app shell in the document, which makes the
// page itself slightly taller than the screen. On phones that extra scroll
// can leave the shell (and its header) pushed out of view with no way back.
// Keep a reference to the footer and, on the home screen only, move it to
// the end of the shell's own scrolling area; the shell re-renders its main
// area, so pdFooterMove is re-run from the observer below whenever the
// footer gets dropped. On every other screen the footer stays after the
// shell as before: inside a play screen's main it would become a layout
// item and squeeze the board.
const pdFooterNode=document.querySelector('.nanpure-site-footer');
function pdFooterMove(){
 if(!pdFooterNode)return;
 const shell=document.querySelector('.site-shell');if(!shell)return;
 if(shell.classList.contains('mode-home')){
  const main=shell.querySelector('main');
  if(main&&pdFooterNode.parentElement!==main)main.append(pdFooterNode);
 }else if(pdFooterNode.parentElement!==document.body){
  document.body.append(pdFooterNode);
 }
}
pdFooterMove();
function showGuide(){
 const main=document.querySelector('.designed-home'),source=main?.querySelector('.site-intro'),button=main?.querySelector('[data-home-guide]');if(!source)return;
 const box=document.createElement('dialog');box.className='np-home-guide';box.setAttribute('aria-labelledby','np-home-guide-heading');
 const head=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.id='np-home-guide-heading';title.textContent=t('ナンプレ帳でできること');close.type='button';close.textContent=t('閉じる');close.addEventListener('click',()=>box.close());head.append(title,close);
 const content=source.cloneNode(true);content.classList.add('np-home-guide-content');content.removeAttribute('aria-labelledby');content.querySelector('h2')?.remove();content.querySelectorAll('[data-np-titles]').forEach(n=>n.remove());
 const actions=document.createElement('div');actions.className='np-home-guide-actions';const original=main.querySelector('.tutorial-entry');if(original){const b=document.createElement('button');b.type='button';b.textContent=original.textContent;b.onclick=()=>{box.close();original.click()};actions.append(b)}
 box.append(head,content,actions);box.addEventListener('close',()=>{box.remove();button?.focus({preventScroll:true})});document.body.append(box);box.showModal();
}
function mount(){document.querySelectorAll('[data-home-title],[data-home-guide]').forEach(node=>{if(!node.closest('.designed-home'))node.remove()});const main=document.querySelector('.designed-home');if(!main)return null;main.classList.add('np-home-ready');return main.querySelector('.home-topline')||main}
w.NPHomeLayout={mount,showGuide};let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount()})}).observe(document.documentElement,{childList:true,subtree:true});mount();
// Pare Asobi daily puzzle: same stock and same date pick as the top page.
function pdHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function pdRng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let x=Math.imul(a^a>>>15,1|a);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;};}
const PD_LV_NAMES=['入門','やさしい','初級','初中級','中級','中上級','上級','難問','超難問','最上','特上','名人','達人','極み','極限','超極限','究極','至高'];
function pdBuild(sec,body,pz,dateStr){
 const dm=/Lv\.(\d+)/.exec(pz.difficulty||'');const diffEl=sec.querySelector('[data-pd-diff]');if(dm&&diffEl)diffEl.textContent='Lv.'+(+dm[1])+' '+t(PD_LV_NAMES[+dm[1]-1]||'');
 const givens=pz.givens.split('').map(Number),sol=pz.solution.split('').map(Number);
 let state=givens.slice(),sel=-1,cleared=false;const wrong=new Set();const history=[];
 body.innerHTML='';
 const board=document.createElement('div');board.className='pd-board';board.setAttribute('role','grid');
 const cells=[];
 const peer=(a,b)=>{if(a===b)return false;const ra=Math.floor(a/9),ca=a%9,rb=Math.floor(b/9),cb=b%9;return ra===rb||ca===cb||(Math.floor(ra/3)===Math.floor(rb/3)&&Math.floor(ca/3)===Math.floor(cb/3));};
 const paint=()=>{cells.forEach((el,i)=>{const c=i%9,r=Math.floor(i/9);el.className='pd-cell'+(givens[i]?' pd-given':'')+(sel>=0&&peer(i,sel)?' pd-peer':'')+(i===sel?' pd-sel':'')+(wrong.has(i)?' pd-wrong':'')+(c%3===2&&c<8?' pd-b3r':'')+(r%3===2&&r<8?' pd-b3b':'');el.textContent=state[i]||'';});};
 for(let i=0;i<81;i++){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',(Math.floor(i/9)+1)+'行'+(i%9+1)+'列');b.addEventListener('click',()=>{sel=i;paint();});cells.push(b);board.append(b);}
 const pad=document.createElement('div');pad.className='pd-pad';
 const saveState=()=>{try{localStorage.setItem('pareDailyState',JSON.stringify({d:dateStr,g:pz.givens,s:state.join(''),h:history}));}catch(e){}};
 const input=d=>{if(cleared||sel<0||givens[sel])return;history.push([sel,state[sel]]);if(history.length>200)history.shift();state[sel]=d;wrong.delete(sel);saveState();paint();};
 for(let d=1;d<=9;d++){const b=document.createElement('button');b.type='button';b.className='pd-padbtn';b.textContent=String(d);b.addEventListener('click',()=>input(d));pad.append(b);}
 const er=document.createElement('button');er.type='button';er.className='pd-padbtn pd-erase';er.textContent=t('消す');er.addEventListener('click',()=>input(0));pad.append(er);
 const msg=document.createElement('p');msg.className='pd-msg';msg.setAttribute('role','status');
 const btns=document.createElement('div');btns.className='pd-btns';
 const check=document.createElement('button');check.type='button';check.className='pd-btn pd-btn-main';check.textContent=t('答え合わせ');
 check.addEventListener('click',()=>{if(cleared)return;let wc=0,em=0;wrong.clear();state.forEach((v,j)=>{if(v!==0&&v!==sol[j]){wrong.add(j);wc++;}if(v===0)em++;});paint();if(!wc&&!em){cleared=true;msg.textContent=t('クリア！');msg.classList.add('pd-msg-clear');try{localStorage.setItem('pareDailyCleared',dateStr);}catch(e){}return;}msg.classList.remove('pd-msg-clear');msg.textContent=t(wc?'赤いマスが間違っているよ':'まだ空いているマスがあるよ');});
 const reset=document.createElement('button');reset.type='button';reset.className='pd-btn';reset.textContent=t('全てリセット');
 reset.addEventListener('click',()=>{cleared=false;history.push(['R',state.join('')]);if(history.length>200)history.shift();state=givens.slice();wrong.clear();saveState();msg.textContent='';msg.classList.remove('pd-msg-clear');paint();});
 const undo=document.createElement('button');undo.type='button';undo.className='pd-btn';undo.textContent=t('一つ戻す');
 undo.addEventListener('click',()=>{if(cleared||!history.length)return;const last=history.pop();if(last[0]==='R'){state=last[1].split('').map(Number);wrong.clear();}else{state[last[0]]=last[1];wrong.delete(last[0]);sel=last[0];}saveState();paint();if(state.every((v,j)=>v===sol[j])){cleared=true;msg.textContent=t('クリア！');msg.classList.add('pd-msg-clear');try{localStorage.setItem('pareDailyCleared',dateStr);}catch(e){}}});
 btns.append(undo,check,reset);
 body.append(board,pad,msg,btns);
 try{const sv=JSON.parse(localStorage.getItem('pareDailyState')||'null');if(sv&&sv.d===dateStr&&sv.g===pz.givens&&/^[0-9]{81}$/.test(sv.s||'')){for(let j=0;j<81;j++){if(!givens[j])state[j]=Number(sv.s.charAt(j));}if(Array.isArray(sv.h)){sv.h.forEach(p=>{if(Array.isArray(p)&&p.length===2&&p[0]==='R'&&/^[0-9]{81}$/.test(p[1]||''))history.push(['R',p[1]]);else if(Array.isArray(p)&&p.length===2&&p[0]>=0&&p[0]<81&&p[1]>=0&&p[1]<=9)history.push([p[0]|0,p[1]|0]);});}}}catch(e){}
 try{if(localStorage.getItem('pareDailyCleared')===dateStr){cleared=true;msg.textContent=t('クリア！');msg.classList.add('pd-msg-clear');}}catch(e){}
 paint();
 sec.dataset.pdReady='ready';sec.dataset.pdDate=dateStr;
}
function pdEnhance(){
 const sec=document.querySelector('#pare-daily');if(!sec)return;
 const nowC=new Date(),padC=n=>(n<10?'0':'')+n,todayC=nowC.getFullYear()+'-'+padC(nowC.getMonth()+1)+'-'+padC(nowC.getDate());
 if(sec.dataset.pdReady==='loading'||sec.dataset.pdReady==='failed')return;
 if(sec.dataset.pdReady==='ready'&&sec.dataset.pdDate===todayC)return;
 const body=sec.querySelector('[data-pd-body]');if(!body)return;
 sec.dataset.pdReady='loading';
 const now=new Date(),Y=now.getFullYear(),M=now.getMonth(),D=now.getDate();
 const days=Math.floor(Date.UTC(Y,M,D)/86400000),pad2=n=>(n<10?'0':'')+n,dateStr=Y+'-'+pad2(M+1)+'-'+pad2(D);
 const dateEl=sec.querySelector('[data-pd-date]');if(dateEl)dateEl.textContent=(M+1)+'月'+D+'日（'+'日月火水木金土'.charAt(now.getDay())+'）';
 fetch('/assets/daily-sudoku-stock.json').then(r=>{if(!r.ok)throw new Error('ng');return r.json();}).then(stock=>{
  const normal=(stock||[]).filter(p=>p.rule==='normal');if(!normal.length)throw new Error('empty');
  const idxs=normal.map((_,i)=>i),rng=pdRng(pdHash('pare-daily-stock-v1'));
  for(let i=idxs.length-1;i>0;i--){const j=Math.floor(rng()*(i+1)),tmp=idxs[i];idxs[i]=idxs[j];idxs[j]=tmp;}
  pdBuild(sec,body,normal[idxs[((days%normal.length)+normal.length)%normal.length]],dateStr);
 }).catch(()=>{sec.dataset.pdReady='failed';body.innerHTML='';const p=document.createElement('p');p.className='pd-msg';p.textContent=t('今日の問題を読み込めませんでした。時間をおいて開き直してね');body.append(p);});
}
// Daily stock puzzles entry: a tall choice-card in the home button row,
// linking to the standalone /nanpure/play/ page. Same style as the
// multi-create card (title + small description inside).
function pdPlayEntry(){
 const main=document.querySelector('.designed-home');if(!main)return;
 if(main.querySelector('[data-np-play-entry]'))return;
 const choices=main.querySelector('.start-choices');if(!choices)return;
 const a=document.createElement('a');
 a.className='choice-card np-play-choice';
 a.href='/nanpure/play/';
 a.dataset.npPlayEntry='';
 const copy=document.createElement('span');copy.className='choice-copy';
 const strong=document.createElement('strong');strong.textContent=t('今日の3,060問');
 const small=document.createElement('small');small.textContent=t('その日に新しく公開されたナンプレの問題3,060問で遊べます。ルールは、ふつうのナンプレからキラーやジグソーといった変形ルールまで23種類あり、盤面の大きさと難易度の組み合わせごとに10問ずつ用意されています。');
 small.textContent=strong.textContent==='今日の3,060問'
  ?'ふつうのナンプレやキラーなど23種類。大きさと難易度の組み合わせごとに10問ずつあります。36×36までは画面でも紙でも遊べます。49×49と100×100は印刷専用です。'
  :small.textContent+' 49×49 / 100×100 → '+t('紙に印刷する');
 copy.append(strong,small);a.append(copy);
 const multi=choices.querySelector('.main-choice');
 if(multi&&multi.parentElement===choices)multi.after(a);else choices.append(a);
}
let pdQueued=false;new MutationObserver(()=>{if(pdQueued)return;pdQueued=true;requestAnimationFrame(()=>{pdQueued=false;pdFooterMove();pdEnhance();pdPlayEntry();});}).observe(document.documentElement,{childList:true,subtree:true});pdEnhance();pdPlayEntry();
window.addEventListener('pageshow',()=>{pdEnhance()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)pdEnhance()});

})(window);
