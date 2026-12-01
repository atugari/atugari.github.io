// Browser check: the daily-four page (/four/) plays all four X questions on
// the page itself — sudoku family (normal/diagonal/hyper/antiknight/jigsaw),
// wado (including alternate answers), crossword, and shirupure (4-symbol
// variant) — with per-publication persistence that never touches the old
// daily.html storage keys (pareDailyState / pareDailyCrossword /
// pareDailyShirupure / pare-wado-daily).
// Data under test: the real converted set in four/data.json, a generated
// samples set (all sudoku rules, via convert-four.mjs --samples), a generated
// wado puzzle with alternate answers, and a synthetic shirupure that isolates
// the symbol-count rule.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const playwrightPath = process.env.PLAYWRIGHT_MODULE;
if (!playwrightPath) throw Error('PLAYWRIGHT_MODULE is required');
const {chromium} = require(playwrightPath);
const converter = process.env.FOUR_CONVERT || path.resolve(root, '..', 'convert-four.mjs');
const realData = JSON.parse(fs.readFileSync(path.join(root, 'four/data.json'), 'utf8'));
assert.equal(realData.questions.length, 4, 'real data must contain four questions');
for (const q of realData.questions) assert(q.play, 'real data: every question needs a play payload (' + q.family + ')');

// --- Build the samples data (all sudoku rules) with the real converter. ---
const samplesWork = fs.mkdtempSync(path.join(os.tmpdir(), 'four-samples-'));
const samplesOut = fs.mkdtempSync(path.join(os.tmpdir(), 'four-samples-out-'));
execFileSync(process.execPath, [converter, '--samples', samplesWork], {stdio: 'inherit', timeout: 600000});
execFileSync(process.execPath, [converter, samplesWork, samplesOut], {stdio: 'inherit', timeout: 120000});
const samplesData = JSON.parse(fs.readFileSync(path.join(samplesOut, 'data.json'), 'utf8'));
assert.deepEqual(samplesData.questions.map(q => q.rule), ['normal', 'diagonal', 'hyper', 'antiknight', 'jigsaw'],
  'samples must cover the five sudoku rules');

// --- Build a wado puzzle that has alternate answers, with the real engine. ---
const wadoBuilder = `
const fs = require('node:fs'), vm = require('node:vm');
const base = ${JSON.stringify(path.join(root, 'scripts/client-overrides/public/notebook'))};
const c = vm.createContext({console}); c.window = c; c.self = c; c.globalThis = c;
vm.runInContext(fs.readFileSync(base + '/wado-engine.js', 'utf8'), c);
const gen = c.NPWado.create(JSON.parse(fs.readFileSync(base + '/wado-data.json', 'utf8')));
for (let seed = 1; seed < 2000; seed++) {
  const p = gen.generate({level: 5, count: 4, seed});
  gen.validate(p);
  const answers = gen.candidates(p);
  if (answers.length < 2) continue;
  const words = c.NPWado.positions.map(position => {
    const word = gen.word(p, position), e = gen.entry(word, p);
    return {position, word, reading: e.reading};
  });
  process.stdout.write(JSON.stringify({play: {arms: p.arms, answer: p.answer, answers, words}, level: p.level}));
  process.exit(0);
}
throw Error('no multi-answer wado puzzle found');
`;
const wadoBuilt = JSON.parse(execFileSync(process.execPath, ['-e', wadoBuilder], {encoding: 'utf8', maxBuffer: 1 << 24}));
const wadoData = {date: realData.date, publicationId: 'check-wado', questions: [
  {slot: 1, rule: 'wado', title: '和同開珎', family: 'wado', level: wadoBuilt.level, difficulty: '普通', share: null, play: wadoBuilt.play},
]};

// --- Synthetic shirupure isolating the symbol-count rule (room sizes stay 6). ---
function shirupureData(marks) {
  return {date: realData.date, publicationId: 'check-shirupure', questions: [
    {slot: 1, rule: 'shirupure', title: 'シルプレ', family: 'shirupure', level: 1, difficulty: '簡単', share: null,
     play: {id: 'check-synthetic', rows: 2, cols: 6, area: 6, symbols: 2, marks, walls: ['2-3', '8-9']}},
  ]};
}
const shirupureGood = shirupureData([1, 2, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0]);
const shirupureDup = shirupureData([1, 1, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0]); // left room: two 1s, no 2

