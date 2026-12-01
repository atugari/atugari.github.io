(function(){
 'use strict';
 const image=document.querySelector('[data-shared-image]'),status=document.querySelector('[data-shared-status]'),button=document.querySelector('[data-shared-share]');
 if(!image||!status||!button)return;
 const t=text=>window.NPI18n?.t(text)||text;
 let url=null;
 try{
  const {clues,layout}=window.NPShareModel.decode(location.hash),canvas=window.NPPatternShare.canvasFor(clues,layout);
  const actions=document.querySelector('.shared-puzzle-actions');let play=null;
  if(actions){
   play=document.createElement('button');
   play.type='button';play.dataset.sharedPlay='';play.textContent=t('この問題で遊ぶ');play.hidden=true;
   play.onclick=()=>{
    try{localStorage.setItem('np-shared-play-v1',JSON.stringify({v:1,clues,layout}));}
    catch(_){status.textContent=t('問題を渡せませんでした。ブラウザーの保存設定を確認してください。');return;}
    const fallback=()=>{location.href='/nanpure/';};
    fetch('/nanpure/version.json').then(response=>response.ok?response.json():Promise.reject(Error('version'))).then(info=>{
     if(!info||typeof info.version!=='string')return fallback();
     // Template literal on purpose: release files must not contain a quoted
     // slash-notebook-slash literal (the release path remap and the enhance
     // step would rewrite or reject it), so build the URL by interpolation.
     location.href=`/nanpure/releases/${info.version}/notebook/index.html`;
    }).catch(fallback);
   };
   actions.insertBefore(play,actions.firstChild);
  }
  canvas.toBlob(blob=>{
   if(!blob){status.textContent=t('画像を作れませんでした。閉じて、もう一度お試しください。');return;}
   url=URL.createObjectURL(blob);image.src=url;image.hidden=false;
   status.textContent=t('リンクに含まれる初期数字だけを表示しています。画像を保存して解いたり、ほかの人に共有できます。');
   button.hidden=false;button.onclick=()=>window.NPPatternShare.open(clues,layout);
   if(play)play.hidden=false;
  },'image/png');
 }catch(_){status.textContent=t('問題リンクが正しくありません。送ってくれた人に、もう一度リンクを確認してもらってください。');}
 window.addEventListener('pagehide',event=>{if(!event.persisted&&url)URL.revokeObjectURL(url);});
})();
