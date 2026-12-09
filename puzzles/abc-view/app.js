'use strict';
const KIND='abc',TITLE='ABCビュー',EN='ABC End View',RULE='各行・各列にA・B・Cを1つずつ。外の文字は、その側から最初に見える文字です。';
const $=id=>document.getElementById(id),levels=['やさしい','ふつう','手ごわい','むずかしい','達人'],copy=x=>JSON.parse(JSON.stringify(x));
let stock=[],group=[],p=null,values=[],history=[],selected=0,path=[],answers=null,printModel=null;
function msg(s){$('status').textContent=s;}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fingerprint(q){return JSON.stringify(q);}
function storageKey(q){return 'pareasobi-v1-'+q.id;}
function initial(q){return KIND==='abc'?q.givens.slice():Array(q.w*q.h).fill(-1);}
function persist(){if(!p)return;try{localStorage.setItem(storageKey(p),JSON.stringify({at:Date.now(),fingerprint:fingerprint(p),values,path}));}catch(e){msg('保存できません。このブラウザの保存設定を確認してください。');}}
function load(){const id=$('puzzle').value;p=group.find(x=>x.id===id);history=[];path=[0];selected=0;values=p?initial(p):[];if(!p)return draw();try{const s=JSON.parse(localStorage.getItem(storageKey(p)));if(s&&s.at>Date.now()-30*864e5&&s.fingerprint===fingerprint(p)&&Array.isArray(s.values)&&s.values.length===p.w*p.h){values=s.values;path=Array.isArray(s.path)&&s.path.length?s.path:[0];}}catch(e){}draw();msg('');}
function filter(){group=stock.filter(x=>x.w+'x'+x.h===$('size').value&&x.level==+$('level').value);$('puzzle').replaceChildren(...group.map((q,i)=>new Option(`${i+1} / ${group.length}`,q.id)));load();}
function snapshot(){history.push({values:values.slice(),path:path.slice()});if(history.length>500)history.shift();}
function apply(v){if(!p||KIND!=='abc'||p.givens[selected]>=0)return;snapshot();values[selected]=v;draw();persist();}
function tap(i){if(!p)return;selected=i;if(KIND==='abc'){draw();return;}
 if(KIND==='maze'){const prev=path.at(-1);if(path.includes(i)){snapshot();path=path.slice(0,path.indexOf(i)+1);}else if(p.adj[prev].includes(i)){snapshot();path.push(i);}else{selected=prev;msg('壁は通れません。色の付いた道の先から進みます。');draw();return;}}
 else{snapshot();values[i]=values[i]===-1?0:values[i]===0?1:-1;}draw();persist();}
