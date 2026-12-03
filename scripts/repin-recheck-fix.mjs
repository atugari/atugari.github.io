// AdSense再監査対応で編集した固定対象ファイルだけを、公開記録
// (nanpure/release-manifest.json) に再登録するための準備スクリプト。
// repin-adsense-fix.mjs と同じ作りで、対象は今回の3ファイルのみ。
//
// 使い方（版上げのとき）:
//   1. 編集済みファイルをリポジトリへ置く。
//   2. リポジトリのルートで `node scripts/repin-recheck-fix.mjs` を実行する。
//   3. 出力された差分一覧を確認してから、通常の版上げ手順（prepare → refresh →
//      prepare-shared-play → _site 組立 → enhance → check-release-integrity）に進む。
//
// 対象外のファイルにずれがあっても黙って直さない（報告だけする）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');

const targets = [
  'puzzles/shirupure/index.html', // 解き方の実例を作り替え（誤りの訂正）
  'puzzles/index.html',           // 「今日の4問」の説明を実際の出題にそろえた
  'nanpure/play/index.html',      // フッターにリンク追加＋続きは同じ日の間だけと明記
];

const manifestFile = path.join(root, 'nanpure/release-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));

let updated = 0;
for (const file of targets) {
  if (!Object.hasOwn(manifest.files, file)) { console.log('NOT PINNED (skip):', file); continue; }
  const actual = hash(file);
  if (actual === manifest.files[file]) { console.log('unchanged:', file); continue; }
  manifest.files[file] = actual;
  updated++;
  console.log('re-pinned:', file, actual);
}

// 対象外のずれは報告だけ（黙って直さない）
let drift = 0;
for (const [file, expected] of Object.entries(manifest.files)) {
  if (targets.includes(file)) continue;
  const full = path.join(root, file);
  if (!fs.existsSync(full)) continue;
  if (hash(file) !== expected) { drift++; console.log('DRIFT (not touched):', file); }
}
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Done: ${updated} entries re-pinned, ${drift} unrelated drifted entries reported only.`);
