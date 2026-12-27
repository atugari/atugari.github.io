(() => {
  'use strict';
  function screenshot(key){
    if(key==='/hanabi-fever/game.html')return '/hanabi-fever/card.webp';
    const name=key==='https://studio.pareasobi.com/'?'studio':key.slice(1,-1).replaceAll('/','-');
    return '/assets/screens/'+name+'.webp';
  }
  function previewDrop(img){
    if(!('IntersectionObserver' in window)||navigator.connection?.saveData)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches)return;
    const still=img.src;
    let started=false;
    const observer=new IntersectionObserver(([entry])=>{
      if(!started&&entry.intersectionRatio>=.55&&!document.hidden&&!motion.matches){
        started=true;
        img.src='/assets/screens/drop-motion.webp';
      }else if(started&&!entry.isIntersecting){
        img.src=still;observer.disconnect();
      }
    },{threshold:[0,.55]});
    observer.observe(img);
    motion.addEventListener?.('change',()=>{
      if(motion.matches){observer.disconnect();img.src=still}
    });
  }
  const upcoming='IntersectionObserver' in window?new IntersectionObserver(items=>{
    for(const {target,isIntersecting} of items){
      if(!isIntersecting)continue;
      upcoming.unobserve(target);
      target.src=target.dataset.src;
      delete target.dataset.src;
      if(target.closest('a').getAttribute('href')==='/paledrop/')previewDrop(target);
    }
  },{rootMargin:'420px 0px'}):null;
  function illustrate(row,entry){
    const a=row.querySelector('.game-card'), id=Number(a.id.slice(5));
    const tones=['#2777e8','#f54a71','#ff9214','#00947d','#8344e8','#e73a4b','#462eb7','#075edb','#009bb6'];
    const index=[13,28,86,23,24,25,102,95,93,16,17,94,52,15,30,27,99,100,97,98,101].indexOf(id);
    const tone=index<0?Array.from(entry.key).reduce((v,c)=>v+c.charCodeAt(0),0):index;
    row.style.setProperty('--tone',tones[tone%tones.length]);
    const art=document.createElement('span'), img=new Image();
    art.className='splash';art.setAttribute('aria-hidden','true');
    img.alt='';img.className='cover';img.decoding='async';

    const src=screenshot(entry.key);
    img.onerror=()=>{
      if(img.getAttribute('src')!==src){img.src=src;return}
      img.remove();art.textContent=entry.name;
    };
    art.append(img);a.firstElementChild.replaceWith(art);
    if(upcoming&&(index<0||index>3)){
      img.dataset.src=src;
      upcoming.observe(img);
    }else img.src=src;
  }
  const $=id=>document.getElementById(id),field=$('lookup'),filter=$('hub-filter'),extra=$('hub-extra');
  const read=(k,def)=>{try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}};
  const list=k=>{const a=read(k,[]);return Array.isArray(a)?a:[]};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const favorites='pare-hub-stars-v1',recent='pare-hub-recent-v1';
  const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/(\d)[x×](?=\d)/g,'$1×').replace(/[・\sー-]/g,'');
  const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4 15 8.7 22 9.6 17 14.4 18.2 21.4 12 18.1 5.8 21.4 7 14.4 2 9.6 9 8.7Z"/></svg>';
  const entries=new Map(), featured=document.querySelector('#games .game-list');
  let stars=new Set(list(favorites)),historyList=list(recent),mode='all',loaded=false,loading=false,failed=false;
  let timeout,undoLast;
  const toast=$('hubToast');
  function notice(text,undo){
    clearTimeout(timeout);undoLast=undo;toast.hidden=false;
    toast.firstElementChild.textContent=text;
    toast.lastElementChild.hidden=!undo;
    timeout=setTimeout(()=>{toast.hidden=true;undoLast=null},5200);
  }
  toast.lastElementChild.onclick=()=>{
    if(undoLast)undoLast();
    toast.hidden=true;undoLast=null;clearTimeout(timeout);
  };
  function favLabel(e){
    $('starCount').textContent=stars.size?' ('+stars.size+')':'';

    const marked=stars.has(e.key);
    e.fav.setAttribute('aria-pressed',String(marked));
    e.fav.title=marked?'お気に入りから外す':'お気に入りに追加';
    e.fav.setAttribute('aria-label',e.name+(marked?'をお気に入りから外す':'をお気に入りに追加'));
  }
  function add(row,words=''){
    const a=row.querySelector('a'),name=a.querySelector('strong').textContent,key=a.getAttribute('href');
    const fav=document.createElement('button');fav.className='hub-fav';fav.innerHTML=star;
    const entry={row,name,key,fav,words:norm([a.textContent,a.dataset.title,a.title,words,key].join(' ')),group:row.dataset.family};
    illustrate(row,entry);entries.set(key,entry);row.append(fav);favLabel(entry);
    fav.onclick=()=>{
      const had=stars.has(key);
      if(stars.has(key))stars.delete(key);else stars.add(key);
      const saved=save(favorites,[...stars]);favLabel(entry);
      if(mode==='saved'){render();if(row.hidden)filter.querySelector('[data-mode="saved"]').focus({preventScroll:true})}
      if(!saved){notice('このブラウザには保存できません。');return}
      notice(name+(had?'を外しました':'をお気に入りに追加'),()=>{
        if(had)stars.add(key);else stars.delete(key);
        save(favorites,[...stars]);favLabel(entry);render();
        (row.hidden?filter.querySelector('[data-mode=saved]'):fav).focus({preventScroll:true});
      });
    };
  }
  for(const row of featured.children){
    const basic={'card-13':'すうどく 数独 なんぷれ sudoku','card-23':'2人 ふたり おせろ りばーし リバーシ オンライン 変則盤 横長 ハート ドーナツ ひし形 十字','card-24':'もりす ナインメンズモリス 3つ並べる 三つ並べ 対戦 オンライン 2人 ふたり mill morris','card-102':'はなび 放置'};
    add(row,basic[row.firstElementChild.id]||'');
  }
  const groups={grow:'育',quick:'▶',classic:'♠',numbers:'7',mazes:'迷',word:'辞',lines:'▧',shade:'◩',place:'◈',shape:'▦',board:'●'};
  const morePuzzle=['classic','numbers','mazes','lines','shade','place','shape'];
  // Load the same index used by /games/. No second copy of the catalogue.
  async function expand(){
    if(loading||loaded)return;
    loading=true;failed=false;
    try{
      const r=await fetch('/games/',typeof globalThis.AbortSignal?.timeout==='function'?{signal:AbortSignal.timeout(8000)}:{});
      if(!r.ok)throw Error();
      const fragment=document.createElement('template');fragment.innerHTML=await r.text();
      const items=fragment.content.querySelectorAll('section li[data-alias]');
      if(!items.length)throw Error();
      for(const item of items){
        const href=item.querySelector('a[href]')?.getAttribute('href');
        if(!href||!/^\/(?!\/)/.test(href))continue;
        const parent=item.closest('section'),group=parent.id;
        const name=item.querySelector('strong')?.textContent,blurb=item.querySelector('strong + span')?.textContent||'';
        if(!name)continue;
        const words=norm([item.dataset.alias,group==='grow'?'':parent.querySelector('h2')?.textContent,name,blurb].join(' '));
        if(entries.has(href)){entries.get(href).words+=' '+words;continue}
        const row=document.createElement('article');row.className='hub-item';row.dataset.family=group;
        row.innerHTML='<a class="game-card"><span class="hub-symbol" aria-hidden="true"></span><strong></strong><span class="hub-brief"></span></a>';
        const a=row.firstChild;a.setAttribute('href',href);a.dataset.title=name;
        a.firstChild.style.setProperty('--tint',({word:'#a25132',quick:'#6b469a',board:'#0f6754',numbers:'#3760a3',mazes:'#9a5b23'})[group]||'#247873');
        a.firstChild.textContent=groups[group]||'◆';a.querySelector('strong').textContent=name;a.lastChild.textContent=blurb;
        extra.append(row);add(row,words);
      }
      loaded=true;
    }catch{failed=true}
    loading=false;render();showRecent();restorePosition();
  }
  let promoted=null;
  function render(){
    if(promoted){
      const {row,marker}=promoted;
      marker.replaceWith(row);promoted=null;
    }
    const terms=field.value.trim().split(/\s+/u).map(norm).filter(Boolean);
    if((mode!=='all'||terms.length)&&!loaded&&!failed)expand();
    $('hub-sub').hidden=mode!=='puzzle';
    const sub=mode==='puzzle'?$('puzzleType').value:'';
    let n=0,additional=0;
    for(const [href,e] of entries){
      const extraRow=e.row.parentNode===extra;
      const category=mode==='catalog'?true:mode==='all'?(!extraRow||terms.length):mode==='saved'?stars.has(href):
        (e.group===mode||mode==='puzzle'&&morePuzzle.includes(e.group));
      const show=category&&(!sub||sub===e.group)&&terms.every(t=>e.words.includes(t));
      const hidden=!show;
      if(e.row.hidden!==hidden)e.row.hidden=hidden;
      if(show){n++;if(extraRow)additional++}
    }
    for(const b of filter.children){
      const pressed=String(b.dataset.mode===mode);
      if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
    }
    const active=!!terms.length||mode!=='all';
    $('catalog').textContent=failed?'全作品の一覧へ':mode==='catalog'?'主な作品に戻る':'全作品を表示 ＋';
    $('catalog').setAttribute('aria-expanded',String(mode==='catalog'));

    if(terms.length&&n>1){for(const e of entries.values()){if(!e.row.hidden){e.row.style.order=terms.some(t=>norm(e.name).includes(t))?'0':'1'}}}
    else for(const e of entries.values())e.row.style.removeProperty('order');
    $('hub-today').hidden=active;$('sudoku').hidden=active||location.hash!=='#sudoku';
    $('lookupClear').hidden=!field.value;
    $('hub-status').textContent=!active?'':loading?'作品を検索中…':failed?'主な作品だけ表示しています。全作品の一覧からも探せます。':n+'件';
    if(terms.length){
      const match=[...entries.values()].find(e=>!e.row.hidden&&norm(e.name)===terms.join(''));
      if(match){
        const marker=document.createComment('original position'),row=match.row;
        if(row.parentNode===extra)additional--;
        row.before(marker);featured.prepend(row);promoted={row,marker};row.style.order='-1';
      }
    }
    featured.hidden=n===additional;extra.hidden=!additional;
    $('no-match').hidden=n>0||loading;
    $('no-match').querySelector('p').textContent=mode==='saved'&&!stars.size?'気に入ったゲームの☆を押すと、ここに並びます。':'名前を短くするか、別の遊び方で探してみてください。';
    $('returning').hidden=active||!$('shortlist').children.length;
  }
  function showRecent(){
    const box=$('shortlist');box.replaceChildren();
    for(const key of historyList.slice(0,3)){
      const e=entries.get(key);if(!e)continue;
      const a=document.createElement('a');a.href=key;a.dataset.recent='';a.textContent=e.name;box.append(a);
    }
    $('returning').hidden=!box.children.length||mode!=='all'||!!field.value;
  }
  function refresh(){
    const d=Math.floor((Date.now()+32400000)/86400000),date=new Date(d*86400000);
    $('hub-date').textContent=(date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日（'+'日月火水木金土'[date.getUTCDay()]+'）';
    $('numberDay').querySelector('small').textContent=$('daily-diff').textContent||'毎日1問';
    for(const link of document.querySelectorAll('.hub-day[data-key]')){
      const done=list('pare-table-days-'+link.dataset.key).includes(d);
      link.querySelector('b').textContent=done?'再挑戦':'今日の一手';
    }
    $('numberDay').querySelector('b').textContent=$('daily-stamp').hidden?'解いてみる':'もう一度';
  }
  const seeDay=()=>{refresh();setTimeout(seeDay,86400000-(Date.now()+32400000)%86400000+500)};
  seeDay();
  const observer=new MutationObserver(refresh);
  observer.observe($('daily-stamp'),{attributes:true,attributeFilter:['hidden']});observer.observe($('daily-diff'),{childList:true});
  function restore(){
    const s=history.state?.shelf;
    if(s&&(s.mode==='catalog'||[...filter.children].some(b=>b.dataset.mode===s.mode))){field.value=s.q;mode=s.mode;$('puzzleType').value=s.type||''}
    if(location.hash.match(/^#(card-\d+|action-games|board-games|games|tools|sudoku)$/)&&!s){mode='all';field.value=''}
    for(const e of entries.values())favLabel(e);
    showRecent();refresh();render();
    if(historyList.some(k=>!entries.has(k)))expand();
  }
  // The catalogue can finish loading after native back/forward scroll restoration.
  function restorePosition(){
    const state=history.state?.shelf;
    if(!state?.anchor||loading||failed)return;
    const row=entries.get(state.anchor)?.row;
    if(!row||row.hidden)return;
    remember();
    requestAnimationFrame(()=>{
      if(row.getClientRects().length && mode===state.mode && field.value===state.q){
        scrollBy(0,row.getBoundingClientRect().top-state.offset);
      }
    });
  }
  function remember(anchor,offset){
    try{history.replaceState({...history.state,shelf:{q:field.value,mode,anchor,offset,type:$('puzzleType').value}},'')}catch{}
  }
  function change(next){
    if(next==='all')field.value='';
    mode=next;failed=false;render();remember();
  }
  $('catalog').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||failed)return;
    e.preventDefault();field.value='';change(mode==='catalog'?'all':'catalog');
    $('games').scrollIntoView({block:'start'});
  };
  field.onfocus=()=>{if(!loaded)expand()};
  field.oninput=()=>{if(field.value)mode='all';render();remember()};
  field.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();change('all')}
    if(e.key==='Enter'||e.key==='ArrowDown'){
      const a=[...entries.values()].filter(e=>!e.row.hidden).sort((a,b)=>a.row.getBoundingClientRect().top-b.row.getBoundingClientRect().top)[0]?.row.querySelector('a');if(a){e.preventDefault();(promoted?.row.querySelector('a')||a).focus()}
    }
  };
  $('lookupClear').onclick=()=>{change('all');field.focus()};
  $('showAll').onclick=()=>{change('all');filter.firstElementChild.focus()};
  $('puzzleType').onchange=()=>{render();remember()};
  filter.onclick=e=>{
    const item=e.target.closest('[data-mode]');
    if(!item)return;
    const next=item.dataset.mode;
    if(next===mode&&!failed&&!(next==='all'&&field.value))return;
    // Keep the tapped button in place when the sections above the list return.
    const top=next==='all'?item.getBoundingClientRect().top:null;
    change(next);
    if(top!==null)scrollBy({top:item.getBoundingClientRect().top-top,behavior:'instant'});
  };
  $('clearHistory').onclick=()=>{
    const before=historyList.slice();historyList=[];save(recent,[]);showRecent();
    notice('最近の履歴を消しました',()=>{historyList=before;save(recent,before);showRecent()});
    field.focus({preventScroll:true});
  };
  document.addEventListener('click',e=>{
    const link=e.target.closest('.game-card,[data-recent],.hub-day[data-key]');
    if(!link)return;
    const key=link.dataset.key?'/'+link.dataset.key+'/':link.getAttribute('href');
    if(!entries.has(key))return;
    historyList=[key,...historyList.filter(k=>k!==key)].slice(0,3);
    save(recent,historyList);
    if(link.matches('.game-card')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)
      remember(key,entries.get(key).row.getBoundingClientRect().top);
    else remember();
  });
  $('numberDay').onclick=e=>{
    e.preventDefault();
    if(location.hash!=='#sudoku')try{history.pushState({},'','#sudoku')}catch{}
    $('sudoku').hidden=false;$('sudoku').scrollIntoView({block:'start'});
    ($('daily-play').querySelector('[tabindex="0"]')||$('foldNumber')).focus({preventScroll:true});
  };
  $('foldNumber').onclick=()=>{
    try{history.replaceState({},'',location.pathname+location.search)}catch{}
    $('sudoku').hidden=true;$('numberDay').focus();refresh();
  };
  window.addEventListener('hashchange',()=>{
    if(location.hash.match(/^#(card-\d+|action-games|board-games|games|tools|sudoku)$/)){change('all');document.getElementById(location.hash.slice(1))?.scrollIntoView()}
  });
  window.addEventListener('popstate',restore);
  window.addEventListener('pageshow',()=>{stars=new Set(list(favorites));historyList=list(recent);restore();restorePosition()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('storage',()=>{stars=new Set(list(favorites));historyList=list(recent);restore()});
  restore();
})();
