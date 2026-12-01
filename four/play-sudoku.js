'use strict';
/* 今日の4問（X出題分）用ナンプレプレイヤー。
   トップページ「今日の問題」ウィジェットの build() をコピーし、
   盤面を引数で受け取る複数インスタンス対応にしたもの。
   判定は本家と同じく保存された solution との照合のみで、ルールは
   ピアハイライトと装飾にだけ効く。本家に無い hyper（追加領域）と
   antiknight（桂馬位置）のピア判定を足してある。
   保存キーは呼び出し側が publicationId+slot で名前空間化して渡す。 */
window.FourSudoku = (() => {
  function toArr(v) {
    if (typeof v === 'string') return v.split('').map(Number);
    return Array.from(v || [], Number);
  }
  function hyperId(i) {
    const r = Math.floor(i / 9), c = i % 9;
    if (r >= 1 && r <= 3) { if (c >= 1 && c <= 3) return 0; if (c >= 5 && c <= 7) return 1; }
    if (r >= 5 && r <= 7) { if (c >= 1 && c <= 3) return 2; if (c >= 5 && c <= 7) return 3; }
    return -1;
  }
  function mount(el, pz, opts) {
    const givens = toArr(pz.givens);
    const sol = toArr(pz.solution);
    const regions = pz.regions ? toArr(pz.regions) : null;
    const saveKey = (opts && opts.saveKey) || 'pareFourSudoku';
    let state = givens.slice();
    let history = [];
    let sel = -1;
    let cleared = false;

    el.innerHTML =
      '<div class="daily-boardwrap"><div class="daily-sudoku"></div></div>' +
      '<div class="daily-pad"></div>' +
      '<p class="daily-msg" role="status"></p>' +
      '<div class="daily-actions">' +
      '<button type="button" class="daily-btn" data-act="undo">一つ戻す</button>' +
      '<button type="button" class="daily-btn daily-btn-main" data-act="check">答え合わせ</button>' +
      '<button type="button" class="daily-btn fp-reset" data-act="reset">全てリセット</button>' +
      '<span class="daily-stamp" hidden>クリア済み</span>' +
      '</div>';
    const wrap = el.querySelector('.daily-boardwrap');
    const grid = el.querySelector('.daily-sudoku');
    const msgEl = el.querySelector('.daily-msg');
    const stampEl = el.querySelector('.daily-stamp');
    const cells = [];
    function isPeer(a, b) {
      if (a === b) return false;
      const ra = Math.floor(a / 9), ca = a % 9, rb = Math.floor(b / 9), cb = b % 9;
      if (ra === rb || ca === cb) return true;
      if (pz.rule === 'jigsaw') return regions[a] === regions[b];
      if (Math.floor(ra / 3) === Math.floor(rb / 3) && Math.floor(ca / 3) === Math.floor(cb / 3)) return true;
      if (pz.rule === 'diagonal' && ((ra === ca && rb === cb) || (ra + ca === 8 && rb + cb === 8))) return true;
      if (pz.rule === 'hyper') { const ha = hyperId(a); if (ha >= 0 && ha === hyperId(b)) return true; }
      if (pz.rule === 'antiknight') {
        const dr = Math.abs(ra - rb), dc = Math.abs(ca - cb);
        if ((dr === 1 && dc === 2) || (dr === 2 && dc === 1)) return true;
      }
      return false;
    }
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), c = i % 9;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'daily-cell';
      if (pz.rule === 'jigsaw' && regions) {
        b.classList.add('daily-t' + (regions[i] % 3));
        if (c < 8 && regions[i] !== regions[i + 1]) b.classList.add('daily-jbr');
        if (r < 8 && regions[i] !== regions[i + 9]) b.classList.add('daily-jbb');
      } else {
        if (c % 3 === 2 && c < 8) b.classList.add('daily-b3r');
        if (r % 3 === 2 && r < 8) b.classList.add('daily-b3b');
      }
      if (pz.rule === 'hyper' && hyperId(i) >= 0) b.classList.add('fp-hyper');
      if (givens[i]) { b.classList.add('daily-given'); b.textContent = givens[i]; }
      b.setAttribute('aria-label', (r + 1) + '行' + (c + 1) + '列');
      b.addEventListener('click', () => select(i));
      cells.push(b);
      grid.appendChild(b);
    }
    if (pz.rule === 'diagonal') {
      const dsvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      dsvg.setAttribute('class', 'daily-overlay');
      dsvg.setAttribute('viewBox', '0 0 90 90');
      dsvg.setAttribute('aria-hidden', 'true');
      dsvg.innerHTML = '<line x1="1" y1="1" x2="89" y2="89" stroke="rgba(30,136,214,0.30)" stroke-width="1.6"/><line x1="89" y1="1" x2="1" y2="89" stroke="rgba(30,136,214,0.30)" stroke-width="1.6"/>';
      wrap.appendChild(dsvg);
    }
    const pad = el.querySelector('.daily-pad');
    for (let n = 1; n <= 9; n++) {
      const pb = document.createElement('button');
      pb.type = 'button';
      pb.className = 'daily-padbtn';
      pb.textContent = n;
      pb.addEventListener('click', () => enter(n));
      pad.appendChild(pb);
    }
    const er = document.createElement('button');
    er.type = 'button';
    er.className = 'daily-padbtn daily-padbtn-erase';
    er.textContent = '消す';
    er.addEventListener('click', () => enter(0));
    pad.appendChild(er);
    msgEl.textContent = 'まずは空いているマスを押してみよう';
    function select(idx) {
      sel = idx;
      cells.forEach((cellEl, j) => {
        cellEl.classList.toggle('daily-sel', j === idx);
        cellEl.classList.toggle('daily-peer', j !== idx && isPeer(idx, j));
      });
    }
    function enter(num) {
      if (cleared || sel < 0 || givens[sel]) return;
      history.push([sel, state[sel]]);
      if (history.length > 200) history.shift();
      state[sel] = num;
      cells[sel].textContent = num || '';
      cells[sel].classList.remove('daily-wrong');
      msgEl.textContent = '';
      saveState();
      if (state.every((v, j) => v === sol[j])) doClear();
    }
    function saveState() {
      try {
        localStorage.setItem(saveKey, JSON.stringify({ s: state.join(''), h: history, cleared }));
      } catch (e) {}
    }
    function doClear() {
      cleared = true;
      msgEl.textContent = 'クリア！';
      msgEl.classList.add('daily-msg-clear');
      stampEl.hidden = false;
      saveState();
    }
    el.querySelector('[data-act="check"]').addEventListener('click', () => {
      if (cleared) return;
      let wrong = 0, empty = 0;
      state.forEach((v, j) => {
        const bad = v !== 0 && v !== sol[j];
        cells[j].classList.toggle('daily-wrong', bad);
        if (bad) wrong++;
        if (v === 0) empty++;
      });
      if (!wrong && !empty) { doClear(); return; }
      msgEl.classList.remove('daily-msg-clear');
      msgEl.textContent = wrong ? '赤いマスが間違っているよ' : 'まだ空いているマスがあるよ';
    });
    el.querySelector('[data-act="undo"]').addEventListener('click', () => {
      if (cleared || !history.length) return;
      const last = history.pop();
      if (last[0] === 'R') {
        state = last[1].split('').map(Number);
        cells.forEach((cellEl, j) => {
          cellEl.textContent = state[j] || '';
          cellEl.classList.remove('daily-wrong');
        });
        if (sel >= 0) select(sel);
      } else {
        const idx = last[0];
        state[idx] = last[1];
        cells[idx].textContent = last[1] || '';
        cells[idx].classList.remove('daily-wrong');
        select(idx);
      }
      saveState();
      msgEl.textContent = '';
      if (state.every((v, j) => v === sol[j])) doClear();
    });
    el.querySelector('[data-act="reset"]').addEventListener('click', () => {
      cleared = false;
      stampEl.hidden = true;
      msgEl.classList.remove('daily-msg-clear');
      history.push(['R', state.join('')]);
      if (history.length > 200) history.shift();
      state = givens.slice();
      cells.forEach((cellEl, j) => {
        cellEl.textContent = givens[j] || '';
        cellEl.classList.remove('daily-wrong');
      });
      saveState();
      msgEl.textContent = 'はじめの状態にもどしたよ';
    });
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) || 'null');
      if (saved && /^[0-9]{81}$/.test(saved.s || '')) {
        for (let j = 0; j < 81; j++) {
          if (!givens[j]) {
            state[j] = Number(saved.s.charAt(j));
            cells[j].textContent = state[j] || '';
          }
        }
        if (Array.isArray(saved.h)) {
          saved.h.forEach(p => {
            if (Array.isArray(p) && p.length === 2 && p[0] === 'R' && /^[0-9]{81}$/.test(p[1] || '')) history.push(['R', p[1]]);
            else if (Array.isArray(p) && p.length === 2 && p[0] >= 0 && p[0] < 81 && p[1] >= 0 && p[1] <= 9) history.push([p[0] | 0, p[1] | 0]);
          });
        }
        if (state.every((v, j) => v === sol[j])) doClear();
        else msgEl.textContent = '';
      }
    } catch (e) {}
  }
  return { mount };
})();
