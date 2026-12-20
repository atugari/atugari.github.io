// Read-only view. All figures come from the existing owner-authenticated GET.
export function hanabiPage(){
 const nonce=crypto.randomUUID();
 const headers={'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex, nofollow, noarchive',
  'Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
 return new Response(`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>花火フィーバー｜利用状況</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0 auto;padding:25px 16px 60px;max-width:860px;background:#0c1328;color:#f6f8ff;font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums}
h1{font-size:clamp(22px,6vw,32px);margin:6px 0 20px}h2{font-size:17px;margin:0 0 12px}
small,p,summary,th{color:#bfcbe6;line-height:1.65;font-size:14px}small{color:#f2c87c;letter-spacing:.1em}
section,details,form{background:#161f39;border:1px solid #2d3a59;border-radius:15px;padding:16px;margin:14px 0}
input,button{font:inherit;padding:12px;border:1px solid #526180;border-radius:10px;min-height:46px}
input{background:#0d162b;color:white;width:100%;margin:10px 0 15px}button{background:#ffdc96;color:#151c33;font-weight:700;cursor:pointer}
form{max-width:440px;margin:28px auto}button:disabled{opacity:.6}form button{width:100%}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stats div{background:#202d4c;border-radius:12px;padding:12px 6px;text-align:center;font-size:13px}
b{display:block;font-size:clamp(18px,5vw,28px);color:#ffdc96;margin-top:6px}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{text-align:right;padding:10px 2px;border-bottom:1px solid #32405f}th{font-weight:500}
td:first-child,th:first-child{text-align:left}summary{cursor:pointer;color:#f6f8ff}#exit{float:right;font-size:13px;min-height:36px;padding:6px 10px}
#message{color:#ffcb9d}#date{clear:both}.range{display:flex;gap:8px;margin:20px 0 10px}
.range button{flex:1;padding:8px;font-size:14px;background:#1b2747;color:white}.range button[aria-pressed=true]{color:#171c27;background:#ffdc96;border-color:#ffdc96}
@media(max-width:405px){section,details{padding:12px}td,th{font-size:12px}.range button{font-size:13px}body{padding:18px 12px}}
</style><body><small>パレあそび　管理室</small><button hidden id="exit">閉じる</button><h1>花火フィーバー</h1>
<form id="gate" autocomplete="off"><h2>利用状況を確認</h2><label>管理用キー<input id="key" type="password" required autocomplete="off" autocapitalize="none" spellcheck="false"></label>
<button id="load" type="submit" disabled>集計を見る</button><p>いつもの管理用キーを使用します。この画面にはキーを保存しません。</p></form>
<p id="message" role="status"></p><main hidden id="report"></main>
<script nonce="${nonce}">
'use strict';
const el=id=>document.getElementById(id);
const make=(parent,tag,txt)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;parent.append(x);return x};
const num=x=>Number.isFinite(x)?x.toLocaleString('ja-JP'):'—';
const time=n=>n==null?'—':(n>=3600?Math.floor(n/3600)+'時間':'')+(n>=60?Math.floor(n%3600/60)+'分':'')+n%60+'秒';
const box=(p,label)=>{const s=make(p,'section');make(s,'h2',label);return s};
function table(p,head,rows){
 const t=make(p,'table'),top=make(make(t,'thead'),'tr');head.forEach(v=>make(top,'th',v));
 const b=make(t,'tbody');for(const row of rows){const tr=make(b,'tr');row.forEach(v=>make(tr,'td',v))}
}
function render(data){
 const main=el('report');main.replaceChildren();
 make(main,'small','日本時間　'+data.asOf+' 時点');
 const life=box(main,'計測開始からの累計');
 const l=data.lifetime;
 table(life,['プレイ','転生経験あり','121個習得'],[[num(l.players),num(l.reborn),num(l.complete)]]);
 const reach=box(main,'遊んだブラウザー数');
 const cards=make(reach,'div');cards.className='stats';
 data.windows.forEach((w,i)=>{const cell=make(cards,'div',['今日','直近7日','直近30日'][i]);make(cell,'b',num(w.players))});
 make(reach,'p','期間内の重複を除いた推定値です。今日の分を含みます。');
 const range=make(main,'div');range.className='range';const focus=make(main,'div');
 function select(i){
  Array.from(range.children).forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
  focus.replaceChildren();const w=data.windows[i],summary=box(focus,w.from===w.to?w.to:w.from+' ～ '+w.to);
  table(summary,['項目','期間内'],[['平均プレイ時間／台',time(w.averageSeconds)],['遊んだ日あたり／台',time(w.perActiveDaySeconds)],['合計プレイ時間',time(w.totalSeconds)],['転生経験あり',num(w.reborn)],['全121スキル習得',num(w.complete)]]);
  const dist=box(focus,'スキル習得数');
  const bands=[[0,0],[1,29],[30,59],[60,89],[90,119],[120,120],[121,121]];
  table(dist,['最多習得数','台数'],bands.map(([a,b])=>[(a===b?a:a+' ～ '+b)+' 個',num(w.bySkill.slice(a,b+1).reduce((s,n)=>s+n,0))]));
  const detail=make(dist,'details');make(detail,'summary','1個ごとの内訳');
  table(detail,['最多習得数','台数'],w.bySkill.map((n,k)=>[k+' 個',num(n)]));
 }
 ['今日','直近7日','直近30日'].forEach((label,i)=>make(range,'button',label).onclick=()=>select(i));select(1);
 const retention=box(main,'再訪率');
 table(retention,['再訪日','再訪／対象','再訪率'],['d1','d7'].map((key,i)=>{const v=data.retention[key];return [i?'7日後':'翌日',num(v.returned)+' ／ '+num(v.eligible),v.percent==null?'集計待ち':num(v.percent)+'％']}));
 make(retention,'p','初めて計測した日からちょうど翌日・7日後にも遊んだ割合。再訪日が昨日までの30日間に入る人を対象にしています。');
 const daily=make(main,'details');make(daily,'summary','日別の推移（直近30日間のプレイ日）');
 table(daily,['日付','プレイ','初計測','転生済み','全習得'],data.daily.slice().reverse().map(d=>[d.day.slice(5),d.players,d.fresh,d.reborn,d.complete]));
 make(main,'p','計測開始後に実際に操作したブラウザーを集計します。放置中も画面が表示されている時間は含みます。端末変更・保存領域の削除や通信状況で差が生じます。');
 el('gate').hidden=true;main.hidden=el('exit').hidden=false;
}
function closeReport(){el('report').replaceChildren();el('key').value='';el('report').hidden=el('exit').hidden=true;el('gate').hidden=false;el('message').textContent=''}
el('exit').onclick=closeReport;window.addEventListener('pagehide',closeReport);
el('gate').onsubmit=async e=>{
 e.preventDefault();const key=el('key').value.trim();el('key').value='';
 el('message').textContent='読み込み中…';el('load').disabled=true;
 try{
  const r=await fetch('/api/pare/analytics?view=hanabi',{headers:{Authorization:'Bearer '+key},cache:'no-store',credentials:'omit',redirect:'error'});
  if(r.status===403){el('message').textContent='管理用キーを確認してください。';return}
  if(!r.ok)throw Error();render((await r.json()).hanabi);el('message').textContent='';
 }catch{el('message').textContent='現在取得できません。少し待って再試行してください。'}
 finally{el('load').disabled=false}
};
el('load').disabled=false;
</script></body></html>`,{headers})
}
