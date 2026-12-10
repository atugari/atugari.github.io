// 「保存・引き継ぎ」画面とクラウド保存の文を、多言語辞書から外す道具。
// 使い方: node strip-i18n.cjs <公開する版の notebook フォルダ> <ツリーの scripts/i18n フォルダ>
// 対象: notebook/i18n-data.js（additions と messages）と notebook/i18n/*.json。
// 失敗したときは書き換えずに異常終了する（途中で壊れた辞書を出さないため）。
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const notebookDir = process.argv[2];
const i18nDir = process.argv[3];
if (!notebookDir || !i18nDir) { console.error('usage: node strip-i18n.cjs <notebookDir> <scripts/i18n dir>'); process.exit(2); }

// 画面と一緒に無くなる文（バックアップパネル・引き継ぎファイルの案内）。
const PANEL_KEYS = [
  '保存・引き継ぎ',
  '引き継ぎファイルを保存',
  'ファイルを読み込む',
  'この内容を読み込みますか？',
  '現在の問題と設定を置き換えます。実行前のデータもファイルに保存します。',
  '保存してから読み込む',
  'ファイルをダウンロードしました。大切な場所に保存してください。',
  'ファイルが大きすぎます。50MB以内のファイルを選んでください。',
  '自由に遊ぶ問題・途中経過・設定と、日替わり練習・個人記録を1つのファイルに保存します。',
  'ランキングの挑戦資格や記録、お問い合わせの内容は移しません。お問い合わせは確認リンクで引き継げます。',
  'ナンプレ帳の引き継ぎファイルを選んでください。',
  '引き継ぎファイルを確認してください。',
  '自由に遊ぶの読み込みを待って、もう一度お試しください。',
  '読み込みを待って再試行してください。',
  '読み込む内容を上の確認欄で確認してください。',
  'クラウド保存・同期',
  '引き継ぎコードでスマホとPCをつなぐ',
  '別の端末の引き継ぎコード',
  'クラウドから読み込む',
  'クラウドに保存しました。別の端末では同じ引き継ぎコードを入力してください。',
  '読み込み前の引き継ぎファイルを使って復元してください。',
  'ランキングの挑戦資格と、お問い合わせは同期しません。20MBを超える場合は引き継ぎファイルを使ってください。',
  '20MBを超える場合は引き継ぎファイルを使ってください。',
  '現在クラウドに保存できません。引き継ぎファイルを保存し、後でもう一度お試しください。',
  '基本ルール・始め方・引き継ぎ',
];
// 文を書き換えたため、古い文のキーも外す（新しい文は下の EN_ADDITIONS で英語だけ足す）。
const REPLACED_KEYS = [
  '下書き、練習の進行状況、設定と個人記録はこのブラウザに保存します。引き継ぎファイルは自分で管理してください。ランキングの挑戦資格やお問い合わせの確認リンクは引き継ぎファイルに含めません。',
  'クラウド保存・同期は2026年11月9日0時（日本時間）に終了しました。終了時に、クラウドへ保存されていたデータは削除しました。現在は、このブラウザへの保存と、引き継ぎファイルによるバックアップ・移行を利用できます。',
  '正解です。保存できませんでした。引き継ぎファイルを保存してください。',
  '正解ですが、記録は未保存です。引き継ぎファイルを保存してください。',
  '途中経過を保存できませんでした。閉じる前に引き継ぎファイルを保存してください。',
];
// クラウド系カタログのキーも外す。ただし他の場所でも使う一般的な文は残す。
const KEEP = new Set(['確認しました']);
const catalogKeys = [];
for (const name of ['catalog-cloud-57.cjs', 'catalog-cloud-retirement-58.cjs', 'catalog-cloud-notice-59.cjs']) {
  const mod = require(path.join(i18nDir, name));
  for (const key of Object.keys(mod)) if (!KEEP.has(key)) catalogKeys.push(key);
}
// 「引き継ぎコード」を含む文は、残る機能では使わない。
const extraRule = (key) => key.includes('引き継ぎコード');

const strip = new Set([...PANEL_KEYS, ...REPLACED_KEYS, ...catalogKeys]);

