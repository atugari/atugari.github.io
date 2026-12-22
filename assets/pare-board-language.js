// Use the selected guide's language for this visit. Direct visits still use
// the game's saved preference. Keep the room and all other URL parameters.
function pareInitialLanguage(fallback, languages) {
  const query = (new URL(location.href).searchParams.get('lang') || '').toLowerCase();
  return languages.find(lang => lang.toLowerCase() === query) || fallback;
}
function pareUpdateLanguage(lang) {
  const url = new URL(location.href);
  if (!url.searchParams.has('lang')) return;
  url.searchParams.set('lang', lang.toLowerCase());
  try { history.replaceState(history.state, '', url); } catch (_) {}
}

document.addEventListener('DOMContentLoaded', () => {
  const mahjong = !!document.querySelector('#langSel2');
  const id = name => document.getElementById(name);
  const gameLanguage = () => document.documentElement.lang || 'ja';
  const home = () => gameLanguage() === 'ja' ? '/' : '/' + gameLanguage().toLowerCase() + '/';
  const countText = (n,total) => n+' / '+total;
  // The two original buttons both opened the same settings page at the top.
  // Keep the pre-game route and take the secondary action to the language row.
  if (mahjong) {
    id('btnToSettings').addEventListener('click', () => {
      const search = id('langSearch');
      if (!id('scr-settings').classList.contains('on')) return;
      search.focus({preventScroll:true});
      search.closest('.setrow').scrollIntoView({block:'center',behavior:'instant'});
    });
    const names = [];
    for (const locale of ['ja','en']) {
      try { names.push(new Intl.DisplayNames([locale], {type:'language'})); }
      catch (_) { /* Keep native names and codes on older browsers. */ }
    }
    const norm = s => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '');
    const choices = LANGS.map(([code, name]) => {
      const aliases = [code,name];
      for (const formatter of names) {
        try { aliases.push(formatter.of(code) || ''); } catch (_) {}
      }
      return {code,name,aliases:aliases.map(norm)};
    });
    id('langSearch').addEventListener('input', event => {
      const query=norm(event.target.value.trim());
      if (!query) return;
      const select = id('langSel2');
      select.replaceChildren();
      for (const item of choices) {
        if (item.aliases.some(alias => alias.includes(query))) {
          select.add(new Option(item.name,item.code));
        }
      }
      select.value=gameLanguage();
    });
  }
  const pickers = [];
  for (const key of mahjong ? ['langSel2'] : ['langSelDoor','langSelSettings']) {
    const select = id(key);
    const input = id(mahjong ? 'langSearch' : key+'Search');
    if (!select || !input) continue;
    const count = mahjong ? document.createElement('small') : select.parentElement.querySelector('small');
    if (mahjong) {
      count.setAttribute('aria-live', 'polite');
      count.style.whiteSpace = 'nowrap';
      select.after(count);
    }
    const total = select.options.length;
    function sync() {
      select.querySelector('option[data-prompt]')?.remove();
      const n = select.options.length;
      select.disabled = n === 0;
      // A filtered list not containing the current language otherwise looks
      // blank, even with one exact match. Do not apply a match until chosen.
      if (n && select.selectedIndex < 0) {
        const hint = new Option('▾ '+countText(n,total), '');
        hint.disabled = true;
        hint.dataset.prompt = '1';
        select.prepend(hint);
        hint.selected = true;
      }
      count.textContent = countText(n,total);
      select.setAttribute('aria-label', mahjong ? t('lang') : t('doorLangLabel'));
      input.setAttribute('aria-label', input.placeholder);
    }
    function clear() {
      input.value = '';
      input.dispatchEvent(new Event('input', {bubbles:true}));
    }
    input.addEventListener('input', sync);
    input.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); clear(); return; }
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const matches = Array.from(select.options).filter(o => !o.disabled);
      if (matches.length === 1) {
        select.value = matches[0].value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      } else if (matches.length) select.focus();
    });
    select.addEventListener('change', () => { if (select.value) clear(); });
    pickers.push({input,clear,sync});
  }

  function refresh() {
    const lang = gameLanguage();
    const ja = lang === 'ja';
    const back = document.querySelector(mahjong ? '.door-back' : '#doorBackPare');
    if (back) back.href = home();
    for (const picker of pickers) { if (picker.input.value) picker.clear(); else picker.sync(); }
    if (mahjong) {
      id('btnStart').textContent = ja ? '対戦する（ルール設定へ）' : t('homePlay')+' → '+t('settingsTitle');
      id('btnToSettings').textContent = '🌐 '+t('lang');
      const backToPlayers = ja ? '← 対戦人数の選択に戻る' : (document.documentElement.dir==='rtl'?'→ ':'← ')+t('playTitle');
      id('btnBackHome').textContent = backToPlayers;
      id('btnBackHome2').textContent = backToPlayers;
      id('btnGuide').textContent = ja ? '遊び方と説明' : t('rules')+' (日本語)';
      id('btnOnline').textContent = ja ? 'オンライン対戦' : t('online')+' (日本語)';
      document.querySelector('.door-note').textContent = ja
        ? 'オンライン対戦は4人打ちの「ふつう」ルールです。空いた席にはCPUが入ります。'
        : t('online')+' · '+t('m4t');
      id('mjBackHome').textContent = t('backHome');
      id('btnBackFromGuide').textContent = t('backHome');
      for (const section of ['scr-online','mjReconnect','scr-guide','scr-updates']) {
        if (id(section)) { id(section).lang='ja'; id(section).dir='ltr'; }
      }
      for (const button of ['mjBackHome','btnBackFromGuide','btnBackFromUpdates']) {
        if (id(button)) { id(button).lang = lang; id(button).dir = 'auto'; }
      }
    }
    for (const box of document.querySelectorAll('.pare-pair')) {
      const [top, contact] = box.querySelectorAll('.pare-link');
      if (!top || !contact) continue;
      box.setAttribute('aria-label',ja?'パレあそびのご案内':'Pare Asobi');
      top.href=home();
      const label = ja ? 'パレあそびへ戻る' : t(mahjong?'back':'backToPare');
      const support = ja ? 'お問い合わせ・感想・要望' : mahjong ? 'お問い合わせ (日本語)' : t('contact')+' (日本語)';
      for (const [link,text] of [[top,label],[contact,support]]) {
        link.setAttribute('aria-label',text);
        const caption = link.querySelector('span');
        if (ja) {
          // Preserve the natural line break when switching back to Japanese.
          const parts = link === top ? ['パレあそび','へ戻る'] : ['お問い合わせ・','感想・要望'];
          caption.replaceChildren(...parts.map(part => {
            const word = document.createElement('span');
            word.textContent = part;
            return word;
          }));
        } else caption.textContent = text;
      }
      contact.lang = mahjong ? 'ja' : lang;
    }
  }
  // The games update the lang attribute while applying their translation.
  // Their own dictionaries remain the source for button labels.
  new MutationObserver(refresh).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
  refresh();
});
