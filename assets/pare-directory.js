// Arrow navigation is scoped to the directory. The daily puzzle has its own keys.
(() => {
  'use strict';
  const selector = 'a.strategy-entry[href], .find-games a[href], a.game-card[href]';
  const cards = () => [...document.querySelectorAll(selector)].filter(a => !a.hidden && a.getClientRects().length);
  let current = null, padIndex = null, scheduled = false;
  let held = '', nextStep = 0, acceptHeld = false, backHeld = false;
  const note = document.getElementById('pad-help');

  function clear() {
    current?.classList.remove('gp-focus');
    current = null;
  }
  function select(card, keyboard) {
    if (!card) return;
    clear();
    current = card;
    current.classList.add('gp-focus');
    if (keyboard || document.activeElement.matches(selector)) current.focus({preventScroll:true});
    const r = current.getBoundingClientRect();
    if (r.top < 10 || r.bottom > innerHeight-10) {
      current.scrollIntoView({block:r.height>innerHeight-20?'start':'center',inline:'nearest',behavior:'instant'});
    }
  }
  function move(from, direction, keyboard=false) {
    const list = cards();
    if (!list.length) return;
    if (!list.includes(from)) { select(list.find(a=>a.matches('.game-card')) || list[0],keyboard); return; }
    // A full-width link, an incomplete row and a right-to-left layout all
    // need the live coordinates rather than a fixed number of columns.
    const r = from.getBoundingClientRect(), x = (r.left+r.right)/2;
    let target, best = Infinity;
    for (const a of list) {
      if (a===from) continue;
      const t = a.getBoundingClientRect(), dx = (t.left+t.right)/2-x;
      const sameRow = Math.min(t.bottom,r.bottom) - Math.max(t.top,r.top) > 12;
      let score;
      if (direction==='Left' || direction==='Right') {
        if (!sameRow || (direction==='Left' ? dx>=0 : dx<=0)) continue;
        score = Math.abs(dx);
      } else {
        if (sameRow || (direction==='Up' ? t.top>=r.top : t.top<=r.top)) continue;
        const gap = direction==='Up' ? r.top-t.bottom : t.top-r.bottom;
        const fullRow = a.matches('.find-games a') || from.matches('.find-games a');
        score = Math.max(0,gap)*4 + (fullRow ? 0 : Math.abs(dx));
      }
      if (score < best) { best=score; target=a; }
    }
    select(target || from,keyboard);
  }
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key==='Tab') { clear(); return; }
    if (!e.target.matches(selector) || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
    e.preventDefault();
    move(e.target, e.key.slice(5), true);
  });
  document.addEventListener('pointerdown', clear, true);
  document.addEventListener('focusin', e => { if(e.target!==current) clear(); });
  function readPad() {
    try {
      const pads = navigator.getGamepads?.();
      if (pads) return [...pads].find(p=>p && p.connected!==false);
    } catch (_) { /* Disabled by the embedding browser. Links still work. */ }
  }
  const down = (p,i) => p.buttons[i]?.pressed || p.buttons[i]?.value > .5;
  function schedule() {
    if (scheduled || document.hidden) return;
    scheduled=true;
    requestAnimationFrame(poll);
  }
  function poll(now) {
    scheduled=false;
    if (document.hidden) return;
    if (window.PareControls) return;
    const p=readPad();
    if (!p) {
      if (padIndex!==null) clear();
      padIndex=null;
      if (note) note.hidden=true;
      return;
    }
    schedule();
    const accept = down(p,0), back = down(p,1);
    if (padIndex!==p.index) {
      padIndex=p.index;
      acceptHeld=accept; backHeld=back; held='';
      if (note) note.hidden=false;
    }
    const x=p.axes[0]||0, y=p.axes[1]||0, rightY=p.axes[3]||0;
    const direction = down(p,12)?'Up':down(p,13)?'Down':down(p,14)?'Left':down(p,15)?'Right':
      Math.max(Math.abs(x),Math.abs(y))<.5?'':Math.abs(x)>Math.abs(y)?(x<0?'Left':'Right'):(y<0?'Up':'Down');
    if (back && !backHeld) {
      clear();
      if (document.activeElement.matches(selector)) document.activeElement.blur();
      window.scrollTo({top:0,behavior:'instant'});
    } else if (accept && !acceptHeld) {
      const r = current?.getBoundingClientRect();
      if (!r) move(null, 'Select');
      else if (r.bottom<8 || r.top>=innerHeight-8) select(current);
      else current.click();
    } else if (direction && (direction!==held || now>=nextStep)) {
      move(current || document.activeElement, direction);
      nextStep=now+(direction===held?200:400);
    } else if (!direction && Math.abs(rightY)>.25) {
      window.scrollBy({top:rightY*10,behavior:'instant'});
    }
    held=direction;
    backHeld=back; acceptHeld=accept;
  }
  window.addEventListener('gamepadconnected',schedule);
  window.addEventListener('gamepaddisconnected',schedule);
  window.addEventListener('pageshow',schedule);
  window.addEventListener('resize',()=>{ if(current) select(current); });
  document.addEventListener('visibilitychange',()=>{ padIndex=null; held=''; schedule(); });
  schedule();
})();
