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
const A = TileAdventure;
assert.equal(new Set(A.melodies.map(row=>row.slice(10).join())).size,16);
const demo = TileCore.fresh();
for (const [index,row] of A.melodies.entries()) {
  assert.equal(row.length,74);
  demo.maps[0].music = index+1;
  demo.musicBattle = demo.musicBoss = index+1;
  demo.fx = index % A.paletteSfx.length;
  const rom = TileCore.pack(TileProject.decode(TileProject.encode(demo)),engine,true);
  assert.equal(rom[32768+48348+512],index+1);
  assert.equal(rom[32768+48348+7],index+1);
  assert.equal(rom[32768+48348+9],demo.fx);
  assert.ok(Buffer.from(rom.slice(120000)).includes("SIL OPEN FONT LICENSE"));
}
for(const [i,set] of A.clips.entries()){
  if(i===0 || i===3) continue;
  assert.equal(set.length,10);
  for(const [,frames,length,...notes] of set.slice(1)){
    assert.ok(frames>=2 && length===notes.length && length<=14);
    assert.ok(notes.every(n=>n>=0 && n<112));
  }
}
const [ka,mark] = TileCore.jtext('が').bytes;
assert.equal(mark,246);
assert.ok(TILE_FONT.large[TILE_FONT.combined[ka][0]].some(Boolean));

// Verified against the CC0 source sheets. Tile coordinates are zero-based.
// Kenney Tiny Town (1,0) (5,3) (4,0..1) (11,6) (1,7) (7,3) (4,8) (2,0)
// Tiny Battle (1,3) (10,3), Tiny Dungeon (6,7) (2,9).
// Shade, Puny Characters: Mage-Red and Human-Worker-Cyan, rows 6,2,4,0 columns 0,2.
const artHash = require('node:crypto').createHash('sha256')
  .update(JSON.stringify(demo.art.map(a=>a.frames||[a.pixels]))).digest('hex');
assert.equal(artHash,'cb5377eb8b31f671df3d46e8d25485cb6e3c4f3a2f3edef0f3c629adcfcd5b75');
assert.deepEqual(demo.art,TileCore.fresh(true).art);
const packed=TileCore.pack(demo,engine,true);
demo.art.forEach((a,i)=>{
  const start=32768+48348+1696+i*1793;
  assert.equal(packed[start],a.frames ? 1 : 0);
  if(a.frames) return;
  const copy=structuredClone(a);
  const poses=A.ensureFrames(copy);
  poses.forEach(frame=>assert.deepEqual(frame,a.pixels));
  poses[0][0]^=1;
  assert.deepEqual(poses[1],a.pixels);
  assert.deepEqual(copy.pixels,a.pixels);
});
{
  const project=TileCore.fresh(false);
  const clip=project.art[0].clip={on:true,bounce:true,fps:4,cells:project.art.slice(0,3).map(a=>a.pixels.slice())};
  assert.deepEqual(TileProject.decode(TileProject.encode(project)),project);
  assert.deepEqual([0,250,500,750,1000].map(ms=>TileAdventure.celAt(clip,ms)),[0,1,2,1,0]);
  const rom=TileCore.pack(project,engine,true);
  assert.equal(rom.length,262144);
  assert.equal(rom[32768+151],0xa8);
  assert.deepEqual([...rom.slice(131072,131076)],[3,15,1,0]);
  assert.deepEqual([...rom.slice(131076,131076+768)],clip.cells.flat());
  clip.on=false;
  assert.equal(TileCore.pack(project,engine,true).length,131072);
  for(const bad of [{fps:0},{cells:[]},{cells:Array(9).fill(clip.cells[0])},{cells:[Array(256).fill(16)]}]){
    assert.equal(TileAdventure.validClip({...clip,...bad}),false);
  }
}
