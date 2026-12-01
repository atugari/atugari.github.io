'use strict';
/* 今日の4問（X出題分）用クロスワードプレイヤー。
   /assets/pare-daily-crossword.js（daily.html 用ミニプレイヤー）の適応コピー。
   違いは、問題と盤面の置き場所を引数で受け取ることと、保存キーを
   呼び出し側が名前空間化して渡すことだけ（daily.html 側の進み具合
   pareDailyCrossword とは混ざらない）。遊び方は本編・日替わり版と同じで、
   カギを選んで言葉を入力し「入れる」で盤面に反映する。 */
window.FourCrossword = (() => {
  const SMALL = 'ァィゥェォッャュョヮヵヶ', BIG = 'アイウエオツヤユヨワカケ';
  const normalize = value => String(value).normalize('NFKC')
    .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[ァィゥェォッャュョヮヵヶ]/g, c => BIG[SMALL.indexOf(c)])
    .replace(/[^ァ-ヴー]/g, '');

  function mount(root, pz, opts) {
    const saveKey = (opts && opts.saveKey) || 'pareFourCrossword';
    const n = pz.n;
    const grid = new Array(n * n).fill('');
    const numAt = new Map();
    for (const e of pz.entries) {
      numAt.set(e.r * n + e.c, e.num);
      for (let k = 0; k < e.answer.length; k++) {
        grid[(e.r + (e.d ? k : 0)) * n + (e.c + (e.d ? 0 : k))] = e.answer[k];
      }
    }
    const cellsOf = e => {
      const out = [];
      for (let k = 0; k < e.answer.length; k++) out.push((e.r + (e.d ? k : 0)) * n + (e.c + (e.d ? 0 : k)));
      return out;
    };
    let input = new Array(n * n).fill('');
    let errors = [];
    let current = 0;
    let done = false;
    let revealArmed = false;
    const drafts = new Map();
    const total = grid.filter(Boolean).length;

    root.innerHTML =
      '<div class="cw-play">' +
      '<div class="cw-play-head"><strong>クロスワード <small>' + n + '×' + n + '</small></strong>' +
      '<output class="cw-progress" aria-live="polite"></output></div>' +
      '<div class="cw-board" role="group" aria-label="クロスワードの盤面"></div>' +
      '<section class="cw-entry" aria-label="カギと入力">' +
      '<div class="cw-clue-row">' +
      '<button type="button" class="cw-arrow" data-act="prev" aria-label="前のカギ">‹</button>' +
      '<div class="cw-clue-copy"><b class="cw-badge"></b><span class="cw-clue-text"></span><small class="cw-word-length"></small></div>' +
      '<button type="button" class="cw-arrow" data-act="next" aria-label="次のカギ">›</button>' +
      '</div>' +
      '<form class="cw-form"><div class="cw-input-row">' +
      '<input class="cw-answer" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="40" enterkeyhint="done" aria-label="選んだカギの言葉を入力" placeholder="ひらがなでもOK">' +
      '<button type="submit" class="cw-primary">入れる</button>' +
      '</div></form>' +
      '</section>' +
      '<nav class="cw-actions" aria-label="問題の操作">' +
      '<button type="button" class="cw-primary" data-act="check">答え合わせ</button>' +
      '<button type="button" data-act="clues" aria-expanded="false">カギ一覧</button>' +
      '<button type="button" data-act="hint">1文字ヒント</button>' +
      '<button type="button" data-act="erase">この言葉を消す</button>' +
      '<button type="button" data-act="reveal">答えを見る</button>' +
      '</nav>' +
      '<p class="cw-live" role="status"></p>' +
      '<div class="cw-cluelist" hidden>' +
      [0, 1].map(d => '<section><h3>' + (d ? 'タテ' : 'ヨコ') + 'のカギ</h3>' +
        pz.entries.map((e, i) => e.d === d
          ? '<button type="button" data-entry="' + i + '" aria-pressed="false"><b>' + e.num + '</b>　' +
            e.clue.replace(/</g, '&lt;') + ' <small>（' + e.answer.length + '文字）</small></button>'
          : '').join('') + '</section>').join('') +
      '</div>' +
      '</div>';

    const board = root.querySelector('.cw-board');
    board.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
    const cellEls = [];
    for (let i = 0; i < n * n; i++) {
      const cell = document.createElement('div');
      if (!grid[i]) {
        cell.className = 'cw-cell cw-block';
      } else {
        cell.className = 'cw-cell';
        if (numAt.has(i)) {
          const s = document.createElement('small');
          s.textContent = numAt.get(i);
          cell.append(s);
        }
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.cell = String(i);
        b.setAttribute('aria-label', (Math.floor(i / n) + 1) + '行' + (i % n + 1) + '列');
        cell.append(b);
        cellEls[i] = cell;
        b.addEventListener('click', () => pickCell(i));
      }
      board.append(cell);
    }
    const badge = root.querySelector('.cw-badge');
    const clueText = root.querySelector('.cw-clue-text');
    const wordLen = root.querySelector('.cw-word-length');
    const answerInput = root.querySelector('.cw-answer');
    const progress = root.querySelector('.cw-progress');
    const live = root.querySelector('.cw-live');
    const clueList = root.querySelector('.cw-cluelist');

    function say(msg) { live.textContent = msg; }
    function save() {
      // 日替わり版は input.join('') で保存するが、空マスが潰れて位置がずれ、
      // 途中盤面では復元条件（長さ n*n）を満たせない。ここでは位置を保つため
      // 配列のまま保存する（コピー側だけの直しで、本家は無変更）。
      try {
        localStorage.setItem(saveKey, JSON.stringify({ id: pz.id, s: input.slice() }));
      } catch (e) {}
    }
    function refresh() {
      const entry = pz.entries[current];
      const active = new Set(cellsOf(entry));
      for (let i = 0; i < n * n; i++) {
        if (!cellEls[i]) continue;
        cellEls[i].classList.toggle('cw-active', active.has(i));
        cellEls[i].classList.toggle('cw-error', errors.includes(i));
        const b = cellEls[i].querySelector('button');
        b.textContent = input[i] || '';
        b.setAttribute('aria-pressed', String(active.has(i)));
      }
      badge.textContent = (entry.d ? 'タテ' : 'ヨコ') + ' ' + entry.num;
      clueText.textContent = entry.clue;
      wordLen.textContent = entry.answer.length + '文字';
      const letters = cellsOf(entry).map(at => input[at] || '□');
      const value = drafts.has(current) ? drafts.get(current) : (letters.includes('□') ? '' : letters.join(''));
      if (answerInput.value !== value) answerInput.value = value;
      answerInput.placeholder = letters.join('') + '（ひらがな可）';
      const filled = input.filter(Boolean).length;
      progress.textContent = done ? '完成！' : filled + ' / ' + total + 'マス';
      progress.classList.toggle('is-complete', done);
      clueList.querySelectorAll('button[data-entry]').forEach(b =>
        b.setAttribute('aria-pressed', String(Number(b.dataset.entry) === current)));
    }
    function select(i, focus) {
      drafts.set(current, answerInput.value);
      current = i;
      revealArmed = false;
      root.querySelector('[data-act="reveal"]').textContent = '答えを見る';
      refresh();
      if (focus) answerInput.focus({ preventScroll: true });
    }
    function pickCell(idx) {
      const covering = pz.entries.map((e, i) => cellsOf(e).includes(idx) ? i : -1).filter(i => i >= 0);
      if (!covering.length) return;
      const at = covering.indexOf(current);
      select(at >= 0 && covering.length > 1 ? covering[(at + 1) % covering.length] : covering[0], false);
    }
    function checkDone() {
      done = grid.every((ch, i) => !ch || input[i] === ch);
      return done;
    }

    root.querySelector('.cw-form').addEventListener('submit', ev => {
      ev.preventDefault();
      if (done) return;
      const entry = pz.entries[current];
      const value = normalize(answerInput.value);
      if (value.length !== entry.answer.length) {
        say(entry.answer.length + '文字の言葉を入れてください。入力は' + value.length + '文字です。');
        return;
      }
      cellsOf(entry).forEach((at, k) => { input[at] = value[k]; });
      drafts.delete(current);
      errors = errors.filter(at => !cellsOf(entry).includes(at));
      revealArmed = false;
      if (checkDone()) { say('完成！ すべての言葉がつながりました。'); }
      else say('マスに入れました。');
      save();
      refresh();
    });
    root.querySelector('[data-act="prev"]').addEventListener('click', () =>
      select((current + pz.entries.length - 1) % pz.entries.length, false));
    root.querySelector('[data-act="next"]').addEventListener('click', () =>
      select((current + 1) % pz.entries.length, false));
    clueList.querySelectorAll('button[data-entry]').forEach(b =>
      b.addEventListener('click', () => select(Number(b.dataset.entry), true)));
    root.querySelector('[data-act="clues"]').addEventListener('click', ev => {
      clueList.hidden = !clueList.hidden;
      ev.currentTarget.setAttribute('aria-expanded', String(!clueList.hidden));
    });
    root.querySelector('[data-act="check"]').addEventListener('click', () => {
      if (done) return;
      errors = grid.map((ch, i) => ch && input[i] && input[i] !== ch ? i : -1).filter(i => i >= 0);
      if (checkDone()) {
        say('完成しました！');
      } else if (errors.length) {
        say(errors.length + 'マスが用意した答えと違います。色のついたマスを見直そう。');
      } else {
        say('入力した文字は合っています。空いているマスを埋めよう。');
      }
      save();
      refresh();
    });
    root.querySelector('[data-act="hint"]').addEventListener('click', () => {
      if (done) return;
      const entry = pz.entries[current];
      const at = cellsOf(entry).find(i => input[i] !== grid[i]);
      if (at === undefined) { say('この言葉は合っています。'); return; }
      input[at] = grid[at];
      errors = errors.filter(i => i !== at);
      drafts.delete(current);
      if (checkDone()) say('完成！ すべての言葉がつながりました。');
      else say('1文字を入れました。');
      save();
      refresh();
    });
    root.querySelector('[data-act="erase"]').addEventListener('click', () => {
      if (done) return;
      const entry = pz.entries[current];
      cellsOf(entry).forEach(at => { input[at] = ''; });
      errors = errors.filter(at => !cellsOf(entry).includes(at));
      drafts.delete(current);
      say('交差するマスの文字も消しました。');
      save();
      refresh();
    });
    root.querySelector('[data-act="reveal"]').addEventListener('click', ev => {
      if (done) return;
      if (!revealArmed) {
        revealArmed = true;
        ev.currentTarget.textContent = '本当に表示する';
        say('すべてのマスに答えが入り、完成扱いになります。');
        return;
      }
      input = grid.slice();
      errors = [];
      drafts.clear();
      checkDone();
      say('答えを表示しました。');
      save();
      refresh();
    });
    answerInput.addEventListener('input', () => { drafts.set(current, answerInput.value); });

    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) || 'null');
      if (saved && saved.id === pz.id && Array.isArray(saved.s) && saved.s.length === n * n) {
        for (let i = 0; i < n * n; i++) if (grid[i]) input[i] = saved.s[i] || '';
        checkDone();
      }
    } catch (e) {}
    refresh();
  }
  return { mount };
})();
