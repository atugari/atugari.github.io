(() => {
  'use strict';

  const bookBoard = document.querySelector('#game svg#board');
  const bookPage = document.querySelector('link[data-pare-ui="puzzle-book"]');
  if (bookPage && bookBoard instanceof SVGSVGElement) {
    addZoom(bookBoard);
  }

  // The stock puzzle and button-grid renderers replace their cells on every
  // accepted input. Restore keyboard focus to the same target after a redraw.
  const hitSelector = 'svg#board g[role="button"][tabindex], #board button[data-cell]';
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
    pan.textContent = '表示位置を移動';
    const levels = [100, 150, 200];
    let level = 0;
    let panning = false;

    const update = () => {
      const scale = levels[level];
      zoom.textContent = `盤面 ${scale}%`;
      zoom.setAttribute('aria-label', `盤面の倍率 ${scale}%（押すと切り替え）`);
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
    new MutationObserver(() => {
      if (home.hidden && (level || panning)) {
        level = 0;
        panning = false;
        viewport.scrollTo(0, 0);
        update();
      }
    }).observe(home, { attributeFilter: ['hidden'] });
    bar.append(zoom, pan);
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
