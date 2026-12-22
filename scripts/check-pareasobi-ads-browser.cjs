// Test the assembled template offline. Only synthetic units are used, all requests are intercepted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {execFileSync} = require('node:child_process');
const root = path.resolve(process.argv[2] || '_site');
const origin = 'https://pareasobi.com';
const fixtures = JSON.parse(execFileSync('python3', ['-c', `
import runpy,sys,json
from pathlib import Path
module = runpy.run_path(sys.argv[1])
fixtures = {}
for name in (*module['ADSENSE_ARTICLES'], *module['GAME_GUIDES']):
    page = Path(sys.argv[2])/name
    text = module['update_page'](page.read_text(), Path(name))[0]
    if name in module['ADSENSE_ARTICLES']:
        text = module['update_page'](text, Path(name), '0000000001')[0]
    else:
        text = module['game_guide_banner'](text, name, '0000000001')
    fixtures['/'+name.removesuffix('index.html')] = text
print(json.dumps(fixtures, ensure_ascii=False))
`, path.join(__dirname, 'apply-pareasobi-ui.py'), root], {maxBuffer:16*1024*1024}));

async function render(browser, routePath, width, scenario = 'standard') {
  const page = await browser.newPage({viewport:{width,height:760},serviceWorkers:'block'});
  page.setDefaultTimeout(8000);
  const requests = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'pagead2.googlesyndication.com') {
      requests.push(url.href);
      if (scenario === 'blocked') return route.abort();
      return route.fulfill({contentType:'application/javascript',body:`
        googlefc.showRevocationMessage = () => window.revoked = true;
        googlefc.callbackQueue.forEach(item => item.CONSENT_API_READY?.());
        document.querySelector('ins.adsbygoogle').style.height='90px';
      `});
    }
    if (url.origin !== origin) return route.abort();
    if (scenario === 'missingCSS' && url.pathname === '/assets/pare-advertising.css') return route.abort();
    if (route.request().resourceType() === 'document' && fixtures[url.pathname]) {
      let body = fixtures[url.pathname];
      if (scenario === "empty") body = body.replace(/(<main[^>]*>)[\s\S]*?(?=<aside class="pare-advertising")/, "$1");
      if (scenario === 'singleNotice') body = body.replace(/(<main[^>]*>)[\s\S]*?(?=<aside class="pare-advertising")/, '$1<p>ただいま準備中です。</p><p hidden>説明</p><p role="alert">再試行</p>');
      if (scenario === 'wrongPolicy') body = body.replaceAll('privacy.html', 'expired-privacy.html');
      if (scenario === 'foreignPolicy') body = body.replaceAll('href="privacy.html', 'href="https://example.invalid/privacy.html');
      if (scenario === 'noPolicy') body = body.replaceAll('privacy.html', 'unrelated.html');
      if (scenario === 'transparentArticle') body = body.replace(/(<main[^>]*>)[\s\S]*?(?=<aside class="pare-advertising")/, '$1<div style="opacity:0"><p>説明</p><p>例題</p></div>');
      if (scenario === 'clippedArticle') body = body.replace(/(<main[^>]*>)[\s\S]*?(?=<aside class="pare-advertising")/, '$1<div style="height:0;overflow:hidden"><p>説明</p><p>例題</p></div>');
      if (scenario === 'hiddenTextMenu') body = body.replace(/(<main[^>]*>)[\s\S]*?(?=<aside class="pare-advertising")/, '$1<ul><li><a href="/">トップ</a><span style="display:none">説明</span></li><li><a href="/faq.html">質問</a><span style="opacity:0">例題</span></li></ul>');
      if (scenario === 'clippedPolicy') body = body.replace('</head>', '<style>a[href*="privacy.html"]{display:block!important;height:0!important;overflow:hidden!important}</style></head>');
      if (scenario === 'linksOnly') body = body.replace(/(<main[^>]*>)[\s\S]*?(?=<aside class="pare-advertising")/, '$1<ul><li><p><a href="/guide.html">使い方</a></p></li><li><p><a href="/privacy.html">プライバシー</a></p></li></ul>');
      if (scenario === 'transparentPolicy') body = body.replace('</head>', '<style>a[href*="privacy.html"]{opacity:0!important}</style></head>');
      if (scenario === 'hiddenLabel') body = body.replace('</head>', '<style>.pare-ad-label{display:none!important}</style></head>');
      if (scenario === 'noLabel') body = body.replace('>広告</p>', '></p>');
      if (scenario === 'noindex') body = body.replace('</head>', '<meta name="googlebot" content="none"></head>');
      if (scenario === 'canonical') body = body.replace('href="'+origin+url.pathname+'"','href="'+origin+'/other/"');
      return route.fulfill({contentType:'text/html;charset=utf-8',body});
    }
    const file = path.join(root, url.pathname);
    if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
    return route.fulfill({path:file});
  });
  try {
    if (scenario === 'gpc') await page.addInitScript(() => Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
    if (scenario === 'dnt') await page.addInitScript(() => Object.defineProperty(navigator,'doNotTrack',{value:'1'}));
    if (scenario === 'print') await page.emulateMedia({media:'print'});
    await page.goto(origin + routePath, {waitUntil:'load'});
    const ad = page.locator('aside.pare-advertising');
    assert.equal(await ad.count(),1);
    assert.equal(await page.locator('ins.adsbygoogle').getAttribute('data-ad-slot'),'0000000001');
    await page.addScriptTag({url:origin+'/assets/pare-advertising.js'});
    if (scenario === 'search' && routePath === '/game-quiz/library.html') {
      await page.fill('#searchBox','ふぁみこん １９８３');
      assert.equal(await page.locator('#history-famicom').isVisible(),true);
      await page.fill('#searchBox','会社の沿革 ふぁみこん');
      assert.equal(await page.locator('#history-famicom').isVisible(),true);
      await page.fill('#searchBox','リンク切れを報告');
      assert.equal(await page.locator('.qrow:not([hidden])').count(),0);
      assert.equal(await ad.isVisible(),false);
      await page.click('#quiz-reset');
      assert.equal(await page.locator('.qrow[hidden]').count(),0);
    }
    if (scenario === 'search' || scenario === 'reset') {
      await page.fill('#searchBox','no results here');
      assert.equal(await page.inputValue('#searchBox'), 'no results here');
    }
    if (scenario === 'favorites') {
      await page.click('#k-filters [data-set="stars"]');
      assert.equal(await page.locator('.gamebox:visible').count(),0);
    }
    if (scenario === 'sizes') await page.locator('#shelves button.openbtn').first().click();
    if (scenario === 'overlay') await page.locator('#pbOverlay').evaluate(el => el.hidden=false);
    await page.evaluate(() => window.scrollTo(0,document.documentElement.scrollHeight));
    if (scenario === 'reset') {
      // Let the observer see the end of the empty list, then restore all items.
      await page.waitForTimeout(300);
      assert.equal(requests.length,0);
      await page.fill('#searchBox','');
      await page.waitForTimeout(300);
      assert.equal(requests.length,0,'restoring a long list must not fetch a distant ad');
      await page.evaluate(() => window.scrollTo(0,document.documentElement.scrollHeight));
      await page.waitForFunction(() => typeof window.googlefc?.showRevocationMessage === "function");
      assert.equal(requests.length,1);
      return;
    }
    if (scenario !== 'standard') {
      await page.waitForTimeout(300);
      assert.equal(await ad.isVisible(),false);
      assert.equal(requests.length,scenario === 'blocked' ? 1 : 0);
      return;
    }
    await page.waitForFunction(() => typeof window.googlefc?.showRevocationMessage === 'function');
    assert.equal(requests.length,1);
    assert.equal(await page.evaluate(() => window.adsbygoogle.length),1);
    assert.equal(await ad.locator('.pare-ad-label').innerText(),'広告');
    const rect = await ad.boundingBox();
    assert.ok(rect && rect.width >= 200 && rect.x >= -1 && rect.x + rect.width <= width+1,JSON.stringify(rect));
    await page.locator('#pare-ad-privacy').click();
    assert.equal(await page.evaluate(() => window.revoked),true);
    if (await page.locator('#searchBox').count()) {
      await page.fill('#searchBox','no results here');
      assert.equal(await ad.isVisible(),false);
      assert.equal(await page.locator('#pare-ad-privacy').isVisible(),false);
      await page.fill('#searchBox','');
      assert.equal(await ad.isVisible(),true);
      assert.equal(requests.length,1);
    }
    if (routePath === '/kuuki/') {
      await page.click('#k-filters [data-set="stars"]');
      assert.equal(await ad.isVisible(),false);
      assert.equal(await page.locator('#pare-ad-privacy').isVisible(),false);
      await page.click('#k-filters [data-set="all"]');
      assert.equal(await ad.isVisible(),true);
      assert.equal(requests.length,1);
    }
    await ad.locator('ins').evaluate(el => el.dataset.adStatus='unfilled');
    assert.equal(await ad.isVisible(),false);
    await ad.locator('ins').evaluate(el => el.dataset.adStatus='filled');
    await page.emulateMedia({media:'print'});
    assert.equal(await ad.isVisible(),false);
    assert.deepEqual(errors,[]);
  } catch (error) {
    throw Error(routePath+' '+scenario+' '+width+'px: '+error.message);
  } finally { await page.close(); }
}
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const tests = Object.keys(fixtures).flatMap(name => [360,1280].map(width=>[name,width]));
    for (const scenario of ['clippedArticle','hiddenTextMenu','clippedPolicy','transparentArticle','linksOnly','transparentPolicy','hiddenLabel']) {
      tests.push(['/guide.html',360,scenario]);
    }
    tests.push(['/guide.html',360,'singleNotice'],['/guide.html',360,'wrongPolicy'],['/guide.html',360,'foreignPolicy'],
      ['/guide.html',360,'empty'],['/guide.html',360,'missingCSS'],['/guide.html',360,'noPolicy'],['/guide.html',360,'noLabel'],['/faq.html',390,'gpc'],['/guide.html',390,'blocked'],['/guide.html?private=1',390,'query'],
      ['/about.html',390,'print'],['/faq.html',390,'dnt'],['/first-move/',390,'noindex'],
      ['/first-move/',390,'canonical'],['/puzzle-books/',390,'search'],['/puzzle-books/',390,'sizes'],
      ['/kuuki/',390,'favorites'],['/game-quiz/library.html',390,'search'],['/kuuki/',390,'search'],['/kuuki/',390,'reset'],['/puzzle-books/',390,'reset'],['/puzzle-books/',390,'overlay']);
    const results=await Promise.allSettled(Array.from({length:3},async()=>{
      while(tests.length) await render(browser,...tests.shift());
    }));
    for (const result of results) if(result.status==='rejected') throw result.reason;
    await require('./check-pareasobi-play-layout.cjs')(browser,root);
    console.log('Checked '+Object.keys(fixtures).length+' manual banner placements on mobile and desktop, plus exclusion cases.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
