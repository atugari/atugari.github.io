// AdSense監査対応で編集した固定対象ファイルだけを、公開記録
// (nanpure/release-manifest.json) に再登録するための準備スクリプト。
//
// 使い方（版上げのとき）:
//   1. 編集済みファイルをリポジトリへ置く。
//   2. このファイルを scripts/repin-adsense-fix.mjs として置き、
//      リポジトリのルートで `node scripts/repin-adsense-fix.mjs` を実行する。
//   3. 出力された差分一覧を確認してから、通常の版上げ手順（prepare → refresh →
//      _site 組立 → enhance → check-release-integrity）に進む。
//
// 対象外のファイルにずれがあっても黙って直さない（報告だけする）。
// scripts/client-overrides/public/visit-stats.js は manifest.files の対象外で、
// 版上げの refresh が clientOverridesSha256 を再計算して取り込むため、ここには含めない。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');

const targets = [
  'puzzles/studio/index.html',      // 住所設定3か所＋共通導線＋plaza統一
  'puzzles/wado/index.html',        // h1＋共通導線
  'puzzles/shirupure/index.html',   // 共通導線＋plaza統一
  'puzzles/crossword/index.html',   // 共通導線＋plaza統一
  'puzzles/index.html',             // 共通導線＋plaza統一＋リィフラーゲ掲載
  'nanpure/learn/index.html',       // フッターにプライバシー・問い合わせ追加
  'nanpure/killer-sudoku/index.html', // フッター追加（本番mainと同文）
  'nanpure/large-sudoku/index.html',  // フッター追加（本番mainと同文）
  'nanpure/shirupure/index.html',   // plaza統一
  'nanpure/assets/guide-banner.js', // 現ドメイン設定＋49言語ガード
  'sitemap.xml',                    // 4件追加（sitemap-additions.txt の分を入れた場合のみ）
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
