// Adapt the existing controls, without creating a second copy of any match.
(()=>{
  'use strict';
  const $=s=>document.querySelector(s),game=document.body.dataset.game;
  const button=(name,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;return b;
  };
  function sheet(title){
    const el=document.createElement('dialog'),bar=document.createElement('div'),h=document.createElement('strong');
    el.className='game-sheet';el.setAttribute('aria-label',title);h.textContent=title;
    bar.append(h,button('閉じる',()=>el.close()));el.append(bar);document.body.append(el);return el;
  }
  function open(d){d.showModal();d.scrollTop=0}
  function helpIn(box){const help=$('pare-controls');if(help)box.append(help)}
  if(game==='gomoku-osego'){
    const main=$('.bt-outer'),table=$('.bt-table'),play=$('.bt-play'),side=$('.bt-side'),title=$('.bt-title');
    const tools=$('.bt-tools'),cpu=$('#modeCpu'),pair=$('#mode2p'),diff=$('#diffGroup'),result=$('#resultOverlay');
    const config=sheet('対局の設定'),guide=sheet('遊び方・ランキング');
    const home=document.createElement('section'),top=document.createElement('div');
    home.id='goHome';top.className='go-top';main.prepend(home);
    const modes=cpu.parentElement,solo=$('[data-today]'),hint=document.createElement('p');
    const resume=button('つづきから',()=>enter());
    resume.id='goResume';resume.hidden=true;
    hint.textContent='空いたマスに石を置いて、先に5つ並べよう。';
    const read=button('遊び方',()=>open(guide));
    const nav=document.createElement('div');nav.className='go-links';
    nav.append(read,button('ランキング',()=>{open(guide);$('#ranking').scrollIntoView()}));
    home.append(title,hint,resume,modes,solo,nav,$('main>.pare-pair'));
    cpu.textContent='ひとりで遊ぶ';pair.textContent='ふたりで遊ぶ';
    config.append(side.firstElementChild);
    guide.append(side.lastElementChild,...main.querySelectorAll(':scope > p,:scope > .fold,:scope > #ranking,:scope > footer,:scope > .site-footer'));
    helpIn(guide);
    for(const a of guide.querySelectorAll('a[href^="#"]'))a.addEventListener('click',e=>{
      const el=document.getElementById(a.hash.slice(1));if(el){e.preventDefault();el.scrollIntoView()}
    });
    const sound=$('#soundBtn');
    config.append(sound,$('#resetBtn'),button('遊び方',()=>{config.close();open(guide)}));
    $('#resetBtn').addEventListener('click',()=>{if($('#undoBtn').disabled&&result.hidden)config.close()});
    const change=button('',()=>open(config)),menu=button('‹ メニュー',()=>leave());
    const options=button('その他',()=>open(config));
    menu.id='back';options.className='bt-btn';tools.append(options);top.append(menu,change);play.prepend(top);
    const text=$('#moveInfo');
    function update(){
      const lv=diff.querySelector('[aria-pressed=true]');
      change.textContent=cpu.getAttribute('aria-pressed')==='true'?'CPUの強さ　'+lv.textContent+' ▾':'ふたり対戦 ▾';
      if(text.textContent.startsWith('丸印以外'))text.textContent='空きマスに黒を置こう。丸印なら石を取るか返せます。';
      sound.textContent=sound.getAttribute('aria-pressed')==='true'?'音　オン':'音　オフ';
      if(!result.hidden&&!result.classList.contains('shown')){
        result.classList.add('shown');
        requestAnimationFrame(()=>{if(!result.hidden&&!table.hidden)$('#resultAgainBtn').scrollIntoView({block:'nearest'})});
      }else if(result.hidden)result.classList.remove('shown');
    }
    const observer=new MutationObserver(update);
    observer.observe(text,{childList:true});observer.observe(sound,{attributes:true,attributeFilter:['aria-pressed']});
    for(const b of diff.querySelectorAll('button'))b.addEventListener('click',()=>{if(b.getAttribute('aria-pressed')==='true')config.close();update()});
    function leave(){
      table.hidden=true;home.hidden=false;window.scrollTo(0,0);
      resume.hidden=$('#undoBtn').disabled&&result.hidden;
      resume.textContent=result.hidden?'つづきから':'対局結果を見る';
      (resume.hidden?cpu:resume).focus({preventScroll:true});
    }
    function enter(){
      table.hidden=false;home.hidden=true;window.scrollTo(0,0);update();
      const cell=$('#board [tabindex="0"]');if(cell&&result.hidden)cell.focus({preventScroll:true});
    }
    for(const b of [cpu,pair]){
      b.addEventListener('click',()=>{
        if(b.getAttribute('aria-pressed')!=='true')return;
        if(!resume.hidden)$('#resetBtn').click();
        if(!$('#undoBtn').disabled||!result.hidden)return;
        enter();
      });
    }
    main.classList.add('go-main');side.remove();table.hidden=true;
    const hash=()=>{const el=document.getElementById(location.hash.slice(1));if(el&&guide.contains(el)){open(guide);el.scrollIntoView()}};
    window.addEventListener('hashchange',hash);hash();update();
  }
  if(game==='morris'){
    const extras=$('#screen-menu'),door=$('#screen-door');
    extras.append($('.door-sub-actions'),$('#doorUpdates'));helpIn(extras);
    const quick=$('.m-quick');
    quick.append($('#fastCpu'),$('#doorStart'));
    door.append($('#screen-door .pare-pair'));
    // A shortcut's back button should take the player to the same place.
    for(const [shortcut,id] of [['fastTut','tutorial'],['fastPair','2p'],['fastCpu','cpu'],['fastNet','online']]){
      const screen=$('#screen-'+id);if(!screen)continue;
      const back=screen.querySelector('button.back-btn[data-to]');if(!back)continue;
      const prev=back.dataset.to;
      back.addEventListener('click',e=>{
        if(back.dataset.to==='door'&&history.state?.ms===screen.id){e.stopImmediatePropagation();history.back()}
      },true);
      $('#'+shortcut).addEventListener('click',()=>back.dataset.to='door');
      new MutationObserver(()=>{if(!screen.classList.contains('active'))back.dataset.to=prev}).observe(screen,{attributes:true,attributeFilter:['class']});
    }
  }
  if(game==='mahjong'){
    const door=$('#scr-home .door'),links=door.querySelector('.pare-pair');
    door.append(links);
    const guide=$('#scr-guide')||$('#scr-play');
    if(guide){guide.append(door.querySelector('.door-links'));helpIn(guide)}
    const hand=$('#hand'),msg=$('#msg');
    // The tile analysis replaces the original two-tap instruction.
    const remind=()=>{
      if(!hand.querySelector('.mj-picked')||msg.querySelector('.mj-commit')||!document.documentElement.matches(':lang(ja)'))return;
      const note=document.createElement('b');note.className='mj-commit';note.textContent='もう一度押して捨てる　';msg.prepend(note);
    };
    new MutationObserver(remind).observe(msg,{childList:true});
    // Keep the menu's actual close button at the top.
    const menuLinks=$('#menuPop .pare-pair');if(menuLinks)$('#menuPop').append(menuLinks);
  }
})();
