(() => {
  const $ = s => document.querySelector(s);
  const cards = [...document.querySelectorAll('#catalog article')];
  const filters = [...document.querySelectorAll('#filters button')];
  const query = $('#query'), saved = $('#saved');
  const key = 'pare:strategy:bookmarks:v1';
  const ids = cards.map(card => card.querySelector('.save').dataset.key);
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  const byGame = cards.map(c => {
    const list = c.querySelector('.by-game');
    if(!list) return null;
    const links = [...list.querySelectorAll('a')].map(link => ({
      link, name: norm(link.textContent).replace(/[・、。？！\s]/g,'')
    }));
    return {list, links, last: ''};
  });
  const terms = cards.map(c => {
    const content = [c.dataset.tags, c.querySelector('.by-game') ? '遊び方 解き方 攻略' : '', c.querySelector('.story').textContent,
      filters[+c.dataset.cat].textContent, c.querySelector('.actions a:last-child')?.pathname.split('/').filter(Boolean).pop()];
    const normalized = norm(content.join(' '));
    return normalized+' '+normalized.replace(/[・、。？！]/g,'');
  });
  const warn = () => $('#notice').textContent = 'このブラウザでは保存できないため、しおりはこのページを開いている間だけ使えます。';
  let stars = new Set(), category = '0', only = false;
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      if(Array.isArray(data)) stars = new Set(ids.filter(id => data.includes(id)));
    } catch { warn(); }
  }
  function render() {
    const words = norm(query.value).trim().split(/\s+/);
    const gameWords = words.map(w=>w.replace(/[・、。？！]/g,'')).filter(Boolean);
    let count = 0;
    cards.forEach((card,i) => {
      const marked = stars.has(ids[i]);
      card.querySelector('.save').setAttribute('aria-pressed',marked);
      card.hidden = (only && !marked) || (category !== '0' && category !== card.dataset.cat) || !words.every(w=>terms[i].includes(w));
      const group = byGame[i];
      if(group && group.last !== query.value) {
        const hits = group.links.filter(({name})=>gameWords.some(w=>name.includes(w)));
        group.links.forEach(item=>item.link.hidden = hits.length > 0 && !hits.includes(item));
        group.list.open = hits.length > 0;
        group.list.querySelector('summary').textContent = hits.length ? '該当する例題' : 'ゲーム別に選ぶ';
        group.last = query.value;
      }
      if(!card.hidden) count++;
    });
    saved.querySelector('span').textContent = stars.size;
    saved.setAttribute('aria-pressed',only);
    filters.forEach(b=>b.setAttribute('aria-pressed',category===b.dataset.filter));
    $('#empty').hidden = count > 0;
    $('#empty h2').textContent = only && !stars.size ? 'しおりはまだありません' : '条件に合う記事が見つかりません';
    $('#empty p').textContent = only && !stars.size ? '記事のしおりマークを押すと、この端末で読み返せます。' : '検索する言葉を短くするか、ジャンルを変えてみてください。';
    const listed = count - Number(!cards[0].hidden);
    $('.list-head').hidden = listed===0;
    $('.list-head h2').textContent = only ? 'しおりを付けた記事' : '攻略記事';
    $('#total').textContent = listed+'件';
  }
  function change() {
    render();
    try { history.replaceState({category,only,q:query.value},''); } catch {}
  }
  function reset() {category='0';only=false;query.value='';}
  load();
  window.addEventListener('pageshow',e=>{ if(e.persisted && !$('#notice').textContent) { load(); render(); } });
  if(history.state && filters.some(b=>b.dataset.filter===history.state.category)){
    category=history.state.category;only=!!history.state.only;query.value=history.state.q||'';
  }
  cards.forEach((card,i) => {
    const b = card.querySelector('.save');
    b.hidden=false;
    b.onclick=()=>{
      if(stars.has(ids[i])) stars.delete(ids[i]); else stars.add(ids[i]);
      try {localStorage.setItem(key,JSON.stringify([...stars]));} catch {warn();}
      render();
      if(card.hidden) saved.focus({preventScroll:true});
    };
  });
  filters.forEach(b=>b.onclick=()=>{category=b.dataset.filter;change();});
  query.oninput=change;
  saved.onclick=()=>{const prev=only;reset();only=!prev;change();};
  $('#empty button').onclick=()=>{reset();change();query.focus();};
  window.addEventListener('storage',e=>{if(e.key===key || !e.key){load();render();}});
  $('#tools').hidden=$('#filters').hidden=false;
  render();
})();
