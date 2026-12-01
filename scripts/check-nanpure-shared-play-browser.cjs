// Browser check: a share link or the daily-four page hands its puzzle to the
// notebook, which stores it (with a recomputed answer) and opens it for play.
// Run against a tree where the shared-play release steps have been applied to
// the current release (the prepare script does this at release time).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(process.argv[2] || '_site');
const playwrightPath = process.env.PLAYWRIGHT_MODULE;
if (!playwrightPath) throw Error('PLAYWRIGHT_MODULE is required');
const {chromium} = require(playwrightPath);
const version = JSON.parse(fs.readFileSync(path.join(root, 'nanpure/version.json'), 'utf8')).version;
const notebookPath = `/nanpure/releases/${version}/notebook/index.html`;
const data = JSON.parse(fs.readFileSync(path.join(root, 'four/data.json'), 'utf8'));
const playable = data.questions.filter(q => q.share && q.clues);
assert(playable.length >= 4, 'sample data must contain the four sudoku kinds');

// Build a classic two-board share fragment (backward compatibility). This runs
// in a child process: the puzzle engines are heavy and must not share the
// process (or CPU) with the browser under test.
const {execFileSync} = require('node:child_process');
const builder = `
const fs = require('node:fs'), vm = require('node:vm');
const {c} = require(${JSON.stringify(path.join(__dirname, 'collection-100k/engines.cjs'))}).load();
Object.assign(c, {URL, btoa, atob});
vm.runInContext(fs.readFileSync(${JSON.stringify(path.join(__dirname, 'client-overrides/public/notebook/pattern-share-model.js'))}, 'utf8'), c);
const pattern = (x, y) => ((((y % 9) * 3 + Math.floor((y % 9) / 3) + x) % 9) + 1);
const layout = JSON.parse(JSON.stringify(c.NanpureMulti.mixedLayout('custom', [9, 9], [{parent: 0, dx: 0, dy: 6}])));
const clues = layout.cells.map((cell, i) => (cell.x * 7 + cell.y * 13 + i) % 10 < 4 ? pattern(cell.x, cell.y) : 0);
process.stdout.write(JSON.stringify({fragment: c.NPShareModel.encode(clues, layout), clues, cells: layout.cells.length}));
`;
const multi = JSON.parse(execFileSync(process.execPath, ['-e', builder], {encoding: 'utf8', maxBuffer: 1 << 24}));
const multiFragment = multi.fragment, multiClues = multi.clues, multiCellCount = multi.cells;
const classicFragment = playable.find(q => q.rule === 'normal').share;

