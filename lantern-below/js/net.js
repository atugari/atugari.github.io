(() => {
  'use strict';
  const S=LanternSave,A=()=>globalThis.LanternApp,plug={},pending=new Map();
  async function request(path,body=null,wait=8000,options={}){
    if(!/^https?:$/.test(location.protocol))throw Error('オンライン機能は公開URLまたは npm start から開くと使えます。');
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),wait);
    try{
      const r=await fetch(new URL('api/'+path,document.baseURI),{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','Authorization':'Bearer '+S.device()}:{},body:body?JSON.stringify(body):undefined,signal:ctl.signal,cache:'no-store',...options});
      const j=await r.json().catch(()=>({error:'このURLではゲームサーバーを利用できません。'}));
      if(!r.ok||j.error){const err=Error(j.error||'サーバーと通信できません。');err.status=r.status;throw err;}return j;
    }catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error('サーバーに接続できません。通信環境を確認してください。');throw e;}finally{clearTimeout(timer);}
  }
  async function ticket(key,tier,p){
    const work=request('ticket',{key,tier,level:p.level}).then(()=>{S.put('ticket-'+key,true);return true;}).catch(()=>false);
    pending.set(key,work);await work;pending.delete(key);
  }
  async function score(key,g,p){
    if(!(S.read('ticket-'+key,false)||await pending.get(key)))return;
    const b={key,depth:g.depth,kills:g.kills,xp:g.xp,level:g.heroes.p.level,won:g.phase==='victory',name:p.name};
    const list=S.read('scores',[]).filter(e=>e.key!==key);list.push(b);S.put('scores',list.slice(-5));await flush();S.put('ticket-'+key,null);
  }
  let flushing=false;
  async function flush(){if(flushing)return;flushing=true;try{for(const b of S.read('scores',[])){
    try{await request('score',b);}catch(e){if(![404,422].includes(e.status))break;}
    S.put('scores',S.read('scores',[]).filter(x=>x.key!==b.key));}}finally{flushing=false;}}
  async function rankings(by='depth'){
    const a=A(),display={'depth':'到達階層','kills':'討伐数','level':'レベル'};
    a.panel('世界ランキング','<div class="tabs">'+Object.entries(display).map(([k,v])=>'<button class="tab '+(by===k?'active':'')+'" data-order="'+k+'">'+v+'</button>').join('')+'</div><p class="hint">燈守ごとの自己ベスト。討伐数は1回の遠征の記録です。</p><div id="ranks" role="status">読み込み中…</div>','rank');
    document.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>rankings(b.dataset.order));const out=document.getElementById('ranks');
    try{await flush();const j=await request('ranks?by='+by);out.innerHTML=j.rows.length?j.rows.map((r,i)=>'<div class="rank-row"><span><b>'+(i+1)+'</b>　'+a.esc(r.name)+'</span><strong>'+r[by]+({depth:' 階',kills:' 体',level:' Lv.'}[by])+'</strong></div>').join(''):'<p>まだ記録がありません。オンラインで遠征して最初の記録を残しましょう。</p>';}catch(e){out.textContent=e.message;}
  }
  Object.assign(plug,{request,ticket,score,rankings});globalThis.LanternNet=plug;
})();
