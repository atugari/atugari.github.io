(() => {
  // 今日の4問ページの日付表示。
  // 4問とも、それぞれ専用の仕組みでこのページに出している
  // （ナンプレ＝今日の問題ウィジェット、和同開珎・クロスワード・シルプレ＝各専用プレイヤー）。
  const pieces = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(new Date());
  const date = Object.fromEntries(pieces.map(({ type, value }) => [type, Number(value)]));
  document.querySelector('#date').textContent = date.month + '月' + date.day + '日（日本時間）の問題';
})();
