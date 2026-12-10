const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/maze-book-daily.js'), 'utf8'), {window});
const {open} = window.MazeBookDaily;
const bank = {date: '20261210', combos: {'square|0|0': [1000000, 1000001]}};
const seed = daily => daily.seedsFor('square', 0, 0)[0];

test('the same time on each side of Tokyo midnight selects the correct bank', () => {
  const before = open(bank, new Date('2026-12-10T14:59:59Z'));
  const after = open(bank, new Date('2026-12-10T15:00:00Z'));
  assert.equal(before.date, '20261210');
  assert.equal(seed(before), 'mzapp1:1000000');
  assert.equal(after.date, '20261211');
  assert.equal(seed(after), 'mzapp1:1001000');
  assert.equal(seed(open(bank, new Date('2027-01-01T00:00:00Z'))), 'mzapp1:1022000');
});

test('generation retries use spare seed ranges and keep a known-good fallback', () => {
  const day = open(bank, new Date('2026-12-11T00:00:00Z'));
  const candidates = [];
  const retried = day.make(seed(day), candidate => {
    candidates.push(candidate);
    if (candidates.length === 1) throw new Error('unsuitable geometry');
    return {candidate};
  });
  assert.deepEqual(candidates, ['mzapp1:1001000', 'mzapp1:1001128']);
  assert.equal(retried.seed, retried.puzzle.candidate);
  const fallback = day.make(seed(day), candidate => {
    if (candidate !== 'mzapp1:1000000') throw new Error('unsuitable geometry');
    return {candidate};
  });
  assert.equal(fallback.seed, fallback.puzzle.candidate);
  assert.equal(fallback.seed, 'mzapp1:1000000');
});

test('all 15 categories retain 100 problems per combination on the new day', () => {
  const directory = path.join(root, 'maze-books');
  const files = fs.readdirSync(directory, {withFileTypes: true})
    .filter(entry => entry.isDirectory()).map(entry => path.join(directory, entry.name, 'index.html'))
    .filter(file => fs.existsSync(file));
  assert.equal(files.length, 15);
  let total = 0;
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const match = source.match(/const DAILY=(\{[^\n]+\});/);
    assert.ok(match, file);
    assert.match(source, /<script src="\/assets\/maze-book-daily\.js"><\/script>/);
    const batch = JSON.parse(match[1]);
    const bankDate = batch.date.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    const midnight = Date.parse(bankDate + 'T00:00:00+09:00');
    const day = open(batch, new Date(midnight + 86_400_000));
    const old = open(batch, new Date(midnight));
    for (const key of Object.keys(batch.combos)) {
      const [shape, size, level] = key.split('|');
      const today = day.seedsFor(shape, size, level);
      assert.equal(today.length, 100, file + ':' + key);
      assert.equal(new Set(today).size, 100, file + ':' + key);
      assert.notEqual(today[0], old.seedsFor(shape, size, level)[0], file + ':' + key);
      total += today.length;
    }
  }
  assert.equal(total, 340000);
});
