// Use the game's own description and controls. Do not copy puzzle state or saves.
(() => {
  'use strict';
  const by=id=>document.getElementById(id);
  const make=(tag,text,cls)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if(cls)node.className=cls;
    if(tag==='button')node.type='button';
    return node;
  };
  // On the workshop, an extra grid row shrank all six toys in landscape.
  if(by('shelfTabs')||document.body.dataset.game==='pudding'){
    const footer=document.querySelector('#menu footer,main>footer');
    const help=document.querySelector('pare-controls');
    if(footer && help?.shadowRoot){
      const inner=help.shadowRoot.querySelector('button');
      if(inner){
        const name=inner.textContent;
        inner.setAttribute('aria-label',name);inner.title=name;
        const svg=inner.querySelector('svg');
        if(svg){const label=make('span',name);label.hidden=true;inner.replaceChildren(svg,label)}
        const style=make('style',':host{margin:0;flex:none}button{padding:0;display:grid;place-items:center;width:42px;height:42px;min-width:0;min-height:0;border:2px solid #572e17;border-radius:50%;background:#fff2c1;color:#562d15}');
        help.shadowRoot.append(style);footer.append(help);
      }
    }
    return;
  }
  const undo=by('undo'),back=by('top-link')||by('back');
  const play=by('view-play')||by('game')||by('play');
  if(!undo || !back || !play)return;
  const opener=make('button','遊び方','pp-how');
  opener.id='pp-how';
  opener.setAttribute('aria-haspopup','dialog');
  back.after(opener);
  const follow=()=>{opener.hidden=play.hidden||getComputedStyle(play).display==='none'};
  follow();
  new MutationObserver(follow).observe(play,{attributes:true,attributeFilter:['style','class','hidden']});
  const popup=make('dialog','','pp-window');
  popup.setAttribute('aria-labelledby','pp-heading');
  document.body.append(popup);
  function show(title,lines,action){
    const heading=make('h2',title);heading.id='pp-heading';
    const dismiss=make('button',action?'続ける':'問題に戻る','pp-stay');
    dismiss.autofocus=true;
    dismiss.onclick=()=>popup.close();
    const bar=make('div','','pp-bar');bar.append(dismiss);
    popup.replaceChildren(heading,...lines.map(s=>make('p',s)),bar);
    if(action){
      const yes=make('button','やり直す','pp-restart');
      yes.onclick=()=>{popup.close();action()};
      bar.append(yes);
    }
    popup.showModal();
    popup.scrollTop=0;
  }
  opener.onclick=()=>{
    const source=document.querySelector('details.kind-fold:not(.about-fold) .kind-body')||document.querySelector('#rules')?.closest('details')||document.querySelector('details');
    const text=n=>(n?.textContent||'').trim();
    const rule=text(source?.querySelector('#rules,.kind-desc,p'));
    const list=Array.from(source?.querySelectorAll('li')||[]).slice(0,4).map(text).filter(t=>t.length<145);
    const hint=text(by('guide'))||text(by('action'));
    const parts=[rule,text(by('first-move-text')),...list,hint].filter(Boolean);
    show('遊び方',[...new Set(parts),'「一手戻す」で直前の操作を取り消せます。パソコンでは Ctrl＋Z または ⌘＋Z も使えます。']);
  };
  undo.textContent='一手戻す';
  undo.setAttribute('aria-keyshortcuts','Control+z Meta+z');
  undo.title='一手戻す（Ctrl＋Z / ⌘＋Z）';
  if(by('check'))by('check').textContent='答え合わせ';
  const restart=fn=>show('この問題をやり直しますか？',['今の問題を最初の状態に戻します。入力を残すには「続ける」を選んでください。'],fn);
  // Some maze games handle touch on pointerup, before a click is dispatched.
  if(by('retry')){by('retry').textContent='やり直す';window.pareConfirmMaze=restart}
  const reset=by('reset');
  if(reset){
    reset.textContent='やり直す';
    let accepted=false;
    reset.addEventListener('click',e=>{
      if(accepted)return;
      e.stopImmediatePropagation();e.preventDefault();
      restart(()=>{accepted=true;try{reset.click()}finally{accepted=false}});
    },true);
  }
  window.addEventListener('keydown',e=>{
    if(popup.open){
      if(/^(Arrow|Key[WASD]|Digit)/.test(e.code))e.stopImmediatePropagation();
      return;
    }
    if(e.defaultPrevented||e.isComposing||e.shiftKey||e.altKey||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z')return;
    if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])')||!undo.getClientRects().length)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat&&!undo.disabled)undo.click();
  },true);
})();