// 新しい文の英語訳（他の言語は次回の翻訳まとめまで日本語のまま出る）。
const EN_ADDITIONS = {
  '保存について': 'About saving',
  '下書き、練習の進行状況、設定と個人記録はこのブラウザに保存します。これらを別の端末へ移すことはできません。自由に遊ぶの問題と途中経過は、自由に遊ぶの「データ管理」からバックアップファイルを保存できます。ランキングの挑戦資格・記録と、お問い合わせの内容はバックアップファイルに含めません。お問い合わせは、秘密の確認リンクで別の端末からも確認できます。':
    'Drafts, practice progress, settings and personal records are saved in this browser and cannot be moved to another device. Problems and progress in Free Play can be saved as a backup file from Data Management in Free Play. Ranked eligibility, records and contact messages are not included in the backup file. You can also view your inquiries on another device with your private confirmation link.',
  'クラウド保存・同期は2026年11月9日0時（日本時間）に終了しました。終了時に、クラウドへ保存されていたデータは削除しました。現在は、このブラウザへの保存と、自由に遊ぶの「データ管理」でのバックアップを利用できます。':
    'Cloud saving and sync ended at midnight (Japan time) on November 9, 2026. When it ended, all data saved to the cloud was deleted. You can now use saving in this browser and backups from Data Management in Free Play.',
  '正解です。保存できませんでした。': 'Your answer is correct, but it could not be saved.',
  '正解ですが、記録は未保存です。': 'Your answer is correct, but the record was not saved.',
  '途中経過を保存できませんでした。': 'Your progress could not be saved.',
  '基本ルール・始め方・バックアップ': 'Basic rules, getting started and backups',
  'データ管理': 'Data management',
};

function cleanDict(dict, stats) {
  for (const key of Object.keys(dict)) {
    if (strip.has(key) || extraRule(key)) { delete dict[key]; stats.removed++; }
  }
}

// --- i18n-data.js ---
const dataFile = path.join(notebookDir, 'i18n-data.js');
const original = fs.readFileSync(dataFile, 'utf8');
const seam = original.indexOf('})({');
if (seam < 0) throw Error('i18n-data.js: bootstrap call seam not found');
const config = JSON.parse(original.slice(seam + 3).replace(/\);\s*$/, ''));
const versionBefore = config.version;
const stats = { removed: 0 };
if (config.additions) for (const locale of Object.keys(config.additions)) cleanDict(config.additions[locale], stats);
if (config.messages) for (const key of Object.keys(config.messages)) if (strip.has(key) || extraRule(key)) { delete config.messages[key]; stats.removed++; }
if (config.additions && config.additions.en) Object.assign(config.additions.en, EN_ADDITIONS);
const rewritten = original.slice(0, seam + 3) + JSON.stringify(config) + ');\n';
// 書き戻す前に読み直して確かめる。
const check = JSON.parse(rewritten.slice(seam + 3).replace(/\);\s*$/, ''));
if (check.version !== versionBefore) throw Error('i18n-data.js: version changed unexpectedly');
for (const locale of Object.keys(check.additions || {})) {
  for (const key of Object.keys(check.additions[locale])) {
    if (strip.has(key) || extraRule(key)) throw Error('i18n-data.js: strip key remains in ' + locale);
  }
}
fs.writeFileSync(dataFile, rewritten);
console.log('i18n-data.js: removed', stats.removed, 'keys; version', versionBefore);

// --- i18n/*.json ---
const i18nSubdir = path.join(notebookDir, 'i18n');
for (const file of fs.readdirSync(i18nSubdir).filter((f) => f.endsWith('.json'))) {
  const full = path.join(i18nSubdir, file);
  const dict = JSON.parse(fs.readFileSync(full, 'utf8'));
  const st = { removed: 0 };
  cleanDict(dict, st);
  if (file === 'en.json') Object.assign(dict, EN_ADDITIONS);
  fs.writeFileSync(full, JSON.stringify(dict));
  console.log(file + ': removed', st.removed, 'keys');
}
console.log('strip-i18n done');
