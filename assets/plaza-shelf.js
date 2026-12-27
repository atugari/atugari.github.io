(() => {
  'use strict';
function illustrate(row,entry){
  const a=row.querySelector('.game-card'),id=Number(a.id.slice(5)),g=entry.group,n=entry.name;
  const art=document.createElement('span');
  art.className='splash';art.setAttribute('aria-hidden','true');
  const palette=['#2777e8,#78ddff','#f54a71,#ffaf91','#ff9214,#ffe464','#00947d,#52e6b1','#8344e8,#d69aff','#e73a4b,#ff9974','#462eb7,#d65cb7','#075edb,#59c4ff','#009bb6,#6df4ec'];
  let seed=Array.from(n).reduce((v,c)=>(v*31+c.codePointAt(0))%2147483647,17);
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  let tone=[13,28,86,23,24,25,102,95,93,16,17,94,52,15,30,27,99,100,97,98,101].indexOf(id);
  let [base,light]=palette[tone<0?Math.floor(rand()*9):tone%9].split(',');
  row.style.setProperty('--tone',base);row.style.setProperty('--shine',light);
  const old=a.firstElementChild;
  const paper='#fffced',ink='#253760',blue='#295fd2',pink='#f9596d',gold='#ffcc28',mint='#00b592';
  const rect=(x,y,w,h,c,r=0,s='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'" stroke="'+s+'" stroke-width="'+sw+'"/>';
  const dot=(x,y,r,c,s='none',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+sw+'"/>';
  const path=(d,c,w=3,f='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" fill="'+f+'"/>';
  const word=(x,y,t,c=ink,z=16)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+z+'" font-family="Arial, sans-serif" font-weight="900" fill="'+c+'">'+t+'</text>';
  const rot=(d,x,y,t)=>'<g transform="rotate('+d+' '+x+' '+y+')">'+t+'</g>';
  const frame=(x,y,w,h,c=paper,r=7)=>rect(x,y+5,w,h,'#1b245d55',r)+rect(x,y+3,w,h,'#bfceec',r,ink,1.4)+rect(x,y,w,h,c,r,ink,1.5);
  function pencil(x,y,ang){
    return rot(ang,x,y,rect(x-6,y-76,12,58,gold,1,ink,1.4)+rect(x-5,y-74,4,55,'#fff193')+rect(x+3,y-74,2,55,'#f08b0e')+rect(x-6,y-86,12,12,'#ff7586',3,ink,1.4)+rect(x-6,y-78,12,6,'#cde1ee',1,ink,1)+path('M'+(x-6)+' '+(y-18)+'l6 18 6 -18Z',ink,1.2,'#ffe1af')+path('M'+x+' '+y+'l-2 -6h4Z',ink,1,ink))
  }
  function cells(type){
    const k=type==='sudoku'?6:type==='cross'?5:4,s=96/k;
    let t=frame(53,10,108,108);
    for(let y=0;y<k;y++)for(let x=0;x<k;x++){
      let u=59+x*s,v=16+y*s,j=y*k+x;
      if(type==='sudoku'){
        const d=['1  456',' 561 3','23   1',' 612  ','34  12','6 234 '][y][x];
        t+=rect(u,v,s,s,j===20?gold:x===2||y===3?'#d1ecff':'white',0,'#7288ad',.7)+word(u+s/2,v+s*.8,d,j===20?blue:ink,14);
      }else if(type==='cross'){
        let l='あそび■ね■ら■そらさく■ら■い■つき■ころ■いぬ'[j];
        t+=rect(u,v,s,s,l==='■'?ink:'#fff',0,ink,1.1)+(l&&l!=='■'&&j%3?word(u+s/2,v+s*.77,l,blue,14):'');
      }else{
        let v1=rand(),col=type==='shade'?(v1>.59?ink:paper):type==='shape'?[gold,'#a3e8e1','#ffe5e6','#d1e9ff'][Math.floor(v1*4)]:paper;
        t+=rect(u,v,s,s,col,0,'#456488',1);
        if(type==='lines')t+=word(u+12,v+19,['2','','2','1','1','0','','2','2','','1','2','2','1','','2'][j],ink,17);
        if(type==='place'&&[2,4,11,13].includes(j))t+=word(u+12,v+18,'★',pink,20);
        if(type==='numbers'&&v1>.36)t+=word(u+12,v+19,1+Math.floor(rand()*9),blue,19);
        if(type==='shade'&&v1<.3)t+=dot(u+12,v+12,6,blue);
        if(type==='shape'&&j%3===0)t+=dot(u+12,v+12,5,ink);
      }
    }
    if(type==='sudoku')t+=path('M59 48h96M59 80h96M107 16v96',ink,2);
    if(type==='lines'){t+=path('M59 16h48v24h48v48h-24v24H59V64h24V40H59z','#ff5160',4);for(let i=0;i<25;i++)t+=dot(59+i%5*24,16+Math.floor(i/5)*24,2.3,ink)}
    return rot(-9,107,61,t)+pencil(139,96,32)
  }
  function maze(){
    let s=frame(33,14,151,99,'#fff6cf',8),c='#3a4567';
    let walls='M42 48V23H175V76M175 91V104H42V61M57 23V39M72 40H88V23M103 23V53H72V69H57V86H42M42 52H57M72 85V104M88 68V86H120V104M120 38H160V52H134V68H104M160 68V91H136M120 68V53M136 104V84M148 68H160';
    s+=path(walls,'#d69341',6)+path(walls,c,4);

    s+='<path d="M27 56 H48 V60 H64 V46 H95 V31 H112 V45 H126 V60 H167 V83 H185" fill="none" stroke="#ed523b" stroke-linecap="round" stroke-width="3.3" stroke-dasharray="3 5"/>';
    s+=dot(29,56,9,blue,'white',3)+dot(27,53,2.6,'white')+path('M184 83V41',ink,3.3)+path('M184 41l26 9-26 11Z','#fff',2.5,pink)+dot(184,40,3.8,gold);
    return rot(-6,108,65,s)
  }
  function tangram(){
    let t=frame(37,17,91,88,'#fff7d9');
    for(let i=0;i<16;i++){let x=43+20*(i%4),y=22+19*Math.floor(i/4),v=[0,1,2,3,4,6,9,13].includes(i);t+=rect(x,y,20,19,v?ink:'white',1,'#4f617f',1);if(v&&i!==0)t+=path('M'+x+' '+y+'l20 19','#fff',.8)+word(x+13,y+9,3+i,'#fff',8)}
    let u=frame(101,26,84,82,'white');const parts=[['M108 32h70l-35 35Z','#ff665b'],['M108 32v70l35-35Z','#ffc42e'],['M108 102h35V67Z','#13bda6'],['M143 67l17.5-17.5L178 67l-17.5 17.5Z','#9657e9'],['M178 32v35l-17.5-17.5Z','#3db6fa'],['M143 102V67l17.5 17.5Z','#f762af'],['M143 102l35-35v35Z','#2865de']];
    return rot(-13,80,62,t)+rot(10,142,68,u+parts.map(([d,f])=>path(d,'white',1.5,f)).join(''))
  }
  function tiles(){
   return [[43,15,-14,'七','#215899'],[85,24,-3,'中','#e1354d'],[129,17,12,'發','#078554']].map(([x,y,r,l,c],i)=>rot(r,x+23,y+36,rect(x,y+10,49,74,'#006962',7,ink,1.3)+rect(x,y+5,49,74,'#e8ce9f',7,ink,1.2)+rect(x,y,49,74,paper,7,ink,1.3)+word(x+24,y+(i?49:32),l,c,i?34:24)+(i?'':word(x+24,y+59,'萬','#d32c32',22)))).join('')
  }
  const covers={102:'/hanabi-fever/card.webp',99:'/weko/card.webp',100:'/psi-clock/card.webp',97:'/tile-atelier/village.png'};
  let t='';
  if(covers[id]){const img=new Image;img.alt='';img.src=covers[id];img.className='cover';art.append(img)}
  else if(id===13||n==='ナンプレ（数独）')t=cells('sudoku');
  else if(id===28||n==='タングラム')t=tangram();
  else if(id===86||g==='mazes')t=maze();
  else if(id===17||n==='ワードサーチ')t=cells('cross');
  else if(id===25||n==='麻雀ソリティア')t=tiles();
  else if(id===16){
    t=rot(-6,110,62,[[0,-1,'大'],[0,1,'校'],[-1,0,'文'],[1,0,'問'],[0,0,'？']].map(([x,y,v],i)=>frame(94+x*42,44+y*39,34,34,i===4?gold:paper,5)+word(111+x*42,69+y*39,v,i===4?'#ce303f':ink,23)).join(''))
  }else if(id===94){t=rot(-9,110,64,frame(61,13,97,93)+word(110,90,'?',pink,84))+rot(14,161,83,dot(161,83,27,gold,ink,2)+word(161,93,'!',ink,33))}
  else if(n==='スネーク'){let pts='M36 91H79V39H113V87H142V64';t=path(pts,ink,25)+path(pts,'#a8ef3d',20)+dot(142,60,14,'#a8ef3d',ink,2)+dot(136,57,3,ink)+dot(148,57,3,ink)+dot(171,29,11,pink,'white',2)+path('M171 19l4 -7',mint,5)}
  else if(n==='マインスイーパー'){t=dot(107,68,42,ink)+dot(94,52,12,'#ffffff6e')+path('M104 22q21 -24 48 5',ink,7)+word(155,42,'✷',gold,45)}
  else if(id===93||g==='quick'&&id!==95&&n!=='おちもの'){
    t=rot(-11,110,65,path('M56 35Q71 21 93 33L132 33Q159 20 171 43L189 88C194 115 170 119 155 105L139 88H82L65 106C47 121 24 108 33 83Z',ink,4,'#cad8f1')+path('M56 30Q71 16 93 28L132 28Q159 15 171 38L189 83C194 110 170 114 155 100L139 83H82L65 101C47 116 24 103 33 78Z',ink,3,'#fffdf4')+path('M52 55h33M69 39v32',ink,11)+[gold,pink,blue,mint].map((c,i)=>dot(148+[0,13,0,-13][i],54+[-12,0,12,0][i],7,c,ink,1.2)).join('')+rect(97,65,11,5,ink,3)+rect(113,65,11,5,ink,3))+(id===94?word(113,51,'?',pink,54):'')
  }else if(id===101){
    t=rot(-10,112,66,frame(46,24,122,77)+path('M47 27l60 47 60-47',ink,2.4)+dot(109,70,14,pink)+word(109,77,'♥','white',19))+rot(38,158,70,path('M158 62v46h12m-12-13h9','#d67709',11)+path('M156 62v45h12m-12-13h9',gold,8)+dot(156,56,16,gold,'#ba681f',3)+dot(156,56,6,ink))
  }else if(id===23||id===24){art.append(old)}
  else if(id===52)t=cells('lines');
  else if(id===30)t=cells('place');
  else if(id===15)t=cells('shape');
  else if(id===27){t=frame(45,10,125,107,'#ffc57d');for(let i=0;i<7;i++){let x=56+i*17,y=22+i*17;t+=path('M'+x+' 22v85','#925523',1.5);if(i<6)t+=path('M56 '+y+'h102','#925523',1.5)}
    for(const [i,j,c] of [[1,5,1],[2,4,1],[3,3,1],[4,2,1],[5,1,1],[4,3,0],[2,3,0],[4,1,0],[3,4,0],[2,2,0],[5,2,0]])t+=dot(56+17*i,22+17*j,8,c?ink:paper,'#703d25',.7)+dot(53+17*i,19+17*j,2,c?'#6175a2':'white');t=rot(-8,110,65,t)}
  else if(id===95||['おちもの','さめがめ','2048','15パズル'].includes(n)){
    for(let [i,j,c] of [[0,2,1],[0,3,1],[1,3,1],[2,3,1],[2,2,0],[3,2,0],[3,3,0],[4,3,0],[5,3,3],[5,2,3],[6,2,3],[6,3,3],[3,0,4],[4,0,4],[4,1,4],[5,0,4],[0,1,2],[1,1,2],[1,2,2],[0,0,2]]){
     let x=30+22*i,y=17+j*22,v=[mint,gold,pink,'#6fd9ff','#ec83fb'][c];
     t+=rect(x,y+3,22,22,ink,4)+rect(x,y,22,21,v,4,ink,1.4)+path('M'+(x+3)+' '+(y+12)+'v-8h14','#fff9',2);
     if(n==='2048')t+=word(x+11,y+15,2**(c+1),ink,12)
    }t=rot(-7,110,64,t)
  }
  else if(g==='classic'){
    t=rot(-16,89,64,frame(55,18,63,92)+word(69,41,'A',ink,19)+word(87,82,'♠',ink,43))+rot(12,135,63,frame(103,16,63,92)+word(117,39,'A',pink,19)+word(135,82,'♥',pink,44))
  }else t=cells(id===98?'shape':g);
  if(t)art.innerHTML='<svg viewBox="0 0 220 128" class="scene">'+t+'</svg>';
  if(old.parentNode===a)old.remove();
  a.prepend(art);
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
      e.row.hidden=!show;if(show){n++;if(extraRow)additional++}
    }
    for(const b of filter.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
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
  filter.onclick=e=>{const item=e.target.closest('[data-mode]');if(item)change(item.dataset.mode)};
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
