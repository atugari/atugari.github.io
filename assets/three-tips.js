(()=>{
 const groups=[...document.querySelectorAll('.quiz')], result=document.querySelector('#result');
 const solved=new Set();
 for (const group of groups) for (const answer of group.querySelectorAll('details')) {
   answer.addEventListener('toggle',()=>{
     if (!answer.open) return;
     for(const sibling of group.querySelectorAll('details[open]')) if(sibling!==answer) sibling.open=false;
     if(answer.dataset.good!=='1')return;
     solved.add(group);
     result.hidden=false;
     result.textContent=solved.size===groups.length?'3問とも正解！ ゲームの中でも試してみよう。':groups.length+'問中 '+solved.size+'問 正解';
   });
 }
 const copy=document.querySelector('#copy'), note=document.querySelector('#copied');
 copy.hidden=false;
 copy.addEventListener('click',async()=>{
   const address=location.origin+location.pathname;
   try{await navigator.clipboard.writeText(address);note.textContent='コピーしました。'}
   catch{const field=document.createElement('input');field.readOnly=true;field.value=address;field.setAttribute('aria-label','問題のリンク');note.replaceChildren('このURLをコピーできます。',field);field.select()}
 });
})();
