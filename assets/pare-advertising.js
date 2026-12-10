(() => {
  'use strict';

  const liveHosts = ['pareasobi.com', 'www.pareasobi.com'];
  if (location.protocol !== 'https:' || !liveHosts.includes(location.hostname) || window.top !== window) return;

  const block = document.querySelector('.pare-advertising');
  const unit = block?.querySelector('ins.adsbygoogle');
  if (!unit) return;

  const publisher = document.querySelector('meta[name="google-adsense-account"]')?.content;
  if (publisher !== unit.dataset.adClient || !/^ca-pub-[0-9]{16}$/.test(publisher)
      || !/^[0-9]{10}$/.test(unit.dataset.adSlot)) return;

  const choices = document.querySelector('#pare-ad-privacy');
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({
    CONSENT_API_READY() {
      if (choices && typeof window.googlefc.showRevocationMessage === 'function') {
        choices.hidden = false;
        choices.onclick = () => window.googlefc.showRevocationMessage();
      }
    },
  });

  const loader = document.createElement('script');
  loader.async = true;
  loader.crossOrigin = 'anonymous';
  loader.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + publisher;
  loader.addEventListener('error', () => { block.hidden = true; }, { once: true });
  block.hidden = false;
  document.head.append(loader);

  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.push({});
})();
