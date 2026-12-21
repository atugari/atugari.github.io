(() => {
  'use strict';

  const bookBoard = document.querySelector('#game svg#board');
  const bookPage = location.pathname.startsWith('/puzzle-books/');
  if (bookPage && bookBoard instanceof SVGSVGElement) {
    addZoom(bookBoard);
    const prompts = {
      'kakuro': '白いマスを埋めてから、縦と横の合計と数字の重複を確認しましょう。',
      'skyscrapers': '各列の空きマスを埋め、外側の数字と見えるビルの数を比べましょう。',
      'ripple-effect': '空きマスを埋めて、同じ数字の間に十分な間隔があるか見てみましょう。',
      'kropki': '各行と各列の空きマスを埋めたら、隣り合う数字と点を見比べましょう。',
      'masyu': '白丸は直進、黒丸は直角です。線が途中で途切れていないか確かめましょう。',
      'mid-loop': '黒い点の両側に同じ長さだけ線を延ばし、ひとつの輪につなげましょう。',
      'moon-or-sun': '部屋を移るたびに月と太陽を交互に通る輪を作りましょう。',
      'slalom': '線をひとつの輪につなぎ、通っていないゲートがないか探してみましょう。',
      'fillomino': '空きマスに数字を入れ、同じ数字がつながるマスの数を確認しましょう。'
    };
    const check = document.getElementById('check');
    const status = document.getElementById('status');
    check?.addEventListener('click', () => {
      if (!status) return;
      if (status.textContent.includes('解答形式')) {
        const slug = location.pathname.split('/')[2];
        status.textContent = prompts[slug] || 'まだ完成していません。入力の抜けがないか確かめましょう。';
      } else if (status.textContent.includes('境界線が両側で一致')) {
        status.textContent = '隣り合うマスの境界線が片側だけにあります。線を直すときは、マスの中心から隣のマスまでなぞってください。';
      }
    });
  }

  // The stock puzzle and button-grid renderers replace their cells on every
  // accepted input. Restore keyboard focus to the same target after a redraw.
  const hitSelector = 'svg#board g[role="button"][tabindex], svg#board[aria-label="問題盤"] rect[role="button"][tabindex="0"], #board button[data-cell]';
  let flash;
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') afterActivation(event, true);
  }, true);
  document.addEventListener('click', event => afterActivation(event, event.detail === 0), true);

  function afterActivation(event, fromKeyboard) {
    const hit = event.target instanceof Element && event.target.closest(hitSelector);
    if (!hit) return;
    const board = hit.closest('#board');
    const cell = hit.dataset.cell;
    const label = hit.getAttribute('aria-label');
    const hadFocus = document.activeElement === hit;
    requestAnimationFrame(() => {
      if (hit.isConnected || !board.isConnected || board.closest('[hidden], [inert]')) return;
      const siblings = board.querySelectorAll(hitSelector);
      const next = Array.from(siblings).find(element =>
        cell !== undefined ? element.dataset.cell === cell : label && element.getAttribute('aria-label') === label
      );
      if (!next) return;
      if (fromKeyboard && hadFocus && document.activeElement === document.body) {
        next.focus({ preventScroll: true });
      }
      flash?.removeAttribute('data-pare-recent');
      flash = next;
      next.setAttribute('data-pare-recent', '');
      window.setTimeout(() => next.removeAttribute('data-pare-recent'), 750);
    });
  }

  function addZoom(board) {
    const hint = document.getElementById('action')?.textContent;
    if (hint?.includes('なぞ')) {
      const tip = document.createElement('p');
      tip.className = 'pare-stroke-tip';
      tip.textContent = hint;
      board.before(tip);
    }
    const viewport = document.createElement('div');
    viewport.className = 'pare-board-viewport';
    board.before(viewport);
    const content = document.createElement('div');
    content.className = 'pare-board-content';
    content.append(board);
    viewport.append(content);

    const bar = document.createElement('div');
    bar.className = 'pare-board-view-controls';
    const zoom = document.createElement('button');
    zoom.type = 'button';
    const pan = document.createElement('button');
    pan.type = 'button';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '盤面の表示');
    const levels = [100, 150, 200, 300];
    let level = 0;
    let panning = false;
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = '原寸に戻す';
    reset.addEventListener('click', () => {
      level = 0;
      panning = false;
      viewport.scrollTo(0, 0);
      update();
      zoom.focus({preventScroll:true});
    });

    const update = () => {
      const scale = levels[level];
      zoom.textContent = level ? `倍率 ${scale}%` : '盤面を拡大';
      pan.textContent = panning ? '入力に戻る' : '表示位置を移動';
      zoom.setAttribute('aria-label', `盤面の倍率 ${scale}%（押すと切り替え）`);
      reset.hidden = level === 0;
      viewport.style.setProperty('--pare-board-width', `${scale}%`);
      viewport.classList.toggle('pare-board-zoomed', level !== 0);
      viewport.classList.toggle('pare-board-panning', panning);
      pan.hidden = level === 0;
      pan.setAttribute('aria-pressed', String(panning));
      content.inert = panning;
      viewport.tabIndex = panning ? 0 : -1;
      if (panning) viewport.setAttribute('aria-label', '盤面表示位置。スクロールして移動');
      else viewport.removeAttribute('aria-label');
    };
    zoom.addEventListener('click', () => {
      level = (level + 1) % levels.length;
      if (level === 0) {
        panning = false;
        viewport.scrollTo(0, 0);
      }
      update();
    });
    pan.addEventListener('click', () => {
      panning = !panning;
      update();
    });
    const home = document.getElementById('game');
    viewport.addEventListener('keydown', event => {
      if (panning && event.key === 'Escape') {
        panning = false;
        update();
        pan.focus({preventScroll:true});
      }
    });
    for (const id of ['prevq','nextq']) {
      document.getElementById(id)?.addEventListener('click', () => {
        panning = false;
        viewport.scrollTo(0, 0);
        update();
      });
    }
    new MutationObserver(() => {
      if (home.hidden && (level || panning)) {
        level = 0;
        panning = false;
        viewport.scrollTo(0, 0);
        update();
      }
    }).observe(home, { attributeFilter: ['hidden'] });
    bar.append(zoom, pan, reset);
    viewport.before(bar);
    update();
  }
})();

