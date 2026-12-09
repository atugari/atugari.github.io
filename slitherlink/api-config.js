// スリザーリンク問題配信サーバーの接続先設定。
//
// 本番URLは 2026-12-02 にデプロイ済み (Cloudflare Workers、
// slitherlink-stock-api)。接続先を変えるときはここの endpoint を
// 差し替えるだけでよい (app.js は触らない)。
// ローカル検証時は 'http://localhost:8787/api/puzzle' に変える。
export const apiConfig = {
  endpoint: 'https://slitherlink-stock-api.puzzle-hub-4826.workers.dev/api/puzzle',
};
