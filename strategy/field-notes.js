// Exercises run independently of the game, without storage, timers or network requests.
(() => {
  const css = `
    :host{display:block;min-width:0;max-width:100%;margin:12px auto 18px;isolation:isolate;color-scheme:light}
    *{box-sizing:border-box}
    section,.compact{color:#1b2141;background:#f3f3ff;font:500 15px/1.65 system-ui,sans-serif;letter-spacing:normal;
      text-align:left;overflow-wrap:anywhere;white-space:normal;border-radius:16px}
    .compact{border:1px solid #d2d3f5}
    .toggle{background:transparent;border:0;width:100%;text-align:left;cursor:pointer;padding:11px 13px;color:#4839b7;font-weight:750}
    section{padding:clamp(10px,3vw,18px)}
    p{margin:0 0 12px;font-weight:700}
    button{font:inherit;font-weight:700;border:1px solid #b9bce5;color:#392a96;background:white;min-height:44px;
      padding:6px 12px;border-radius:11px;cursor:pointer;touch-action:manipulation;max-width:100%}
    :focus-visible{outline:3px solid #5440df;outline-offset:2px}
    .grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,48px));gap:4px;justify-content:center;margin:12px auto}
    .grid>*{display:grid;place-items:center;font-size:18px;font-weight:750;min-width:0;min-height:42px;padding:0}
    span{background:#e1e4fc;border-radius:8px}
    .dark{color:#fff;background:#2a3056}
    .mark{background:#ffdf90;color:#372516}
    .buttons,.tools{display:flex;flex-wrap:wrap;gap:8px}
    .buttons button{flex:1 1 auto}
    .tools{margin-top:8px}
    .tools button{background:transparent;border:0;font-size:14px;text-decoration:underline;text-underline-offset:4px}
    button.ok{background:#186858;color:white;border-color:#186858}
    button.miss{border:2px dashed #9f3b19;color:#903517;background:#fff1df}
    output{display:block;background:white;border-radius:10px;padding:10px 12px;margin-top:12px;font-size:14px}
    output.done{color:#125343;background:#daf6e9}
    small{display:block;font-size:13px;color:#565c80}
    @media(hover:hover){button:hover{box-shadow:inset 0 0 0 2px #7663ec;border-radius:10px}}
  `;
  function mount(host) {
    if (host.shadowRoot) return;
    const {rows, prompt, answer, choices, hint, why} = JSON.parse(host.dataset.fieldNote);
    const node = (parent, tag, label='', cls='') => {
      const el = document.createElement(tag);
      if (tag==='button') el.type='button';
      el.className=cls;
      el.textContent=label;
      parent.append(el);
      return el;
    };
    const root = host.attachShadow({mode:'open'});
    node(root,'style',css);
    for (const type of ['click','pointerdown','pointerup','touchstart','touchend','keydown','keyup','keypress']) {
      root.addEventListener(type,e=>{ if(e.key!=='Escape') e.stopPropagation(); });
    }
    const box = host.hasAttribute('data-compact') ? node(root,'div','','compact') : root;
    const toggle = box!==root ? node(box,'button','この場で例題を試す','toggle') : null;
    const area = node(box,'section');
    if(toggle) {
      area.id='practice';
      area.hidden=true;
      toggle.setAttribute('aria-controls',area.id);
      toggle.setAttribute('aria-expanded','false');
      toggle.onclick=()=>{
        area.hidden=!area.hidden;
        toggle.setAttribute('aria-expanded',String(!area.hidden));
        toggle.textContent=area.hidden?'この場で例題を試す':'例題を閉じる';
      };
    }
    node(area,'p',prompt);
    const many = answer.length>1;
    const guide = choices.length ? '答えを選ぼう' : '図のマスを押そう';
    node(area,'small',guide + (many ? '　全'+answer.length+'手' : ''));
    const grid = node(area,'div','','grid');
    const width = rows[0].length;
    grid.style.setProperty('--cols',width);
    const labels=[], buttons=[];
    const cells = rows.join('').split('');
    const make = (parent,value,i,cell) => {
      const control = !cell || !choices.length;
      const el = node(parent,control?'button':'span',value,
        value==='■'?'dark':'？◎★'.includes(value)?'mark':'');
      if (!control) return;
      const position = (1+Math.floor(i/width))+'行'+(i%width+1)+'列';
      if(cell) el.setAttribute('aria-label',position+' '+value);
      labels.push(cell && (value==='・'||cells.indexOf(value)!==cells.lastIndexOf(value)) ? position : value);
      buttons.push(el);
      el.onclick=()=>pick(i+1);
    };
    cells.forEach((v,i)=>make(grid,v,i,true));
    if(choices.length){
      const group=node(area,'div','','buttons');
      choices.forEach((v,i)=>make(group,v,i,false));
    }
    const status=node(area,'output');
    status.setAttribute('aria-live','polite');
    const tools=node(area,'div','','tools');
    const clue=node(tools,'button','ヒント');
    const reveal=node(tools,'button','答えを見る');
    const again=node(tools,'button','やり直す');
    let step=0;
    const trail=()=>answer.slice(0,step).map(n=>labels[n-1]).join(' → ');
    function finish(prefix) {
      step=answer.length;
      status.className='done';
      status.textContent=prefix+'　'+trail()+'。'+why;
      for(const b of buttons) b.classList.remove('miss');
      answer.forEach(n=>buttons[n-1].classList.add('ok'));
    }
    function pick(n) {
      if(step===answer.length) return;
      buttons.forEach(b=>b.classList.remove('miss'));
      if(n!==answer[step]){
        buttons[n-1].classList.add('miss');
        status.textContent=(step?trail()+' の次の':'')+'「'+labels[n-1]+'」をもう一度考えよう。'+hint;
        return;
      }
      buttons[n-1].classList.add('ok');
      step++;
      if(step===answer.length) finish('正解！');
      else status.textContent=trail()+'　ここまで正解。次は'+(step+1)+'手目。';
    }
    clue.onclick=()=>{if(step<answer.length)status.textContent=(step?trail()+'　':'')+hint};
    reveal.onclick=()=>finish('解き方');
    again.onclick=()=>{
      step=0;
      buttons.forEach(b=>b.classList.remove('miss','ok'));
      status.className='';
      status.textContent='最初からもう一度。'+guide+'。';
    };
    status.textContent='迷ったらヒントを開けます。';
  }
  document.querySelectorAll('[data-field-note]').forEach(mount);
})();
