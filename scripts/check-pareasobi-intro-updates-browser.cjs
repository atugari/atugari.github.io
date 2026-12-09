// Focused real-browser checks for the collapsible game introductions and home updates entry.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'_site'),site='https://atugari.github.io';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
const pages=['wado','crossword','shirupure','studio'];
async function contextFor(browser,width,height){
 const context=await browser.newContext({viewport:{width,height},locale:'ja-JP',isMobile:width<=600,serviceWorkers:'block'});
 await context.addInitScript(()=>{Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'});localStorage.removeItem('np-release-seen');});
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='pagead2.googlesyndication.com')return route.fulfill({status:200,contentType:'application/javascript',body:'/* AdSense is disabled in automated checks. */'});
  if(u.origin===site){
   const relative=decodeURIComponent(u.pathname).replace(/^\//,'');
   const file=path.join(root,relative+(u.pathname.endsWith('/')?'index.html':''));
   if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({status:200,contentType:types[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
   return route.fulfill({status:404,body:'not found'});
  }
  if(route.request().method()!=='GET'&&route.request().method()!=='OPTIONS')return route.abort();
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({version:1,total:0,counts:{},puzzles:[],challenges:[]})});
 });
 return context;
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const context=await contextFor(browser,width,height),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   for(const key of pages){
    await page.goto(site+'/puzzles/'+key+'/',{waitUntil:'domcontentloaded'});
    const intro=page.locator('details.game-intro'),summary=intro.locator('summary'),frame=page.locator('#game');
    if(key==='shirupure'){
     // Reading controls hide the original header. Detailed instructions must
     // still be reachable from the compact disclosure next to the frame.
     const help=page.locator('#shirupure-help'),toggle=help.locator(':scope > summary');
     await frame.waitFor({state:'visible',timeout:30000});
     await page.locator('body > header').waitFor({state:'hidden',timeout:10000});
     assert.equal(await help.evaluate(e=>e.open),false,'shirupure starts with help collapsed');
     await toggle.press('Enter');
     assert.equal(await help.evaluate(e=>e.open),true,'shirupure help opens by keyboard');
     const example=help.locator('details[aria-label="シルプレの解き方の実例"]');
     await example.locator('summary').click();
     assert.equal(await example.evaluate(e=>e.open),true,'shirupure worked example opens');
     assert.equal(await example.locator('table').count(),3,'all three worked example boards are present');
     for(const url of ['/privacy.html','/terms.html','/contact.html']){
      const link=help.locator('nav a[href="'+url+'"]');
      assert(await link.isVisible(),'shirupure policy link remains reachable: '+url);
      assert.equal(await link.getAttribute('target'),'_blank','leaves the game open');
     }
     const expanded=await frame.boundingBox();assert(expanded&&expanded.height>120,'shirupure keeps a usable game area with help open');
     await toggle.press('Enter');
     assert.equal(await help.evaluate(e=>e.open),false,'shirupure help can be closed');
     continue;
    }
    if(key==='wado'){assert.equal(await intro.count(),0,'wado intro removed');assert.equal(await page.locator('#levels .lv-main').count(),10,'wado shows 10 difficulty buttons');const wbox=await page.locator('#levels').boundingBox();assert(wbox&&wbox.height>120,'wado has a usable play area');continue;}
    if(key==='studio'){/* シルプレ工房は単独ページ版（生成はサーバー側）に作り替えたため、iframeの代わりにアプリ本体の表示を確認する */assert.equal(await intro.evaluate(e=>e.open),false,'studio starts collapsed');assert.equal(await page.locator('script[src*="../entry.js"]').count(),0,'studio no longer loads the shell entry script');await page.locator('#studio-app .choice').first().waitFor({state:'visible',timeout:30000});const sbox=await page.locator('#studio-app').boundingBox();assert(sbox&&sbox.height>120,'studio has a usable play area');continue;}
    if(key==='crossword'){/* クロスワードは今日の3,060問と同じ作り（タイトル画面＋遊ぶ画面）に作り替えたため、紹介文は「このページについて」の折りたたみで確認し、盤面はタイトル画面で問題を選んで遊ぶ画面に入ってから確認する */const about=page.locator('details.about-fold'),aboutSummary=about.locator('summary');assert.equal(await about.evaluate(e=>e.open),false,'crossword about starts collapsed');await page.locator('#genreChips > *').first().waitFor({state:'visible',timeout:30000});assert.equal(await page.locator('#genreChips > *').count(),5,'crossword shows 5 genre chips');assert.equal(await page.locator('#clueChips > *').count(),3,'crossword shows 3 clue chips');await aboutSummary.click();assert.equal(await about.evaluate(e=>e.open),true,'crossword about opens');await aboutSummary.click();assert.equal(await about.evaluate(e=>e.open),false,'crossword about closes');await page.locator('.shelfBody:not([hidden]) .tile:enabled').first().click();await page.locator('#boardWrap table.cw').waitFor({state:'visible',timeout:30000});const cbox=await page.locator('#boardWrap').boundingBox();assert(cbox&&cbox.height>120,'crossword has a usable play area');continue;}
    await intro.waitFor();assert.equal(await intro.evaluate(e=>e.open),false,key+' starts collapsed');
    await frame.waitFor({state:'visible',timeout:30000});
    await page.waitForFunction(()=>{const f=document.querySelector('#game');try{return !!f?.contentDocument?.querySelector('main')}catch{return false}},null,{timeout:30000});
    const before=await frame.boundingBox();assert(before&&before.height>120,key+' has a usable play area while collapsed');
    await summary.click();assert.equal(await intro.evaluate(e=>e.open),true,key+' opens');
    const expanded=await frame.boundingBox();assert(expanded&&expanded.height>80,key+' keeps the game visible while expanded');
    await summary.click();assert.equal(await intro.evaluate(e=>e.open),false,key+' closes');
    const after=await frame.boundingBox();assert(after&&after.height>120,key+' restores the play area after closing');
   }
   assert.deepEqual(errors,[], 'no browser runtime errors at '+width+'px');
   await context.close();
  }
  const context=await contextFor(browser,390,844),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(site+'/nanpure/',{waitUntil:'domcontentloaded'});
  const entry=page.locator('.home-updates-entry');
  await entry.waitFor({state:'visible',timeout:30000});
  assert.equal(await entry.locator('.home-updates-dot').count(),1,'unread indicator appears for a new release');
  await entry.click();
  await page.locator('.update-news').waitFor({state:'visible',timeout:15000});
  const seen=await page.evaluate(()=>localStorage.getItem('np-release-seen'));
  assert(seen&&/^\d{4}\.\d{2}\.\d+\.\d+$/.test(seen),'opening updates persists the seen release version');
  await page.locator('.game-dialog .dialog-close').click();
  await page.waitForFunction(()=>document.querySelector('.home-updates-entry .home-updates-dot')===null);
  assert.equal(await page.locator('.update-news').count(),0,'updates panel closes');
  assert.deepEqual(errors,[],'no home runtime errors');
  await context.close();
  console.log('PASS collapsible introductions: 4 games × mobile/desktop, shirupure example and policy links reachable after startup; PASS home updates: unread marker, open, mark-read persistence and close');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
