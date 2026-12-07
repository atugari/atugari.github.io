(() => {
  // Manual banners are allowed only on these editorial guide pages.
  // Set the issued display ad unit ID only after site approval and review of Auto ads and consent settings.
  const slot = '';
  if (!/^\d+$/.test(slot) || location.origin !== 'https://pareasobi.com') return;
  const allowedGuidePaths = new Set(['/nanpure/guide/', '/nanpure/print/', '/nanpure/sudoku-types/']);
  const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  if (!allowedGuidePaths.has(path) || location.search || window.self !== window.top) return;
  // Load only when the display language is one AdSense supports.
  // Same 49-language list as the Morris page (AD_LANGS).
  const AD_LANGS = ["ja","en","zh-Hans","zh-Hant","ko","es","fr","de","pt","it","nl","sv","pl","cs","ru","id","vi","th","hi","ar","da","no","fi","el","hu","ro","bg","uk","hr","sr","sk","sl","et","lv","lt","ca","tr","ur","he","bn","pa","ta","te","ml","kn","mr","gu","ms","fil"];
  const rawLang = (document.documentElement.getAttribute('lang') || 'ja').trim();
  let lang;
  if (/^zh/i.test(rawLang)) lang = /hant|tw|hk|mo/i.test(rawLang) ? 'zh-Hant' : 'zh-Hans';
  else {
    lang = rawLang.split('-')[0].toLowerCase();
    if (lang === 'nb' || lang === 'nn') lang = 'no';
  }
  if (AD_LANGS.indexOf(lang) < 0) return;
  if (document.querySelector('.guide-banner')) return;

  // Below the explanatory article and links, never next to game inputs.
  const target = document.querySelector('main.guide-main');
  if (!target || !target.querySelector(':scope > article')) return;

  const client = 'ca-pub-5560584474086870';
  if (!document.querySelector('style[data-nanpure-banner]')) {
    const style = document.createElement('style');
    style.setAttribute('data-nanpure-banner', '');
    style.textContent = '.guide-banner{margin:3rem 0 2rem;text-align:center;color:var(--muted)}.guide-banner small{display:block;margin-bottom:.4rem}.guide-banner:has(>ins[data-ad-status="unfilled"]){display:none}@media print{.guide-banner{display:none}}';
    document.head.append(style);
  }
  const banner = document.createElement('aside');
  banner.className = 'guide-banner';
  banner.setAttribute('aria-label', '広告');
  const label = document.createElement('small');
  label.textContent = '広告';
  const unit = document.createElement('ins');
  unit.className = 'adsbygoogle';
  unit.style.display = 'block';
  unit.dataset.adClient = client;
  unit.dataset.adSlot = slot;
  unit.dataset.adFormat = 'horizontal';
  unit.dataset.fullWidthResponsive = 'false';
  banner.append(label, unit);
  target.append(banner);

  // The AdSense verification script may already be in <head>; do not load
  // the library twice.
  if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
    script.addEventListener('error', () => banner.remove());
    document.head.append(script);
  }
  (window.adsbygoogle = window.adsbygoogle || []).push({});
})();
