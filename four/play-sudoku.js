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
    const cloneColors = ['#f0f4e8', '#e9f2f6', '#f8eedd', '#eaeaf5', '#f2e6ee', '#e5f1eb', '#f6f2e8', '#e8eef1'];
    const cloneFill = {};
    if (pz.rule === 'clone' && pz.clues) {
      pz.clues.forEach((cl, k) => {
        for (const i of (cl.cells || []).concat(cl.copy || [])) cloneFill[i] = cloneColors[k % cloneColors.length];
      });
    }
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
      if (cloneFill[i]) b.style.background = cloneFill[i];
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
    /* Variant marks overlay (rules added with the v3 pool): thermo and
       other paths, kropki dots, clone shading is on the cells themselves,
       killer cages, and the outside clues of sandwich / skyscraper /
       doubleSandwich. Judgement stays the saved-solution comparison;
       this overlay is display only. Outside clues widen the viewBox to
       the left / top and the element is scaled by the same ratio so the
       board cells stay aligned. */
    if ((pz.clues && pz.clues.length) || (pz.cages && pz.cages.length)) {
      const NS = 'http://www.w3.org/2000/svg';
      const lineRule = ['sandwich', 'skyscraper', 'doubleSandwich'].includes(pz.rule);
      let E = 0, F = 0;
      if (lineRule) {
        for (const cl of pz.clues) {
          const n = pz.rule === 'doubleSandwich' ? cl.sums.length : 1;
          if (cl.cells[1] - cl.cells[0] === 1) E = Math.max(E, n > 1 ? 22 : 13);
          else F = Math.max(F, n > 1 ? 21 : 12);
        }
      }
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'daily-overlay');
      svg.setAttribute('viewBox', (-E) + ' ' + (-F) + ' ' + (90 + E) + ' ' + (90 + F));
      svg.setAttribute('aria-hidden', 'true');
      if (E || F) {
        svg.style.width = ((90 + E) / 90 * 100) + '%';
        svg.style.height = ((90 + F) / 90 * 100) + '%';
        svg.style.left = (-E / 90 * 100) + '%';
        svg.style.top = (-F / 90 * 100) + '%';
      }
      const ctr = i => [(i % 9) * 10 + 5, Math.floor(i / 9) * 10 + 5];
      const poly = (cells, stroke, w) => '<polyline points="' + cells.map(i => ctr(i).join(',')).join(' ') +
        '" fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"/>';
      const circ = (i, r, fill, stroke, w) => { const [cx, cy] = ctr(i); return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r +
        '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + w + '"' : '') + '/>'; };
      let h = '';
      if (pz.rule === 'thermo' || pz.rule === 'slowThermo') {
        for (const cl of pz.clues) h += poly(cl.cells, '#c4cbc6', 5.6) + circ(cl.cells[0], 4.3, '#c4cbc6');
      } else if (pz.rule === 'palindrome') {
        for (const cl of pz.clues) h += poly(cl.cells, '#c4cbc6', 4.2);
      } else if (pz.rule === 'renban') {
        for (const cl of pz.clues) h += poly(cl.cells, '#b07cd6', 1.6);
      } else if (pz.rule === 'whisper') {
        for (const cl of pz.clues) h += poly(cl.cells, '#7fb069', 1.6);
      } else if (pz.rule === 'arrow') {
        for (const cl of pz.clues) h += poly(cl.cells, '#9aa5a0', 1.1) + circ(cl.cells[0], 4.4, 'none', '#9aa5a0', 1);
      } else if (pz.rule === 'doubleArrow') {
        for (const cl of pz.clues) h += poly(cl.cells, '#9aa5a0', 1.1) +
          circ(cl.cells[0], 4.4, 'none', '#9aa5a0', 1) + circ(cl.cells[cl.cells.length - 1], 4.4, 'none', '#9aa5a0', 1);
      } else if (pz.rule === 'kropki') {
        for (const cl of pz.clues) {
          const [ax, ay] = ctr(cl.cells[0]), [bx, by] = ctr(cl.cells[1]);
          const mx = (ax + bx) / 2, my = (ay + by) / 2;
          h += cl.dot === 'white'
            ? '<circle cx="' + mx + '" cy="' + my + '" r="1.7" fill="#ffffff" stroke="#1f302b" stroke-width="0.7"/>'
            : '<circle cx="' + mx + '" cy="' + my + '" r="1.7" fill="#1f302b"/>';
        }
      } else if (pz.rule === 'killer') {
        for (const cage of pz.cages || []) {
          const members = new Set(cage.cells);
          for (const i of cage.cells) {
            const r = Math.floor(i / 9), c = i % 9, x = c * 10, y = r * 10;
            const seg = (x1, y1, x2, y2) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
              '" stroke="#1f302b" stroke-width="0.5" stroke-dasharray="1.7 1.1"/>';
            if (!members.has(i - 9)) h += seg(x + 0.9, y + 0.9, x + 9.1, y + 0.9);
            if (!members.has(i + 9)) h += seg(x + 0.9, y + 9.1, x + 9.1, y + 9.1);
            if (c === 0 || !members.has(i - 1)) h += seg(x + 0.9, y + 0.9, x + 0.9, y + 9.1);
            if (c === 8 || !members.has(i + 1)) h += seg(x + 9.1, y + 0.9, x + 9.1, y + 9.1);
          }
          const anchor = cage.cells.reduce((a, b) => (Math.floor(a / 9) * 9 + a % 9 <= Math.floor(b / 9) * 9 + b % 9 ? a : b));
          const ar = Math.floor(anchor / 9), ac = anchor % 9;
          h += '<text x="' + (ac * 10 + 1.3) + '" y="' + (ar * 10 + 3.8) + '" font-size="3.6" font-weight="bold" fill="#1f302b">' + cage.sum + '</text>';
        }
      } else if (lineRule) {
        for (const cl of pz.clues) {
          const values = pz.rule === 'doubleSandwich' ? cl.sums : [cl.sum];
          const horizontal = cl.cells[1] - cl.cells[0] === 1;
          values.forEach((v, k) => {
            if (horizontal) {
              const r = Math.floor(cl.cells[0] / 9);
              const x = -2.5 - (values.length - 1 - k) * 8;
              h += '<text x="' + x + '" y="' + (r * 10 + 8) + '" text-anchor="end" font-size="8.5" font-weight="bold" fill="#1f302b">' + v + '</text>';
            } else {
              const c = cl.cells[0] % 9;
              const y = -2.4 - (values.length - 1 - k) * 8.8;
              h += '<text x="' + (c * 10 + 5) + '" y="' + y + '" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#1f302b">' + v + '</text>';
            }
          });
        }
      }
      svg.innerHTML = h;
      wrap.appendChild(svg);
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
