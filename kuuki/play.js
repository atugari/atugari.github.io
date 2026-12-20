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
   let last=by('rankResult');
   function result(){
     const text=last.textContent.trim().slice(0,100);
     if(!text||by('rankForm').style.display==='none')return;
     if(save('last-'+root,{text,d:currentDay()})){show();mark.textContent=mark.textContent.replace('前回の記録','今回の記録')}
   }
   if(last&&by('rankForm'))new MutationObserver(result).observe(last,{childList:true,characterData:true,subtree:true});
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
