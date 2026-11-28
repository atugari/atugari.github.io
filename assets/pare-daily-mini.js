(() => {
  // 今日の4問ページのミニ問題（シルプレ）と日付表示。
  // ナンプレ・和同開珎・クロスワードは、それぞれ専用の仕組みでこのページに出している。
  const shiru = [[["", "○", "", "", "□", "△", "○", "", "□", "", "", "△"], [5, 6, 8, 9, 10]], [["○", "", "□", "", "○", "△", "□", "", "", "△", "", ""], [1, 5, 7, 9, 10, 11, 13]], [["△", "△", "", "", "□", "□", "○", "", "", "○", "", ""], [0, 7, 10, 12, 13]], [["", "", "○", "", "○", "△", "△", "", "□", "", "□", ""], [2, 9, 15]], [["△", "△", "", "", "□", "□", "", "", "", "○", "○"], [0, 5, 7, 9, 10, 11, 16]], [["", "", "", "", "△", "△", "○", "□", "", "", "○", "□"], [0, 7, 10, 12, 13]], [["", "△", "□", "□", "", "", "○", "○", "△", "", "", ""], [4, 8, 10, 11, 12]]];

  const pieces = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(new Date());
  const date = Object.fromEntries(pieces.map(({ type, value }) => [type, Number(value)]));
  const index = (Math.floor(Date.UTC(date.year, date.month - 1, date.day) / 86400000) % 7 + 7) % 7;
  document.querySelector('#date').textContent = date.month + '月' + date.day + '日（日本時間）の問題';

  function mountCheck(root, content, check) {
    root.innerHTML = content;
    const result = root.querySelector('output');
    root.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      result.textContent = check(root) ? '正解！' : 'もう一度考えてみよう。';
    });
    root.querySelector('form').addEventListener('input', () => { result.textContent = ''; });
  }

  const [symbols, solution] = shiru[index];
  const rooms = document.createElement('div');
  rooms.className = 'rooms';
  rooms.setAttribute('role', 'group');
  rooms.setAttribute('aria-label', 'シルプレの盤面');
  const edgeButtons = [];
  for (let square = 0; square < 12; square++) {
    const row = Math.floor(square / 4);
    const col = square % 4;
    const cell = document.createElement('span');
    cell.className = 'cell';
    cell.style.gridArea = (row * 2 + 1) + '/' + (col * 2 + 1);
    cell.textContent = symbols[square];
    cell.setAttribute('aria-label', (row + 1) + '行' + (col + 1) + '列 ' + (symbols[square] || '空欄'));
    rooms.append(cell);
    [[col < 3, row * 2 + 1, col * 2 + 2, '右'], [row < 2, row * 2 + 2, col * 2 + 1, '下']].forEach(([exists, gridRow, gridCol, side]) => {
      if (!exists) return;
      const edge = document.createElement('button');
      edge.type = 'button';
      edge.className = 'edge';
      edge.style.gridArea = gridRow + '/' + gridCol;
      edge.setAttribute('aria-label', (row + 1) + '行' + (col + 1) + '列の' + side + 'の仕切り');
      edge.setAttribute('aria-pressed', 'false');
      edgeButtons.push(edge);
      rooms.append(edge);
    });
  }
  const shirupure = document.querySelector('#shirupure-play');
  mountCheck(shirupure, '<form><button>答え合わせ</button><output aria-live="polite"></output></form><button type="button" data-solution>仕切りの答えを見る</button>',
    () => edgeButtons.every((edge, i) => (edge.getAttribute('aria-pressed') === 'true') === solution.includes(i)));
  shirupure.prepend(rooms);
  const status = shirupure.querySelector('output');
  for (const edge of edgeButtons) {
    edge.addEventListener('click', () => {
      edge.setAttribute('aria-pressed', String(edge.getAttribute('aria-pressed') !== 'true'));
      status.textContent = '';
    });
  }
  shirupure.querySelector('[data-solution]').addEventListener('click', () => {
    edgeButtons.forEach((edge, i) => edge.setAttribute('aria-pressed', String(solution.includes(i))));
    status.textContent = '答えの仕切りを表示しました。';
  });
})();
