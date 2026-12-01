'use strict';
/* 今日の4問（X出題分）用シルプレプレイヤー。
   /assets/pare-daily-shirupure.js（daily.html 用ミニプレイヤー）の適応コピー。
   X出題分は記号4種（○△□×）・8×6盤・6マス部屋のバリアントで、日替わり版の
   判定は記号1〜3種前提に固定されていたため、そのままでは正解しても
   クリアできない。ここでは valid() とルール表示を p.symbols で一般化した。
   保存キーは呼び出し側が名前空間化して渡す（pareDailyShirupure とは混ざらない）。
   盤面・記号・線の引き方と、それ以外の判定の作りは日替わり版／本編と同じ。 */
window.FourShirupure = (() => {
  const MARKS = ['', '○', '△', '□', '×', '＋'];
  const COLOR_NAMES = ['色なし', '桃', '青', '黄', '緑'];

  function mount(root, p, opts) {
    const saveKey = (opts && opts.saveKey) || 'pareFourShirupure';
    const symbols = p.symbols || 3;
    const E = []; // 本編 edges() と同じ並び
    for (let i = 0; i < p.rows * p.cols; i++) {
      if (i % p.cols < p.cols - 1) E.push([i, i + 1]);
      if (i + p.cols < p.rows * p.cols) E.push([i, i + p.cols]);
    }
    let mode = 'wall';
    let ink = 1;
    let walls = new Set();
    let joins = new Set();
    let colors = Array(p.marks.length).fill(0);
    let undoStack = [];
    let cleared = false;
    let status = '';

    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) || 'null');
      if (saved && saved.id === p.id) {
        const allowed = new Set(E.map(([a, b]) => a + '-' + b));
        walls = new Set((saved.walls || []).filter(k => allowed.has(k)));
        joins = new Set((saved.joins || []).filter(k => allowed.has(k) && !walls.has(k)));
        if (Array.isArray(saved.colors)) colors = saved.colors.map((v) => Number.isInteger(v) && v >= 0 && v <= 4 ? v : 0).slice(0, p.marks.length).concat(Array(p.marks.length).fill(0)).slice(0, p.marks.length);
        cleared = !!saved.cleared;
      }
    } catch (e) { /* 保存が読めなくても遊べる */ }

    function save() {
      try {
        localStorage.setItem(saveKey, JSON.stringify({
          id: p.id, walls: [...walls], joins: [...joins], colors, cleared
        }));
      } catch (e) { /* 保存できなくても遊べる */ }
    }
    function snapshot() {
      undoStack.push({ walls: [...walls], joins: [...joins], colors: colors.slice() });
      if (undoStack.length > 100) undoStack.shift();
    }
    // 本編 valid() と同じ判定（記号の種数は p.symbols で一般化）
    function valid() {
      const n = p.rows * p.cols, adj = Array.from({ length: n }, () => []), owner = Array(n).fill(-1);
      for (const [a, b] of E) if (!walls.has(a + '-' + b)) { adj[a].push(b); adj[b].push(a); }
      let num = 0;
      for (let i = 0; i < n; i++) {
        if (owner[i] >= 0) continue;
        const q = [i]; owner[i] = num;
        for (let k = 0; k < q.length; k++) for (const j of adj[q[k]]) if (owner[j] < 0) { owner[j] = num; q.push(j); }
        if (q.length !== p.area) return false;
        for (let v = 1; v <= symbols; v++) if (q.filter(j => p.marks[j] === v).length !== 1) return false;
        num++;
      }
      return [...walls].every(k => { const [a, b] = k.split('-').map(Number); return owner[a] !== owner[b]; });
    }

    function boardHTML() {
      let h = '<div class="sp-board mode-' + mode + '" style="aspect-ratio:' + p.cols + '/' + p.rows + ';--sp-columns:' + p.cols + '" role="group" aria-label="シルプレ ' + p.rows + '行' + p.cols + '列">';
      for (let i = 0; i < p.marks.length; i++) {
        h += '<button type="button" class="sp-cell sp-color-' + colors[i] + '" data-cell="' + i + '"' + (mode === 'color' ? '' : ' disabled') +
          ' aria-label="' + (Math.floor(i / p.cols) + 1) + '行' + (i % p.cols + 1) + '列 ' + (MARKS[p.marks[i]] || '空白') + ' ' + COLOR_NAMES[colors[i]] + '"' +
          ' style="left:' + (i % p.cols * 100 / p.cols) + '%;top:' + (Math.floor(i / p.cols) * 100 / p.rows) + '%;width:' + (100 / p.cols) + '%;height:' + (100 / p.rows) + '%">' + MARKS[p.marks[i]] + '</button>';
      }
      for (const [a, b] of E) {
        const key = a + '-' + b, v = b === a + 1, on = walls.has(key), join = joins.has(key);
        const r = Math.floor(a / p.cols), c = a % p.cols;
        h += '<button type="button" class="sp-edge ' + (v ? 'v' : 'h') + (on ? ' on' : '') + '" data-edge="' + key + '"' + (mode === 'color' ? ' disabled' : '') +
          ' aria-pressed="' + (mode === 'join' ? join : on) + '"' +
          ' aria-label="' + (r + 1) + '行' + (c + 1) + '列の' + (v ? '右' : '下') + ' ' + (on ? '仕切りあり' : join ? '繋がる印あり' : '未記入') + '"' +
          ' style="' + (v ? 'left:' + ((c + 1) * 100 / p.cols) + '%;top:' + (r * 100 / p.rows) + '%;height:' + (100 / p.rows) + '%' : 'left:' + (c * 100 / p.cols) + '%;top:' + ((r + 1) * 100 / p.rows) + '%;width:' + (100 / p.cols) + '%') + '">' +
          (join ? '<i class="sp-join"></i>' : '') + '</button>';
      }
      return h + '</div>';
    }
    function toolbarHTML() {
      let h = '<div class="sp-modes" role="group" aria-label="入力方法">' +
        [['wall', '仕切る'], ['join', '繋がる'], ['color', '色メモ']].map(([v, label]) =>
          '<button type="button" data-mode="' + v + '" class="' + (mode === v ? 'active' : '') + '" aria-pressed="' + (mode === v) + '">' + label + '</button>').join('') + '</div>' +
        '<p class="sp-tool-note">' + (mode === 'wall' ? '境目をタップ。もう一度で線を消す。' : mode === 'join' ? '同じ部屋になる境目に、繋がる印を。' : '同じ部屋になるマスを、同じ色でメモ。') + '</p>';
      if (mode === 'color') {
        h += '<div class="sp-palette" role="group" aria-label="色を選ぶ">' + ['消す', '桃', '青', '黄', '緑'].map((label, i) =>
          '<button type="button" data-ink="' + i + '" class="sp-ink-' + i + (i === ink ? ' active' : '') + '" aria-label="' + label + '" aria-pressed="' + (ink === i) + '">' + (i ? '' : label) + '</button>').join('') + '</div>';
      }
      return h;
    }
    function paint() {
      root.innerHTML =
        '<p class="sp-rule">ひと部屋に <b>' + Array.from({ length: symbols }, (_, k) => MARKS[k + 1]).join(' ') + '</b> を一つずつ · <b>' + p.area + 'マス</b></p>' +
        '<div class="sp-board-wrap">' + boardHTML() + '</div>' +
        toolbarHTML() +
        '<div class="sp-bottom">' +
        '<button type="button" class="sp-undo" data-act="undo"' + (undoStack.length ? '' : ' disabled') + '>↶ 一手戻す</button>' +
        '<button type="button" class="sp-quiet" data-act="solution">答えを見る</button>' +
        '</div>' +
        '<form class="sp-check-form"><button type="submit" class="sp-primary">答え合わせ</button>' +
        '<output class="sp-status' + (cleared ? ' is-clear' : '') + '" aria-live="polite">' + status + '</output></form>';
      bind();
    }
    function bind() {
      root.querySelectorAll('[data-edge]').forEach(el => el.addEventListener('click', () => {
        const key = el.dataset.edge;
        snapshot();
        if (mode === 'wall') {
          if (walls.has(key)) walls.delete(key); else { walls.add(key); joins.delete(key); }
        } else if (mode === 'join') {
          if (joins.has(key)) joins.delete(key); else { joins.add(key); walls.delete(key); }
        }
        status = ''; cleared = false; save(); paint();
      }));
      root.querySelectorAll('[data-cell]').forEach(el => el.addEventListener('click', () => {
        if (mode !== 'color') return;
        const i = Number(el.dataset.cell);
        const value = colors[i] === ink ? 0 : ink; // 本編と同じトグル
        if (colors[i] === value) return;
        snapshot();
        colors[i] = value; status = ''; save(); paint();
      }));
      root.querySelectorAll('[data-mode]').forEach(el => el.addEventListener('click', () => { mode = el.dataset.mode; paint(); }));
      root.querySelectorAll('[data-ink]').forEach(el => el.addEventListener('click', () => { ink = Number(el.dataset.ink); paint(); }));
      root.querySelector('[data-act="undo"]').addEventListener('click', () => {
        const s = undoStack.pop();
        if (!s) return;
        walls = new Set(s.walls); joins = new Set(s.joins); colors = s.colors.slice();
        status = ''; cleared = false; save(); paint();
      });
      root.querySelector('[data-act="solution"]').addEventListener('click', () => {
        snapshot();
        walls = new Set(p.walls); joins = new Set();
        status = '答えの仕切りを表示しました。'; cleared = false; save(); paint();
      });
      root.querySelector('.sp-check-form').addEventListener('submit', ev => {
        ev.preventDefault();
        if (valid()) { cleared = true; status = '正解！'; }
        else { cleared = false; status = 'もう一度考えてみよう。'; }
        save(); paint();
      });
    }
    if (cleared) status = '正解！';
    paint();
  }
  return { mount };
})();
