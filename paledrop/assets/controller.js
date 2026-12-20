// Standard Gamepad button numbers. Other layouts can be rebound by pressing a button.
window.makeController=function makeController(api){
  const defaults={left:14,right:15,soft:13,hard:12,cw:0,ccw:2,hold:4};
  const labels=['A / ×','B / ○','X / □','Y / △','L1','R1','L2','R2','Select','Start','L3','R3','↑','↓','←','→','Home'];
  const label=i=>labels[i]||'ボタン '+i;
  let map={...defaults},listening='',last=new Set(),held=new Set(),activeIndex=-1,detected='',nextMove=0;
  try{
    const saved=JSON.parse(api.get('pad'));
    if(api.actions.every(a=>Number.isInteger(saved[a])&&saved[a]>=0&&saved[a]!==9)&&new Set(Object.values(saved)).size===7)map=saved;
  }catch{}
  const padList=()=>{try{return Array.from(navigator.getGamepads?.()||[]).filter(g=>g&&g.connected!==false)}catch{return []}};
  function reset(){map={...defaults};listening='';api.set('pad',JSON.stringify(map));refresh()}
  function refresh(){
    const panel=api.modal.querySelector('.controller');if(!panel)return;
    panel.querySelector('p').textContent=listening?'割り当てるボタンを押してください。Start でキャンセル':detected?'接続中　'+detected:!navigator.getGamepads?'この環境では利用できません':'接続後、コントローラーのボタンを押してください';
    for(const b of panel.querySelectorAll('[data-pad]')){
      const a=b.dataset.pad;b.querySelector('kbd').textContent=listening===a?'入力待ち':label(map[a]);
      b.classList.toggle('listen',listening===a);
    }
  }
  function settings(config){
    listening='';
    const panel=document.createElement('div');panel.className='controller';
    panel.innerHTML='<strong>コントローラー</strong><p></p><div class="pad-binds">'+api.actions.map(a=>'<button class="assign" data-pad="'+a+'">'+api.names[a]+'<kbd></kbd></button>').join('')+'<button class="assign" data-default>初期配置に戻す</button></div><p>メニューは十字キーで移動、下ボタン（A / ×）で決定、右ボタン（B / ○）で戻ります。左スティックは左右移動・下で落下。Start は一時停止／戻る。観戦は左右で切替、A で拡大、B で全員、X で比較、Y で自動。表記は標準配置です。</p>';
    config.prepend(panel);
    panel.querySelector('[data-default]').onclick=reset;
    for(const b of panel.querySelectorAll('[data-pad]'))b.onclick=()=>{listening=listening===b.dataset.pad?'':b.dataset.pad;refresh()};
    refresh();
  }
  function release(){for(const a of held)api.release(a);held.clear()}
  function disconnect(){
    release();activeIndex=-1;detected='';last.clear();refresh();
    if(api.playing()&&['solo','cpu'].includes(api.mode()))api.escape();
  }
  function menu(k){
    const parent=api.modal.childElementCount?api.modal:api.root.querySelector('.p-cover')||api.root;
    const items=[...parent.querySelectorAll('button:not(:disabled),input,select')].filter(b=>b.getClientRects().length&&!b.closest('[inert]')&&!b.hasAttribute('data-touch'));
    const focused=items.includes(document.activeElement)?document.activeElement:null;
    const first=parent.querySelector('[data-do=solo],.gold,[data-p=start]:not(:disabled),[data-p=create],[data-p=close],[data-p=demo]')||items[0];
    if(k===1||k===9){api.escape();return}
    if(k>=12&&k<=15&&focused&&!focused.matches('select,input[type=range]')){
      const dx=k===14?-1:k===15?1:0,dy=k===12?-1:k===13?1:0;
      const bounds=focused.getBoundingClientRect();
      let next,best=Infinity;
      for(const button of items){
        const r=button.getBoundingClientRect();
        const x=(r.left+r.right-bounds.left-bounds.right)/2;
        const y=(r.top+r.bottom-bounds.top-bounds.bottom)/2;
        const along=x*dx+y*dy,off=Math.abs(x*dy+y*dx);
        if(along<4)continue;
        if(along+off*2<best){best=along+off*2;next=button}
      }
      if(next){next.focus();return}
    }
    if(k===0){
      const b=focused||first;
      if(!b)return;
      if(b.dataset.do)api.act(b.dataset.do);
      else{b.focus();b.click()}
      return;
    }
    if(k<12||k>15)return;
    const dir=k===12||k===14?-1:1;
    if(focused && k>=14 && (focused.tagName==='SELECT'||focused.type==='range')){
      if(focused.tagName==='SELECT')focused.selectedIndex=Math.max(0,Math.min(focused.length-1,focused.selectedIndex+dir));
      else if(dir<0)focused.stepDown();else focused.stepUp();
      for(const name of ['input','change'])focused.dispatchEvent(new Event(name,{bubbles:true}));
      return;
    }
    (focused?items[(items.indexOf(focused)+items.length+dir)%items.length]:first)?.focus();
  }
  function poll(t){
    requestAnimationFrame(poll);
    if(document.hidden||!document.hasFocus()){release();last.clear();return}
    const pads=padList();
    const gp=pads.find(g=>g.index===activeIndex)||pads.find(g=>g.buttons.some(b=>b.pressed))||pads[0];
    if(!gp){if(activeIndex>=0)disconnect();return}
    if(gp.index!==activeIndex){release();last.clear();activeIndex=gp.index;
      if(!api.playing()&&!api.watching()&&!api.modal.childElementCount){
        api.root.querySelector('[data-do=solo]:not(:disabled)')?.focus({preventScroll:true});
      }
      detected=gp.id||'Gamepad';refresh()}
    const down=new Set();
    gp.buttons.forEach((b,i)=>{if(b.pressed||b.value>.55)down.add(i)});
    const x=gp.axes[0]||0,y=gp.axes[1]||0;
    if(window.PareControls?.busy()){
      release();last=down;nextMove=t+320;return;
    }
    if(!api.modal.querySelector('.controller'))listening='';
    if(!listening&&!api.playing()&&!api.watching()&&down.has(8)&&!last.has(8)&&window.PareControls?.showHelp){
      release();last=down;window.PareControls.showHelp();return;
    }
    const raw=[...down].find(k=>!last.has(k));
    if(listening){
      if(raw!==undefined){
        if(raw!==9 && raw!==16){
          const duplicate=api.actions.find(a=>map[a]===raw);
          if(duplicate)map[duplicate]=map[listening];
          map[listening]=raw;api.set('pad',JSON.stringify(map));
        }
        listening='';refresh();
      }
      last=down;return;
    }
    const stick=new Set();
    if(x<-.58)stick.add(14);if(x>.58)stick.add(15);
    if(y>.62)stick.add(13);
    if(!api.playing()&&y<-.62)stick.add(12);
    const all=new Set([...down,...stick]);
    const pressed=[...all].filter(k=>!last.has(k));
    const prev=last;last=all;
    if((api.mode()==='cpu'||api.mode()==='duel')&&!api.playing()&&!api.menu()){
      release();if(pressed.includes(9))api.escape();return;
    }
    if(api.playing()){
      if(pressed.includes(9)){release();api.escape();return}
      const actions=new Set(api.actions.filter(a=>down.has(map[a])));
      if(stick.has(14))actions.add('left');
      if(stick.has(15))actions.add('right');
      if(stick.has(13))actions.add('soft');
      for(const a of held)if(!actions.has(a)){api.release(a);held.delete(a)}
      for(const a of actions)if(!held.has(a) && (!prev.has(map[a])||stick.has(defaults[a]))){
        held.add(a);api.press(a);
      }
      return;
    }
    release();
    if(api.watching()){
      for(const k of pressed){
        const fn={0:'one',1:'all',2:'two',3:'auto',4:'prev',5:'next',14:'prev',15:'next'}[k];
        if(fn)api.watchKey(fn);else if(k===9)api.escape();
      }
      return;
    }
    if(api.mode()==='party'&&api.root.dataset.party==='play'&&!api.root.querySelector('.p-cover')){
      if(pressed.includes(9))api.escape();return;
    }
    const arrow=[...all].find(k=>k>=12&&k<=15);
    if(pressed.length){menu(pressed[0]);nextMove=t+360}
    else if(arrow!==undefined&&t>=nextMove){menu(arrow);nextMove=t+115}
  }
  window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===activeIndex)disconnect()});
  window.addEventListener('blur',()=>{release();last.clear()});
  requestAnimationFrame(poll);
  return {settings,reset};
};
