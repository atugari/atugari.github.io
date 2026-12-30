/* Read only local game results. No nicknames, submissions or server calls. */
(()=>{
 'use strict';
 const games=['snake','breakout','pong','mole','dodge','ochimono','2048','merge-catch','tube-sort','minesweeper','15puzzle','sokoban','samegame','lightsout','memory','simon','mahjong-solitaire','solitaire'];
 const listen=fn=>{window.addEventListener('pageshow',fn);window.addEventListener('storage',fn);document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn()})};
 const currentDay=()=>Math.floor((Date.now()+32400000)/86400000);
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('kuuki-hall-'+k))??d}catch{return d}};
 const save=(k,v)=>{try{localStorage.setItem('kuuki-hall-'+k,JSON.stringify(v));return true}catch{return false}};
 const setOf=k=>{let a=read(k,[]);return Array.isArray(a)?a.filter(i=>games.includes(i)):[]};
 const picks=()=>{let d=currentDay();return [games[d%5],games[5+(d*7)%9],games[14+d%4]]};
 const score=id=>read('last-'+id,{});
 const passed=id=>score(id).d===currentDay();
 const root=document.body.dataset.uxGame;
 const by=id=>document.getElementById(id);
 const button=(txt,c)=>{let b=document.createElement('button');b.type='button';b.className=c;b.textContent=txt;return b};
 const link=(id,txt)=>{let a=document.createElement('a');a.href='/'+id+'/';a.textContent=txt;return a};
 const favorite=id=>{let a=setOf('favorite');return save('favorite',a.includes(id)?a.filter(x=>x!==id):a.concat(id))};
 if(games.includes(root)&&by('rankBox')){
   const goal=document.querySelector('.ux-goal');
   if(goal){
     let back=link('kuuki','‹ ゲーム集');
     back.style.cssText='display:inline-block;color:inherit;font-weight:800;padding:5px 7px 5px 0;line-height:1.3;text-underline-offset:3px';
     const head=document.querySelector('main>header');
     back.className='k-hall';back.textContent='‹ 一覧';back.setAttribute('aria-label','空気ゲーム集に戻る');
     (head||goal).prepend(back);
   }
   const rail=document.createElement('nav'),fav=button('☆ お気に入り',''),next=link('kuuki','今日の3本'),mark=document.createElement('span');
   rail.setAttribute('aria-label','空気ゲーム集');rail.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;margin:16px auto 0;max-width:540px;color:#16463d';
   const home=link('kuuki','18本から選ぶ');
   for(let b of [fav,home,next])b.style.cssText='font:700 14px/1.4 system-ui,sans-serif;padding:10px 11px;min-height:42px;text-decoration:none;border:1px solid #afd3cb;background:white;color:#12564c;border-radius:12px;cursor:pointer';
   mark.style.cssText='width:100%;font-size:13px;text-align:center';
   rail.append(mark,fav,home,next);by('rankBox').before(rail);
   const portal=document.querySelector('main>.pare-pair');
   if(portal)rail.after(portal);
   function show(){
     const flag=setOf('favorite').includes(root);
     fav.textContent=flag?'★ 登録済み':'☆ お気に入り';fav.setAttribute('aria-pressed',String(flag));
     const a=picks(),n=a.filter(passed).length,goal=a.find(g=>g!==root&&!passed(g));
     mark.textContent=(score(root).text?'前回の記録　'+score(root).text+'　':'')+'今日の3本　'+n+' / 3';
     next.href=goal?'/'+goal+'/':'/kuuki/';next.textContent=goal?'次の1本へ ›':n===3?'今日の3本 ✓':'今日の3本';
   }
   fav.onclick=()=>{if(favorite(root))show();else mark.textContent='このブラウザでは保存できません'};
   // Each game keeps its own board and input handlers. Open longer material separately.
   const main=document.querySelector('main'),head=main.querySelector(':scope > header');
   const ends={snake:'.controls',breakout:'#hint',pong:'#status',mole:'.controls',dodge:'.controls',
     ochimono:'.utility','2048':'.controls','merge-catch':'.controls','tube-sort':'.actions',
     minesweeper:'.panel','15puzzle':'#status',sokoban:'.pad',samegame:'.actions',
     lightsout:'#message',memory:'.progress',simon:'.panel','mahjong-solitaire':'.actions',solitaire:'#message'};
   const end=main.querySelector(':scope > '+ends[root]);
   const menu=button('遊び方・記録','k-open');
   if(end&&head){
     const panel=document.createElement('dialog'),bar=document.createElement('div'),title=document.createElement('b');
     panel.className='k-sheet';panel.setAttribute('aria-label','遊び方と記録');
     const close=button('ゲームに戻る','k-return');
     close.onclick=()=>panel.close();
     title.textContent='遊び方と記録';
     bar.className='k-bar';bar.append(title,close);panel.append(bar);
     for(const e of Array.from(main.children).slice(Array.from(main.children).indexOf(end)+1)){
       if(!e.matches('script,style,link,dialog,template,[role=dialog],.modal,#modal,#overlay'))panel.append(e);
     }
     // Explanations duplicated in the HUD go with the full instructions.
     const secondary={minesweeper:'.panel .hint',simon:'.panel .sub',pong:'.hint',
       'mahjong-solitaire':'.zoomrow span',solitaire:'.muted'};
     if(secondary[root]){
       const note=main.querySelector(secondary[root]);
       if(note)bar.after(note);
     }
     if(root==='minesweeper')goal.textContent='タップで開く。長押しで旗を立てよう。';
     if(root==='pong')goal.textContent='下のパドルを左右に動かそう。7点先取！';
     if(root==='2048'){
       const scores=head.querySelector('.scores');
       if(scores)head.after(scores);
       goal.textContent='指で滑らせて同じ数を重ねよう。';
     }
     const sound=by('sound');
     if(sound){
       // Keep the game's own sound settings and event handlers.
       bar.insertBefore(sound,close);
       const sync=()=>sound.setAttribute('aria-pressed',String(/オン|ON/.test(sound.textContent)));
       sync();
       new MutationObserver(sync).observe(sound,{childList:true,subtree:true,characterData:true});
     }
     menu.setAttribute('aria-haspopup','dialog');
     head.append(menu);
     const controls=panel.querySelector('pare-controls');
     const how=Array.from(panel.children).find(e=>e.matches('details')&&e.querySelector('summary')?.textContent.includes('遊び方'));
     const resultCard=panel.querySelector(':scope > #result,:scope > #recordSection,:scope > #recordBox');
     if(how){bar.after(how);how.name='k-topic'}
     if(controls)(how||bar).after(controls);
     // The next game and favourite remain reachable without scrolling through a ranking.
     bar.after(rail);
     if(resultCard)bar.after(resultCard);
     for(const d of panel.querySelectorAll(':scope > details'))d.name='k-topic';
     document.body.append(panel);
     menu.onclick=()=>{
       const pause=by('pause'),overlay=by('overlay');
       if(pause&&!pause.disabled&&!overlay?.offsetHeight&&pause.textContent.includes('一時停止'))pause.click();
       const rank=by('rankBox'),form=by('rankForm');
       if(form&&form.style.display!=="none")rail.after(rank);
       else if(rank&&rank.previousElementSibling===rail)panel.append(rank);
       panel.showModal();panel.scrollTop=0;
       for(const d of panel.querySelectorAll(':scope > details[open]'))d.open=false;
     };
     // Keep cursor keys and shortcuts in the open sheet.
     panel.addEventListener('keydown',e=>e.stopPropagation());
     panel.addEventListener('close',()=>{menu.focus({preventScroll:true})});
     if(by('again')&&panel.contains(by('again')))by('again').addEventListener('click',()=>panel.close());
     if(resultCard)new MutationObserver(()=>{
       if(!panel.open)menu.textContent=resultCard.hidden||resultCard.classList.contains('hidden')?'遊び方・記録':'結果・記録';
     }).observe(resultCard,{attributes:true,attributeFilter:['hidden','class']});
     main.classList.add('k-table');
   }
   let last=by('rankResult');
   function result(){
     const text=last.textContent.trim().slice(0,100);
     if(!text||by('rankForm').style.display==='none')return;
     menu.textContent='結果・記録';
     if(save('last-'+root,{text,d:currentDay()})){show();mark.textContent=mark.textContent.replace('前回の記録','今回の記録')}
   }
   if(last&&by('rankForm')){
     new MutationObserver(result).observe(last,{childList:true,characterData:true,subtree:true});
     new MutationObserver(()=>{
       if(by('rankForm').style.display==='none')menu.textContent='遊び方・記録';
     }).observe(by('rankForm'),{attributes:true,attributeFilter:['style']});
   }
   save('recent',[root,...setOf('recent').filter(id=>id!==root)].slice(0,5));show();listen(show);
   return;
 }
 if(!by('k-filters'))return;
 const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s/g,'');
 const cards=Array.from(document.querySelectorAll('a.card')),box=by('searchBox'),map=new Map();
 const groups=Array.from(document.querySelectorAll('h2.genre'));
 let group='home',recent=setOf('recent');
 const today=button('今日','');today.dataset.set='home';by('k-filters').prepend(today);
 const list=button('18本から選ぶ　›','browse');list.onclick=()=>{group='all';filter();window.scrollTo(0,0);by('k-filters').querySelector('[data-set=all]').focus({preventScroll:true})};
 by('k-recent').after(list);
 const visible=()=>cards.filter(c=>!c.parentElement.hidden);
 cards.forEach(c=>{
   const id=c.pathname.split('/')[1],sec=c.closest('.grid').previousElementSibling.id.slice(6);
   const name=c.querySelector('.name').textContent,outer=document.createElement('div');
   outer.className='gamebox';c.before(outer);outer.append(c);
   const star=button('☆','star');star.setAttribute('aria-label',name+'をお気に入りに登録・解除');
   star.onclick=()=>{if(!favorite(id)){by('k-count').textContent='このブラウザでは保存できません';return}refresh()};
   outer.append(star);
   const record=document.createElement('span');record.className='record';c.append(record);
   map.set(id,{id,c,name,sec,star,record,hay:norm(name+(c.dataset.search||'')+c.querySelector('.desc').textContent)});
 });
 function filter(){
   const home=group==='home'&&!norm(box.value);
   list.hidden=!home;
   document.querySelector('main').classList.toggle('featured',home);
   const words=box.value.trim().split(/\s+/).map(norm),fav=setOf('favorite');
   map.forEach(({id,c,sec,hay})=>c.parentElement.hidden=!((group==='all'||group==='home'||group===sec||group==='stars'&&fav.includes(id))&&words.every(v=>hay.includes(v))));
   groups.forEach(g=>{g.hidden=g.nextElementSibling.hidden=!g.nextElementSibling.querySelector('.gamebox:not([hidden])')});
   by('k-filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.set===group)));
   const n=visible().length;
   by('k-count').textContent=(group==='stars'?'お気に入り　':'')+n+'本';
   by('k-choose').disabled=!n;
   by('noHit').style.display=n?'none':'block';
   by('k-empty').textContent=group==='stars'&&!fav.length?'星を押すと、ここに集められます。':'条件に合うゲームがありません。';
   by('k-recent').hidden=!home||!recent.length;
   by('k-day').hidden=!home;
   by('k-clear').hidden=!box.value;
 }
 function refresh(){
   let fav=setOf('favorite');recent=setOf('recent');
   map.forEach(({id,star,record})=>{
     const on=fav.includes(id);star.textContent=on?'★':'☆';star.setAttribute('aria-pressed',String(on));
     let res=score(id);record.textContent=res.text?'前回　'+res.text:'';
   });
   const short=(id,daily)=>{let m=map.get(id),a=link(id,'');let v=m.c.querySelector('.k-art').cloneNode(true);a.append(v,document.createTextNode(m.name));if(daily&&passed(id)){a.classList.add('done');a.append(' ✓')}return a};
   by('k-last').replaceChildren(...recent.slice(0,3).filter(id=>map.has(id)).map(id=>short(id,false)));
   by('k-list').replaceChildren(...picks().map(id=>short(id,true)));
   const n=picks().filter(passed).length;
   by('k-tally').textContent=n===3?'3 / 3　達成！':n+' / 3';
   filter();
 }
 box.oninput=()=>{if(group==='home'&&box.value)group='all';filter()};
 by('k-clear').onclick=()=>{box.value='';filter();box.focus()};
 by('resetSearch').onclick=()=>{box.value='';group='all';filter();box.focus()};
 by('k-filters').onclick=e=>{if(!e.target.dataset.set)return;group=e.target.dataset.set;if(group==='home')box.value='';filter()};
 by('k-choose').onclick=()=>{let arr=visible(),fresh=arr.filter(c=>!recent.includes(c.pathname.slice(1,-1)));if(fresh.length)arr=fresh;if(arr.length)arr[Math.floor(Math.random()*arr.length)].click()};
 box.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&visible().length===1)visible()[0].click()};
 refresh();listen(refresh);
})();
