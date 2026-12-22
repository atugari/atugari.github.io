/* The two destinations stay outside the board and its input handlers. */
(() => {
  'use strict';
  if (window.top !== window.self) return; // Embedded puzzles use the parent page's controls.
  const $ = selector => document.querySelector(selector);
  const path = location.pathname.replace(/index\.html$/, '');
  const [,root,sub] = path.split('/');
  if (document.body.dataset.uxGame===root && document.getElementById('rankResult')) {
    const games=document.createElement('script');
    games.src='/kuuki/play.js'; document.head.append(games);
  }
  const foreign = sub === 'reversi' || sub === 'morris';
  const home = foreign ? '/'+root+'/' : '/';
  const name = document.title.split(/[|｜–—]/)[0].trim().slice(0,50);
  const contact = '/contact.html?game=' + encodeURIComponent(name);
  const homeText = foreign ? ($('.footer a[href="https://pareasobi.com'+home+'"]')?.textContent.trim() || 'Pare Asobi') : 'パレあそびへ戻る';
  const contactText = foreign ? ($('.footer a[href="/contact.html"]')?.textContent.trim() || 'Contact') : 'お問い合わせ・感想・要望';
  const paints = {
    'tile-atelier':'atelier', 'game-quiz':'quiz', paledrop:'sky', mahjong:'night',
    morris:'jade', reversi:'rose', 'gomoku-osego':'honey', kuuki:'lagoon',
    'maze-books':'leaf', 'lee-frage':'leaf', wado:'honey', crossword:'ink',
    '2048':'honey', simon:'plum', memory:'plum', pong:'lagoon', dodge:'lagoon',
    'tube-sort':'lagoon', 'merge-catch':'rose', ochimono:'ink', breakout:'lagoon',
    '15puzzle':'ink', 'lightsout':'ink', 'mahjong-solitaire':'jade', 'samegame':'leaf'
  };
  const paint = foreign ? 'rose' : paints[root] || paints[sub] || 'paper';
  function row(slot) {
    const box=document.createElement('div');
    box.className='pare-pair';
    box.dataset.paint=paint; box.dataset.slot=slot;
    box.setAttribute('role','navigation');
    box.setAttribute('aria-label',foreign?'Pare Asobi':'パレあそびのご案内');
    box.setAttribute('translate','no');
    box.setAttribute('data-i18n-skip','');
    const inner=document.createElement('div');
    inner.className='pare-row';
    box.append(inner);
    for(const [href,label,icon] of [
      [home,homeText,'M3 10 12 3 21 10V20H15V14H9V20H3Z'],
      [contact,contactText,'M6 18 3 21V6Q3 3 6 3H18Q21 3 21 6V15Q21 18 18 18ZM8 9H16M8 13H13']
    ]){
      const link=document.createElement('a');
      link.className='pare-link';link.href=href;
      link.setAttribute('aria-label',label);
      if(href===contact){link.target='_blank';link.rel='noopener';}
      link.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"><path d="'+icon+'"/></svg>';
      const text=document.createElement('span');
      if(foreign)text.textContent=label;
      else{
        for(const piece of href===home?['パレあそび','へ戻る']:['お問い合わせ・','感想・要望']){
          const word=document.createElement('span');
          word.textContent=piece;text.append(word);
        }
      }
      link.append(text);inner.append(link);
    }
    return box;
  }
  function mount(anchor,where='before',slot='main'){
    if(!anchor || !anchor.isConnected)return;
    if(where==='replace')anchor.classList.add('pare-replaced');
    const next=row(slot);
    anchor[where==='replace'?'before':where](next);
    return next;
  }
  function watch(el,callback,options={childList:true,subtree:true}){
    if(!el)return;
    const obs=new MutationObserver(callback);
    obs.observe(el,options);callback();
  }
  const hide = selector=>$(selector)?.classList.add('pare-replaced');
  if(foreign || root==='reversi'){
    mount($('.site-header'),'after');
    return;
  }
  if(root==='paledrop'){
    // The app replaces the whole menu on each transition.
    watch($('#stage'),()=>{
      const menu=$('#app .menu');
      if(menu&&!menu.querySelector('.pare-pair'))mount(menu,'append','drop');
      const popup=$('.popup [data-do="resume"]')?.closest('.popup');
      if(popup&&!popup.querySelector('.pare-pair'))mount(popup,'append','dialog');
    });
    return;
  }
  if(root==='game-quiz'){
    const bar=mount($('#home'),'after');
    hide('#portal-link'); hide('nav [data-portal]');
    mount($('#quit-dialog a.quit'),'replace','dialog');
    const quit=$('#quit');
    watch(quit,()=>{bar.hidden=!quit.hidden;},{attributes:true,attributeFilter:['hidden']});
    return;
  }
  if(root==='mahjong'||root==='morris'){
    hide('.door-back, #doorBackPare');
    if(root==='morris')mount($('#screen-door .door-top'),'after','door');
    else mount($('#homeTiles'),'before','door');
    mount($('#menuPop #menuTitle'),'after','dialog');
    mount($('#screen-menu'),'append','dialog');
    return;
  }
  if(root==='nanpure' && !sub){
    const shell=$('#root');
    watch(shell,()=>{
      const header=$('#root .mode-home .header');
      if(header && !header.parentElement.querySelector('.pare-pair'))mount(header,'after');
    });
    return;
  }
  if(root==='nanpure'){
    if($('body > header'))mount($('body > header'),'after');
    else mount($('main')||document.body,'prepend');
    return;
  }
  if(root==='tile-atelier'){
    hide('header.top > a[href="/"]');
    mount($('header.top'),'after');
    return;
  }
  if(root==='kuuki'){
    if(sub)mount($('h1'),'after');
    else mount($('.wrap>footer'),'before');
    return;
  }
  if(root==='puzzle-books'&&!sub){
    mount($('a.backlink')?.parentElement,'replace');
    return;
  }
  if(root==='puzzle-books'||root==='four'){
    mount($('main'),'prepend','book');
    return;
  }
  if(root==='puzzles'&&sub==='lee-frage'){
    mount($('.wrap'),'prepend');
    return;
  }
  if(root==='puzzles'&&sub==='shirupure'){
    hide('header a[data-hub][href="/"]');
    mount($('header'),'after');
    return;
  }
  const back=$('#top-link,#wado-top-link');
  if(back){
    const shortcuts=mount($('header'),'after');
    const play=$('#view-play');
    if(shortcuts && play?.querySelector('.play-head-in')){
      // Leave the game's own back button in place. Keep the two site links
      // reachable below the board while playing and above the picker otherwise.
      const maze=root==='maze-books' && !!play.querySelector('#qJump');
      watch(play,()=>{
        const active=!play.hidden && play.style.display==='block';
        if(maze)play.classList.toggle('pare-maze-open',active);
        if(active)play.after(shortcuts);
        else $('header').after(shortcuts);
      },{attributes:true,attributeFilter:['style','hidden']});
    }
    // Some pages rewrite this link when the user enters a board.
    watch(back,()=>{
      const returnsHome=/^‹?\s*パレあそび/.test(back.textContent.trim());
      back.classList.toggle('pare-replaced',returnsHome);

    },{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href']});
    return;
  }
  if(root==='puzzles')hide('main header a[href="https://pareasobi.com/"]');
  mount($('main'),'prepend');
  // Add the same destinations to pause cards without moving touch controls.
  const overlay=$('#overlay');
  if(overlay && $('#pause') && !document.body.dataset.uxGame){
    watch(overlay,()=>{
      const content=overlay.querySelector('#resume, #start, button')?.parentElement;
      const old=overlay.querySelector('.pare-pair');
      if(!content || !/一時停止|再開|つづきから|PAUSE/.test(overlay.textContent)){
        old?.remove();return;
      }
      if(!old)mount(content,'append','dialog');
    },{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  }
})();
