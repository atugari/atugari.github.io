// Run with node scripts/check-tile-atelier.cjs. No ROMs or saves are written.
const assert = require('node:assert/strict');
global.window = global;
for (const file of ['font','adventure','core','engine-data','project-file']) {
  require('../tile-atelier/' + file + '.js');
}
const engine = Buffer.from(TILE_ENGINE_B64, 'base64');
for (const blank of [true,false]) {
  const original = TileCore.fresh(blank);
  const q = TileProject.decode(TileProject.encode(original));
  assert.deepEqual(q, original);
  assert.deepEqual(TileCore.verify(q), []);
  const cart = TileCore.pack(q, engine, true);
  const emulator = TileCore.pack(q, engine);
  assert.equal(cart.length, 131072);
  assert.ok(emulator.slice(4,160).every(n => n === 0));
  assert.deepEqual([...cart.slice(4,160)], [...engine.slice(4,160)]);
  assert.deepEqual(cart.slice(160), emulator.slice(160));
  assert.equal(cart[178], 150);
  assert.equal(cart.slice(160,190).reduce((sum,v) => sum+v, 25) % 256, 0);
  assert.ok(Buffer.from(cart).includes('SRAM_V113'));
  const data = new DataView(cart.buffer);
  assert.equal(data.getUint32(32768,true),0x314c5441);
  q.palette.forEach(([,hex],i) => assert.equal(data.getUint16(32768+152+2*i,true), TileCore.quant(hex)));
  assert.equal(q.art[q.hero].frames.length,8);
  assert.notDeepEqual(q.art[q.hero].frames[0],q.art[q.hero].frames[2]);
  q.spawn.x = -1;
  assert.throws(()=>TileCore.pack(q,engine,true));
}
console.log('Tile Atelier project, animation, palette and cartridge checks passed.');
