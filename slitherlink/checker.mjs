// スリザーリンク判定専用ファイル (生成機能は含まない)
//
// このファイルは生成機能の原本から、答え合わせに必要な
// 関数だけを原文のまま抜き出したもの。
// 原本 SHA-256: 2b5d4023092c245676912032a86de82976df44c71d2ab0768910b68d19eb0787
// 抜き出し手順: scripts/extract-checker.mjs (再実行で同じ結果になる)
//
// 含まれるもの: createGrid / singleLoop / clueSum / dimensionOK /
//               checkSolution / allCounts / clueMask / checkVariantSolution
// 含まれないもの: 問題の生成、難易度判定、唯一解の証明、正解データ。
// 判定は「数字の本数」と「一つの輪」というルールそのもので行うため、
// サーバーに正解を聞かなくてもブラウザ内で答え合わせができる。

function createGrid(width, height) {
  const vertices = Array.from({ length: (width + 1) * (height + 1) }, () => []);
  const endpoints = [];
  const cells = [];
  function addEdge(a, b) {
    const id = endpoints.length;
    vertices[a].push(id);
    vertices[b].push(id);
    endpoints.push([a, b]);
  }
  for (let y = 0; y <= height; y++) {
    for (let x = 0; x < width; x++) {
      const a = y * (width + 1) + x;
      addEdge(a, a + 1);
    }
  }
  const verticalStart = endpoints.length;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x <= width; x++) {
      const a = y * (width + 1) + x;
      addEdge(a, a + width + 1);
    }
  }
  for (let i = 0; i < width * height; i++) {
    const left = verticalStart + i + Math.floor(i / width);
    cells.push([i, left + 1, i + width, left]);
  }
  return { vertices, endpoints, cells };
}

function singleLoop(grid, lines) {
  const first = lines.indexOf(1);
  if (first < 0) return false;
  const start = grid.endpoints[first][0];
  let vertex = start;
  let previous = -1;
  let visited = 0;
  do {
    const selected = grid.vertices[vertex].filter(edge => lines[edge] === 1);
    if (selected.length !== 2) return false;
    const next = selected[0] === previous ? selected[1] : selected[0];
    const [a, b] = grid.endpoints[next];
    vertex = a === vertex ? b : a;
    previous = next;
    visited++;
  } while (vertex !== start);
  return visited === lines.reduce((sum, value) => sum + (value === 1), 0);
}

function clueSum(edges, state) {
  return edges.reduce((sum, edge) => sum + state[edge], 0);
}

const dimensionOK = n => Number.isInteger(n) && n >= 4 && n <= 12;

// Accept only a complete selection of edges. No secret solution or server state needed.
export function checkSolution(puzzle, lines) {
  if (!puzzle || puzzle.version !== 1 || !dimensionOK(puzzle.width) || !dimensionOK(puzzle.height)) return false;
  const { width, height, clues } = puzzle;
  const edgeCount = width * (height + 1) + (width + 1) * height;
  if (!Array.isArray(lines) || lines.length !== edgeCount || !Array.isArray(clues) || clues.length !== width * height) return false;
  for (const value of lines) if (value !== 0 && value !== 1) return false;
  const grid = createGrid(width, height);
  for (let i = 0; i < clues.length; i++) {
    const clue = clues[i];
    if (clue === null) continue;
    if (!Number.isInteger(clue) || clue < 0 || clue > 3 || clueSum(grid.cells[i], lines) !== clue) return false;
  }
  return singleLoop(grid, lines);
}

const allCounts=127;

function clueMask(clue) {
  if (clue===null) return allCounts;
  if (clue==='even') return 85;
  if (clue==='odd') return 42;
  return 1<<clue;
}

// puzzle is the original board retained by the server. Only lines comes from the player.
export function checkVariantSolution(puzzle,lines) {
  if (!puzzle || puzzle.version!==2 || !Array.isArray(lines) || lines.length!==puzzle.edges.length) return false;
  for (const v of lines) if (v!==0 && v!==1) return false;
  const vertices=puzzle.points.map(()=>[]);
  puzzle.edges.forEach(([a,b],e)=>{vertices[a].push(e);vertices[b].push(e)});
  if (!puzzle.checkpoints.every(v=>clueSum(vertices[v],lines)===2)) return false;
  if (!puzzle.cells.every((es,i)=>clueMask(puzzle.clues[i]) & (1<<clueSum(es,lines)))) return false;
  return singleLoop({vertices,endpoints:puzzle.edges},lines);
}