function draw(){const b=$('board');b.replaceChildren();$('input').replaceChildren();for(const id of ['undo','reset','check','save','next','openprint'])$(id).disabled=!p;if(!p){msg('この条件の問題はありません。');$('pid').textContent='在庫なし';return;}
 $('pid').textContent=p.id;$('progress').textContent=KIND==='maze'?`${path.length-1}歩`:`${values.filter(x=>x>=0).length} / ${values.length}マス`;
 const rim=KIND==='abc'?2:KIND==='sumdelete'?1:0,cols=p.w+rim;b.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;b.style.aspectRatio=`${cols}/${p.h+rim}`;
 function hint(s){let e=document.createElement('span');e.className='hint';e.textContent=s||'';b.append(e);}
 for(let r=0;r<p.h+rim;r++)for(let c=0;c<p.w+rim;c++){
  if(KIND==='abc'&&(r===0||r===p.h+1||c===0||c===p.w+1)){let v=(r===0&&c>0&&c<=p.w)?p.top[c-1]:(r===p.h+1&&c>0&&c<=p.w)?p.bottom[c-1]:(c===0&&r>0&&r<=p.h)?p.left[r-1]:(c===p.w+1&&r>0&&r<=p.h)?p.right[r-1]:0;hint(v?' ABC'[v]:'');continue;}
  if(KIND==='sumdelete'&&(r===p.h||c===p.w)){hint(r===p.h&&c<p.w?p.cols[c]:c===p.w&&r<p.h?p.rows[r]:'');continue;}
  const rr=KIND==='abc'?r-1:r,cc=KIND==='abc'?c-1:c,i=rr*p.w+cc,e=document.createElement('button');e.type='button';e.dataset.cell=i;e.setAttribute('aria-label',`${rr+1}行${cc+1}列`);e.classList.toggle('selected',selected===i);e.onclick=()=>tap(i);
  if(KIND==='abc'){e.textContent=values[i]<0?'':values[i]===0?'・':' ABC'[values[i]];if(p.givens[i]>=0)e.classList.add('fixed');e.setAttribute('aria-label',e.getAttribute('aria-label')+' '+(values[i]<0?'未入力':values[i]===0?'空白':' ABC'[values[i]]));}
  else if(KIND==='sumdelete'){e.textContent=p.numbers[i];if(values[i]===1)e.classList.add('kept');if(values[i]===0)e.classList.add('removed');}
  else{e.classList.add('maze');if(path.includes(i))e.classList.add('path');e.textContent=i===0?'S':i===p.w*p.h-1?'G':path.at(-1)===i?'●':'';const a=p.adj[i];e.style.borderTop=rr===0||!a.includes(i-p.w)?'2px solid #203e4a':'1px solid transparent';e.style.borderBottom=rr===p.h-1||!a.includes(i+p.w)?'2px solid #203e4a':'1px solid transparent';e.style.borderLeft=cc===0||!a.includes(i-1)?'2px solid #203e4a':'1px solid transparent';e.style.borderRight=cc===p.w-1||!a.includes(i+1)?'2px solid #203e4a':'1px solid transparent';}
  b.append(e);
 }
 if(KIND==='abc')for(const [text,v]of [['A',1],['B',2],['C',3],['空白・',0],['消す',-1]]){const e=document.createElement('button');e.textContent=text;e.onclick=()=>apply(v);$('input').append(e);}
 $('undo').disabled=!history.length;
}
function first(a){return a.find(x=>x>0)||0;}
function correct(q,a,route=path){const w=q.w,h=q.h;
 if(KIND==='maze')return route[0]===0&&route.at(-1)===w*h-1&&new Set(route).size===route.length&&route.slice(1).every((v,i)=>q.adj[route[i]].includes(v));
 if(a.some(x=>x<0))return false;
 if(KIND==='sumdelete')return q.rows.every((v,r)=>a.slice(r*w,r*w+w).reduce((s,x,c)=>s+x*q.numbers[r*w+c],0)===v)&&q.cols.every((v,c)=>Array.from({length:h},(_,r)=>a[r*w+c]*q.numbers[r*w+c]).reduce((x,y)=>x+y,0)===v);
 const rows=Array.from({length:h},(_,r)=>a.slice(r*w,r*w+w)),cols=Array.from({length:w},(_,c)=>Array.from({length:h},(_,r)=>a[r*w+c]));
 return rows.concat(cols).every(b=>b.filter(x=>x>0).sort().join('')==='123')&&q.givens.every((x,i)=>x<0||a[i]===x)&&rows.every((b,i)=>(!q.left[i]||first(b)===q.left[i])&&(!q.right[i]||first(b.slice().reverse())===q.right[i]))&&cols.every((b,i)=>(!q.top[i]||first(b)===q.top[i])&&(!q.bottom[i]||first(b.slice().reverse())===q.bottom[i]));
}
$('size').onchange=filter;$('level').onchange=filter;$('puzzle').onchange=load;
$('undo').onclick=()=>{const s=history.pop();if(s){values=s.values;path=s.path;draw();persist();}};
$('reset').onclick=()=>{snapshot();values=initial(p);path=[0];draw();persist();msg('最初からやり直せます。');};
$('check').onclick=()=>{msg(correct(p,values)?'正解！ おつかれさまでした。':'まだ完成していません。ルールと入力を確かめてみましょう。');};
$('save').onclick=()=>{persist();if($('status').textContent.indexOf('保存できません')<0)msg('このブラウザに保存しました（30日間）。');};
$('next').onclick=()=>{$('puzzle').selectedIndex=($('puzzle').selectedIndex+1)%group.length;load();};
document.addEventListener('keydown',e=>{if(!p||$('printdialog').open||/SELECT|INPUT/.test(e.target.tagName))return;let delta={ArrowUp:-p.w,ArrowDown:p.w,ArrowLeft:-1,ArrowRight:1}[e.key];if(delta){e.preventDefault();let i=selected+delta;if(i>=0&&i<values.length&&((Math.abs(delta)!==1)||Math.floor(i/p.w)===Math.floor(selected/p.w))){if(KIND==='maze')tap(i);else{selected=i;draw();}}}else if(KIND==='abc'){let v={a:1,b:2,c:3,A:1,B:2,C:3,'0':0,'.':0,Backspace:-1,Delete:-1}[e.key];if(v!==undefined){e.preventDefault();apply(v);}}else if(KIND==='sumdelete'&&(e.key===' '||e.key==='Enter')){e.preventDefault();tap(selected);}});
// Shared vector layout drives on-screen preview, browser printing and direct PDF.
function layout(q,ans,x,y,maxW,maxH,english=false){let ops=[];const text=(s,tx,ty,size=10)=>ops.push(['t',String(s),tx,ty,size]),line=(x1,y1,x2,y2,width=.6)=>ops.push(['l',x1,y1,x2,y2,width]),rect=(xx,yy,ww,hh,fill)=>ops.push(['r',xx,yy,ww,hh,fill]);
 text(`${english?EN:TITLE}  ${q.w}x${q.h}  ${english?['Easy','Normal','Tricky','Hard','Expert'][q.level-1]:levels[q.level-1]}`,x,y+12,11);text(q.id+(ans?(english?'  ANSWER':'  解答'):''),x,y+27,8);
 const rules=KIND==='abc'?['Put A, B, C once in each row and column; leave the rest blank.','Outside letter = first visible letter; dots mean empty.']:KIND==='sumdelete'?['Cross out numbers to match the row and column sums.','Answer: circle = keep; cross = remove.']:['Start at S. Follow open passages to G without crossing walls.','Answer line shows the unique route.'];
 text(rules[0],x,y+40,6.5);if(ans||KIND==='abc')text(rules[1],x,y+50,6.5);
 let rim=KIND==='abc'?2:KIND==='sumdelete'?1:0;const cell=Math.min((maxW-12)/(q.w+rim),(maxH-68)/(q.h+rim)),ox=x+(maxW-cell*(q.w+rim))/2,oy=y+62;
 const val=ans||initial(q),cx=c=>ox+(c+(KIND==='abc'?1:0))*cell,cy=r=>oy+(r+(KIND==='abc'?1:0))*cell;
 if(KIND==='maze'){
  for(let i=0;i<q.w*q.h;i++){let r=Math.floor(i/q.w),c=i%q.w,xx=cx(c),yy=cy(r),a=q.adj[i];if(r===0||!a.includes(i-q.w))line(xx,yy,xx+cell,yy,1);if(c===0||!a.includes(i-1))line(xx,yy,xx,yy+cell,1);if(r===q.h-1)line(xx,yy+cell,xx+cell,yy+cell,1);if(c===q.w-1)line(xx+cell,yy,xx+cell,yy+cell,1);}
  text('S',cx(0)+cell*.25,cy(0)+cell*.7,cell*.5);text('G',cx(q.w-1)+cell*.25,cy(q.h-1)+cell*.7,cell*.5);
  if(ans)for(let j=1;j<ans.length;j++){let a=ans[j-1],b=ans[j];line(cx(a%q.w)+cell/2,cy(Math.floor(a/q.w))+cell/2,cx(b%q.w)+cell/2,cy(Math.floor(b/q.w))+cell/2,Math.max(1,cell*.09));}
 }else{
  for(let r=0;r<q.h;r++)for(let c=0;c<q.w;c++){let i=r*q.w+c,xx=cx(c),yy=cy(r),v=KIND==='abc'?val[i]:q.numbers[i];if(KIND==='abc'&&q.givens[i]>=0)rect(xx,yy,cell,cell,.92);if(v>=0)text(KIND==='abc'?(v===0?'.':' ABC'[v]):v,xx+cell*.34,yy+cell*.69,cell*.53);if(ans&&KIND==='sumdelete'){if(ans[i]){ops.push(['o',xx+cell/2,yy+cell/2,cell*.37]);}else{line(xx+cell*.2,yy+cell*.2,xx+cell*.8,yy+cell*.8);line(xx+cell*.8,yy+cell*.2,xx+cell*.2,yy+cell*.8);}}}
  for(let r=0;r<=q.h;r++)line(cx(0),cy(r),cx(q.w),cy(r));for(let c=0;c<=q.w;c++)line(cx(c),cy(0),cx(c),cy(q.h));
  if(KIND==='sumdelete'){q.rows.forEach((v,r)=>text(v,cx(q.w)+cell*.15,cy(r)+cell*.68,cell*.43));q.cols.forEach((v,c)=>text(v,cx(c)+cell*.2,cy(q.h)+cell*.7,cell*.43));}
  else{q.left.forEach((v,r)=>v&&text(' ABC'[v],ox+cell*.35,cy(r)+cell*.68,cell*.5));q.right.forEach((v,r)=>v&&text(' ABC'[v],cx(q.w)+cell*.35,cy(r)+cell*.68,cell*.5));q.top.forEach((v,c)=>v&&text(' ABC'[v],cx(c)+cell*.35,oy+cell*.68,cell*.5));q.bottom.forEach((v,c)=>v&&text(' ABC'[v],cx(c)+cell*.35,cy(q.h)+cell*.68,cell*.5));}
 }
 return {ops,cell};}
