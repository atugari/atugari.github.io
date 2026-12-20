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
    const config=sheet('対局の設定'),guide=sheet('遊び方');
    const home=document.createElement('section'),top=document.createElement('div');
    home.id='goHome';top.className='go-top';main.prepend(home);
    const modes=cpu.parentElement,solo=$('[data-today]'),hint=document.createElement('p');
    const resume=button('つづきから',()=>enter());
    resume.id='goResume';resume.hidden=true;
    hint.textContent='空いたマスに石を置いて、先に5つ並べよう。';
    const read=button('遊び方',()=>open(guide));
    const nav=document.createElement('div');nav.className='go-links';
    nav.append(read,button('ランキング',()=>open(rankSheet)));
    home.append(title,hint,resume,modes,solo,nav,$('main>.pare-pair'));
    cpu.textContent='ひとりで遊ぶ';pair.textContent='ふたりで遊ぶ';
    config.append(side.firstElementChild);
    guide.append(side.lastElementChild,...main.querySelectorAll(':scope > p,:scope > .fold,:scope > #ranking,:scope > footer,:scope > .site-footer'));
    helpIn(guide);
    const summary=guide.querySelector('.bt-panel');
    summary.querySelector('h2').textContent='先に5つ並べたら勝ち！';
    const notes=summary.querySelectorAll('p');
    notes[0].textContent='空きマスに石を置き、囲んで取るか、挟んで返そう。丸は取れるか返せるマス、金の丸は勝てるマスです。';
    const rules=guide.querySelector('#rules .fold-body');
    if(rules)rules.prepend(notes[1]);
    summary.querySelector('a[href="#rules"]').remove();
    for(const d of guide.querySelectorAll(':scope > details'))d.name='go-topic';
    const rank=$('#ranking'),rankSheet=sheet('ランキング');
    rankSheet.append(rank);
    function guideTarget(el){
      if(rank.contains(el)){guide.close();open(rankSheet);return}
      if(!guide.open)open(guide);
      const chapter=el.closest('details');
      if(chapter)chapter.open=true;
      el.scrollIntoView({block:'start'});
    }
    for(const a of guide.querySelectorAll('a[href^="#"]'))a.addEventListener('click',e=>{
      const el=document.getElementById(a.hash.slice(1));if(el){e.preventDefault();guideTarget(el)}
    });
    const sound=$('#soundBtn');
    config.append(sound,$('#resetBtn'),button('遊び方',()=>{config.close();open(guide)}));
    $('#resetBtn').addEventListener('click',()=>{if($('#undoBtn').disabled&&result.hidden)config.close()});
    const change=button('',()=>open(config)),menu=button('‹ メニュー',()=>leave());
    const options=button('設定',()=>open(config));
    menu.id='back';options.className='bt-btn';options.id='goOptions';options.setAttribute('aria-haspopup','dialog');tools.append(options);top.append(menu,change);play.prepend(top);
    const text=$('#moveInfo');
    function update(){
      const lv=diff.querySelector('[aria-pressed=true]');
      change.textContent=cpu.getAttribute('aria-pressed')==='true'?'CPUの強さ　'+lv.textContent+' ▾':'ふたり対戦 ▾';
      if(text.textContent.startsWith('丸印以外'))text.textContent='黒を置こう。丸印以外の空きマスもOK！';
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
    const hash=()=>{const el=document.getElementById(location.hash.slice(1));if(el&&(guide.contains(el)||rank.contains(el)))guideTarget(el)};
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
    const body=guide.querySelector('.guide-body');
    if(body&&document.documentElement.matches(':lang(ja)')){
      const intro=document.createElement('p');
      intro.textContent='捨てたい牌を選び、もう一度押して確定。迷ったら「今日の何切る」で一手だけ練習できます。';
      const fold=document.createElement('details'),summary=document.createElement('summary');
      fold.className='fold';summary.textContent='対局の始め方と基本ルール';
      fold.append(summary);
      for(const el of Array.from(body.children)){
        if(el.matches('details'))break;
        fold.append(el);
      }
      body.prepend(intro,fold);
      for(const d of body.querySelectorAll(':scope > details')){d.open=false;d.name='mj-topic'}
    }
    // Keep the existing setting controls and their saved values, in smaller groups.
    if(document.documentElement.matches(':lang(ja)')){
      const setup=$('#scr-settings'),[gameBox,audio]=setup.querySelectorAll(':scope > .setbox');
      const row=id=>$('#'+id).closest('.setrow');
      const more=document.createElement('div');
      more.className='mj-options';
      $('#btnRules2').textContent='ルールを読む';
      function group(name,items,key){
        const d=sheet(name);
        d.classList.add('mj-options-sheet');
        d.append(...items);
        const b=button(name,()=>open(d));
        b.setAttribute('aria-haspopup','dialog');
        // Language changes take effect without a page reload.
        const bar=d.firstElementChild;
        const syncLanguage=()=>{
          const ja=document.documentElement.matches(':lang(ja)');
          const label=ja?name:d.querySelector('[data-i="'+key+'"]').textContent;
          b.textContent=bar.querySelector('strong').textContent=label;
          d.setAttribute('aria-label',label);
          bar.querySelector('button').textContent=ja?'閉じる':'Close';
        };
        new MutationObserver(syncLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
        more.append(b);
        return d;
      }
      group('対戦ルール',[row('segRules2'),$('#rsDesc2'),row('segAka2'),row('segKuitan2')],'ruleset');
      group('牌の色・色弱対応',[row('segTile2'),row('segCb2'),gameBox.querySelector('.tile-preview'),gameBox.querySelector('[data-i="tileNote"]')],'tileColor');
      const language=group('言語・ふりがな',[row('langSel2')],'lang');
      group('音量・効果音',[audio],'soundTitle');
      $('#btnToSettings').addEventListener('click',()=>open(language));
      gameBox.after(more);
      setup.classList.add('mj-compact');
      const menu=$('#menuPop .menu-settings');
      const fold=document.createElement('details'),summary=document.createElement('summary');
      fold.className='mj-options-fold';summary.textContent='牌の色・音の設定';
      menu.before(fold);fold.append(summary,menu);
      new MutationObserver(()=>{
        summary.textContent=document.documentElement.matches(':lang(ja)')?'牌の色・音の設定':$('#scr-settings h1').textContent;
      }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
      $('#mjCloseMenu').addEventListener('click',()=>fold.open=false);
    }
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
