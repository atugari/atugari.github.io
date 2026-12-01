'use strict';
/* 今日の4問（X出題分）用和同開珎プレイヤー。
   daily.html の和同開珎ウィジェット（本編の「今日の問題」と同じ見た目）を
   コピーし、問題を引数で受け取るようにしたもの。判定は本編と同じく
   「全部の熟語が成り立つ漢字の一覧（answers）」との照合で、一覧は
   変換時に NPWado で事前計算して data.json に入っている。
   解いた記録の保存キーは呼び出し側が名前空間化して渡す
   （本編の日替わり記録 pare-wado-daily とは混ざらない）。 */
window.FourWado = (() => {
  const POSITIONS = ['top', 'left', 'right', 'bottom'];
  function mount(el, pz, opts) {
    const saveKey = (opts && opts.saveKey) || 'pareFourWado';
    let solved = false;
    el.innerHTML =
      '<p class="wd-q">真ん中に入る漢字は？</p>' +
      '<div class="wd-board" role="img" aria-label="和同開珎問題の盤面">' +
      '<div class="wd-cell wd-pos-top" data-arm="top"></div><div class="wd-arrow wd-pos-atop">↓</div>' +
      '<div class="wd-cell wd-pos-left" data-arm="left"></div><div class="wd-arrow wd-pos-aleft">→</div>' +
      '<div class="wd-cell wd-center wd-pos-center" data-center>？</div><div class="wd-arrow wd-pos-aright">→</div>' +
      '<div class="wd-cell wd-pos-right" data-arm="right"></div>' +
      '<div class="wd-arrow wd-pos-abottom">↓</div><div class="wd-cell wd-pos-bottom" data-arm="bottom"></div>' +
      '</div>' +
      '<form class="wd-answer-row"><input type="text" autocomplete="off" placeholder="中央の漢字1文字" aria-label="中央に入る漢字"><button type="submit" class="wd-primary">答える</button></form>' +
      '<p class="wd-feedback" role="status"></p>' +
      '<p class="wd-alt-note">別の漢字でも全部の熟語が成り立つ場合があります。辞書に無い言葉は正解にならないことがあります。</p>' +
      '<div class="wd-example" hidden></div>';
    const center = el.querySelector('[data-center]');
    const input = el.querySelector('.wd-answer-row input');
    const feedback = el.querySelector('.wd-feedback');
    const example = el.querySelector('.wd-example');
    for (const k of POSITIONS) {
      el.querySelector('[data-arm="' + k + '"]').textContent = pz.arms[k] || '';
    }
    function showExample() {
      const items = (pz.words || []).map(w =>
        '<li>' + w.word + (w.reading ? '（' + w.reading + '）' : '') + '</li>').join('');
      example.innerHTML = '<h3>解答例：' + pz.answer + '</h3><ul>' + items + '</ul>';
      example.hidden = false;
    }
    function markSolved(v) {
      solved = true;
      center.textContent = v;
      center.classList.add('wd-solved');
      input.value = v;
      input.disabled = true;
      feedback.textContent = v === pz.answer ? '正解！' : '正解！ その漢字でも全部の熟語が成り立ちます。';
      feedback.className = 'wd-feedback ok';
      showExample();
    }
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) || 'null');
      if (saved && typeof saved.v === 'string' && pz.answers.includes(saved.v)) markSolved(saved.v);
    } catch (e) {}
    el.querySelector('.wd-answer-row').addEventListener('submit', e => {
      e.preventDefault();
      if (solved) return;
      const v = input.value.trim();
      if (!v) return;
      if (pz.answers.includes(v)) {
        markSolved(v);
        try { localStorage.setItem(saveKey, JSON.stringify({ v })); } catch (err) {}
      } else {
        feedback.textContent = 'ちがうみたい。もう一度考えてみて。';
        feedback.className = 'wd-feedback ng';
      }
    });
  }
  return { mount };
})();
