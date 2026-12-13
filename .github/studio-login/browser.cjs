const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/confirm.html','utf8');
const origin='https://studio.pareasobi.com';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
try{
for(const width of [320,390,1280]) {
 const context=await browser.newContext({viewport:{width,height:780},serviceWorkers:'block'});
 const page=await context.newPage();
 const logins=[];
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<a href="/api/login">Login</a>'});
  if(url.pathname==='/api/login' && url.search==='')return route.fulfill({contentType:'text/html;charset=utf-8',body:html});
  logins.push(url.href);return route.fulfill({contentType:'text/html',body:'OK'});
 });
 await page.goto(origin+'/#mine');
 await page.click('a');
 assert.equal(await page.locator('h1').innerText(),'ログインしますか？');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 assert.equal(logins.length,0);
 if(process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT+width+'.png'});
 await page.click('#cancel');
 await page.waitForURL(origin+'/');
 assert.equal(logins.length,0);
 await page.click('a');
 await page.getByRole('button',{name:'Google で続ける'}).click();
 await page.waitForURL(origin+'/api/login?continue=google');
 assert.deepEqual(logins,[origin+'/api/login?continue=google']);
 await context.close();
}
console.log('Studio login and cancel verified on three viewports.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
