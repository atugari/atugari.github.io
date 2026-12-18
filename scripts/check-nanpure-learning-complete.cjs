// Exercise the same combined index and verified pack reader used by the site.
// The historic source packs were retired. No copies of the old collection are required here.
const assert=require('node:assert/strict');
module.exports=async function checkComplete(store,model,A) {
 const {records,counts,packs}=store.index;
 const full=model.matching(records,{completion:'solved'});
 assert.equal(records.length,4527);
 assert.equal(full.length,4352);
 assert.equal(counts.solvedPuzzles,full.length);
 assert.equal(model.matching(records,{completion:'partial'}).length,175);
 assert.equal(new Set(records.map(r=>r.id)).size,records.length);
 const techniques={single:4352,freecell:4352,hidden:4352,crosscheck:3099,locked:2561,
   pair:2283,hidden2:617,naked3:510,xwing:642,hidden3:61,swordfish:377,xywing:562,xyzwing:76,jellyfish:3};
 assert.deepEqual(new Set(full.flatMap(r=>Object.keys(r.used))),new Set(Object.keys(techniques)));
 const levels=[430,430,430,430,429,429,427,425,420,425,56,1,14,6];
 for(const [i,n] of levels.entries()) assert.equal(model.matching(full,{level:i+1}).length,n);
 for(const [technique,n] of Object.entries(techniques)) {
   assert.equal(model.matching(full,{technique}).length,n);
   const byLevel=levels.flatMap((_,i)=>model.matching(full,{technique,level:i+1}));
   assert.equal(new Set(byLevel.map(r=>r.id)).size,n);
 }
 assert.equal(model.matching(full,{query:'０６３３５４'})[0].id,'P-063354');
 const seen=new Set(),byID=new Map(full.map(r=>[r.id,r]));
 let count=0;
 for(const meta of packs){
   await store.record(meta.ids[0]);
   for(const record of store.cache.get(meta.file)){
    const row=byID.get(record.sourceId);
    if(!row)continue;
    assert.equal(meta.file,row.pack);
    assert.equal(record.puzzle.level,row.level);
    assert.equal(record.puzzle.puzzle.filter(Boolean).length,row.clues);
    const board=record.puzzle.puzzle.join('');
    assert(!seen.has(board));seen.add(board);
    const cert=A.exact(record.puzzle);assert.equal(cert.count,1);assert(!cert.limited);
    assert.equal(record.routes.length,2);
    assert.deepEqual(row.steps,record.routes.map(r=>r.steps.length));
    const used={};
    for(const route of record.routes){
     assert.equal(route.status,'solved');assert(route.verified&&route.unique);
     const grid=record.puzzle.puzzle.slice();
     for(const s of route.steps){
      count++;used[s.type]=(used[s.type]||0)+1;
      for(const cut of s.cuts)assert.notEqual(cut.d,cert.solution[cut.i]);
      if(!s.cuts.length){
       const pos=s.focus[0];assert.equal(grid[pos],0);assert.equal(cert.solution[pos],s.digits[0]);grid[pos]=s.digits[0];
      }
     }
     assert.deepEqual(grid,Array.from(cert.solution));
    }
    assert.deepEqual(used,row.used);
    for(const type of Object.keys(used))assert(record.routes[model.pickRoute(record,type)].steps.some(s=>s.type===type));
   }
   assert(store.cache.size<=4);
 }
 assert.equal(seen.size,4352);assert.equal(count,442702);
 console.log('PASS 4,352 unique complete puzzles, 8,704 routes, 442,702 steps, all technique and level filters');
};