let dataOverride = null;
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'https://atugari.github.io');
  if (url.pathname === '/four/data.json' && dataOverride) {
    res.writeHead(200, {'content-type': types['.json'], 'cache-control': 'no-store'});
    res.end(JSON.stringify(dataOverride));
    return;
  }
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store'});
  fs.createReadStream(file).pipe(res);
});

const digits = s => s.split('').map(Number);
async function fillSudoku(page, section, play) {
  const handle = await section.elementHandle();
  await page.evaluate(({section, givens, solution}) => {
    const cells = section.querySelectorAll('.daily-cell');
    const pad = [...section.querySelectorAll('.daily-padbtn')];
    for (let i = 0; i < 81; i++) {
      if (givens[i]) continue;
      cells[i].click();
      pad.find(b => b.textContent === String(solution[i])).click();
    }
  }, {section: handle, givens: digits(play.givens), solution: digits(play.solution)});
  await page.waitForFunction(s => s.querySelector('.daily-msg').textContent === 'クリア！', handle, {timeout: 15000});
}
async function sectionsOf(page) {
  const loc = page.locator('section.question');
  const n = await loc.count();
  return Array.from({length: n}, (_, i) => loc.nth(i));
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox']});
  const results = [];
  async function newPage(context) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    page.checkErrors = errors;
    return page;
  }
  async function openFour(page, query = '') {
    await page.goto(origin + '/four/' + query, {waitUntil: 'domcontentloaded'});
    await page.waitForSelector('section.question', {timeout: 15000});
  }
  function assertNoErrors(page, label) {
    assert.deepEqual(page.checkErrors, [], label + ': no console/page errors expected');
  }
  try {
    // ---------- S1: the real 2026-12-01 18:00 set ----------
    dataOverride = null;
    {
      const context = await browser.newContext({viewport: {width: 1280, height: 1000}});
      const page = await newPage(context);
      await openFour(page);
      const sections = await sectionsOf(page);
      assert.equal(sections.length, 4, 'four sections');
      const bodyText = await page.evaluate(() => document.body.innerText);
      assert(!bodyText.includes('まだリンク先で遊べません'), 'the not-playable note must be gone');
      const [wadoSec, cwSec, sudokuSec, spSec] = sections;
      const byFamily = Object.fromEntries(realData.questions.map((q, i) => [q.family, {q, sec: sections[i]}]));
      for (let i = 0; i < 4; i++) assert((await sections[i].locator('h2').innerText()) === realData.questions[i].title, 'section order follows data order');

      // Wado: the canonical answer solves it and shows the four words.
      const wado = byFamily.wado.q.play;
      await wadoSec.locator('.wd-answer-row input').fill(wado.answer);
      await wadoSec.locator('.wd-answer-row button[type="submit"]').click();
      await page.waitForFunction(s => s.querySelector('.wd-feedback').classList.contains('ok'), await wadoSec.elementHandle());
      const exampleItems = await wadoSec.locator('.wd-example li').count();
      assert.equal(exampleItems, 4, 'wado: solved view lists the four words');
      results.push('real set / wado: canonical answer solves, four words shown');

      // Crossword: one wrong letter flags exactly one cell; then complete it.
      const cw = byFamily.crossword.q.play;
      await cwSec.locator('[data-act="clues"]').click();
      const enterWord = async (entryIndex, word) => {
        await cwSec.locator('button[data-entry="' + entryIndex + '"]').click();
        await cwSec.locator('.cw-answer').fill(word);
        await cwSec.locator('.cw-form button[type="submit"]').click();
      };
      const first = cw.entries[0];
      const wrongWord = (first.answer[0] === 'ヲ' ? 'ン' : 'ヲ') + first.answer.slice(1);
      await enterWord(0, wrongWord);
      await cwSec.locator('[data-act="check"]').click();
      await page.waitForFunction(s => s.querySelectorAll('.cw-error').length >= 1, await cwSec.elementHandle());
      assert.equal(await cwSec.locator('.cw-error').count(), 1, 'crossword: exactly the wrong cell is flagged');
      for (let i = 0; i < cw.entries.length; i++) await enterWord(i, cw.entries[i].answer);
      await page.waitForFunction(s => s.querySelector('.cw-progress').textContent === '完成！', await cwSec.elementHandle(), {timeout: 15000});
      results.push('real set / crossword: wrong letter flags exactly one cell; all entries complete it');

      // Shirupure (4-symbol variant): empty board fails, the shown answer passes.
      const sp = byFamily.shirupure.q.play;
      const ruleText = await spSec.locator('.sp-rule').innerText();
      assert(ruleText.includes('×') && ruleText.includes('○'), 'shirupure: rule label lists all four symbols: ' + ruleText);
      await spSec.locator('.sp-check-form button[type="submit"]').click();
      await page.waitForFunction(s => s.querySelector('.sp-status').textContent === 'もう一度考えてみよう。', await spSec.elementHandle());
      await spSec.locator('[data-act="solution"]').click();
      await spSec.locator('.sp-check-form button[type="submit"]').click();
      await page.waitForFunction(s => s.querySelector('.sp-status').textContent === '正解！', await spSec.elementHandle());
      results.push('real set / shirupure: empty board rejected; shown answer passes the generalized 4-symbol judge');

      // Sudoku (antiknight): knight peers highlight, a wrong digit flags one
      // cell, and the full solution clears.
      const sdk = byFamily.sudoku.q.play;
      const cells = sudokuSec.locator('.daily-cell');
      await cells.nth(0).click();
      assert(await cells.nth(11).evaluate(el => el.classList.contains('daily-peer')), 'antiknight: (1,2) knight peer highlighted');
      assert(await cells.nth(19).evaluate(el => el.classList.contains('daily-peer')), 'antiknight: (2,1) knight peer highlighted');
      assert(!(await cells.nth(40).evaluate(el => el.classList.contains('daily-peer'))), 'antiknight: unrelated cell not highlighted');
      const givens = digits(sdk.givens), solution = digits(sdk.solution);
      const emptyIdx = givens.findIndex(v => !v);
      const wrongDigit = solution[emptyIdx] % 9 + 1;
      await cells.nth(emptyIdx).click();
      await sudokuSec.locator('.daily-padbtn', {hasText: String(wrongDigit)}).click();
      await sudokuSec.locator('[data-act="check"]').click();
      await page.waitForFunction(s => s.querySelectorAll('.daily-wrong').length === 1, await sudokuSec.elementHandle());
      assert(await cells.nth(emptyIdx).evaluate(el => el.classList.contains('daily-wrong')), 'antiknight: the wrong cell is flagged');
      await fillSudoku(page, sudokuSec, sdk);
      assert(!(await sudokuSec.locator('.daily-stamp').evaluate(el => el.hidden)), 'antiknight: clear stamp shows');
      results.push('real set / antiknight sudoku: knight peers, single wrong-cell flag, full solution clears');
      assertNoErrors(page, 'S1');
      await context.close();
    }
    // ---------- S2: samples — every sudoku rule playable on the page ----------
    dataOverride = samplesData;
    {
      const context = await browser.newContext({viewport: {width: 1280, height: 1000}});
      const page = await newPage(context);
      await openFour(page);
      const sections = await sectionsOf(page);
      assert.equal(sections.length, 5, 'samples: five sudoku sections');
      for (let i = 0; i < samplesData.questions.length; i++) {
        const q = samplesData.questions[i], sec = sections[i];
        if (q.rule === 'diagonal') assert(await sec.locator('svg.daily-overlay').count() === 1, 'diagonal: X overlay renders');
        if (q.rule === 'hyper') assert(await sec.locator('.fp-hyper').count() === 36, 'hyper: the four extra regions are shaded (36 cells)');
        if (q.rule === 'jigsaw') {
          assert(await sec.locator('.daily-jbr, .daily-jbb').count() >= 1, 'jigsaw: region borders render');
          assert.equal(await sec.locator('.actions').count(), 0, 'jigsaw: no notebook handoff (inline only)');
        }
        await fillSudoku(page, sec, q.play);
        results.push('samples / ' + q.rule + ': playable on the page, solution clears');
      }
      assertNoErrors(page, 'S2');
      await context.close();
    }
    // ---------- S3: wado alternate answers ----------
    dataOverride = wadoData;
    {
      const play = wadoBuilt.play;
      const alternate = play.answers.find(a => a !== play.answer);
      assert(alternate, 'generated wado must have an alternate answer');
      const wrong = ['猫', '犬', '鳥', '魚', '空', '海', '山', '川'].find(k => !play.answers.includes(k));
      for (const [kanji, expect] of [[play.answer, 'canonical'], [alternate, 'alternate'], [wrong, 'wrong']]) {
        const context = await browser.newContext({viewport: {width: 1280, height: 1000}});
        const page = await newPage(context);
        await openFour(page);
        const sec = (await sectionsOf(page))[0];
        await sec.locator('.wd-answer-row input').fill(kanji);
        await sec.locator('.wd-answer-row button[type="submit"]').click();
        if (expect === 'wrong') {
          await page.waitForFunction(s => s.querySelector('.wd-feedback').classList.contains('ng'), await sec.elementHandle());
        } else {
          await page.waitForFunction(s => s.querySelector('.wd-feedback').classList.contains('ok'), await sec.elementHandle());
          if (expect === 'alternate') {
            const text = await sec.locator('.wd-feedback').innerText();
            assert(text.includes('その漢字でも'), 'alternate answer gets the alternate message');
          }
        }
        assertNoErrors(page, 'S3/' + expect);
        await context.close();
      }
      results.push('wado alternates: canonical and alternate kanji accepted, unrelated kanji rejected');
    }
    // ---------- S4: shirupure symbol-count rule, isolated ----------
    for (const [data, shouldPass, label] of [[shirupureGood, true, 'correct symbols'], [shirupureDup, false, 'duplicated symbol in a room']]) {
      dataOverride = data;
      const context = await browser.newContext({viewport: {width: 1280, height: 1000}});
      const page = await newPage(context);
      await openFour(page);
      const sec = (await sectionsOf(page))[0];
      await sec.locator('[data-act="solution"]').click();
      await sec.locator('.sp-check-form button[type="submit"]').click();
      const expected = shouldPass ? '正解！' : 'もう一度考えてみよう。';
      await page.waitForFunction(s => s.querySelector('.sp-status').textContent.length > 0, await sec.elementHandle());
      assert.equal(await sec.locator('.sp-status').innerText(), expected, 'shirupure synthetic: ' + label);
      results.push('shirupure synthetic (' + label + '): ' + (shouldPass ? 'passes' : 'rejected despite correct room sizes'));
      assertNoErrors(page, 'S4');
      await context.close();
    }
    // ---------- S5: persistence + isolation from the old daily keys ----------
    dataOverride = null;
    {
      const context = await browser.newContext({viewport: {width: 1280, height: 1000}});
      const page = await newPage(context);
      const sdk = realData.questions.find(q => q.family === 'sudoku').play;
      const cw = realData.questions.find(q => q.family === 'crossword').play;
      const sp = realData.questions.find(q => q.family === 'shirupure').play;
      const wd = realData.questions.find(q => q.family === 'wado').play;
      const partsFmt = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'});
      const parts = Object.fromEntries(partsFmt.formatToParts(new Date()).map(({type, value}) => [type, value]));
      const today = parts.year + '-' + parts.month + '-' + parts.day;
      const seeds = {
        pareDailyState: JSON.stringify({d: today, g: sdk.givens, s: sdk.solution, h: []}),
        pareDailyCrossword: JSON.stringify({d: today, id: cw.id, s: 'X'.repeat(cw.n * cw.n)}),
        pareDailyShirupure: JSON.stringify({d: today, id: sp.id, walls: sp.walls, joins: [], colors: [], cleared: true}),
        'pare-wado-daily': JSON.stringify({date: today, key: wd.arms.top + wd.arms.left + wd.arms.right + wd.arms.bottom + wd.answer, v: wd.answer}),
      };
      await page.addInitScript(seed => {
        for (const [k, v] of Object.entries(seed)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      }, seeds);
      await openFour(page);
      const sections = await sectionsOf(page);
      const secOf = family => sections[realData.questions.findIndex(q => q.family === family)];
      // Seeded daily state must NOT leak into the four players.
      assert.equal(await secOf('sudoku').locator('.daily-stamp').evaluate(el => el.hidden), true, 'sudoku: daily cleared seed ignored');
      assert(!(await secOf('sudoku').locator('.daily-msg').innerText()).includes('クリア'), 'sudoku: not solved from the daily seed');
      assert.equal(await secOf('crossword').locator('.cw-cell button').filter({hasText: 'X'}).count(), 0, 'crossword: daily seed letters ignored');
      assert.equal(await secOf('shirupure').locator('.sp-edge.on').count(), 0, 'shirupure: daily seed walls ignored');
      assert.equal(await secOf('wado').locator('.wd-answer-row input').isEnabled(), true, 'wado: daily solved seed ignored');
      // Play a little in every widget.
      const givens = digits(sdk.givens), solution = digits(sdk.solution);
      const idx = givens.findIndex(v => !v);
      await secOf('sudoku').locator('.daily-cell').nth(idx).click();
      await secOf('sudoku').locator('.daily-padbtn', {hasText: String(solution[idx])}).click();
      await secOf('crossword').locator('[data-act="clues"]').click();
      await secOf('crossword').locator('button[data-entry="0"]').click();
      await secOf('crossword').locator('.cw-answer').fill(cw.entries[0].answer);
      await secOf('crossword').locator('.cw-form button[type="submit"]').click();
      await secOf('shirupure').locator('[data-act="solution"]').click();
      await secOf('wado').locator('.wd-answer-row input').fill(wd.answer);
      await secOf('wado').locator('.wd-answer-row button[type="submit"]').click();
      await page.waitForFunction(s => s.querySelector('.wd-feedback').classList.contains('ok'), await secOf('wado').elementHandle());
      // The old daily keys must be byte-identical afterwards.
      const after = await page.evaluate(() => Object.fromEntries(
        ['pareDailyState', 'pareDailyCrossword', 'pareDailyShirupure', 'pare-wado-daily'].map(k => [k, localStorage.getItem(k)])));
      assert.deepEqual(after, seeds, 'the four players must not write the old daily keys');
      const fourKeys = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('pareFour')));
      assert.equal(fourKeys.length, 4, 'four namespaced save keys written: ' + fourKeys.join(', '));
      // Reload: every widget restores its own progress.
      await page.reload({waitUntil: 'domcontentloaded'});
      await page.waitForSelector('section.question', {timeout: 15000});
      const sections2 = await sectionsOf(page);
      const sec2Of = family => sections2[realData.questions.findIndex(q => q.family === family)];
      assert.equal(await sec2Of('sudoku').locator('.daily-cell').nth(idx).innerText(), String(solution[idx]), 'sudoku: entered digit persists');
      assert((await sec2Of('crossword').locator('.cw-progress').innerText()).startsWith(String(cw.entries[0].answer.length) + ' / '), 'crossword: entered word persists');
      assert.equal(await sec2Of('shirupure').locator('.sp-edge.on').count(), sp.walls.length, 'shirupure: shown walls persist');
      assert.equal(await sec2Of('wado').locator('.wd-answer-row input').isDisabled(), true, 'wado: solved state persists');
      results.push('persistence: all four widgets restore after reload; old daily keys neither read nor written');
      // Archive path serves the dated file the same way.
      await openFour(page, '?date=2026-12-01');
      const archSections = await sectionsOf(page);
      assert.equal(archSections.length, 4, 'archive: four sections');
      assert.equal(await archSections[2].locator('.daily-cell').count(), 81, 'archive: sudoku board mounts');
      results.push('archive: /four/?date=2026-12-01 plays the dated set');
      assertNoErrors(page, 'S5');
      await context.close();
    }
    console.log('PASS four-playable browser:', results.join('; '));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
