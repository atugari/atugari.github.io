// Match the daily set limits in each book. Only refresh the catalogue, never the puzzles.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(process.argv[2] || '_site', 'puzzle-books');
const file = path.join(root, 'index.html');
const html = fs.readFileSync(file, 'utf8');
const source = html.match(/^var DATA=(.+);$/m);
if (!source) throw new Error('Missing puzzle catalogue');
const categories = JSON.parse(source[1]);
let books = 0, combinations = 0, questions = 0;
for (const book of categories.flatMap(category => category.works)) {
  if (book.link) continue;
  if (!/^[a-z0-9-]+$/.test(book.slug)) throw new Error('Invalid book directory');
  const read = name => fs.readFileSync(path.join(root, book.slug, name), 'utf8');
  const stock = JSON.parse(read('stock.js').match(/^var STOCK=(.*})\s*;window.PUZZLES=STOCK;?\s*$/s)[1]);
  // Reuse the same format labels as the picker, including its variant boards.
  const format = vm.runInNewContext(read('ui-common.js') + '\nformatLabel', {}, {timeout: 2000});
  const counts = new Map();
  for (const item of stock.items) {
    const puzzle = item.p;
    // Icebarn fills in missing display metadata in its game.js.
    const level = item.level ?? (book.slug === 'icebarn' ? puzzle.difficulty : undefined);
    const key = [puzzle.width + '×' + puzzle.height, level, format(puzzle)].join('|');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  books++;
  for (const size of book.sizes) {
    for (const tile of size.tiles) {
      const key = [size.dims, tile.level, tile.fmt].join('|');
      const count = counts.get(key);
      if (!count) throw new Error('Missing or duplicate puzzle group: ' + book.slug + ' ' + key);
      counts.delete(key);
      tile.count = count;
      tile.set = Math.min(10, count);
      questions += tile.set;
      combinations++;
    }
  }
  if (counts.size) throw new Error('Unlisted puzzle groups: ' + book.slug + ' ' + [...counts.keys()]);
}
if (!questions) throw new Error('Empty puzzle catalogue');
const data = JSON.stringify(categories).replaceAll('<', '\\u003c');
if (data !== source[1]) {
  fs.writeFileSync(file, html.replace(source[0], () => 'var DATA=' + data + ';'));
}
console.log('Checked daily sets in ' + books + ' books, ' + combinations + ' groups and ' + questions + ' questions.');
