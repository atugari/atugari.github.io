(() => {
  'use strict';
  const field = document.getElementById('find');
  const empty = document.getElementById('empty');
  const result = document.getElementById('result');
  const normalize = s => s.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/(\d)[x×](?=\d)/g, '$1×').replace(/[・\sー\-]/g,'');
  const groups = Array.from(document.querySelectorAll('.jump a'), link => {
    const section = document.getElementById(link.hash.slice(1));
    const entries = Array.from(section.querySelectorAll('li'), row => ({
      row,
      words: [section.id === 'grow' ? '' : link.textContent, row.dataset.alias, ...Array.from(row.querySelectorAll('strong,small,strong + span'), el=>el.textContent)].map(normalize)
    }));
    return {link,section,entries};
  });
  const all = groups.reduce((n,group)=>n+group.entries.length,0);
  function filter(){
    const terms = field.value.trim().split(/\s+/u).map(normalize).filter(Boolean);
    let count = 0;
    for (const {section,link,entries} of groups) {
      let hits = 0;
      for(const {row,words} of entries){
        const match = terms.every(term=>words.some(text=>text.includes(term)));
        row.hidden = !match;
        if (match) hits++;
      }
      count += hits;
      section.hidden = link.hidden = hits===0;
      section.querySelector('.see').hidden = terms.length>0;
    }
    empty.hidden = count>0;
    result.textContent = terms.length ? all+'作品のうち'+count+'作品が見つかりました' : '';
  }
  function reset(){
    field.value = '';
    filter();
    remember();
    field.focus();
  }
  field.addEventListener('input',filter);
  field.addEventListener('keydown',e=>{
    if (e.key==='Escape'&&!e.isComposing&&field.value) {e.preventDefault();reset()}
  });
  for(const id of ['reset','again']) document.getElementById(id).addEventListener('click',reset);
  // Keep each search with its own history entry, including when the
  // browser discards this document while the game is open.
  function remember(){
    try {
      if ((history.state?.directoryQuery ?? '') === field.value) return;
      history.replaceState({...history.state, directoryQuery:field.value}, '');
    } catch { /* Filtering still works if history updates are unavailable. */ }
  }
  function restore(){
    const query = history.state?.directoryQuery;
    if (typeof query === 'string') field.value = query;
    filter();
  }
  document.addEventListener('click', e=>{
    if (e.target.closest('a[href]')) remember();
  });
  window.addEventListener('pagehide',remember);
  window.addEventListener('pageshow',restore);
  window.addEventListener('popstate',restore);
  window.addEventListener('hashchange',()=>{
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('section[hidden]')) {field.value='';filter();target.scrollIntoView()}
  });
  restore();
  document.getElementById('tools').hidden = false;
})();