function svg(W,H,ops){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W/72*25.4}mm" height="${H/72*25.4}mm">`+ops.map(o=>o[0]==='t'?`<text x="${o[2]}" y="${o[3]}" font-size="${o[4]}" font-family="sans-serif">${escapeHTML(o[1])}</text>`:o[0]==='l'?`<path d="M${o[1]} ${o[2]} L${o[3]} ${o[4]}" fill="none" stroke="black" stroke-width="${o[5]}"/>`:o[0]==='r'?`<rect x="${o[1]}" y="${o[2]}" width="${o[3]}" height="${o[4]}" fill="rgb(${o[5]*255},${o[5]*255},${o[5]*255})"/>`:`<circle cx="${o[1]}" cy="${o[2]}" r="${o[3]}" fill="none" stroke="black" stroke-width=".7"/>`).join('')+'</svg>';}
function printPages(english=false){let qs=$('target').value==='current'?[p]:$('target').value==='group'?group:group.filter(q=>$('pick').querySelector(`input[value="${q.id}"]`)?.checked);const per=+$('per').value,land=$('orient').value==='landscape',a3=$('paper').value==='A3';let [W,H]=a3?[841.89,1190.55]:[595.28,841.89];if(land)[W,H]=[H,W];let cols=per===1?1:per===2?(land?2:1):2,rows=per/cols,cw=(W-56)/cols,ch=(H-48)/rows,pages=[],mincell=Infinity;
 const modes=$('content').value==='both'?[false,true]:[$('content').value==='a'];if(!qs.length)throw Error('印刷する問題を選んでください。');if(modes.includes(true)&&!answers)throw Error('解答データを読み込めません。問題のみは印刷できます。');
 for(const mode of modes)for(let offset=0;offset<qs.length;offset+=per){let ops=[];qs.slice(offset,offset+per).forEach((q,i)=>{let a=mode?answers[q.id]:null;if(mode&&!a)throw Error('この問題の解答データがありません。');let result=layout(q,a,28+(i%cols)*cw,20+Math.floor(i/cols)*ch,cw-12,ch-10,english);mincell=Math.min(mincell,result.cell);ops.push(...result.ops);});ops.push(['t',`pareasobi.com   ${pages.length+1}`,28,H-12,8]);pages.push(ops);}
 if(mincell<4/25.4*72)throw Error('マスが4mm未満になります。1ページの問題数を減らすか、A3を選んでください。');return {W,H,pages,count:qs.length,mincell};}
