// Shared controls for the published site. Native inputs remain the normal keyboard path.
(() => {
  'use strict';
  if (window.PareControls || !document.body) return;
  const doc = document, $ = s => doc.querySelector(s);
  const path = location.pathname.replace(/index\.html$/, '').slice(1);
  const root = path.split('/')[0], game = path === root+'/' ? root : '';
  const isJP = !doc.documentElement.lang || doc.documentElement.lang.toLowerCase().startsWith('ja');
  const tr = (ja,en) => isJP ? ja : en;
  const turnBoard = game==='reversi'||game==='gomoku-osego';
  const lee=path==='puzzles/lee-frage/';
  const parentPuzzle=path==='puzzles/shirupure/';
  const childPuzzle=(path.endsWith('/notebook/shirupure.html')||path==='four/pb-play.html')&&!!window.frameElement;
  const localFrame=e=>e?.tagName==='IFRAME'&&((parentPuzzle&&e.id==='game')||
    (game==='four'&&e.matches('iframe.pb-frame[src^="pb-play.html?"]')))&&!!e.contentDocument;
  const notebook=path.includes('/notebook/');
  const nativeGame=()=>atelier&&!!$('#game')&&!!$('#pad')&&!modal();
  const home = !!$('a.game-card') && !path.includes('nanpure/');
  const homeLinks = '.game-card,.strategy-entry,.find-games a';
  const fire = path === 'hanabi-fever/game.html', quiz = game === 'game-quiz';
  const maze = root==='maze-books' && !game;
  const morris = game==='morris', pale = game==='paledrop', atelier = game==='tile-atelier';
  const arcade = ['snake','ochimono','breakout','merge-catch','mole','pong','dodge'].includes(game);
  const slide = ['2048','15puzzle','sokoban'].includes(game);
  const grid = 'button, a[href], summary, input:not([type="hidden"]), select, textarea, [contenteditable="true"], [role="button"], [role="gridcell"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [tabindex="0"], [onclick]';
  const blocked = 'iframe,object,embed,.adsbygoogle,.pare-ad,[data-ad-slot],[data-pare-ad],ins.adsbygoogle,[inert]';
  const edit = 'input,textarea,select,[contenteditable="true"]';
  const body = doc.body;
  const visible = e => !!e?.isConnected && !!e.getClientRects().length && !e.closest('[inert],[hidden],[aria-hidden="true"]') &&
    !e.matches(':disabled,[aria-disabled="true"]') && getComputedStyle(e).visibility==='visible' &&
    e.getBoundingClientRect().width>1 && e.getBoundingClientRect().height>1;
  const find = (s,base=doc) => [...base.querySelectorAll(s)].find(visible);
  const modal = () => [...doc.querySelectorAll('dialog[open], [aria-modal="true"],[role="dialog"]')].filter(visible).at(-1);
  const dialog = () => modal() || (arcade && find('#overlay')) || (game==='2048' && find('#modal')) || doc;
  const inside = (e,s) => !!e?.closest?.(s);
  // Daily Sudoku reveals its focused cell within the board viewport itself.
  const dailyCell = e => inside(e,'.mode-daily .board-viewport [data-cell]');
  const make = (type,attrs={},text='') => {
    const e=doc.createElement(type);
    for(const [a,v] of Object.entries(attrs))e.setAttribute(a,v);
    if(text)e.textContent=text;
    return e;
  };
  const clamp = (n,min,max) => Math.max(min,Math.min(n,max));
  const shown = el => {const r=el.getBoundingClientRect();return r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight};
  const style = make('style',{'data-pare-controls':''},
    '[data-pare-focus]:not(:disabled){outline:3px solid #007acd!important;outline-offset:2px!important;box-shadow:0 0 0 2px white,0 0 0 6px #133959!important;scroll-margin:14px}' +
    'svg [data-pare-focus]{outline:3px solid #007acd!important;outline-offset:-2px!important}' +
    '@media print{[data-pare-focus]{outline:none!important;box-shadow:none!important}pare-controls,pare-surface{display:none!important}}');
  doc.head.append(style);
  const tips = {
    snake:'十字キーで進む向きを変えます。Start で一時停止。',
    ochimono:'左右で移動、下で早く落下、上か決定で右回転。左ボタンで左回転、上ボタンで一気に落下。Start で一時停止。',
    breakout:'左右でバーを移動し、決定でボールを発射します。Start で一時停止。',
    'merge-catch':'左右で受け皿を移動。押し続けるとその方向に動きます。Start で一時停止。',
    pong:'左右で下のパドルを動かします。Start で一時停止。',
    dodge:'決定を押すとジャンプ。押す長さで高さを調整できます。Start で一時停止。',
    mole:'十字キーで穴を選び、決定でたたきます。キーボードは矢印と Enter、または上段から 1～3、4～6、7～9。Start で一時停止。',
    simon:'「あなたの番」と出たら十字キーで色を選び、光った順に決定します。Start で一時停止・再開。キーボードは 1～4 で色を入力、P で一時停止・再開。',
    weko:'十字キーで今置ける場所を選び、下のボタンで決定します。L・R で盤面とメニューを行き来できます。',
    'maze-lab':'矢印か十字キーで移動。L・R で迷路の種類や「一手戻す」を選べます。右のボタンで迷路の移動に戻ります。',
    '2048':'十字キーか矢印で、すべての数字をその方向に動かします。',
    '15puzzle':'十字キーか矢印で、空きマスに入れる数字を動かします。',
    sokoban:'十字キーか矢印で移動し、箱を押します。',
    minesweeper:'マスを選び、決定で開きます。左ボタンか Shift＋Enter で旗を立てたり外したりできます。',
    'game-quiz':'十字キーで答えを選び、決定で解答。解説を読んだらもう一度決定で次へ。キーボードは 1～4 または A～D。',
    reversi:'盤面で方向を選び、決定で石を置きます。確認をオンにしているときは同じマスで再度決定します。',
    'gomoku-osego':'盤面で十字キーか矢印を押すと空いているマスに移動します。決定で石を置きます。',
    morris:'交点を選んで決定。移動は駒を選んでから行き先を選びます。右ボタンで選択を解除。退出するときは「退出」を選んで決定します。',
    mahjong:'十字キーで手牌やアクションを選び、決定で操作します。捨て方はゲーム内の設定に従います。',
    'tile-atelier':'試遊中は十字キーで移動、下ボタンで決定、右ボタンで取り消し、Start で保存。絵を描くときはポインターを使えます。',
    paledrop:'メニューは十字キーで選び、下のボタンで決定、右で戻ります。対戦中のボタンは設定で変更できます。Start でメニューを操作します。',
    'psi-clock':'カードを選んで決定し、盤面で対象を選びます。最後に「発動する」で確定。右ボタンで選び直せます。キーボードは 1～4 でもカードを選べます。'
  };
  function special(){
    if(!isJP)return '';
    if(parentPuzzle||game==='four')return '枠で囲まれた問題は、下のボタンで中に入って操作します。問題から抜けるには右のボタン、シルプレではホーム画面で右のボタンを押してください。';
    if(fire)return '打ち上げボタンを選び、決定を長押しして連続で打ち上げます。ツリーの移動や星をたどるときはポインターを使えます。';
    if(maze)return '迷路を選んだら十字キーか矢印で進みます。L・R で盤面とほかの操作を切り替えられます。';
    if(path==='nanpure/play/')return '矢印か十字キーでマスを選び、Enter か下ボタンで数字の一覧へ。数字を選んで決定すると盤面に戻ります。1〜9 は直接入力もできます。Delete か左ボタンで消し、Esc か右ボタンで数字を選ばずに戻ります。';
    if(path==='puzzles/wado/')return '十字キーで難易度を選び、下のボタンで開始。ヒントや解答例もコントローラーで開けます。答えの漢字は変換が必要なので、文字欄を選んで端末のキーボードで入力してください。';
    if(lee)return '十字キーか矢印でマスを選び、決定で×印をオン・オフ。左ボタンか Shift＋Enter で動物を置いたり外したりできます。';
    if(path==='slitherlink/')return '辺を選んで決定で線を引きます。左ボタンか Shift＋Enter で×印を入力できます。';
    if(tips[game])return tips[game];
    if(['puzzles','puzzle-books','four','nanpure'].includes(root))
      return 'マスや道具を選んで決定。線をなぞる操作や、直接選べない図形にはポインターを使えます。';
    return '';
  }
  const note = special();
  let cursor=null, press=null, helper=false, textField=null, composing=false, lastInput='', mark=null;
  let padIndex=null, hand=false, hot=false, waitRelease=false;
  const dedicated=nativeGame;
  const ui = make('pare-controls',{'translate':'no','data-i18n-skip':''});
  const shadow=ui.attachShadow({mode:'open'});
  const pop = make('pare-surface',{'translate':'no','data-i18n-skip':''});
  const layer=pop.attachShadow({mode:'open'});
  const baseCSS=':host{all:initial;font:15px/1.65 system-ui,sans-serif;direction:ltr;color:#142846;text-align:left}*{box-sizing:border-box}button{font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #007acd;outline-offset:3px}[hidden]{display:none!important}@media print{:host{display:none!important}}';
  shadow.append(make('style',{},baseCSS+':host{display:block;width:fit-content;max-width:100%;margin:14px auto;clear:both}button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:40px;font-weight:650;font-size:14px;color:#2c4564;background:#f5f9ff;border:1px solid #b7c6dc;padding:7px 14px;border-radius:22px;line-height:1.45}button:hover{background:#e3efff}'));
  const opener=make('button',{type:'button','aria-haspopup':'dialog'},tr('キーボード・コントローラーの操作','Keyboard & controller'));
  shadow.append(opener);
  const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('width','22');icon.setAttribute('height','20');icon.setAttribute('viewBox','0 0 24 20');icon.setAttribute('aria-hidden','true');
  icon.innerHTML='<path d="M8 4h8q4 0 5 5l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-5 5-5ZM5 9h5M7.5 6.5v5M15 10h.4M17.5 7.5h.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
  opener.prepend(icon);
  layer.append(make('style',{},baseCSS+
    ':host{position:fixed;inset:0;pointer-events:none;z-index:2147483646}#notice{position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;padding:8px 15px;font-size:14px;line-height:1.4;text-align:center;border-radius:14px;background:#132a46f5;color:#fff;box-shadow:0 2px 9px #0002}'+
    '#aim{position:fixed;transform:translate(-50%,-50%);width:22px;height:22px;border:3px solid white;border-radius:50%;box-shadow:0 0 0 2px #172638,0 0 0 5px #13baf7aa}#aim:after{content:"";position:absolute;left:6px;top:6px;width:4px;height:4px;border-radius:50%;background:#053283;box-shadow:0 0 0 1px white}#aim.active{background:#ffaf2e9c;box-shadow:0 0 0 3px #b52a00}'+
    'dialog{all:revert;font:inherit;color:inherit;pointer-events:auto;position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(94vw,480px);height:fit-content;max-height:88dvh;overflow:auto;overscroll-behavior:contain;border:0;border-radius:18px;padding:20px;background:white;box-shadow:0 10px 36px #0003}dialog:not([open]){display:none}dialog::backdrop{background:#06152999}h2{font-size:19px;margin:0 0 10px}p{margin:9px 0}dl{font-size:14px;margin:10px 0}dt{font-weight:700;color:#174274}dd{margin:1px 0 10px}button{color:white;border:none;background:#164887;padding:8px 18px;border-radius:11px;min-height:42px}#pad{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}#pad button{background:#eff5fc;color:#184679;padding:2px;min-width:0;min-height:36px}#pad button:focus{outline:2px solid #2345a1;background:#174274;color:white}#pad .wide{grid-column:span 2}'));
  const notice=make('div',{id:'notice',role:'status',hidden:''}), aim=make('i',{id:'aim',hidden:'','aria-hidden':'true'});
  const panel=make('dialog',{'aria-labelledby':'title'}),heading=make('h2',{id:'title'},opener.textContent);
  const instructions=make('div'), keys=make('div',{id:'pad',hidden:''});
  const close=make('button',{type:'button'},tr('閉じる','Close'));
  if(note)instructions.append(make('p',{},note));
  const dl=make('dl');
  function entry(name,text){dl.append(make('dt',{},name),make('dd',{},text))}
  entry(tr('キーボード','Keyboard'),tr('Tab で次へ、Shift＋Tab で前へ。Enter で決定。盤面では矢印で移動できます。F8 でこの案内を開閉します。','Tab / Shift+Tab · move focus. Enter · select. Arrows · move on the board. F8 · help.'));
  if(!pale){
    entry(tr('コントローラー','Controller'),tr('十字キーか左スティックで移動。右側の4ボタンのうち下（A / ×）で決定、右（B / ○）で戻る・閉じる。L / R で前後の項目へ。右スティックでスクロール。Select で操作案内。','D-pad / left stick · move. Bottom (A / ×) · select. Right (B / ○) · back or close. L / R · previous or next. Right stick · scroll. Select · help.'));
    entry(tr('なぞる・ドラッグする','Pointer & drag'),tr((game==='ochimono'?'プレイ中は一時停止してから切り替えます。':'')+'F2 または上ボタン（Y / △）でポインターに切り替え。矢印か左スティックで動かし、Enter か決定を押したまま移動して、目的の場所で離します。Shift か L を押しながらで微調整。右クリックは X キーか左ボタン（X / □）。もう一度 F2 か上ボタンで終了。','F2 or top (Y / △) · toggle pointer. Arrows / left stick · move. Hold Enter or the bottom button to drag. Shift / L · precision. X or left button (X / □) · secondary click.'));
  } else entry('コントローラー','メニューで Select を押すと操作案内が開きます。対戦中やボタンの割り当て中は専用の操作を優先し、共通ポインターは使いません。');
  instructions.append(dl);
  const extra=make('p');
  instructions.append(extra);
  const hint=make('p');
  instructions.append(hint);
  panel.append(heading,instructions,keys,close);
  layer.append(notice,aim,panel);
  // The help link is in the document flow. Never cover a game or a banner.
  const footer=[...doc.querySelectorAll('footer')].find(e=>!e.closest('dialog,template,[hidden],article,aside') && visible(e));
  // The page wrapping Shirupure already provides the help button.
  // Keep keyboard shortcuts and gamepad handling active in the child.
  const embeddedShiru=childPuzzle && path.endsWith('/notebook/shirupure.html') &&
    window.parent.document.body?.dataset.game==='shirupure';
  if(!embeddedShiru){
    if(footer && !footer.closest('[role="dialog"]'))footer.after(ui);else body.append(ui);
  }else{
    doc.documentElement.dataset.pareShiruEmbedded="";
    const fit=()=>{
      if(!['tutorial','game'].includes(body.dataset.screen))return;
      const frame=window.frameElement, r=frame.getBoundingClientRect();
      if(r.top<0 || r.bottom>parent.innerHeight+1)frame.scrollIntoView({block:'start',behavior:'instant'});
      window.NPShiruFit?.refresh();
    };
    new MutationObserver(()=>requestAnimationFrame(fit)).observe(body,{attributes:true,attributeFilter:['data-screen']});
    requestAnimationFrame(fit);
  }
  body.append(pop);
  let timer;
  function toast(text,ms=3100){
    clearTimeout(timer);notice.textContent=text;notice.hidden=false;
    timer=setTimeout(()=>notice.hidden=true,ms);
  }
  function mount(){
    const dest=doc.fullscreenElement || $('dialog[open]') || body;
    if(dest!==pop.parentNode && !panel.open)dest.append(pop);
  }
  function help(){
    if(panel.open){panel.close();return}
    mount(); stop(); helper=true;
    heading.textContent=opener.textContent;keys.hidden=true;instructions.hidden=false;
    const many=!!$('textarea,input:not([type]),input[type=text],input[type=email],input[type=password]');
    const external=!!$('input[type=file],[id*=print i], [class*=print i]')||root==='kototsutsumi';
    const notes=[];
    if(root==='kototsutsumi')notes.push('メッセージや鍵は端末のキーボードで入力してください。内容を別の入力パネルに表示しないため、このページでは簡易キーボードを使いません。');
    else if(many&&!pale&&path!=='puzzles/wado/')notes.push(tr('パッドで文字欄を選ぶと簡易キーボードが開きます。漢字変換や非公開の入力欄には端末のキーボードを使ってください。簡易キーボードには日本語入力システムや秘密の文字を保護する機能がありません。','Use the system keyboard for IME conversion or private fields. The on-screen keypad only enters basic characters.'));
    if(external)notes.push(tr('印刷やファイル選択などの確認画面は端末側で管理されます。ページの操作が届かないときは、端末のキーかタッチで確定してください。','Print and file dialogs are controlled by your device. Use its own buttons, keyboard or touch to confirm.'));
    extra.textContent=notes.join(' ');
    hint.textContent=!navigator.getGamepads?tr('このブラウザからコントローラーを読み取れません。キーボードかタッチを使ってください。','Gamepad access unavailable. Use keyboard or touch.'):padIndex===null?tr('接続後、このページを開いたままボタンを一度押してください。機種によりボタンの表示と位置が異なります。','Press a button on the controller to connect. Button labels may differ.'):tr('コントローラー接続中','Controller connected');
    panel.showModal();panel.scrollTop=0;
  }
  opener.onclick=help;close.onclick=()=>panel.close();
  panel.onclose=()=>{helper=false;textField=null;keys.replaceChildren();instructions.hidden=false;keys.hidden=true;};
  panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()});
  window.PareControls={busy:()=>!!(helper||cursor||hand),usingPad:()=>lastInput==='pad',select:el=>{hand=true;highlight(el)},showHelp:()=>{prevPad[8]=true;help()},leave:frame=>{
    if(!localFrame(frame))return;
    frame.blur();window.focus();hand=true;lastInput='pad';highlight(frame);schedule();
  },enter:()=>{
    if(!childPuzzle)return;
    waitRelease=true;lastInput='pad';highlight(preferred());schedule();
  }};


  // Enter characters locally, in the focused field. No history or form submission.
  const alphabets=['1234567890.-_@:/#?&=%+! ', 'abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんーゃゅょっ',
    'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽぁぃぅぇぉ、。'];
  alphabets.push(...alphabets.slice(3).map(t=>t.replace(/[ぁ-ん]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))));
  function typeIn(e){
    if(e.matches('#answer-input,#sample-input,.wd-answer-row input')&&(game==='four'||path==='puzzles/wado/')){
      e.focus();toast('答えの漢字は端末のキーボードで変換して入力してください。');return;
    }
    if(e.readOnly || e.matches('[type=password],[autocomplete*=password],[autocomplete=one-time-code]')||
       /secret|password|token|key|passphrase/i.test(e.id+' '+e.name) || root==='kototsutsumi'){
      toast(tr('この欄は内容を保護するため、端末のキーボードで入力してください。','Use your device keyboard for this field.'));return
    }
    stop();mount();helper=true;textField=e;instructions.hidden=true;keys.hidden=false;
    const preview=()=>heading.textContent=(e.value||e.placeholder||tr('文字入力','Text')).slice(-17);
    const set=(piece,back=false)=>{
      if(!e.isConnected){panel.close();return}
      const n=e.value.length,a=e.selectionStart??n,b=e.selectionEnd??n;
      const cut=back&&a===b?Math.max(0,a-([...e.value.slice(0,a)].pop()?.length||1)):a;
      const val=e.value.slice(0,cut)+piece+e.value.slice(b);
      if(e.maxLength>=0&&val.length>e.maxLength)return;
      e.value=val;
      try{e.setSelectionRange(cut+piece.length,cut+piece.length)}catch{}
      e.dispatchEvent(new InputEvent('input',{bubbles:true,data:piece,inputType:back?'deleteContentBackward':'insertText'}));
      preview();
    };
    function page(n){
      keys.replaceChildren();
      function add(label,fn,wide=false){
        const key=make('button',{type:'button',class:wide?'wide':''},label);
        key.onclick=fn;keys.append(key);
      }
      [tr('数字','123'),'abc','ABC','あ','が','ア','ガ'].forEach((l,i)=>add(l,()=>page(i)));
      add('⌫',()=>set('',true));
      for(const c of alphabets[n])add(c===' '?'␣':c,()=>set(c));
      add(tr('空白','Space'),()=>set(' '),true);
      if(e.tagName==='TEXTAREA')add('↵',()=>set('\n'),true);
      add(tr('完了','Done'),()=>panel.close(),true);
      keys.children[8].focus();
    }
    preview();panel.showModal();
    page(/crossword|wado/.test(path)?5:['email','search'].includes(e.type)?1:0);
    panel.addEventListener('close',()=>{if(e.isConnected)e.dispatchEvent(new Event('change',{bubbles:true}))},{once:true});
  }
  function controls(scope=dialog()){
    return [...scope.querySelectorAll(grid+', iframe.pb-frame, iframe#game')].filter(e=> visible(e)&&(localFrame(e)||!inside(e,blocked)&&
      !e.matches('option, [type=hidden],h1,h2,h3,canvas[tabindex="-1"]') &&
      (!e.parentElement?.closest('button,a[href],summary') || e.matches('button,input,select')) &&
      (e.matches('button,a,summary,select,textarea,input,[role], [onclick], [contenteditable]') || e.tabIndex===0)));
  }
  function aimAt(e){
    let r=e.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
  }
  function near(list,from,dx,dy){
    const a=aimAt(from);
    let best=Infinity,target;
    for(const e of list){
      if(e===from)continue;
      if(game==='mahjong'&&e.matches('.t.off')||game==='mahjong-solitaire'&&e.matches('.tile.blocked'))continue;
      const b=aimAt(e), along=(b.x-a.x)*dx+(b.y-a.y)*dy;
      if(along<=2)continue;
      // The directory link occupies its own row, even when right-aligned.
      const fullRow=home && dy && (e.matches('.find-games a') || from.matches('.find-games a'));
      const off=fullRow?0:Math.abs((b.x-a.x)*dy+(b.y-a.y)*dx);
      const gap=Math.max(0,off-(dx?a.h+b.h:a.w+b.w)/2+3);
      const score=along+off*.65+gap*3.1;
      if(score<best){target=e;best=score}
    }
    return target;
  }
  function clear(){
    if(mark){mark.removeAttribute('data-pare-focus');mark.classList.remove('gp-focus');mark=null}
  }
  function highlight(e,scroll=true){
    if(!visible(e)||inside(e,blocked)&&!localFrame(e))return;
    clear();mark=e;
    e.setAttribute('data-pare-focus','');
    if(home&&e.matches(homeLinks))e.classList.add('gp-focus');
    if(!e.matches('iframe,textarea,input[type=text],input[type=email],input[type=search],input:not([type])')){
      if(e.tabIndex<0&&!e.hasAttribute('tabindex')&&!e.matches('a,button,select,input,textarea,summary'))e.setAttribute('tabindex','-1');
      e.focus?.({preventScroll:true});
    }
    if(scroll&&!dailyCell(e)){
      const r=e.getBoundingClientRect();
      if(r.top<8||r.bottom>innerHeight-8||r.left<0||r.right>innerWidth)e.scrollIntoView({block:r.height>innerHeight-14?'start':'center',inline:'nearest',behavior:'instant'});
    }
    return e;
  }
  function group(e){
    return e?.closest?.('#board,#grid,.board,.grid,.bt-board,#answer-options,.daily-board,.daily-sudoku,.pd-grid,.cw-grid,.wado-board,.hand,.tubes,.cards,#cards,#tubes,#piles,#tools,#pad,.keypad,.pad,.shelf,.controls,.level-grid,.wells');
  }
  const favorite={
    reversi:'.bt-cell[tabindex="0"]','gomoku-osego':'button.cell[tabindex="0"]',
    morris:'#fastPlay',mahjong:'#btnDoorStart,#btnStart,button.t:not([disabled])',
    'game-quiz':'#answer-options .choice:not([disabled]),#next,#back-home,#start',
    'tube-sort':'button.tube',memory:'button.card',samegame:'#board button,button[id^="t0"]',
    'mahjong-solitaire':'button.tile:not(:disabled)',lightsout:'button.cell',minesweeper:'#board [data-i]',
    'psi-clock':'#solo,.card[tabindex="0"]',weko:'#playCPU,#wells button',
    'tile-atelier':'button.primary',solitaire:'#stock',
    'hanabi-fever':'a[href="game.html"]'
  };
  function preferred(){
    const d=dialog();
    if(d!==doc)return find('#mjTiles button,#start,#resume-quiz,button.autofocus,[autofocus],button.primary',d)||find('button:not(:disabled),a[href],input,select',d);
    if(home)return find('a.game-card');
    if(game==='kuuki')return find('#k-list a')||find('a.card')||find('#resetSearch')||find('#searchBox');
    if(game==='simon')return find('#start')||find('.pad')||find('#pause');
    if(game==='maze-lab')return find('#board');
    if(game==='mahjong-solitaire')return find('button.tile:not(.blocked)')||find('#shuffle,#restart');
    if(game==='tube-sort')return find('button.tube')||find('#again');
    if(game==='samegame')return find('#board button,button[id^="t0"],#again');
    if(game==='psi-clock')return find('#solo')||find('#commit')||find('button.card:not(:disabled)')||find('#board [data-choice]');
    if(path==='nanpure/play/')return find('#board .npc[tabindex="0"]')||find('#kind-list .lv-print:focus')||find('#kind-list .kind-summary')||find('#about-fold summary');
    if(path==='puzzles/wado/')return find('#answer-input,#hint-toggle,.lv-main:not(:disabled)');
    if(path.endsWith('/notebook/wado-play.html'))return find('#play-start,#play-resume,#play-hint,#play-reveal,#play-next');
    if(game==='gomoku-osego'&&find('#goHome'))return find('#goResume')||find('#modeCpu');
    if(game==='reversi'&&find('#home'))return find('#resume')||find('#start');
    if(turnBoard)return find('#again,#resultAgainBtn')||find('#board button[tabindex="0"]')||find('#board .bt-open,#board button.cell');
    if(lee)return find('#board .cell');
    if(game==='slitherlink')return find('#board .hit')||find('.lv-btn[data-kind="std"][data-w="5"][data-level="easy"]')||find('.lv-btn');
    if(slide)return find('#board button,#board [tabindex],#board,button[data-dir]');
    if(game==='four')return find('iframe.pb-frame,button.daily-cell:not(.daily-given),button.cw-arrow,input.cw-answer,.sp-play button')||find('button.daily-cell,[data-four-link]');
    if(game==='nanpure')return find('.pd-cell:not(.pd-given)')||find('.choice-card:not(:disabled)');
    if(path==='puzzles/crossword/')return find('#boardWrap input')||find('.tile')||find('#small-crossword')||find('#grid button,#nextQ');
    if(path==='four/pb-play.html')return find('#board [role=button]')||find('#tools button');
    if(parentPuzzle)return find('#game')||find('[data-sound]');
    if(notebook){
      const primary=find('.board button[data-cell]:not([disabled]),.board button[data-edge]:not([disabled]),.welcome button.primary,.choice:not([disabled]),[data-action="play"],#wado-generate,#play-start');
      if(primary)return primary;
    }
    if(fire)return find('#shoot, #lessonGo, #ok');
    if(quiz)return find('#next')||find('#answer-options .choice')||find('#back-home')||find('#start');
    if(game==='mahjong')return find('#hand button.t:not(.off)')||find('#actions button')||find('#btnStart2')||find('#btnStart')||find('#mjQuick')||find('#btnDoorStart')||find('#btnBackTitle');
    if(game==='morris')return find('#resumeMatch,#fastPlay,#cpuStart')||find('.screen.active button:not(.leave-btn):not(.back-btn)');
    if(game==='weko')return find('#playCPU')||find('#wells button:enabled');
    if(maze && visible($('#board')))return $('#board');
    if(favorite[game]){const e=find(favorite[game]);if(e)return e}
    return find('#board [role=button],#board button,#grid button,.daily-cell,.pd-cell,.lv-btn,.combo-btn,button#start,#small-crossword,.lv-main,#btn-start,.card[data-i]') ||
      find('main button,main a[href],main select,main summary') || controls(d)[0];
  }
  const current=()=>visible(mark)?mark:doc.activeElement!==body&&visible(doc.activeElement)?doc.activeElement:null;
  function change(el,step){
    if(el.tagName==='SELECT'){
      let i=el.selectedIndex+step;
      while(el.options[i]?.disabled)i+=step;
      if(!el.options[i])return;
      el.selectedIndex=i;
    } else if(el.matches('input[type=range],input[type=number]')){
      try{if(step<0)el.stepDown();else el.stepUp()}catch{return}
    } else return;
    for(const ev of ['input','change'])el.dispatchEvent(new Event(ev,{bubbles:true}));
  }
  function traverse(step){
    hand=true;releaseKeys();
    const at=current(),all=controls(),n=all.length;
    if(!n)return;
    let i=all.indexOf(at);
    if(i<0){highlight(game==='maze-lab'?find('#choices button'):preferred()||all[0]);return}
    const same=group(at);
    // Shoulder buttons skip large boards. A single move returns to the grid.
    do{i=(i+step+n)%n}while(same&&group(all[i])===same&&all[i]!==at&&same.matches('#board,#grid,.board,.grid,#answer-options,.daily-board,.daily-sudoku,.pd-grid'));
    highlight(all[i]);
  }
  function move(dx,dy,keyboard=false){
    const scope=dialog(),from=keyboard?doc.activeElement:current();
    if(!from||from===body||!scope.contains(from)||!visible(from)){
      if(!keyboard)highlight(preferred());return !keyboard;
    }
    if(!keyboard && dx && from.matches('select,input[type=range],input[type=number]')){change(from,dx);return true}
    if(keyboard&&from.matches(edit))return false;
    let dest;
    const local=group(from);
    if(local&&scope.contains(local))dest=near(controls(local),from,dx,dy);
    if(!dest && home && from.matches(homeLinks))dest=near([...doc.querySelectorAll(homeLinks)].filter(visible),from,dx,dy);
    if(!dest&&local&&local.matches('#board,#grid,.grid,.bt-board,.daily-board,.daily-sudoku,.pd-grid')&&controls(local).length>1)return true;
    if(!dest&&game==='mahjong'&&inside(from,'#hand')&&dx)return true;
    if(!dest&&!keyboard)dest=near(controls(scope),from,dx,dy);
    if(!dest && keyboard && !local)return false;
    if(dest)highlight(dest);
    return !!dest;
  }
  function restore(el){
    const parent=group(el);
    if(!parent||!parent.isConnected)return;
    const old=controls(parent),index=old.indexOf(el),label=el.getAttribute('aria-label'),id=el.id;
    return ()=>{
      if(!parent.isConnected||visible(el))return;
      if(doc.activeElement!==body&&visible(doc.activeElement)&&doc.activeElement!==el){
        if(parent.contains(doc.activeElement))highlight(doc.activeElement);
        return;
      }
      const arr=controls(parent);
      const next=arr.find(c=>id&&c.id===id||label&&c.getAttribute('aria-label')===label)||arr[Math.min(index,arr.length-1)];
      if(next)highlight(next);
    };
  }
  function activate(el,secondary=false){
    if(!el||!visible(el)||inside(el,blocked))return;
    if(!shown(el)){highlight(el);return}
    if(game==='psi-clock'&&el.matches('.card,[data-choice]')){
      const card=el.matches('.card');
      if(card)el.click();
      else routeKey('Enter',el);
      const next=card?find('#board [data-choice]'):find('#commit');
      if(next)highlight(next);
      return;
    }
    if(secondary){
      const {x,y}=aimAt(el);
      el.dispatchEvent(new MouseEvent('contextmenu',{clientX:x,clientY:y,button:2,bubbles:true,cancelable:true,view:window}));
      return;
    }
    if(el.matches('select,input[type=range]')){toast(tr('左右で変更　上下で移動','Left / right · change     Up / down · move'));return}
    if(el.matches('textarea,input:not([type]),input[type=text],input[type=email],input[type=search],input[type=url],input[type=tel],input[type=password],input[type=number]')){typeIn(el);return}
    const after=restore(el), before=dialog();
    const ref=notebook&&el.matches('[data-edge],[data-cell]')?(el.hasAttribute('data-edge')?'data-edge':'data-cell'):null;
    const entering=el.matches('#start,#mjQuick,#btnStart,#btnStart2,#btnDoorStart,#fastPlay,#cpuStart,.lv-btn,.combo-btn,#playCPU,#solo');
    if(game==='maze-lab'&&inside(el,'#choices')){
      el.click();hand=false;highlight($('#board'));return
    }
    if(entering)waitRelease=true;
    if(typeof el.click==='function')el.click();
    else{
      const {x,y}=aimAt(el);
      el.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y,bubbles:true,cancelable:true,view:window}));
    }
    if(entering||quiz||!visible(el)||before!==dialog()){
      hand=false;
      requestAnimationFrame(()=>{
        if(cursor||helper||textField)return;
        if(ref&&before===dialog()&&!visible(el)){
          const cell=find('button['+ref+'="'+CSS.escape(el.getAttribute(ref))+'"]');
          if(cell){highlight(cell);return}
        }
        if(!quiz&&before===dialog())after?.();
        if(entering||quiz||!visible(mark)||before!==dialog()){
          const to=preferred();
          if(playing()){
            clear();
            const area=find('#game,#canvas,#court,#board');
            area?.scrollIntoView({block:'nearest',behavior:'instant'});
            if(game==='mole')mole(0,0,false);
          }else if(to&&!(morris&&find('#screen-game.active')))highlight(to);
          else if(!to||morris)clear();
        }
      });
    }else after?.();
  }
  function back(){
    if(helper){panel.close();return}
    if(cursor){toggleCursor();return}
    const d=modal();
    if(d){
      const cancel=find('button[value=cancel],.close,[data-close],[aria-label="閉じる"],#resume-quiz,#cancel,.cancel',d)||
        [...d.querySelectorAll('button')].find(e=>visible(e)&&/^(閉じる|やめて戻る|キャンセル|戻る|続ける|Cancel|Close|Back)$/.test(e.textContent.trim()));
      if(cancel)cancel.click();
      else if(d instanceof HTMLDialogElement){
        if(d.requestClose)d.requestClose();else if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();
      }else send('Escape',true);
      return;
    }
    if(path==='nanpure/play/'&&inside(current(),'#pad')){
      hand=false;highlight(preferred());return;
    }
    if(playing()){releaseKeys();find('#pause')?.click();aim.hidden=true;highlight(preferred());return}
    if(hand){hand=false;clear();if(morris&&find('#screen-game.active')){doc.activeElement?.blur?.();return}if(slide)toast(tr('十字キーで移動','D-pad · move'));else highlight(preferred());return}
    if(childPuzzle&&(path==='four/pb-play.html'||doc.querySelector('body[data-screen="home"]'))){
      window.parent.PareControls?.leave(window.frameElement);
      return;
    }
    if(home){clear();doc.activeElement?.blur?.();window.scrollTo({top:0,behavior:'instant'});return}
    if(morris){send('Escape',true);return}
    if(game==='psi-clock'&&find('#board')){
      routeKey('Escape',body);highlight(find('button.card:not(:disabled)'));return;
    }
    if(quiz&&find('#quit,#recap-quit')){find('#quit,#recap-quit').click();return}
    const menu=find('#back,#top-link,#back-home,#btnBackTitle,#btnBackFromGuide,#btnBackFromUpdates,#toTitle,#close,.back-btn,.to-books, [data-portal],.pare-pair a');
    if(menu){hand=true;highlight(menu);toast(tr('戻る先を選びました。下ボタンで移動','Press the bottom button to go back.'));return}
    doc.activeElement?.blur?.();clear();window.scrollTo({top:0,behavior:'instant'});
  }


  // A virtual pointer, confined to this document. No events go to frames or ads.
  const pointerID=91802;
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const keysHeld=new Set(),padKeys=new Set();
  let captured=null,precise=false,frame=0,prev=0;
  function pointAt(){
    const el=doc.elementFromPoint(cursor.x,cursor.y);
    if(!el||inside(el,blocked)||inside(el,'[hidden]'))return null;
    const s=modal();return s&&!s.contains(el)?null:el;
  }
  function dispatchAt(e,name,x,y,button=0,buttons=0){
    if(!e||inside(e,blocked))return;
    const ptr=name.startsWith('pointer');
    const init={bubbles:true,cancelable:true,composed:true,view:window,clientX:x,clientY:y,
      pointerId:pointerID,isPrimary:true,pointerType:'mouse',detail:ptr?0:1,button,buttons};
    // Simulated pointer events do not register a hardware pointer. Honour local
    // capture requests just for this dispatch and leave native capture alone.
    const undo=[];
    if(ptr)for(let n=e;n&&n!==doc.documentElement;n=n.parentElement){
      for(const key of ['setPointerCapture','hasPointerCapture','releasePointerCapture']){
        const fn=n[key];if(!fn||!Object.isExtensible(n))continue;
        const old=Object.getOwnPropertyDescriptor(n,key);
        if(old&&!old.configurable)continue;
        Object.defineProperty(n,key,{configurable:true,writable:true,value(id){
          if(id!==pointerID)return fn.call(this,id);
          if(key==='hasPointerCapture')return captured===this;
          captured=key==='setPointerCapture'?this:null;
        }});
        undo.push(()=>{if(old)Object.defineProperty(n,key,old);else delete n[key]});
      }
    }
    try{return e.dispatchEvent(ptr?new PointerEvent(name,init):new MouseEvent(name,init))}
    finally{for(const restore of undo)restore()}
  }
  function paint(x,y){
    const p=doc.fullscreenElement||$('dialog[open]');
    if(pop.parentNode!==(p||body))mount();
    aim.hidden=false;aim.style.left=x+'px';aim.style.top=y+'px';
  }
  function aimMove(dx,dy){
    if(!cursor)return;
    cursor.x=clamp(cursor.x+dx,1,innerWidth-1);
    cursor.y=clamp(cursor.y+dy,1,innerHeight-1);
    const {x,y}=cursor;
    if(press&&Math.hypot(x-press.x,y-press.y)>4)press.moved=true;
    paint(x,y);
    const e=captured?.isConnected?captured:pointAt();
    if(e){
      dispatchAt(e,'pointermove',x,y,-1,press?1:0);
      dispatchAt(e,'mousemove',x,y,0,press?1:0);
    }
  }
  function downAt(){
    if(press||!cursor)return;
    const el=pointAt();if(!el)return;
    if(inside(el,'pare-controls')){toggleCursor();help();return}
    const {x,y}=cursor;
    press={el,x,y,moved:false};aim.classList.add('active');
    if(dispatchAt(el,'pointerdown',x,y,0,1)){
      dispatchAt(el,'mousedown',x,y,0,1);
      el.closest('button,select,input,a[href],textarea,[tabindex]')?.focus({preventScroll:true});
    }
  }
  function upAt(cancel=false){
    if(!press)return;
    const a=press,hit=cursor&&pointAt(),{x,y}=cursor||a;
    const e=captured?.isConnected?captured:hit||a.el;
    press=null;aim.classList.remove('active');
    dispatchAt(e,cancel?'pointercancel':'pointerup',x,y);
    if(captured)dispatchAt(captured,'lostpointercapture',x,y);
    captured=null;
    if(cancel||!hit)return;
    dispatchAt(e,'mouseup',x,y);
    if(a.moved||!a.el.isConnected||!hit.isConnected||!(a.el===hit||a.el.contains(hit)||hit.contains(a.el)))return;
    const field=hit.closest(edit);
    if(field&&lastInput==='pad'&&!field.matches('input[type=range],input[type=file],input[type=checkbox],input[type=radio],input[type=button],input[type=submit]')){
      toggleCursor();highlight(field);activate(field);return;
    }
    dispatchAt(hit,'click',x,y);
  }
  function toggleCursor(){
    if(pale)return;
    if(cursor){stop();toast(tr('ポインターを終了しました','Pointer off'),1200);return}
    releaseKeys();mount();hand=false;
    const target=current()||find('svg#board,#board,#grid,canvas,#game');
    const p=target&&shown(target)?aimAt(target):{x:innerWidth/2,y:innerHeight/2};
    cursor={x:clamp(p.x,8,innerWidth-8),y:clamp(p.y,8,innerHeight-8)};
    clear();paint(cursor.x,cursor.y);
    toast(lastInput==='pad'?tr('決定を押しながら移動でドラッグ　上ボタンで終了','Hold bottom to drag · top to exit'):tr('矢印で移動　Enter を押しながらドラッグ　F2 で終了','Arrows · move   Hold Enter · drag   F2 · exit'));
  }
  function keyMotion(t){
    frame=0;
    if(!cursor||!keysHeld.size)return;
    let dx=0,dy=0;
    for(const key of keysHeld){dx+=arrows[key][0];dy+=arrows[key][1]}
    const speed=clamp(t-prev,0,32)*(precise?.065:.46);prev=t;
    if(dx||dy)aimMove(dx*speed,dy*speed);
    frame=requestAnimationFrame(keyMotion);
  }
  function scroll(dx,dy){
    if(!dx&&!dy)return;
    let e=cursor?pointAt():current();
    const s=dialog();
    while(e&&e!==body&&e!==doc.documentElement){
      const css=getComputedStyle(e),a=e.scrollTop,b=e.scrollLeft;
      if(dy&&/scroll|auto/.test(css.overflowY))e.scrollTop+=dy;
      if(dx&&/scroll|auto/.test(css.overflowX))e.scrollLeft+=dx;
      if(a!==e.scrollTop||b!==e.scrollLeft)return;
      e=e.parentElement;
    }
    if(s!==doc && !arcade)s.scrollBy?.({left:dx,top:dy,behavior:'instant'});
    else window.scrollBy({left:dx,top:dy,behavior:'instant'});
  }
  function send(code,down,el=body){
    const key=code==='Space'?' ':code.startsWith('Key')?code.slice(3).toLowerCase():code.startsWith('Digit')?code.slice(5):code;
    const event=new KeyboardEvent(down?'keydown':'keyup',{key,code,bubbles:true,cancelable:true,composed:true});
    simulated.add(event);el.dispatchEvent(event);
  }
  const simulated=new WeakSet();
  function hold(code,flag,el=body){
    if(flag===padKeys.has(code))return;
    if(flag)padKeys.add(code);else padKeys.delete(code);
    send(code,flag,el);
  }
  function releaseKeys(){for(const key of padKeys)hold(key,false)}
  function stop(){
    upAt(true);cursor=null;aim.hidden=true;precise=false;
    keysHeld.clear();releaseKeys();
    if(frame)cancelAnimationFrame(frame);frame=0;
  }
  const playing=()=>arcade && !visible($('#overlay')) && !modal() && !!find('#pause');
  let hole=4;
  function mole(dx,dy,tap){
    const c=$('#board'),r=c.getBoundingClientRect();
    const row=clamp(Math.floor(hole/3)+dy,0,2),col=clamp(hole%3+dx,0,2);hole=row*3+col;
    const x=r.left+(col+.5)*r.width/3,y=r.top+(96+row*150)*r.height/480;
    paint(x,y);
    if(tap){
      dispatchAt(c,'pointerdown',x,y,0,1);dispatchAt(c,'pointerup',x,y);
      aim.classList.add('active');setTimeout(()=>aim.classList.remove('active'),105);
    }
  }
  const dirCode = (dx,dy)=>dx<0?'ArrowLeft':dx>0?'ArrowRight':dy<0?'ArrowUp':'ArrowDown';
  function routeKey(code,el){
    send(code,true,el);send(code,false,el);
  }
  function nativeBoard(){
    if(maze||game==='maze-lab')return find('#board');
    if(morris&&find('#screen-game.active')&&!modal())return body;
    if(slide&&!modal()&&dialog()===doc)return body;
  }
  function directPad(d,edge,dx,dy,step){
    if(edge(9)&&find('#pause')){releaseKeys();$('#pause').click();aim.hidden=true;highlight(preferred());return}
    const gamepadArrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
    if(game==='mole'){if(step||edge(0)||aim.hidden)mole(step?dx:0,step?dy:0,edge(0));return}
    if(game==='pong'&&doc.activeElement!==$('#court'))$('#court').focus({preventScroll:true});
    if(game==='snake'){
      if(step)routeKey(dirCode(dx,dy),body);
    }else if(game==='ochimono'){
      hold('ArrowLeft',dx<0);hold('ArrowRight',dx>0);hold('ArrowDown',dy>0);
      hold('ArrowUp',dy<0||d(0));hold('KeyZ',d(2));hold('Space',d(3));
    }else if(game==='dodge')hold('Space',d(0));
    else{
      hold(gamepadArrows[0],dx<0);hold(gamepadArrows[1],dx>0);
      if(game==='breakout')hold('Space',d(0));
    }
  }


  const take = e => {e.preventDefault();e.stopImmediatePropagation()};
  function helpMove(dx,dy){
    if(!textField){panel.scrollBy({top:dy*78,behavior:'instant'});return}
    const at=layer.activeElement,list=[...panel.querySelectorAll('button')].filter(e=>e.getClientRects().length);
    const next=at?near(list,at,dx,dy):list[0];next?.focus();
  }
  function keyboard(e){
    if(simulated.has(e)||e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return;
    const k=e.key,dir=arrows[k],down=e.type==='keydown',el=e.target;
    if(k==='F8'){take(e);if(down&&!e.repeat)help();return}
    if(helper){
      if(dir&&down){take(e);helpMove(...dir)}
      else if(k==='Escape'){take(e);if(down)panel.close()}
      else e.stopImmediatePropagation();
      return;
    }
    if(el===ui||el===pop){e.stopPropagation();return}
    if(k==='F2'&&!pale){
      take(e);lastInput='key';if(down&&!e.repeat)toggleCursor();return;
    }
    if(cursor){
      if(k==='Shift'){precise=down;return}
      if(k==='Tab'&&down){stop();return}
      if(!dir&&!['Enter',' ','Escape','x','X','PageUp','PageDown'].includes(k))return;
      take(e);lastInput='key';
      if(dir){
        if(!down){keysHeld.delete(k);return}
        if(!e.repeat){
          keysHeld.add(k);
          aimMove(dir[0]*(precise?1:5),dir[1]*(precise?1:5));
          if(!frame){prev=performance.now();frame=requestAnimationFrame(keyMotion)}
        }
      }else if(k==='Enter'||k===' '){if(!down)upAt();else if(!e.repeat)downAt()}
      else if(down&&k==='Escape')toggleCursor();
      else if(down&&k.startsWith('Page'))scroll(0,innerHeight*(k==='PageUp'?-.66:.66));
      else if(down&&!e.repeat&&k.toLowerCase()==='x')dispatchAt(pointAt(),'contextmenu',cursor.x,cursor.y,2);
      return;
    }
    if(!down)return;
    if(k==='Tab'){
      clear();hand=false;
      if(!hot&&!pale){toast(tr('F8 操作案内　F2 ポインター','F8 · controls   F2 · pointer'),2200);hot=true}
      lastInput='key';return;
    }
    if(inside(el,edit))return;
    lastInput='key';
    if(game==='mole'&&playing()&&(dir||/^[1-9]$/.test(k)||k==='Enter'&&(!el.matches('button,a')||!aim.hidden))){
      take(e);if(!dir&&e.repeat)return;
      if(/^[1-9]$/.test(k))hole=Number(k)-1;
      mole(...(dir||[0,0]),!dir);return;
    }
    if(quiz&&!modal()){
      if(dir&&find('#answer-options .choice')){
        take(e);
        const options=[...doc.querySelectorAll('#answer-options .choice')].filter(visible);
        if(!options.includes(el))highlight(options[0]);
        else highlight(near(options,el,...dir)||options[(options.indexOf(el)+dir[0]+dir[1]+options.length)%options.length]);
        return;
      }
      if(k==='Enter'&&(el.id==='verdict'||el.id==='result-title')){
        take(e);if(!e.repeat)(find('#next')||find('#back-home'))?.click();return;
      }
    }
    if((k==='Enter'||k===' ')&&el.matches('[role="gridcell"]')&&path==='puzzles/lee-frage/'){
      take(e);if(!e.repeat){if(e.shiftKey)activate(el,true);else tapCell(el)}return;
    }
    if(k==='Enter'&&e.shiftKey&&game==='minesweeper'&&inside(el,'#board')){
      take(e);if(!e.repeat)activate(el,true);return;
    }
    if(dir&&group(el)){
      const parent=group(el);
      requestAnimationFrame(()=>{
        if(!el.isConnected&&parent.isConnected&&doc.activeElement===body){
          const active=find('button.selected,[aria-selected=true],[tabindex="0"]',parent);
          if(active)highlight(active);
        }
      });
    }
    if((k==='Enter'||k===' ')&&group(el)){
      const after=restore(el);if(after)requestAnimationFrame(after);
    }
  }
  function tapCell(el){
    const p=aimAt(el);dispatchAt(el,'pointerdown',p.x,p.y,0,1);dispatchAt(el,'pointerup',p.x,p.y);
  }
  window.addEventListener('keydown',keyboard,true);
  window.addEventListener('keyup',keyboard,true);
  // Run after the game's own arrows (Sudoku, mazes, Reversi, etc.).
  window.addEventListener('keydown',e=>{
    if(simulated.has(e)||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||!arrows[e.key]||
       cursor||helper||home||morris||pale||arcade||slide||dedicated()||dailyCell(e.target)||inside(e.target,edit))return;
    if(inside(e.target,'#board,#grid,.grid,.board,.pd-grid,.daily-board,.cards,.tubes,.hand,.bt-board,#tools,.pad,.controls,#wells')&&move(...arrows[e.key],true))e.preventDefault();
  });
  doc.addEventListener('focusin',e=>{if(e.target!==mark&&e.target!==pop)clear()});
  doc.addEventListener('pointerdown',e=>{
    if(!e.isTrusted)return;
    lastInput='pointer';clear();hand=false;
    if(!helper)stop();
  },true);
  function pressA(){
    const scope=dialog();
    let at=current();
    if(scope===doc&&(localFrame(at)||parentPuzzle&&visible($('#game'))&&(!at||!hand&&at.matches('[data-sound]')))){
      const frame=localFrame(at)?at:$('#game');
      if(frame.contentWindow?.PareControls){
        frame.scrollIntoView({block:'nearest'});
        frame.contentWindow.focus();
        frame.contentWindow.PareControls.enter();
      }else toast(tr('問題を読み込んでいます。表示されたらもう一度決定してください。','Loading. Press again when the puzzle appears.'));
      return;
    }
    if((game==='four'||game==='nanpure')&&!hand&&(!at||at.matches('.pare-link'))){
      highlight(preferred());return;
    }
    if(!at||!scope.contains(at)||!at.matches(grid)){
      at=preferred();
      if(!at)return;
      highlight(at);
      if(!at.matches('#start,#mjQuick,#btnDoorStart,#fastPlay,#cpuStart,#btnStart,#next,#back-home,#shoot,#resume-quiz'))return;
    }
    if(path==='puzzles/lee-frage/'&&inside(at,'[role=gridcell]'))tapCell(at);
    else if(at.matches('canvas,svg#board'))routeKey('Enter',at);
    else activate(at);
  }
  function boardAction(code){
    const e=nativeBoard();
    if(!e)return;
    if(e!==body&&e!==current())highlight(e);
    if(e===body&&morris&&doc.activeElement?.matches(edit))doc.activeElement.blur();
    routeKey(code,e);
  }
  function nav(dx,dy){
    if(quiz&&find('#answer-options .choice')&&!modal()&&!hand){
      const choices=[...doc.querySelectorAll('#answer-options .choice')].filter(visible);
      const at=current();
      if(!choices.includes(at))highlight(choices[0]);
      else highlight(near(choices,at,dx,dy)||choices[(choices.indexOf(at)+dx+dy+choices.length)%choices.length]);
      return;
    }
    move(dx,dy);
  }
  const btn=(p,i)=>!!p.buttons[i]?.pressed||p.buttons[i]?.value>.55;
  const axis=(p,i)=>Number.isFinite(p.axes[i])?clamp(p.axes[i],-1,1):0;
  let prevPad=[],heldDir='',nextRepeat=0,lastFrame=0,scheduled=false;
  function padStatus(active){
    if(home&&$('#pad-help'))$('#pad-help').hidden=!active;
    if(!active){stop();clear();padIndex=null;heldDir='';prevPad=[];hand=false;waitRelease=false;return}
    if(!lastInput)lastInput='pad';
    if(pale)return;
    toast(tr('下で決定　右で戻る　Select で操作案内','Bottom · select    Right · back    Select · help'));
    if(!hand&&!playing()&&!dedicated()&&!helper&&!cursor&&!doc.activeElement.matches(edit)){
      highlight(preferred(),true);
      if(game==='nanpure'||game==='four')setTimeout(()=>{
        if(!hand&&padIndex!==null&&!helper&&!cursor&&lastInput==='pad'&&(!visible(mark)||mark.matches('.pare-link')))highlight(preferred());
      },550);
    }
  }
  function padFrame(p,t){
    const d=i=>btn(p,i),a=axis(p,0),b=axis(p,1),rx=axis(p,2),ry=axis(p,3);
    const elapsed=clamp(t-lastFrame,1,36);
    lastFrame=t;
    const now=Array.from({length:16},(_,i)=>d(i));
    const before=prevPad,edge=i=>now[i]&&!before[i];prevPad=now;
    if(p.index!==padIndex){padIndex=p.index;padStatus(true);return}
    let dx=Number(d(15))-Number(d(14)),dy=Number(d(13))-Number(d(12));
    if(!dx&&!dy&&Math.max(Math.abs(a),Math.abs(b))>.52){
      if(Math.abs(a)>Math.abs(b))dx=Math.sign(a);else dy=Math.sign(b);
    }
    const dir=dx||dy?dirCode(dx,dy):'', newDir=dir&&dir!==heldDir;
    const step=dir&&(newDir||t>=nextRepeat);
    if(step)nextRepeat=t+(newDir?340:120);
    heldDir=dir;
    const scrollAxis=v=>Math.abs(v)<.26?0:v*elapsed*.84;
    const sx=scrollAxis(rx),sy=scrollAxis(ry);
    if(waitRelease&&!d(0)&&!d(9))waitRelease=false;
    if(!dir&&!sx&&!sy&&!now.some(Boolean)&&!before.some(Boolean)&&!padKeys.size&&(!cursor||Math.max(Math.abs(a),Math.abs(b))<=.18))return;
    lastInput='pad';
    if(helper){
      if(edge(1)||edge(8)){panel.close();return}
      if(step)helpMove(dx,dy);
      if(sy)panel.scrollTop+=sy;
      if(edge(0))(layer.activeElement||close)?.click();
      return;
    }
    if(pale)return;
    if(waitRelease)return;
    if(edge(8)){help();return}
    if(sx||sy)scroll(sx,sy);
    if(edge(3)&&!(game==='ochimono'&&playing()&&!cursor)){toggleCursor();return}
    if(cursor){
      const ratio=d(4)?.08:.54;
      const velocity=v=>Math.abs(v)>.18?Math.sign(v)*Math.pow((Math.abs(v)-.18)/.82,1.4):0;
      const vx=d(14)||d(15)?dx:velocity(a),vy=d(12)||d(13)?dy:velocity(b);
      if(edge(1)){toggleCursor();return}
      if(vx||vy)aimMove(vx*elapsed*ratio,vy*elapsed*ratio);
      if(edge(0))downAt();
      if(before[0]&&!d(0))upAt();
      if(edge(2))dispatchAt(pointAt(),'contextmenu',cursor.x,cursor.y,2);
      return;
    }
    if(edge(4)||edge(5)){traverse(edge(5)?1:-1);return}
    if(game==='simon'&&!hand&&find('#pause')&&!modal()){
      const pad=find('.pad'), at=current(), pause=$('#pause');
      if(edge(9)||edge(1)){pause.click();highlight(preferred());return}
      if(!pad){
        if(edge(0)&&pause.textContent.trim()==='再開')pause.click();
        return;
      }
      const base=at?.matches('.pad')?at:pad;
      const next=step?near([...doc.querySelectorAll('.pad')],base,dx,dy):null;
      if(next||at!==base)highlight(next||base);
      if(edge(0))activate(next||base);
      return;
    }
    if(arcade&&playing()&&!hand){
      if(edge(1)){back();return}
      directPad(d,edge,dx,dy,game==='snake'?newDir:step);return;
    }
    if(fire&&current()?.id==='shoot'&&!modal()){
      hold('Space',d(0),current());
      if(d(0)||before[0])return;
    }else releaseKeys();
    if(dedicated()&&!hand)return;
    if(edge(1)){back();return}
    if(turnBoard&&!hand&&!modal()&&!find('#home,#goHome')){
      const playable=preferred();
      if(!playable)return;
      if(!visible(mark)||!inside(mark,'#board,#outcome,#resultOverlay')){
        highlight(playable);
        if(!step)return;
      }
    }
    if(!hand&&(game==='weko'||game==='psi-clock')&&!modal()&&
       !find('#playCPU,#solo')&&!preferred()&&find('#wells,#board'))return;
    if(!hand&&nativeBoard()){
      if(game==='maze-lab'&&edge(0)){traverse(1);return}
      if(step&&(!slide||newDir||game==='sokoban'))boardAction(dir);
      if(edge(0)){
        if(slide)traverse(1);
        else boardAction('Enter');
      }
      return;
    }
    if(edge(9)&&find('#start')){highlight($('#start'));activate($('#start'));return}
    if(step)nav(dx,dy);
    if(edge(0))pressA();
    if(edge(2)){
      if(quiz&&find('#next'))activate($('#next'));
      else if(current())activate(current(),true);
    }
  }
  function schedule(){
    if(scheduled||doc.hidden||!navigator.getGamepads)return;
    scheduled=true;requestAnimationFrame(poll);
  }
  function poll(now){
    scheduled=false;
    if(doc.hidden||!doc.hasFocus()||localFrame(doc.activeElement))return;
    let list;
    try{list=Array.from(navigator.getGamepads()||[]).filter(g=>g&&g.connected!==false)}
    catch{if(padIndex!==null)padStatus(false);return}
    const p=list.find(g=>g.index===padIndex)||list[0];
    if(!p){if(padIndex!==null)padStatus(false);return}
    schedule();padFrame(p,now);
  }
  function reset(){padStatus(false);if(helper)panel.close()}
  window.addEventListener('gamepadconnected',schedule);
  window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===padIndex)reset();schedule()});
  window.addEventListener('blur',reset);
  window.addEventListener('focus',schedule);
  window.addEventListener('pageshow',schedule);
  window.addEventListener('pagehide',reset);
  doc.addEventListener('visibilitychange',()=>doc.hidden?reset():schedule());
  doc.addEventListener('fullscreenchange',mount);
  window.addEventListener('resize',()=>{if(cursor)aimMove(0,0)});
  const watch={
    'simon':'main','weko':'#wells','mahjong-solitaire':'#board','tube-sort':'#board',
    'samegame':'#board','psi-clock':'#clicks','mahjong':'#hand','slitherlink':'#board',
    'four':'main','nanpure':'main'
  };
  const puzzles=path==='nanpure/play/'||path==='puzzles/wado/'||path==='puzzles/crossword/'||path.endsWith('/notebook/wado-play.html');
  if(turnBoard||watch[game]||puzzles){
    const target=turnBoard?$('#board'):puzzles?$('main')||body:$(watch[game])||body;
    if(target){
      let pending=false;
      new MutationObserver(()=>{
        if(pending||lastInput!=='pad'||hand||cursor||helper||padIndex===null)return;
        pending=true;
        requestAnimationFrame(()=>{
          pending=false;
          if(hand||cursor||helper||lastInput!=='pad'||modal())return;
          const focus=preferred();
          if(path==='nanpure/play/'&&inside(current(),'#pad'))return;
          if(path==='nanpure/play/'&&focus&&mark?.closest('#about-fold')&&focus.closest('#kind-list')){highlight(focus);return}
          if(game==='simon'&&focus?.matches('.pad')&&mark?.id==='pause'){highlight(focus);return}
          if(!visible(mark)||game==='slitherlink'&&mark?.id==='help'||game==='four'&&mark?.matches('.pare-link')||game==='mahjong'&&mark?.matches('.t.off'))highlight(focus);
        });
      }).observe(target,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','aria-disabled','hidden']});
    }
  }
  if(childPuzzle&&path==='four/pb-play.html'&&$('#board')){
    const ready=new MutationObserver(()=>{
      const first=find('#board [role=button]');
      if(!first)return;
      ready.disconnect();
      if(doc.hasFocus()&&lastInput==='pad'&&!hand&&!cursor&&!helper)highlight(first);
    });
    ready.observe($('#board'),{childList:true});
  }
  if(parentPuzzle){
    const iframe=$('#game');
    if(iframe)new MutationObserver(()=>{
      if(visible(iframe)&&!hand&&lastInput==='pad'&&!cursor&&!helper)highlight(iframe,false);
    }).observe(iframe,{attributes:true,attributeFilter:['hidden']});
  }
  if(game==='mole'){
    $('#pause')?.addEventListener('click',()=>aim.hidden=true);
    doc.addEventListener('scroll',()=>{if(!cursor&&!aim.hidden&&playing())mole(0,0,false)},{passive:true});
  }
  schedule();
})();