const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'https://atugari.github.io');
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store'});
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox']});
  const results = [];
  async function openNotebookFrom(page, trigger) {
    await trigger();
    await page.waitForURL(url => url.pathname === notebookPath, {timeout: 30000});
    try {
      await page.waitForFunction(() => window.NanpureAppTest && window.NanpureAppTest.getCurrent(), null, {timeout: 60000});
    } catch (error) {
      const state = await page.evaluate(() => ({
        url: location.pathname, key: localStorage.getItem('np-shared-play-v1') ? 'present' : 'gone',
        test: !!window.NanpureAppTest,
        lib: window.NanpureAppTest ? window.NanpureAppTest.getLibrary().map(r => r.kind + '/' + r.uid) : null,
        acts: Array.from(document.querySelectorAll('[data-action]')).slice(0, 8).map(b => b.dataset.action),
        spLog: window.__spLog || 'missing',
        text: document.body.innerText.slice(0, 120),
      })).catch(e => String(e));
      console.error('INTAKE STATE ON FAILURE:', JSON.stringify(state));
      throw error;
    }
    await page.waitForSelector('[data-action="cell"]', {timeout: 30000});
    const left = await page.evaluate(() => localStorage.getItem('np-shared-play-v1'));
    assert.equal(left, null, 'handoff key must be consumed');
    return page.evaluate(() => {
      const row = window.NanpureAppTest.getCurrent();
      return {kind: row.kind, puzzle: Array.from(row.puzzle), solution: Array.from(row.solution),
        valid: window.NanpureAppTest.validate(JSON.parse(JSON.stringify(row)))};
    });
  }
  async function playOneCorrect(page, current) {
    const index = current.puzzle.findIndex(v => !v);
    assert(index >= 0, 'puzzle must have an empty cell');
    await page.click(`[data-action="cell"][data-cell="${index}"]`);
    await page.click(`[data-action="number"][data-number="${current.solution[index]}"]`);
    await page.waitForFunction(i => window.NanpureAppTest.getCurrent().grid[i] !== 0, index, {timeout: 10000});
    const gridValue = await page.evaluate(i => window.NanpureAppTest.getCurrent().grid[i], index);
    assert.equal(gridValue, current.solution[index], 'entered digit must be stored');
    const wrong = await page.evaluate(i => document.querySelector(`[data-action="cell"][data-cell="${i}"]`).classList.contains('wrong'), index);
    assert.equal(wrong, false, 'a correct digit must not be marked wrong');
    return index;
  }
  try {
    // 1) Daily-four page -> notebook, for each sudoku kind in the sample data.
    for (const q of playable) {
      const context = await browser.newContext({viewport: {width: 1280, height: 900}});
      const page = await context.newPage();
      await page.goto(origin + '/four/', {waitUntil: 'domcontentloaded'});
      await page.waitForSelector('section.question button', {timeout: 15000});
      const sections = await page.$$('section.question');
      const index = data.questions.indexOf(q);
      const current = await openNotebookFrom(page, async () => { await sections[index].$('button').then(b => b.click()); });
      assert.equal(current.kind, q.rule === 'normal' ? 'normal' : q.rule, q.rule + ': kind');
      assert.deepEqual(current.puzzle, q.clues, q.rule + ': givens must match the summary page');
      assert(current.solution.every(v => v >= 1), q.rule + ': a full answer must be recomputed');
      assert.equal(current.valid, true, q.rule + ': imported row must validate');
      await playOneCorrect(page, current);
      results.push(q.rule + ': summary page -> notebook opens the same puzzle, playable');
      if (q.rule === 'normal') {
        // Mistake marking and hints rely on the answer: both must work.
        const used = current.puzzle.findIndex(v => !v);
        const cell = current.puzzle.findIndex((v, i) => !v && i !== used);
        const wrongDigit = current.solution[cell] % 9 + 1;
        await page.click(`[data-action="cell"][data-cell="${cell}"]`);
        await page.click(`[data-action="number"][data-number="${wrongDigit}"]`);
        await page.waitForFunction(i => window.NanpureAppTest.getCurrent().grid[i] !== 0, cell, {timeout: 10000});
        await page.evaluate(() => document.querySelector('[data-action="check"]').click());
        await page.waitForFunction(i => document.querySelector(`[data-action="cell"][data-cell="${i}"]`).classList.contains('wrong'), cell, {timeout: 10000});
        const marked = await page.evaluate(i => document.querySelector(`[data-action="cell"][data-cell="${i}"]`).classList.contains('wrong'), cell);
        assert.equal(marked, true, 'the check action must mark the wrong digit (answer-based check)');
        results.push('normal: the check action marks a wrong entry against the recomputed answer');
      }
      await context.close();
    }
    // 1b) Hints on an imported puzzle: the technique panel opens with content.
    {
      const q = playable.find(item => item.rule === 'normal');
      const context = await browser.newContext({viewport: {width: 1280, height: 900}});
      const page = await context.newPage();
      await page.goto(origin + '/four/', {waitUntil: 'domcontentloaded'});
      await page.waitForSelector('section.question button', {timeout: 15000});
      const sections = await page.$$('section.question');
      await openNotebookFrom(page, async () => { await sections[data.questions.indexOf(q)].$('button').then(b => b.click()); });
      await page.evaluate(() => document.querySelector('[data-action="open-hints"]').click());
      try {
        await page.waitForFunction(() => { const el = document.querySelector('#hint-panel'); return el && !el.hidden && el.innerText.trim().length > 0; }, null, {timeout: 45000});
      } catch (error) {
        const state = await page.evaluate(() => ({
          hintPanel: (() => { const el = document.querySelector('#hint-panel'); return el ? el.innerText.slice(0, 100) : null; })(),
          captions: Array.from(document.querySelectorAll('.play-caption')).map(e => e.innerText).filter(Boolean),
          current: (() => { const r = window.NanpureAppTest.getCurrent(); return r ? {kind: r.kind, mistakes: r.mistakeCount, grid: r.grid.filter(Boolean).length} : null; })(),
          text: document.body.innerText.slice(-300),
        })).catch(e => String(e));
        console.error('HINT STATE ON FAILURE:', JSON.stringify(state));
        throw error;
      }
      results.push('normal: hint panel opens with technique content on an imported puzzle');
      await context.close();
    }
    // 2) Classic #p= share link keeps working, now with the play button.
    {
      const context = await browser.newContext({viewport: {width: 1280, height: 900}});
      const page = await context.newPage();
      await page.goto(origin + '/nanpure/share.html' + classicFragment, {waitUntil: 'domcontentloaded'});
      await page.waitForSelector('[data-shared-image]:not([hidden])', {timeout: 15000});
      await page.waitForSelector('[data-shared-play]:not([hidden])', {timeout: 15000});
      const expected = playable.find(q => q.rule === 'normal');
      const current = await openNotebookFrom(page, async () => { await page.click('[data-shared-play]'); });
      assert.equal(current.kind, 'normal');
      assert.deepEqual(current.puzzle, expected.clues);
      await playOneCorrect(page, current);
      results.push('#p= share link: image renders and the play button opens the same puzzle');
      await context.close();
    }
    // 3) Two-board #m= share link: the imported multi puzzle opens and plays.
    {
      const context = await browser.newContext({viewport: {width: 1280, height: 900}});
      const page = await context.newPage();
      await page.goto(origin + '/nanpure/share.html' + multiFragment, {waitUntil: 'domcontentloaded'});
      await page.waitForSelector('[data-shared-image]:not([hidden])', {timeout: 15000});
      await page.waitForSelector('[data-shared-play]:not([hidden])', {timeout: 15000});
      const current = await openNotebookFrom(page, async () => { await page.click('[data-shared-play]'); });
      assert.equal(current.kind, 'multi');
      assert.equal(current.puzzle.length, multiCellCount);
      assert.deepEqual(current.puzzle, multiClues, 'multi givens must survive the layout rebuild');
      assert.equal(current.valid, true, 'multi row must validate');
      await playOneCorrect(page, current);
      results.push('#m= two-board share link: imported as multi, same givens, playable');
      await context.close();
    }
    console.log('PASS shared-play browser:', results.join('; '));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
