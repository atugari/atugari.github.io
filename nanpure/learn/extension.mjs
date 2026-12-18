// The original 500 entries keep their IDs and URLs. Only additional complete
// records are listed here. Both sets use the same on-demand verified pack reader.
export async function extendIndex(index, base) {
  const res = await fetch(new URL('complete-20261218.json', base));
  if (!res.ok) throw Error('全手順つきの問題一覧を取得できません。通信を確認してください。');
  const extra = await res.json();
  if (extra.format !== 'nanpure-complete-v1' || extra.engineVersion !== index.engineVersion ||
      !Array.isArray(extra.packs)) throw Error('全手順つきの問題一覧を確認できません。');
  const seen = new Set(index.records.map(r => r.id));
  const c = index.counts;
  for (const {file, bytes, sha256, rows} of extra.packs) {
    const ids = [];
    for (const [id, level, clues, used, steps] of rows) {
      if (seen.has(id) || steps.length !== 2 || steps.some(n => n < 81 - clues)) {
        throw Error('問題番号と手順を照合できません。');
      }
      seen.add(id);
      ids.push(id);
      index.records.push({id, level, clues, used, steps, solved:true, pack:file});
      c.records++;
      c.solvedPuzzles++;
      c.routes += steps.length;
      c.steps += steps[0] + steps[1];
      c.levels[level] = (c.levels[level] || 0) + 1;
      for (const [t, n] of Object.entries(used)) c.techniques[t] = (c.techniques[t] || 0) + n;
    }
    index.packs.push({file, bytes, sha256, ids});
  }
  if (c.solvedPuzzles !== 4352 || seen.size !== c.records) throw Error('収録数が一致しません。再読み込みしてください。');
  return index;
}
