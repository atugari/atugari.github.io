// Run with Node and Playwright. Serve the shipped files in memory and never post a score.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function check(browser) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true});
  const errors = [], submissions = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(4000);
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/career' && req.postDataJSON().op === 'solo') {
      submissions.push(req.postDataJSON().run.m);
    }
    if (url.origin !== 'https://test.invalid' || !url.pathname.startsWith('/paledrop/')) {
      return route.abort();
    }
    const file = url.pathname === '/paledrop/' ? '/paledrop/index.html' : url.pathname;
    return route.fulfill({path: path.join(__dirname, '..', file)});
  });
  // Start each game with I, O, S so the expected line clears and drop distances are fixed.
  await page.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = a => a instanceof Uint32Array && a.length === 1 ? a.fill(60) : random(a);
  });
  await page.goto('https://test.invalid/paledrop/');
  const action = name => page.locator('[data-do="' + name + '"]').click();
  const press = key => page.keyboard.press(key);
  const field = page.locator('#me .field');
  const stat = name => page.locator('#me [data-stat="' + name + '"]').textContent();
  const visible = (first, last) => field.evaluate((canvas, [start, end]) => {
    const size = canvas.height / 20;
    const pixels = canvas.getContext('2d').getImageData(0, size * start, canvas.width, size * (end - start));
    return pixels.data.some((value, i) => i % 4 === 3 && value > 0);
  }, [first, last]);
  const width = async columns => {
    const size = await field.boundingBox();
    assert.ok(Math.abs(size.width / columns - size.height / 20) < 0.1);
    assert.equal(await field.evaluate(canvas => canvas.width / canvas.height), columns / 20);
  };
  async function start(mode, columns) {
    await action('modes');
    await action('play-' + mode);
    await width(columns);
  }
  async function home() {
    await press('Escape');
    await action('home');
  }
  async function finish(mode) {
    for (let i = 0; i < 45 && await page.locator('body[data-mode=solo]').count(); i++) {
      await press('Space');
      await page.waitForTimeout(85);
    }
    await page.locator('body[data-mode=finished]').waitFor();
    assert.ok(await page.evaluate(id => JSON.parse(localStorage['sora.v1.profile'])[id] > 0, mode));
    assert.equal(await page.evaluate(() => localStorage.getItem('sora.v1.outbox')), null);
  }

  await start('narrow4', 4);
  await page.tap('[data-touch=hard]');
  await page.waitForFunction(() => document.querySelector('[data-stat=lines]').textContent === '1');
  await width(4);
  await finish('narrow4');
  await action('solo');
  await width(4);
  await home();

  await start('narrow3', 3);
  assert.ok(await visible(3, 4)); // first I is vertical
  await press('ArrowUp');
  await press('c');
  await press('Space'); // O on the left
  await page.waitForTimeout(100);
  await press('c'); // held I returns upright
  await press('ArrowRight');
  await press('Space');
  await page.waitForFunction(() => document.querySelector('[data-stat=lines]').textContent === '2');
  await width(3);
  await finish('narrow3');
  await action('home');

  await page.setViewportSize({width: 1280, height: 800});
  await start('invisible', 10);
  assert.ok(await visible(0, 1));
  assert.equal(await visible(1, 20), false); // no ghost
  await press('Space');
  assert.equal(await visible(4, 20), false); // no lock flash or trail
  await page.waitForTimeout(110);
  assert.ok(await visible(0, 2));
  assert.equal(await visible(2, 20), false);
  await press('Space');
  await page.waitForTimeout(110);
  assert.equal(Number(await stat('score')), 2 * (19 + 17)); // O rests on the invisible I
  assert.equal(await visible(2, 20), false);
  // The third piece stays visible while grounded, then vanishes on automatic lock.
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(() => Number(document.querySelector('[data-stat=score]').textContent) === 87);
  await page.keyboard.up('ArrowDown');
  assert.ok(await visible(15, 17));
  await page.waitForTimeout(620);
  assert.equal(await visible(4, 20), false);
  await finish('invisible');
  assert.equal(await visible(0, 20), false);
  assert.deepEqual(submissions, []);

  await page.reload();
  await action('modes');
  for (const mode of ['narrow3', 'narrow4', 'invisible']) {
    assert.match(await page.locator('[data-do=play-' + mode + '] em').textContent(), /\d/);
  }
  assert.match(await page.locator('[data-do=play-solo] em').textContent(), /—/);
  await action('play-solo');
  await width(10);
  await press('Space');
  await page.waitForTimeout(450);
  assert.ok(await visible(19, 20));
  await home();
  for (const mode of ['sprint', 'trial', 'blitz']) {
    await start(mode, 10);
    await home();
  }
  await action('modes');
  await action('cpu0');
  await width(10);
  assert.equal(await page.locator('#rival .field').count(), 1);
  assert.deepEqual(errors, []);
  console.log('Paledrop modes passed');
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
