(() => {
  const byId = id => document.getElementById(id);
  const board = byId('board'), cells = [...board.children];
  const labels = cells.map(c => c.textContent), styles = cells.map(c => c.className.replace('here',''));
  const choices = [...byId('choices').children];
  const modes = [
    ['square', 2, '上下左右へ一歩ずつ。いちばん少ない手数で「終」へ。'],
    ['ice', 4, '壁か端まで滑ります。「終」の上で止まってください。'],
    ['warp', 2, 'Aに入るともう一方のAへ。下からでも2手で着ける？'],
    ['treasure', 14, '宝を2個集めてから「終」へ。どちらを先に取る？']
  ];
  let mode, history;
  function draw(message = '') {
    const {pos, loot} = history.at(-1);
    const count = history.length - 1;
    cells.forEach((c,i) => {
      c.textContent = labels[i];
      c.className = styles[i];
      if (history.some(step => step.pos === i)) c.classList.add('trail');
      if (mode === 2 && (i === 5 || i === 3)) c.textContent = 'A';
      if (mode === 3 && ((i === 20 && !(loot & 1)) || (i === 14 && !(loot & 2)))) c.textContent = '宝';
      if (['A','宝'].includes(c.textContent)) c.classList.add('special');
      if (pos === i) c.classList.add('here');
    });
    const at = Math.floor(pos/5)+1+'行'+(pos%5+1)+'列';
    if (pos === 2) message = won() ? 'クリア！'+(count === modes[mode][1] ? '最短です。' : '最短は'+modes[mode][1]+'手。') : 'まだ宝が残っています。';
    const score = mode === 3 ? '　宝'+[0,1,1,2][loot]+'/2' : '';
    byId('status').textContent = count+'手　'+at+score+'　'+message;
  }
  function start(i) {
    mode = i;
    history = [{pos:0,loot:0}];
    choices.forEach((b,k) => b.setAttribute('aria-pressed',String(i===k)));
    byId('hint').href = '#'+modes[i][0];
    byId('rule').textContent = modes[i][2];
    draw();
  }
  function won() {
    const {pos,loot} = history.at(-1);
    return pos === 2 && (mode !== 3 || loot === 3);
  }
  function move(d) {
    if (won()) return;
    let {pos,loot} = history.at(-1);
    let msg = '';
    do {
      const next = pos+d;
      if (!cells[next] || styles[next] === 'wall' || Math.abs(next%5-pos%5)>1) break;
      pos = next;
      if (mode === 1 && pos === 2) msg = '「終」を通り過ぎました。';
    } while (mode === 1);
    if (pos === history.at(-1).pos) return draw('こちらは壁です。');
    if (mode === 2 && (pos === 3 || pos === 5)) {
      pos = 8-pos;
      msg = 'AからAへ移動！';
    }
    if (mode === 3) loot |= pos === 20 ? 1 : pos === 14 ? 2 : 0;
    history.push({pos, loot});
    draw(msg);
  }
  choices.forEach((b,i) => b.onclick = () => start(i));
  const dirs = [-5,-1,5,1];
  [...byId('pad').children].forEach((b,i) => b.onclick = () => move(dirs[i]));
  byId('undo').onclick = () => { if(history.length > 1) history.pop(); draw(); };
  byId('reset').onclick = () => start(mode);
  document.addEventListener('keydown', e => {
    const i = ['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].indexOf(e.key);
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey || board.getBoundingClientRect().bottom < 0) return;
    e.preventDefault();
    move(dirs[i]);
  });
  start(0);
  byId('choices').hidden = byId('controls').hidden = false;
})();
