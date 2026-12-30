// Keep the saved puzzle immutable. Only the current attempt is editable.
window.mountMagicPlay = function(preview,p){
  const table=preview.querySelector('table'), n=p.n, max=n*n;
  const cells=Array.from(table.querySelectorAll('td')), history=[];
  const controls=document.createElement('div');
  controls.className='mp-controls';
  controls.innerHTML='<p class="mp-guide">空白を選んで数字を入れます。使った数字も選び直せます。入力した数字はページを離れると消えます。</p><div class="mp-keypad"></div><div class="mp-tools"><button type="button">消す</button><button type="button" disabled>一手戻す</button><button type="button">答え合わせ</button><button type="button">やり直す</button></div><p role="status" aria-live="polite"></p>';
  table.after(controls);
  const pad=controls.querySelector('.mp-keypad'),status=controls.querySelector('[role=status]');
  const [clear,undo,check,reset]=controls.querySelectorAll('button');
  let values=p.puzzle.slice(),focus=values.findIndex(x=>!x);
  const movable=i=>i>=0 && i<max && !p.puzzle[i];
  function render(message){
    for(const [i,td] of cells.entries()){
      if(!movable(i))continue;
      const b=td.firstElementChild;
      b.textContent=values[i]||'';
      b.setAttribute('aria-pressed',String(i===focus));
      b.setAttribute('aria-label',(Math.floor(i/n)+1)+'行'+(i%n+1)+'列 '+(values[i]||'空白'));
      b.classList.toggle('mp-repeat',!!values[i]&&values.indexOf(values[i])!==values.lastIndexOf(values[i]));
    }
    Array.from(pad.children).forEach((b,i)=>b.classList.toggle('mp-used',values.includes(i+1)));
    undo.disabled=!history.length;
    status.textContent=message||'残りの空白は'+values.filter(v=>!v).length+'マス';
  }
  function enter(v){
    if(!movable(focus)||v===values[focus])return;
    history.push({values:values.slice(),focus});
    values[focus]=v;
    const dup=v&&values.indexOf(v)!==values.lastIndexOf(v);
    if(v&&!dup){
      let next=values.findIndex((x,i)=>!x&&i>focus);
      if(next<0)next=values.findIndex(x=>!x);
      if(next>=0)focus=next;
    }
    render(dup?v+'が重なっています。赤いマスを選び直せます。':'');
  }
  cells.forEach((td,i)=>{
    if(!movable(i))return;
    const b=document.createElement('button');
    b.type='button';b.className='mp-cell';td.removeAttribute('aria-label');td.replaceChildren(b);
    b.onclick=()=>{focus=i;render()};
    b.onkeydown=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();focus=i;enter(0)}
      if(n===3&&/^[1-9]$/.test(e.key)){
        e.preventDefault();focus=i;enter(+e.key);cells[focus].firstElementChild.focus();
      }
    };
  });
  for(let i=1;i<=max;i++){
    const b=document.createElement('button');b.type='button';b.textContent=i;
    b.onclick=()=>enter(i);pad.append(b);
  }
  clear.onclick=()=>enter(0);
  undo.onclick=()=>{
    if(!history.length)return;
    ({values,focus}=history.pop());render('直前の入力に戻しました。');
  };
  reset.onclick=()=>{
    if(values.every((x,i)=>x===p.puzzle[i])||!confirm('入力した数字を消してやり直しますか？ 保存した問題は残ります。'))return;
    history.push({values:values.slice(),focus});values=p.puzzle.slice();focus=values.findIndex(x=>!x);render();
  };
  check.onclick=()=>{
    const left=values.filter(v=>!v).length;
    const wrong=values.filter((x,i)=>x&&x!==p.solution[i]).length;
    render(wrong?'答えと違う数字が'+wrong+'個あります。列の合計を確かめましょう。':
      left?'ここまで正解です。残り'+left+'マス。':'正解！ たて、よこ、ななめの合計がすべて'+p.target+'になりました。');
  };
  render();
};
