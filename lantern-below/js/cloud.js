(() => {
  'use strict';
  const N=LanternNet,S=LanternSave,A=()=>LanternApp,fmt=code=>code.match(/.{1,4}/g)?.join('-')||code;
  function cloud(msg=''){
    const a=A(),p=a.profile(),linked=S.read('vault',null),id=s=>document.getElementById(s);
    a.panel('クラウドセーブ','<div class="stack"><p>この端末　<strong>Lv.'+p.level+'　'+p.items.length+'点の装備</strong></p>'+
      (linked?'<label>あなたの引き継ぎコード<input readonly id="own-code" value="'+fmt(linked.code)+'"></label><button id="copy-vault" class="secondary">コードをコピー</button>':'<p class="hint">初回保存で引き継ぎコードを発行します。このコードを持つ人が記録を開けます。</p>')+
      '<button id="save-cloud" class="primary">'+(linked?'この端末の進捗を保存':'初めてクラウドに保存')+'</button><label>記録を引き継ぐ<input id="read-code" autocomplete="off" autocapitalize="characters" placeholder="引き継ぎコード24文字"></label><button id="read-cloud" class="secondary">コードの記録を確認</button><p id="cloud-msg" class="out" role="status">'+a.esc(msg)+'</p></div>','cloud');
    a.button('copy-vault',async()=>{try{await navigator.clipboard.writeText(fmt(linked.code));id('cloud-msg').textContent='コピーしました。';}catch{id('own-code').select();id('cloud-msg').textContent='選択したコードをコピーできます。';}});
    a.button('save-cloud',async()=>{const button=id('save-cloud'),out=id('cloud-msg');button.disabled=true;out.textContent='保存中…';
      try{const r=await N.request(linked?'cloud/save':'cloud/create',{profile:p,...(linked||{})});S.put('vault',{code:linked?.code||r.code,revision:r.revision});if(a.tag()==='cloud')cloud('保存しました。引き継ぎコードは手元に控えてください。');}
      catch(e){out.textContent=e.message;}finally{button.disabled=false;}});
    a.button('read-cloud',async()=>{const code=(id('read-code').value||linked?.code||'').replace(/[\s-]/g,'').toUpperCase(),out=id('cloud-msg'),btn=id('read-cloud');btn.disabled=true;out.textContent='読み込み中…';
      try{const r=await N.request('cloud/get',{code});if(a.tag()!=='cloud')return;const remote=r.profile;
        a.panel('引き継ぐ記録を確認','<p>'+a.esc(remote.name)+'　Lv.'+remote.level+'　装備'+remote.items.length+'点</p><p class="hint">保存日時 '+a.esc(new Date(r.updated).toLocaleString('ja-JP'))+'。引き継ぐとこの端末の進捗を置き換え、中断中の遠征を終了します。</p><div class="stack"><button id="restore" class="primary">この記録を引き継ぐ</button><button id="no-restore" class="secondary">戻る</button></div>','cloud');
        a.button('restore',()=>{a.replaceProfile(remote);S.put('vault',{code,revision:r.revision});cloud('この端末に引き継ぎました。');});a.button('no-restore',()=>cloud());
      }catch(e){out.textContent=e.message;}finally{btn.disabled=false;}});
  }
  N.cloud=cloud;
})();
