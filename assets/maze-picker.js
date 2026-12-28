// Keep the normal category links usable if JavaScript is unavailable.
(() => {
  'use strict';
  const list = document.querySelector('#kind-list');
  if (!list) return;
  const catalog = document.body.dataset.game === 'maze-book';
  const shapes = {
    square:'正方形', wide:'横長', tall:'縦長', circle:'円',
    ellipse:'楕円', triangle:'三角形', hexagon:'六角形', star:'星',
    heart:'ハート', cross:'十字', donut:'ドーナツ', L:'L字'
  };
  const rules = {
    square:'緑の「始」から金色の「終」へ。壁の切れ目を通って上下左右に進みます。',
    radial:'外側の「始」から輪に沿って進みます。壁の切れ目を通って中心の「終」を目指します。',
    hex:'六角形の辺を挟んだ隣のマスへ進みます。壁の切れ目を探して「終」へ。',
    triangle:'辺を挟んだ隣の三角形に進みます。角だけが触れるマスへは移れません。',
    amidakuji:'上の番号を選んで下へ進みます。横棒があれば必ず渡って金色の「当」を目指します。',
    number:'「1」からスタート。壁のない隣のマスへ数字が1ずつ増えるように進みます。',
    dots:'細い線でつながった点を1、2、3の順になぞって「終」へ進みます。',
    dark:'見えるのは自分の近くと通った道だけ。少しずつ道を探して「終」を目指します。',
    key:'鍵を拾うと同じ文字の扉を通れます。一度拾った鍵は何度でも使えます。',
    warp:'同じ印のマスへワープします。移動先から道をたどって「終」を目指します。',
    arrow:'矢印のあるマスではその向きにだけ進めます。出口までの向きに注意しましょう。',
    break:'ひびの入った壁を壊して進めます。壊せる回数には限りがあります。',
    ice:'滑り出すと壁に当たるまで止まりません。「終」の上でぴったり止まればクリアです。',
    treasure:'道にある宝をすべて拾ってから「終」に向かいます。拾った数は盤面の上に出ます。',
    timed:'最初の一歩でカウントダウンが始まります。時間内に「終」を目指します。'
  };
  const sizes = ['とても小さい','小さい','ふつう','大きい','とても大きい'];
  const levels = ['やさしい','ふつう','難しい','とても難しい','マスター'];
  const hasShapes = kind => !['radial','hex','triangle','amidakuji'].includes(kind);
  function sizeLabel(kind,i) {
    const side = [10,15,20,30,40][i];
    const count = [5,8,12,16,20][i];
    const units = {radial:count+'輪',amidakuji:count+'本',hex:'一辺 '+[6,9,12,18,24][i]+'マス',triangle:'一辺 '+side+'マス'};
    return sizes[i]+'（'+(units[kind] || side+'×'+side+'基準')+'）';
  }
  function element(tag,cls,text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function enlarge(button,label) {
    const dialog = element('dialog','maze-zoom');
    const head = element('div','maze-zoom-head');
    const close = element('button','maze-close','閉じる');
    close.type = 'button';
    head.append(element('strong','',label),close);
    const image = element('div', 'maze-art');
    image.append(button.querySelector('svg').cloneNode(true));
    dialog.dataset.kind = button.dataset.kind;
    dialog.setAttribute('aria-label',label+'の拡大表示');
    dialog.append(head,image);
    close.onclick = () => dialog.close();
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
    dialog.onclose = () => { dialog.remove(); button.focus({preventScroll:true}); };
    document.body.append(dialog);
    dialog.showModal();
  }

  // Load only the opened kind. These fixed examples do not start a game or reveal today's route.
  function addPreview(body,kind,name) {
    const area = element('div','maze-example');
    const art = element('button','maze-art');
    art.type = 'button';
    art.dataset.kind = kind;
    art.setAttribute('aria-haspopup','dialog');
    art.disabled = true;
    const caption = element('strong','maze-caption');
    caption.setAttribute('aria-live','polite');
    const info = element('div','maze-copy');
    const hint = element('span','maze-enlarge','拡大する');
    const graphic = element('span','maze-picture','読み込み中…');
    art.append(graphic,hint);
    info.append(caption,element('p','kind-desc',rules[kind]));
    area.append(art,info);
    body.prepend(area);
    let samples;
    function draw() {
      const shape = body.querySelector('[data-shape][aria-pressed="true"]')?.dataset.shape || 'square';
      const title = hasShapes(kind) ? shapes[shape] : name;
      caption.textContent = title+'の例';
      art.setAttribute('aria-label',name+(hasShapes(kind)?' '+title:'')+'の例を拡大');
      if (samples?.[shape]) {
        // The SVG strings are bundled site assets, never URL or user input.
        graphic.innerHTML = samples[shape];
        art.disabled = false;
      }
    }
    art.onclick = () => enlarge(art,caption.textContent);
    body.addEventListener('click',e => { if (e.target.closest('[data-shape]')) draw(); });
    draw();
    import('/assets/maze-samples/'+kind+'.js').then(module => {
      samples = module.default;
      draw();
    }).catch(() => {
      art.remove();
      area.classList.add('no-picture');
    });
    body.classList.add('maze-picker');
    for (const p of body.querySelectorAll(':scope > .kind-desc')) p.hidden = true;
    for (const chip of body.querySelectorAll('[data-shape]')) chip.textContent = shapes[chip.dataset.shape];
  }
  function addSelection(body,kind,link) {
    let shape = 'square';
    if (hasShapes(kind)) {
      const row = element('div','shapeRow');
      const group = element('div','chips');
      group.setAttribute('role','group');
      group.setAttribute('aria-label','形の選択');
      for (const [id,name] of Object.entries(shapes)) {
        const chip = element('button','chip',name);
        chip.type = 'button';
        chip.dataset.shape = id;
        chip.setAttribute('aria-pressed',String(shape===id));
        chip.onclick = () => {
          shape = id;
          for (const option of group.children) option.setAttribute('aria-pressed',String(option===chip));
        };
        group.append(chip);
      }
      row.append(group);
      link.before(row);
    }
    const shelves = element('div','maze-sizes');
    sizes.forEach((size,si) => {
      const fold = element('details','size-fold');
      fold.open = si===2;
      const header = element('summary','size-summary');
      header.append(element('span','size-tri'),element('span','size-name',sizeLabel(kind,si)),element('span','size-chip'));
      const tiles = element('div','lv-row');
      levels.forEach((name,li) => {
        const cell = element('div','lv-cell');
        const play = element('button','lv-btn',name);
        play.type = 'button';
        play.append(element('small','','Lv.'+(li+1)));
        const print = element('button','lv-print','100問を印刷');
        print.type = 'button';
        print.setAttribute('aria-label',size+'・'+name+'の100問を印刷');
        function go(action) {
          // A browser may disable history updates. Starting the game still takes priority.
          try { history.replaceState({...history.state,mazeChoice:{kind,shape,si,li}},''); } catch {}
          location.assign(link.href+'#'+[action,shape,si,li].join('/'));
        }
        play.onclick = () => go('play');
        print.onclick = () => go('print');
        cell.append(play,print);
        tiles.append(cell);
      });
      fold.append(header,tiles);
      shelves.append(fold);
    });
    link.replaceWith(shelves);
  }
  // Reuse the game page's existing handlers for both the first problem and batch printing.
  function startSelection(body,kind) {
    const match = /^#(play|print)\/([a-zA-Z]+)\/([0-4])\/([0-4])$/.exec(location.hash);
    if (!match) return;
    const [,action,shape,si,li] = match;
    if (!Object.hasOwn(shapes,shape) || (!hasShapes(kind) && shape!=='square')) return;
    const folds = body.querySelectorAll('.size-fold');
    const cell = folds[si]?.querySelectorAll('.lv-cell')[li];
    if (!cell) return;
    const chip = body.querySelector('[data-shape="'+shape+'"]');
    if (chip && chip.getAttribute('aria-pressed')!=='true') chip.click();
    folds.forEach((f,i) => { f.open = i===Number(si); });
    try { history.replaceState(history.state,'',location.pathname+location.search); } catch {}
    cell.querySelector(action==='play'?'.lv-btn':'.lv-print').click();
  }
  for (const fold of list.querySelectorAll(':scope > .kind-fold')) {
    const body = fold.querySelector('.kind-body');
    const link = body.querySelector('a.lv-print');
    const kind = catalog ? link?.getAttribute('href').split('/')[0] : document.body.dataset.game.slice(5);
    if (!Object.hasOwn(rules,kind)) continue;
    const name = fold.querySelector('.kind-name').textContent;
    if (!catalog) {
      addPreview(body,kind,name);
      startSelection(body,kind);
      continue;
    }
    function show() {
      if (!fold.open) return;
      if (!body.classList.contains('maze-picker')) {
        addSelection(body,kind,link);
        addPreview(body,kind,name);
      }
      fold.scrollIntoView({block:'start',behavior:'instant'});
    }
    fold.addEventListener('toggle',show);
    const last = history.state?.mazeChoice;
    if (last?.kind === kind) {
      fold.open = true;
      show();
      [...body.querySelectorAll('[data-shape]')].find(b=>b.dataset.shape===last.shape)?.click();
      body.querySelectorAll('.size-fold').forEach((f,i) => { f.open = i===last.si; });
      body.querySelectorAll('.size-fold')[last.si]?.querySelectorAll('.lv-btn')[last.li]?.setAttribute('aria-current','true');
      history.replaceState({...history.state,mazeChoice:null},'');
    } else if (fold.open) show();
  }
  if (catalog) {
    const intro = document.querySelector('#view-title > .intro');
    if (intro) intro.textContent = '迷路を開くと盤面の例が見られます。大きさと難易度を選ぶと1問目が始まります。';
    const help = document.querySelector('#about-fold .about');
    const guide = [...help.querySelectorAll('h2')].find(h=>h.textContent==='遊び方');
    if (guide) guide.nextElementSibling.textContent = '迷路を開き、形が選べるときは好きな形を選んでください。大きさを開いて難易度を選ぶと1問目が始まります。画像は見本です。実際の問題は毎日変わります。';
  }
})();