function updatePrint(){try{printModel=printPages();$('printinfo').textContent=`${$('paper').value}・${$('orient').selectedOptions[0].textContent}・1ページ${$('per').value}問 / ${printModel.count}問 / ${printModel.pages.length}ページ / マス約${(printModel.mincell/72*25.4).toFixed(1)}mm`;$('preview').innerHTML=svg(printModel.W,printModel.H,printModel.pages[0]);$('download').disabled=$('browserprint').disabled=false;}catch(e){printModel=null;$('printinfo').textContent=e.message;$('preview').replaceChildren();$('download').disabled=$('browserprint').disabled=true;}}
async function loadAnswers(){if(answers)return;await new Promise(resolve=>{let s=document.createElement('script');s.src='answers.js';s.onload=()=>{answers=window.ANSWERS||null;resolve();};s.onerror=resolve;document.head.append(s);});}
$('openprint').onclick=async()=>{await loadAnswers();$('pick').innerHTML=group.map((q,i)=>`<label><input type="checkbox" value="${q.id}" ${i<7?'checked':''}>${i+1}</label>`).join('');$('printdialog').showModal();updatePrint();};
for(const id of ['paper','orient','per','target','content','pick'])$(id).onchange=updatePrint;
function pdfBytes(model){let objs=[null,null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];const add=s=>{objs.push(s);return objs.length;},kids=[];for(const ops of model.pages){let s='0 G 0 g\n';for(const o of ops){if(o[0]==='t'){let text=o[1].replace(/[^\x20-\x7e]/g,'?').replace(/([\\()])/g,'\\$1');s+=`BT /F1 ${o[4]} Tf 1 0 0 1 ${o[2]} ${model.H-o[3]} Tm (${text}) Tj ET\n`;}else if(o[0]==='l')s+=`${o[5]} w ${o[1]} ${model.H-o[2]} m ${o[3]} ${model.H-o[4]} l S\n`;else if(o[0]==='r')s+=`${o[5]} g ${o[1]} ${model.H-o[2]-o[4]} ${o[3]} ${o[4]} re f 0 g\n`;else{const [_,x,y,r]=o,k=r*.5522848,yy=model.H-y;s+=`.7 w ${x+r} ${yy} m ${x+r} ${yy+k} ${x+k} ${yy+r} ${x} ${yy+r} c ${x-k} ${yy+r} ${x-r} ${yy+k} ${x-r} ${yy} c ${x-r} ${yy-k} ${x-k} ${yy-r} ${x} ${yy-r} c ${x+k} ${yy-r} ${x+r} ${yy-k} ${x+r} ${yy} c S\n`;}}
 let content=add(`<< /Length ${s.length} >>\nstream\n${s}endstream`);kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${model.W} ${model.H}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${content} 0 R >>`));}objs[0]='<< /Type /Catalog /Pages 2 0 R >>';objs[1]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map(i=>i+' 0 R').join(' ')}] >>`;let out='%PDF-1.4\n',offsets=[0];objs.forEach((s,i)=>{offsets.push(out.length);out+=`${i+1} 0 obj\n${s}\nendobj\n`;});const start=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;return new TextEncoder().encode(out);}
$('download').onclick=()=>{try{const bytes=pdfBytes(printPages(true)),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=KIND+'-'+$('paper').value+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){$('printinfo').textContent=e.message;}};
$('browserprint').onclick=()=>{try{const m=printPages();$('printarea').innerHTML=m.pages.map(o=>svg(m.W,m.H,o)).join('');let style=$('pagesize');if(!style){style=document.createElement('style');style.id='pagesize';document.head.append(style);}style.textContent=`@page {size:${m.W/72*25.4}mm ${m.H/72*25.4}mm;margin:0}`;$('printdialog').close();window.print();}catch(e){$('printinfo').textContent=e.message;}};
try{if(window.stockError||!window.STOCK||window.STOCK.schema!==1||window.STOCK.kind!==KIND||!Array.isArray(window.STOCK.problems))throw Error('在庫を読み込めません。再読み込みしてください。');stock=window.STOCK.problems;for(const q of stock)if(q.kind!==KIND||!Number.isInteger(q.w)||!Number.isInteger(q.h)||!q.id||q.level<1||q.level>5)throw Error('在庫の形式が正しくありません。');$('size').replaceChildren(...[...new Set(stock.map(q=>q.w+'x'+q.h))].map(s=>new Option(s.replace('x',' × '),s)));$('level').replaceChildren(...levels.map((s,i)=>new Option(s,i+1)));filter();}catch(e){p=null;draw();msg(e.message);}