// Keep the original video elements so each chapter retains its own position.
(() => {
  const panel = document.getElementById('pare-lessons');
  if (!panel) return;
  const videos = [...panel.querySelectorAll('video')];
  const headings = [...panel.querySelectorAll('h3')];
  if (videos.length !== 3 || headings.length !== videos.length) return;

  const controls = document.createElement('div');
  controls.className = 'lesson-options';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', '見る動画を選ぶ');
  const foot = document.createElement('div');
  foot.className = 'lesson-foot';
  foot.hidden = true;
  const link = document.createElement('a');
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = '動画を別タブで開く ↗';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '閉じる';
  foot.append(link, close);

  const buttons = videos.map((video, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    video.id = 'pare-lesson-' + index;
    const title = headings[index].textContent;
    video.setAttribute('aria-label', title);
    button.textContent = ['ルール', '解き方', 'コツ'][index];
    button.setAttribute('aria-controls', video.id);
    button.setAttribute('aria-expanded', 'false');
    button.onclick = () => select(video.hidden ? index : -1);
    headings[index].hidden = video.hidden = true;
    controls.append(button);
    return button;
  });
  panel.querySelector('.lesson-head').after(controls);
  panel.append(foot);

  function select(index) {
    videos.forEach((video, i) => {
      if (!video.hidden && index !== i) video.pause();
      video.hidden = index !== i;
      buttons[i].setAttribute('aria-expanded', String(i === index));
    });
    foot.hidden = index < 0;
    if (index < 0) return;
    const video = videos[index];
    link.href = video.src;
    close.onclick = () => {
      select(-1);
      buttons[index].focus();
    };
    // A blocked play request leaves the native controls and file link usable.
    video.play().catch(() => {});
    if (video.getBoundingClientRect().bottom > window.innerHeight) {
      panel.scrollIntoView({block: 'start'});
    }
  }

  // Entering a game can hide the title screen without a page navigation.
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!panel.getClientRects().length) select(-1);
    }).observe(panel);
  }
  window.addEventListener('pagehide', () => select(-1));
})();
