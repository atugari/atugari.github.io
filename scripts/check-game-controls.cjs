// Run on the exact Japanese Pages output. Requests are fulfilled from disk.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2]||'_site'),base='https://pareasobi.com';
const homepage=fs.readFileSync(path.join(root,'index.html'),'utf8');
const newest=[...homepage.matchAll(/<a class="game-card" href="(\/[^"]+)"[^>]+data-published="([\d-]+)"/g)]
  .filter(([,url,date])=>date>'2026-12-30').sort((a,b)=>b[2].localeCompare(a[2])).slice(0,6).map(m=>m[1]);
async function test(browser,url,width,height) {
 const p=await browser.newPage({locale:'ja-JP',viewport:{width,height},hasTouch:true,isMobile:width<1000,serviceWorkers:'block'});
 p.setDefaultTimeout(12000);
 const errors=[];
 try{
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const uri=new URL(r.request().url());
   const f=path.resolve(root,'.'+decodeURIComponent(uri.pathname),uri.pathname.endsWith('/')?'index.html':'');
   if(uri.origin!==base||!f.startsWith(root+path.sep)||r.request().method()!=='GET'||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return r.abort();
   return r.fulfill({path:f});
  });
  await p.routeWebSocket('**/*',socket=>socket.close());
  await p.goto(base+url,{waitUntil:'load',timeout:30000});
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('html').getAttribute('lang'),'ja');
  if(await p.locator('#play-notes').count()){
    assert.ok(await p.locator('#play-notes').evaluate(e=>e.getBoundingClientRect().top>=innerHeight-2));
    await p.tap('#return-play');
    await p.waitForFunction(()=>scrollY===0);
  }
  if(url.endsWith('/magic-square.html')){
    const size=width===320?5:width===667?4:3;
    await p.selectOption('#magic-size',String(size));
    await p.tap('#magic-generate');
    await p.waitForSelector('.magic-question');
    await p.tap('.magic-question > summary');
    // The native details 'toggle' event renders the board in a later task.
    // Wait for a visible, interactive cell, then still check every blank.
    const cells=p.locator('.magic-question[open] .mp-cell');
    await cells.first().waitFor({state:'visible'});
    await p.waitForSelector('.magic-question[open] .mp-keypad button:enabled');
    const answer=await p.evaluate(()=>JSON.parse(localStorage.getItem('np-magic-square-v1')).items[0]);
    const gaps=answer.solution.filter((_,i)=>!answer.puzzle[i]);
    assert.equal(await cells.count(),gaps.length);assert.ok(gaps.length>0);
    const put=async v=>p.locator('.mp-keypad button').nth(v-1).tap();
    const tool=async name=>p.getByRole('button',{name,exact:true}).tap();
    const box=await cells.first().boundingBox();
    assert.ok(box.height>=42 && box.width>=38,'blank touch area');
    await cells.first().tap();await put(gaps[0]===1?2:1);await tool('答え合わせ');
    assert.match(await p.locator('.mp-controls [role=status]').innerText(),/違う/);
    await tool('一手戻す');assert.equal(await cells.first().textContent(),'');
    for(const v of gaps)await put(v);
    await tool('答え合わせ');assert.match(await p.locator('.mp-controls [role=status]').innerText(),/正解！/);
    p.once('dialog',d=>d.dismiss());await tool('やり直す');assert.notEqual(await cells.first().textContent(),'');
    p.once('dialog',d=>d.accept());await tool('やり直す');assert.equal(await cells.first().textContent(),'');
    await p.reload();await p.waitForSelector('.magic-question');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('np-magic-square-v1')).items[0]),answer);
  } else if(url==='/koguma-atelier/'){
    const keys=p.locator('#shelfTabs button,#shelf .cubby');
    assert.equal(await keys.count(),11);
    await p.waitForFunction(()=>!document.querySelector('.shop').getAnimations().some(a=>a.playState==='running'));
    assert.deepEqual(await keys.evaluateAll(nodes=>nodes.filter(e=>{
     const r=e.getBoundingClientRect();
     return r.width<36||r.height<40||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(e=>e.innerText)),[]);
    await p.tap('#shelfTabs [data-n="1"]');
    await p.waitForSelector('#shelfTabs [data-n="1"][aria-pressed=true]');
    await p.tap('#shelfTabs [data-n="0"]');
    await p.locator('.cubby').first().tap();await p.waitForSelector('#desk:visible');
  } else if(url==='/puzzles/pipes/'||url==='/maze-books/ice/'){
    await p.locator(url.includes('maze-books')?'.lv-btn:visible:enabled':'#start').first().tap();
    await p.tap('#pp-how');
    assert.ok((await p.locator('.pp-window p').first().innerText()).length>8);
    const hint=await p.locator('#first-move-text').textContent();
    assert.ok(hint && (await p.locator('.pp-window').innerText()).includes(hint));
    await p.tap('.pp-window .pp-stay');
    if(url.includes('pipes')){
      const board=p.locator('#board');
      const read=()=>board.locator('button').evaluateAll(ns=>ns.map(n=>n.ariaLabel).join(' '));
      const before=await read();
      await board.locator('button').first().tap();
      const after=await read();assert.notEqual(before,after);
      await p.tap('#reset');await p.tap('.pp-stay');assert.equal(await read(),after);
      await p.keyboard.press('Control+z');assert.equal(await read(),before);
      await board.locator('button').first().tap();
      await p.tap('#reset');await p.tap('.pp-restart');assert.equal(await read(),before);
    }else{
      await p.tap('#retry');await p.tap('.pp-stay');await p.waitForSelector('#retry:visible');
    }
  } else if(url==='/pudding/'){
    await p.tap('#help');await p.waitForSelector('dialog[open] a[href="/strategy/pudding/"]');
    await p.tap('dialog[open] .close');
  } else if(url==='/hanabi-fever/game.html'){
    await p.tap('#prefs');await p.waitForSelector('dialog[open]');
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
  assert.deepEqual(errors,[]);
 }catch(e){throw new Error(url+' '+width+'x'+height+' '+e.stack+' '+errors.join(', '))}finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-dev-shm-usage']});
 try{
  const current=JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'),'utf8')).version;
  const games=[...new Set([`/nanpure/releases/${current}/notebook/magic-square.html`,'/koguma-atelier/','/puzzles/pipes/','/maze-books/ice/','/pudding/','/hanabi-fever/game.html',...newest])];
  for(const url of games){
   for(const [w,h] of [[320,568],[667,375],[1280,800]]) await test(browser,url,w,h);
   console.log('Checked controls',url);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
