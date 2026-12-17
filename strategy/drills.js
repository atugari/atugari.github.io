// Practice uses a private board. No game state, timers, network or persistent scores.
(() => {
  "use strict";
  const css = `
  :host{display:block;min-width:0;max-width:100%;margin:14px auto 20px;isolation:isolate;text-align:left;color-scheme:light}
  *{box-sizing:border-box}
  details,section{font:500 15px/1.6 system-ui,"Noto Sans JP",sans-serif;letter-spacing:normal;color:#1d2146;overflow-wrap:anywhere}
  details{border:1px solid #c9c8f0;border-radius:15px;background:#f2f2ff}
  summary{display:flex;align-items:center;min-height:46px;gap:10px;padding:9px 13px;cursor:pointer;font-size:14px;font-weight:750;list-style:none;color:#4736b8}
  summary::-webkit-details-marker{display:none}
  summary:before{content:"";border:6px solid transparent;border-left:9px solid;margin-right:-5px}
  details[open] summary:before{transform:rotate(90deg);transform-origin:4px}
  section{background:#f2f2ff;border-radius:16px;padding:clamp(11px,3vw,21px);max-width:540px;margin:auto}
  details section{padding-top:2px}
  header{display:flex;justify-content:space-between;align-items:center;gap:6px}
  h3{font-size:15px;margin:0;color:#4937b2}p{margin:6px 0 13px;line-height:1.7}
  button{appearance:none;font:inherit;font-weight:720;color:#302d62;border:1px solid #c7c6e8;background:white;border-radius:11px;min-height:44px;padding:7px 11px;cursor:pointer;touch-action:manipulation}
  button.reset{color:#5344ab;background:transparent;border:0;font-size:13px;white-space:nowrap;padding:4px}
  button:active{transform:translateY(1px)}button:focus-visible,summary:focus-visible{outline:3px solid #7358ed;outline-offset:2px}
  @media(hover:hover){button:hover{box-shadow:inset 0 0 0 2px #8779e6}}
  .grid{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));margin:10px auto;gap:4px;background:#242746;padding:7px;border-radius:14px;max-width:calc(var(--n)*58px + 12px);width:100%}
  .grid>*{aspect-ratio:1;display:grid;place-items:center;padding:0;font-weight:760;min-width:0;min-height:0;font-size:clamp(14px,4vw,19px);border-radius:7px;line-height:1.2;background:#f7f8ff}
  .grid button{background:#d5cdff;color:#2b1c88;border:0;box-shadow:inset 0 -3px #b6a4f5}
  .grid .empty{background:#393d65;color:#dadcfa;box-shadow:none}
  .grid .sun,button.sel{background:#ffda72;color:#382908;box-shadow:inset 0 -3px #edba4f}
  .grid .red{background:#ffc5cf;color:#851035}.grid .blue{background:#aceddc;color:#0c4b4a}
  .grid .dark{background:#101426;color:white}.grid .round{border-radius:100%}
  .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:9px 0}
  .row button{flex:1 0 auto;max-width:100%}
  .readout{border-radius:12px;color:white;background:#242746;padding:12px 14px;font-size:14px;line-height:1.7;margin-top:12px}
  .readout strong{display:block;color:#a6f5dc;font-size:17px;line-height:1.5}
  .count{font-size:13px;color:#545577;text-align:center}
  .wide{gap:2px;padding:5px}.wide>*{font-size:clamp(12px,3.6vw,20px);border-radius:4px}
  .tube{display:grid;gap:3px;flex:1;max-width:78px;border-radius:6px 6px 22px 22px;padding:6px 6px 10px}
  .tube span{display:block;height:27px;border-radius:4px;background:#ebebf8}
  .tube .r{color:#8a1237;background:#ffc5cf}.tube .b{color:#0d4871;background:#abe1ff}
  .tower{display:flex;align-items:end;gap:6px;justify-content:center;padding:8px 0;background:linear-gradient(#d5e6ff,#fff);border-radius:12px}
  .tower button{width:19%;min-height:40px;border:0;border-radius:5px 5px 0 0;background:#5d4abe;color:white}
  .tower button.sel{background:#ffd975;color:#232245}
  @media(forced-colors:active){.sel,.sun{outline:3px solid Highlight}}
  `;
  const start = (host) => {
    const id = host.dataset.drill;
    const embedded = host.hasAttribute('data-inline');
    const root = host.attachShadow({mode:'open'});
    const el = (tag,cls='',str='') => {
      const node=document.createElement(tag);
      node.className=cls; node.textContent=str;
      return node;
    };
    const container=el('section'), header=el('header'), prompt=el('p'), area=el('div'), result=el('div','readout');
    result.setAttribute('role','status');result.setAttribute('aria-atomic','true');
    const reset=el('button','reset','最初から');
    reset.type='button';
    const title=el('h3','','盤面で試す');
    header.append(title,reset);
    container.append(header,prompt,area,result);
    root.append(el('style','',css));
    if(embedded){
      const details=el('details');
      details.append(el('summary','','この場で例題を試す'),container);
      root.append(details);
    }else root.append(container);
    for (const type of ['keydown','keyup','pointerdown','pointerup','click','touchstart','touchend']) {
      root.addEventListener(type,e=>e.stopPropagation());
    }
    function tell(a,b){
      result.replaceChildren(el('strong','',a),document.createTextNode(b));
    }
    function box(cls){const node=el('div',cls);area.append(node);return node}
    function btn(parent,txt,run,cls='',label=''){
      const b=el('button',cls,String(txt));b.type='button';
      if(label)b.setAttribute('aria-label',label);
      b.onclick=run; parent.append(b);return b;
    }
    function grid(n,values,click,style=()=>'',label=(_,i)=>''){
      const g=box(n>5?'grid wide':'grid');g.style.setProperty('--n',n);
      values.forEach((v,i)=>{
        const cl=style(v,i);
        if(click)btn(g,v,()=>click(i),cl,label(v,i));
        else g.append(el('span',cl,String(v)));
      });
    }
    function options(labels,fn,index=-1){
      const row=box('row');
      labels.forEach((s,i)=>{
        const b=btn(row,s,()=>fn(i),index===i?'sel':'');
        if(index>=0)b.setAttribute('aria-pressed',String(index===i));
      });
    }
    function note(s){box('count').textContent=s}
    function draw(){
      const focus=[...area.querySelectorAll('button')].indexOf(root.activeElement);
      area.replaceChildren();
      render();
      if(focus>=0) (area.querySelectorAll('button')[focus]||reset).focus({preventScroll:true});
    }
    let render;
    function init(){
      let turn=0, pick=-1, alt=false, done=false;
      let a=[],msg='';
      const choose=i=>{pick=i;draw()};
      const set=(name,task,fn)=>{title.textContent=name;prompt.textContent=task;render=fn};
      const loc=(i,n)=>Math.floor(i/n)+1+'行'+(i%n+1)+'列';
      switch(id){
      case 'slide': {
        a=[1,2,3,4,5,6,7,8,9,10,11,12,0,13,14,15];
        function move(i){
          if(done)return;
          let p=a.indexOf(0), n=alt?3:4;
          const step=p%n===i%n?n:Math.floor(i/n)===Math.floor(p/n)?1:0;
          if(!step||p===i){msg='空きと同じ行か列の数字を押します。';draw();return}
          msg=a[i]+'を押して'+Math.abs(i-p)/step+'枚移動。';
          const d=step*Math.sign(i-p);
          while(p!==i){a[p]=a[p+d];p+=d}
          a[i]=0;turn++;done=a.every((v,j)=>v===(j+1)%a.length);draw();
        }
        set('15パズル','空きと同じ行か列の端を押してみよう。間のタイルも一緒に動きます。',()=>{
          options(['4×4・最短1手','3×3・最短2手'],i=>{turn=0;done=false;msg='';alt=!!i;a=alt?[1,2,3,0,5,6,4,7,8]:[1,2,3,4,5,6,7,8,9,10,11,12,0,13,14,15];draw()},+alt);
          grid(alt?3:4,a.map(x=>x||'·'),move,x=>x==='·'?'empty':'', (v,i)=>loc(i,alt?3:4)+' '+(v==='·'?'空き':v));
          tell(turn+'手'+(done?'で完成！':''),msg+(done?'同じ行や列はまとめて動かせます。':'右下を空け、数字を順番に並べます。'));
        });break;
      }
      case 'lights':{
        a=Array.from({length:16},(_,i)=>[1,4,5,10,11,14].includes(i));
        set('ライツアウト','押した場所と上下左右が反転。2手で全て消せますか？',()=>{
          grid(4,a.map(x=>x?'✦':'·'),i=>{
            if(!a.some(Boolean))return;
            a=a.map((v,j)=>Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))<=1?!v:v);turn++;draw()
          },v=>v==='✦'?'sun':'empty',(v,i)=>loc(i,4)+(v==='✦'?' 点灯':' 消灯'));
          const count=a.filter(Boolean).length;
          tell(turn+'手　'+(count?'残り'+count+'灯':'全消灯！'),count?'同じ場所をもう一度押すと、その操作を取り消せます。':'重なったマスは2回反転して元に戻ります。');
        });break;
      }
      case 'tiles':{
        a=[4,4,4,8];let score=0;
        set('2048','新しい数字を足さず、横一列だけで2手以内に16を作ります。',()=>{
          grid(4,a.map(v=>v||'·'),null,v=>v==='·'?'empty':v>=16?'sun':v===8?'blue':'');
          options(['← 左寄せ','右寄せ →'],i=>{
            if(turn===2)return;
            const row=a.filter(Boolean);if(i)row.reverse();
            const out=[];while(row.length){let v=row.shift();if(row[0]===v){row.shift();v*=2;score+=v}out.push(v)}
            while(out.length<4)out.push(0);
            const next=i?out.reverse():out;
            msg='';if(next.join()!==a.join()){turn++;a=next}else{msg='その方向には動きません。反対側に寄せるか、最初から試してください。'}draw()
          });
          tell(turn+'手　合計'+score+'点',msg?msg:a.includes(16)?'16が完成！ 最初の手で8が隣り合ったのが決め手です。':turn===2?'4が間に残りました。最初の方向を変えてもう一度。':turn?'隣り合う数字を確かめて、もう一度寄せます。':'最初の合体でできる8の位置を考えましょう。');
        });break;
      }
      case 'mine':{
        set('マインスイーパー','上の3マスだけが未開封。左下の1はAとBにだけ接しています。安全なマスを選びましょう。',()=>{
          options(['下段は1・1','下段は1・2'],i=>{alt=!!i;choose(-1)},+alt);
          const r=box('row');['A','B','C'].forEach((v,i)=>btn(r,v,()=>choose(i),pick===i?'sel':''));
          const line=box('row');for(const v of [1,alt?2:1,'開']){const cell=el('b','',v);cell.style.cssText='text-align:center;flex:1';line.append(cell)}
          options(['安全なマスなし'],()=>choose(3),pick===3?0:-1);
          tell(pick<0?'AとBに地雷は合計1個':pick===(alt?3:2)?'正解！':'もう一度考えてみよう',pick<0?'中央の数字が見ている範囲と比べてください。':alt?'中央の2には地雷がもう1個必要。Cは地雷で、AとBのどちらが安全かは未確定です。':'中央の1が数えた地雷もAかBにあります。Cに地雷は置けません。');
        });break;
      }
      case 'join':{
        a=['●','◆','●'];let score=0;
        set('さめがめ','縦に2個ずつある3列です。消す列を選び、全消しで1,014点を狙いましょう。',()=>{
          if(a.length){
            grid(a.length,[...a,...a],i=>{
              const n=i%a.length;let l=n,r=n;
              while(a[l-1]===a[n])l--;while(a[r+1]===a[n])r++;
              const k=a.splice(l,r-l+1).length*2;
              score+=k*(k-1);turn++;msg=k+'個で＋'+k*(k-1)+'点。';
              if(!a.length){score+=1000;msg+='全消しで＋1,000点。'}draw()
            },v=>v==='●'?'blue':'red',(v,i)=>(i%a.length+1)+'列目 '+(v==='●'?'丸':'ひし形'));
          }else note('全て消えました');
          tell(turn+'手　'+score+'点',msg||'同じ形が隣り合えば、一度に消せる数が増えます。');
        });break;
      }
      case 'pour':{
        a=['bbrr','rr','bb'];
        function pour(i){
          if(done)return;
          if(pick===i){msg='';choose(-1);return}
          if(pick<0){if(a[i]){msg='';choose(i)}else{msg='空の試験管です。色水の入った側を選びます。';draw()}return}
          let src=a[pick],dest=a[i],v=src.at(-1);
          if(dest.length===4||dest&&dest.at(-1)!==v){msg=dest.length===4?'満杯です。別の受け口を選びましょう。':'上の色が違います。注ぎ先を選び直せます。';draw();return}
          let k=0;while(src.at(-1)===v&&dest.length<4){dest+=v;src=src.slice(0,-1);k++}
          a[pick]=src;a[i]=dest;turn++;msg=(v==='r'?'赤':'青')+'が'+k+'マス移動。';
          done=a.every(s=>!s||s==='rrrr'||s==='bbbb');choose(-1)
        }
        set('試験管ソート','注ぐ側、受ける側の順に押します。同じ試験管をもう一度押すと選択を解除します。',()=>{
          const row=box('row');
          a.forEach((s,i)=>{
            const name='ABC'[i],cells=[...s.padEnd(4,' ')].reverse();
            const b=btn(row,name,()=>pour(i),'tube'+(pick===i?' sel':''),name+' 上から'+cells.map(c=>c==='r'?'赤':c==='b'?'青':'空').join('、'));
            cells.forEach(c=>b.append(el('span',c.trim(),c==='r'?'赤':c==='b'?'青':'')));
          });
          tell(turn+'手　'+(done?'仕分け完了！':pick===-1?'注ぐ側を選択':'ABC'[pick]+'からどこへ？'),msg||'試験管は4マスまで。上が同じ色か、空なら注げます。');
        });break;
      }
      case 'snake-star':{
        let left=320;
        set('スネーク','星までの残り時間を変え、遠回りで失う点と普通のエサの点を比べます。',()=>{
          note('星の残り時間');
          options(['3.20秒','3.21秒','4.00秒'],i=>{left=[320,321,400][i];draw()},[320,321,400].indexOf(left));
          const score=20+Math.ceil(left/10);
          options(['直行','1秒遠回り'],i=>{alt=!!i;draw()},+alt);
          tell('星は'+(score-(alt?10:0))+'点',alt?'1秒で10点減ります。エサ1個分です。袋小路を避けて走り続けられるなら、取り返せる差です。':'残り秒数を10倍して小数点以下を切り上げ、20点を足します。');
        });break;
      }
      case 'towers':{
        a=[1,2,3,4];
        function visible(arr){let max=0,n=0;for(const x of arr)if(x>max){max=x;n++}return n}
        set('ビルディング','2棟ずつ選んで入れ替えます。左から2棟、右から3棟が見えるようにしてください。',()=>{
          const r=box('tower');
          a.forEach((x,i)=>{
            const b=btn(r,x,()=>{if(pick<0)choose(i);else{[a[i],a[pick]]=[a[pick],a[i]];choose(-1)}},i===pick?'sel':'','左から'+(i+1)+'番、高さ'+x);
            b.style.height=(x*24+18)+'px';b.setAttribute('aria-pressed',String(i===pick))
          });
          const l=visible(a),right=visible([...a].reverse());
          tell('左から'+l+'棟　右から'+right+'棟',l===2&&right===3?'正解！ 4は両側から見え、ほかの棟も片側から必ず見えます。':pick<0?'4の位置を決めてから、右端から順に高さを比べます。':'次に、入れ替える相手を選びましょう。');
        });break;
      }
      case 'pair-sums':{
        set('カックロ','上段の合計は16、左列は10。下段の合計を変えて、左上の候補を調べます。各列で同じ数字は使えません。',()=>{
          options(['下段の合計4','下段の合計3'],i=>{alt=!!i;choose(-1)},+alt);
          const A=pick===0?7:9,C=10-A,D=(alt?3:4)-C;
          grid(2,pick<0?['A','B','C','D']:[A,16-A,C,D],null,(_,i)=>i===0?'sun':D===0&&i===3?'red':'');
          options(['Aに7','Aに9'],choose,pick);
          tell(pick<0?'Aは7か9':D===0?'Dに0は入らない':'この条件なら成立',pick<0?'8＋8は数字が重なるので使えません。':D===0?'Cが3だと、残りは0。1〜9の範囲を外れます。':'Cは'+C+'、Dは'+D+'。右の縦列は合計'+(16-A+D)+'になります。');
        });break;
      }
      case 'runs':{
        const rows=['1110110','1110011','0111011'];
        a=Array(7).fill('?');
        set('お絵かきロジック','ヒントは「3・2」。押すたびに未定 → 黒 → 白と切り替わります。条件を満たす並びだけが下に残ります。',()=>{
          const sym=x=>x==='1'?'■':x==='0'?'×':'?';
          grid(7,a.map(sym),i=>{a[i]=({'?':'1','1':'0','0':'?'})[a[i]];draw()},x=>x==='■'?'dark':x==='×'?'blue':'',(x,i)=>(i+1)+'番 '+(x==='■'?'黒':x==='×'?'白':'未定'));
          const ok=rows.filter(r=>a.every((x,i)=>x==='?'||r[i]===x));
          if(ok.length)grid(7,ok.flatMap(r=>[...r].map(sym)),null,x=>x==='■'?'dark':'');
          tell('残り'+ok.length+'通り',ok.length===0?'条件が矛盾しています。選んだマスを未定に戻してみましょう。':ok.length===1?'並びが決まりました。黒のかたまりの間には白が必要です。':'4番目を黒にすると、どの並びだけが残るでしょう？');
        });break;
      }
      case 'bridges':{
        a=[0,0,0,0];
        set('橋をかけろ','四隅が島。辺を押すと橋が0本 → 1本 → 2本と変わります。全島をつないでください。',()=>{
          options(['島は3・2・2・1','すべて2'],i=>{alt=!!i;a.fill(0);draw()},+alt);
          const nums=alt?[2,2,2,2]:[3,2,2,1], [t,r,b,l]=a;
          const totals=[t+l,t+r,b+l,r+b];
          const board=box('grid');board.style.setProperty('--n',3);
          [0,'上',1,'左','', '右',2,'下',3].forEach((v,i)=>{
            if(v===''){board.append(el('span','empty',''));return}
            if(typeof v==='number'){board.append(el('span','round '+(nums[v]===totals[v]?'blue':totals[v]>nums[v]?'red':''),nums[v]));return}
            const j=['上','右','下','左'].indexOf(v);
            btn(board,(j%2?['＋','│','║']:['＋','─','═'])[a[j]],()=>{a[j]=(a[j]+1)%3;draw()},a[j]?'sun':'',v+'の橋 '+a[j]+'本');
          });
          const exact=nums.every((n,i)=>totals[i]===n),ok=a.filter(Boolean).length>=3;
          tell(exact?(ok?'完成！':'島が分かれています'):totals.some((n,i)=>n>nums[i])?'本数が多い島があります':'いまの本数　'+totals.join('・'),exact?(ok?'全ての数字が合い、どの島にも橋で渡れます。':'本数はぴったりでも、別の島へ渡る橋が必要です。'):'左上、右上、左下、右下の順です。数字と一致した島は緑色になります。');
        });break;
      }
      case 'sandwich':{
        a=[false,false,false,false,false];
        set('ひとりにしてくれ','同じ行の一部です。数字を押して黒と白を切り替え、白い数字の重複と黒の横並びをなくします。',()=>{
          const row=alt?[2,2,5,2]:[4,1,4,3,1];
          options(['挟まれた1','隣り合う2'],i=>{alt=!!i;a.fill(false);draw()},+alt);
          grid(row.length,row,i=>{a[i]=!a[i];draw()},(_,i)=>a[i]?'dark':'',(v,i)=>(i+1)+'番 '+v+(a[i]?' 黒':' 白'));
          const white=row.filter((_,i)=>!a[i]),dup=white.find((v,i)=>white.indexOf(v)!==i);
          if(a.some((v,i)=>v&&a[i+1]))tell('黒が隣り合っています','どちらかを白に戻します。');
          else if(dup)tell('白の'+dup+'が重複',alt?'左の2を両方黒にすることはできません。':'中央の1を黒にすると、両隣の4を黒にできなくなります。');
          else tell('この行の条件は達成！','盤面全体では、縦の重複と全ての白がつながるかも確認します。');
        });break;
      }
      case 'sea':{
        set('ぬりかべ','「？」は海か島か。周りの形だけを手がかりに判定します。',()=>{
          options(['斜めの島','海の角'],i=>{alt=!!i;choose(-1)},+alt);
          const cells=alt?['■','■','·','■','？','·','·','2','·']:['2','？','·','3'];
          grid(alt?3:2,cells,null,v=>v==='■'?'dark':v==='？'?(pick<0?'sun':pick===0?'dark':'blue'):'');
          options(['海（黒）','島（白）'],choose,pick);
          tell(pick<0?'「·」は未確定':pick===+alt?'正解！':'矛盾が生まれます',pick<0?'どちらの色ならルールを守れるでしょう？':alt?'左上の2×2を見ます。最後の1マスまで黒なら、海だけの正方形になります。':'白にすると、2と3の島が辺でつながります。別々の島はつなげられません。');
        });break;
      }
      case 'inequality':{
        set('不等号パズル','1〜5を1回ずつ使い、A＜B＜C＜D。Eの数字を選ぶと、残り4マスの並びが決まります。',()=>{
          note('Eの縦列には、すでに5、1、4、2があります。');
          const row=[1,2,3,4,5];
          grid(5,pick<0?[...'ABCDE']:[...row.filter(x=>x!==pick+1),pick+1],null,(_,i)=>i===4?'sun':'');
          options(row,choose,pick);
          tell(pick<0?'Eに入る数字は？':pick===2?'正解！ BとCの差は2':'横は合っても、縦が重複',pick===2?'不等号は大小の順を表します。隣り合う数の差が1とは限りません。':'縦にすでにある数字はEに入れられません。');
        });break;
      }
      case 'binary':{
        a=['0','0','1','1','0','?','?','1'];
        set('二値パズル','上は完成済みの別の行です。下の6・7番目を選び、0と1を4個ずつにします。',()=>{
          const row='00110011';
          grid(8,[...row,...a],null,(_,i)=>[13,14].includes(i)?'sun':'');
          options(['6番目＝0','6番目＝1'],i=>{a[5]=String(i);a[6]=String(1-i);choose(i)},pick);
          tell(pick<0?'2行を見比べましょう':row===a.join('')?'同じ行ができました':'正解！ '+a.join(''),'0と1が同じ個数でも、完成した2行が完全に一致すると使えません。');
        });break;
      }
      case 'last-two':{
        const board=[...'●A●●●●●○●●○●●○○●●○○●○○○●B●○●○○○●●○●○●●○●○○○●●○○●○●●○●○○●○●●●●●●●'];
        function put(index,own,other){
          a[index]=own;
          let count=0;
          for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
            if(!x&&!y)continue;
            let c=index%8+x,r=Math.floor(index/8)+y;
            const line=[];
            while(c>=0&&r>=0&&c<8&&r<8){
              const p=r*8+c;
              if(a[p]!==other){
                if(a[p]===own)for(const j of line){a[j]=own;count++}
                break;
              }
              line.push(p);r+=y;c+=x;
            }
          }
          return count;
        }
        set('オセロの終盤','黒の初手を選び、次に白の最後の手を確かめます。黒は●、白は○です。',()=>{
          a=board.slice();
          const first=pick<0?0:put(pick?24:1,'●','○');
          const reply=alt?put(pick?1:24,'○','●'):0;
          grid(8,a,null,v=>v==='●'?'round dark':v==='○'?'round':'sun');
          options(['黒 A・上辺','黒 B・左辺'],i=>{alt=false;choose(i)},pick);
          if(pick>=0)options([alt?'白の手を戻す':'白が残りのマスに置く'],()=>{alt=!alt;draw()});
          const n=a.filter(v=>v==='●').length;
          tell('黒 '+n+'枚　白 '+a.filter(v=>v==='○').length+'枚',pick<0?'今の差は10枚。最後までリードできるのはどちら？':alt?'白が'+reply+'枚返し、'+(n>32?'黒':'白')+'の勝ち。':'黒が'+first+'枚返しました。最後に白が何枚返せるか数えてみましょう。');
        });break;
      }
      case 'maze-design':{
        let pos=0;
        set('氷の迷路','壁の直前まで滑ります。黄色の「終」で止まれたら成功。◆の壁を外した場合も比べてください。',()=>{
          const walls=[6,8,18,19,22,23,24];if(!alt)walls.push(11);
          const cells=Array.from({length:25},(_,i)=>i===pos?'●':i===2?'終':i===11&&!alt?'◆':walls.includes(i)?'■':'·');
          grid(5,cells,null,(v,i)=>i===pos?'blue':i===2?'sun':v==='■'?'dark':v==='◆'?'red':'');
          options(['↑','→','↓','←'],i=>{
            if(pos===2)return;
            let p=pos;
            for(;;){
              const to=p+[-5,1,5,-1][i];
              if(to<0||to>=25||Math.abs(p%5-to%5)>1||walls.includes(to))break;
              p=to;
            }
            if(pos!==p){turn++;pos=p;msg=''}else msg='その先は壁です。';
            draw()
          });
          options([alt?'◆を戻して出発':'◆を外して出発'],()=>{alt=!alt;turn=pos=0;msg='';draw()});
          tell(pos===2?turn+'手で到着！':turn+'手　'+loc(pos,5),msg||(pos===2?'3行3列で止まれたのは左の壁のおかげです。':alt?'3行目で左に滑ると、どこまで通り過ぎるでしょう？':'まず右上の角から下に滑ってみましょう。'));
        });break;
      }
      case 'clock-last':{
        let gap=0;
        set('サイ・クロック','最後の一手で「時間」は1時の水色1個、「創造」は12時の水色2個と桃色1個が得点になります。',()=>{
          options(['同点から','1点負けから'],i=>{gap=i;draw()},gap);
          options(['時間','創造'],choose,pick);
          const points=pick===-1?0:pick+1,enemy=gap+Math.max(0,pick);
          note('自分が0点の状態を基準に表示');
          tell('自分 '+points+'点　相手 '+enemy+'点',pick<0?'カードを選び、相手の得点も確認しましょう。':(gap?'引き分け。':'勝ち越し！')+'自分に'+points+'点、相手に'+(enemy-gap)+'点。どちらのカードでも得失点の差は＋1です。');
        });break;
      }
      case 'weko-reply':{
        set('ウェコ','赤の初手は5段目。金のおもりを置く位置を変えて、青が次に得点できる場所を比べます。',()=>{
          options(['A・左から4番','B・左から5番'],i=>{turn=0;choose(i)},pick);
          const holes=['3段目の2番','3段目の3番','5段目の3番','中央の穴'];
          if(pick>=0){
            note('青が得点できる穴は？');
            options(holes,i=>{turn=i+1;draw()},turn-1);
          }
          tell(pick<0?'赤はどちらも1組':!turn?'青の手を選びます':turn===4&&!pick?'中央には置けません':'青が1組取れます',pick<0?'動いた後の中央に注目してください。':!turn?'金を置けるのは空いた穴だけです。中央の穴は空いていますか？':pick===0?'Aでは中央に青い玉が入り、得点できるのは中央以外の3か所。':'Bでは中央も空くため、得点できる手は4か所です。');
        });break;
      }
      default:throw new Error('Unknown practice');
      }
    }
    reset.onclick=()=>{init();draw()};
    init();draw();
  };
  for(const node of document.querySelectorAll('[data-drill]'))if(!node.shadowRoot)start(node);
})();
