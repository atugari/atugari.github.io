(() => {
  'use strict';
  const T=window.PareTable, $=id=>document.getElementById(id);
  const audio=window.ReversiAudio;
  const game='reversi', key='reversi-v1', square=T.sq, color=p=>p===1?'黒':'白';
  const initial=()=>{const b=Array(64).fill(0);b[27]=b[36]=2;b[28]=b[35]=1;return b};
  const rays=Array.from({length:64},(_,i)=>{
    const out=[];
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      if(!dx&&!dy)continue;
      const line=[];
      for(let x=i%8+dx,y=(i>>3)+dy;x>=0&&x<8&&y>=0&&y<8;x+=dx,y+=dy)line.push(y*8+x);
      if(line.length>=2)out.push(line);
    }
    return out;
  });
  function moves(b,p){
    const list=[];
    for(let i=0;i<64;i++){
      if(b[i])continue;
      const flips=[];
      for(const ray of rays[i]){
        let n=0;
        while(b[ray[n]]===3-p)n++;
        if(n&&b[ray[n]]===p)for(let j=0;j<n;j++)flips.push(ray[j]);
      }
      if(!flips.length)continue;
      const next=b.slice();next[i]=p;
      for(const j of flips)next[j]=p;
      list.push({i,flips,b:next});
    }
    return list;
  }
  const corners=[0,7,56,63],diff=b=>b.reduce((s,v)=>s+(v===1?1:v===2?-1:0),0);
  function value(b,p){
    let score=0;
    for(let i=0;i<64;i++)if(b[i]){
      const x=Math.min(i%8,7-i%8),y=Math.min(i>>3,7-(i>>3));
      const corner=(i%8<4?0:7)+(i<32?0:56);
      const points=x+y===0?120:(x<=1&&y<=1&&!b[corner])?(x*y?-40:-21):(!x||!y)?9:1;
      score+=points*(b[i]===p?1:-1);
    }
    return score;
  }
  function search(b,p,depth,a,z){
    const ms=moves(b,p);
    if(!ms.length){
      if(!moves(b,3-p).length)return (p===1?1:-1)*diff(b)*1000;
      return -search(b,3-p,depth,-z,-a);
    }
    if(depth<=0)return value(b,p)+4*(ms.length-moves(b,3-p).length);
    let best=-Infinity;
    for(const m of ms){
      best=Math.max(best,-search(m.b,3-p,depth-1,-z,-a));
      a=Math.max(a,best);
      if(a>=z)break;
    }
    return best;
  }
  function choose(ms,p,l){
    if(l===1&&Math.random()<.72)return ms[Math.floor(Math.random()*ms.length)];
    const depth=l===3?(ms[0].b.filter(v=>!v).length<=6?6:2):0;
    let best=-Infinity,choice;
    for(const m of ms){
      let v=-search(m.b,3-p,depth,-Infinity,Infinity)+Math.random()*(l===2?10:.5);
      if(v>best){choice=m;best=v}
    }
    return choice;
  }
  const state=T.read(key,{}),cells=[],board=$('board'),msg=$('message');
  const levels=['','やさしい','ふつう','つよい'];
  let pair=state.pair===true,level=[1,2,3].includes(state.level)?state.level:2;
  let frames,choices,cpuTimer,picked,focusIndex=19,started=false;
  $('confirmMove').checked=state.preview===true;
  const current=()=>frames[frames.length-1];
  function save(){
    T.save(key,{pair,level,preview:$('confirmMove').checked,moves:current().turn?frames.slice(1).map(f=>f.last):[]});
  }
  function first(){
    clearTimeout(cpuTimer);picked=null;started=false;
    frames=[{b:initial(),turn:1,last:-1,marks:[]}];choices=moves(current().b,1);
  }
  function advance(m){
    const p=current().turn;
    let turn=3-p,text=color(p)+' '+square(m.i)+'　'+m.flips.length+'枚返した';
    choices=moves(m.b,turn);
    if(!choices.length){
      choices=moves(m.b,p);
      if(!choices.length)turn=0;
      else{text+='　'+color(turn)+'はパス';turn=p}
    }
    frames.push({b:m.b,last:m.i,turn,marks:m.flips,text,passed:p===turn,mover:p});
  }
  function play(m,keyboard=false){
    if(!started){started=true;document.dispatchEvent(new Event('pare-game-start'))}
    advance(m);
    const result=current().turn?0:diff(current().b);
    audio?.move(pair?result!==0:result>0);
    if(!current().turn){
      if(!pair){
        const stats=T.read('rv-level-'+level,[0,0,0]);
        stats[1-Math.sign(diff(current().b))]++;
        T.save('rv-level-'+level,stats);
      }
      document.dispatchEvent(new Event('pare-game-complete'));
      const human=frames.slice(1).filter(f=>pair||f.mover===1);
      document.dispatchEvent(new CustomEvent('pare-metric',{detail:{metric:'reversi_placed',value:human.length}}));
      document.dispatchEvent(new CustomEvent('pare-metric',{detail:{metric:'reversi_flipped',value:human.reduce((n,f)=>n+(f.marks?.length||0),0)}}));
    }
    save();render(true);
    if(keyboard&&!current().turn)$('again').focus({preventScroll:true});
  }
  function mayReset(){
    return !inProgress()||confirm('途中の対局を消して、新しい対局を始めますか？');
  }
  function reset(){audio?.clearEffects();first();save();render()}
  function unpick(){
    picked=null;board.querySelectorAll('.bt-picked,.bt-target').forEach(c=>c.classList.remove('bt-picked','bt-target'));
  }
  function preview(m,hint=false){
    unpick();picked=m.i;
    cells[m.i].classList.add('bt-picked');m.flips.forEach(j=>cells[j].classList.add('bt-target'));
    const reply=moves(m.b,3-current().turn);
    const why=corners.includes(m.i)?'角を取れます':reply.some(x=>corners.includes(x.i))?'相手が角を取れます':reply.length?'相手は'+reply.length+'か所に置けます':'';
    $('turn').textContent=hint?'おすすめ':'確認中';
    msg.textContent=hint?'金色のマスで'+m.flips.length+'枚返せます'+(why?'。'+why:''):m.flips.length+'枚返せます。もう一度押して確定';
    if(hint)cells[m.i].focus({preventScroll:true});
  }
  function input(i,keyboard){
    if($('match').hidden||!current().turn||(!pair&&current().turn===2))return;
    const m=choices.find(x=>x.i===i);
    if(!m){
      unpick();turnMessage();
      msg.textContent=current().b[i]?'そこには石があります。黄色い点を選んでね':'挟める石がありません。黄色い点を選んでね';
      return;
    }
    if($('confirmMove').checked&&i!==picked){preview(m);return}
    play(m,keyboard);
  }
  for(let i=0;i<64;i++){
    const c=document.createElement('button');c.type='button';c.className='bt-cell';c.tabIndex=-1;
    c.addEventListener('click',e=>input(i,e.detail===0));
    c.addEventListener('focus',()=>{cells[focusIndex].tabIndex=-1;c.tabIndex=0;focusIndex=i});
    c.addEventListener('keydown',e=>{
      if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();
      const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key];
      if(n){e.preventDefault();if(cells[i+n]&&(Math.abs(n)>1||(i>>3)===((i+n)>>3)))cells[i+n].focus({preventScroll:true})}
    });
    board.append(c);cells.push(c);
  }
  function render(animate=false){
    clearTimeout(cpuTimer);unpick();
    const f=current(),p=f.turn,cpu=!pair&&p===2,[b,w]=T.tally(f.b);
    for(let i=1;i<=2;i++){
      const seat=$('seat'+i);seat.classList.toggle('active',p===i);
      seat.querySelector('span').textContent=pair?color(i):(i===1?'あなた':'CPU');
      seat.setAttribute('aria-label',color(i)+' '+seat.querySelector('span').textContent+' '+(i===1?b:w)+'枚');
      seat.querySelector('strong').textContent=i===1?b:w;
    }
    cells.forEach((c,i)=>{
      const m=!cpu&&choices.find(x=>x.i===i),v=f.b[i];
      c.className='bt-cell'+(m?' bt-open':'')+(f.last===i?' bt-last':'');
      c.setAttribute('aria-disabled',String(!m));c.setAttribute('aria-label',square(i)+' '+(v?color(v):m?m.flips.length+'枚返せます':'空き'));
      if(c.dataset.p===String(v))return;
      c.dataset.p=v;c.replaceChildren();
      if(v){
        const s=document.createElement('i');s.className='pt-stone '+(v===1?'pt-b':'pt-w');
        if(animate)s.classList.add(i===f.last?'bt-drop':'bt-flip');
        c.append(s);
      }
    });
    if(choices.length&&!cpu){
      const usingKeys=board.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
      cells[focusIndex].tabIndex=-1;focusIndex=choices[0].i;cells[focusIndex].tabIndex=0;
      if(usingKeys)cells[focusIndex].focus({preventScroll:true});
    }
    $('strength').hidden=pair;
    $('strength').textContent='CPUの強さ　'+levels[level]+' ▾';
    $('pairLabel').hidden=!pair;
    document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.level===level)));
    $('undo').disabled=frames.length<2||!p;
    $('review').disabled=frames.length<2||cpu;
    $('hint').disabled=cpu||!p;
    $('outcome').hidden=!!p;
    $('hint').parentElement.hidden=!p;
    const stats=T.read('rv-level-'+level,[0,0,0]);
    $('matchStats').textContent=levels[level]+'の戦績　'+stats[0]+'勝 '+stats[2]+'敗 '+stats[1]+'分';
    turnMessage();
    if(cpu&&!$('match').hidden)cpuTimer=setTimeout(()=>play(choose(choices,p,level)),550);
  }
  function turnMessage(){
    const f=current(),p=f.turn;
    const [b,w]=T.tally(f.b);
    if(!p){
      const win=b>w?1:b<w?2:0;
      $('turn').textContent=!win?'引き分け':(pair?color(win):win===1?'あなた':'CPU')+'の勝ち！';
      msg.textContent='黒 '+b+' 対 白 '+w;
      return;
    }
    const cpu=!pair&&p===2;
    $('turn').textContent=pair?color(p)+'の番':cpu?'CPUの番':'あなたの番';
    const info=f.passed?color(3-p)+'はパス。':'';
    msg.textContent=info+(cpu?'考えています…':$('confirmMove').checked?'黄色い点を選んで、もう一度で確定':'黄色い点に'+color(p)+'を置こう');
  }
  const inProgress=()=>frames.length>1&&!!current().turn;
  function menu(){
    audio?.leave();
    clearTimeout(cpuTimer);
    $('match').hidden=true;
    $('home').hidden=false;
    $('resume').hidden=!inProgress();
    if(inProgress()){
      const [black,white]=T.tally(current().b);
      $('saved').textContent=(pair?'ふたり':('CPU・'+levels[level]))+'　黒 '+black+' 対 白 '+white;
    }
  }
  function enter(resume){
    if(!resume){first();save()}
    $('home').hidden=true;
    $('match').hidden=false;
    audio?.enter();
    render();
    if(pair||current().turn===1)cells[focusIndex].focus({preventScroll:true});
  }
  $('back').onclick=()=>{menu();(inProgress()?$('resume'):$('start')).focus({preventScroll:true})};
  $('resume').onclick=()=>enter(true);
  document.querySelectorAll('[data-vs]').forEach(b=>b.onclick=()=>{
    if(!mayReset())return;
    pair=b.dataset.vs==='pair';
    enter(false);
  });
  document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{
    const next=Number(b.dataset.level);
    if(level!==next&&inProgress()&&!confirm('強さを変えると最初からになります。変更しますか？'))return;
    $('difficulty').close();
    if(level!==next){level=next;reset()}
  });
  function openPanel(id){
    const d=$(id);
    d.showModal();
    d.scrollTop=0;
  }
  $('more').onclick=()=>openPanel('settings');
  $('online').onclick=()=>openPanel('lobby');
  $('strength').onclick=()=>openPanel('difficulty');
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  document.querySelectorAll('[data-help]').forEach(b=>b.onclick=()=>{
    if($('settings').open)$('settings').close();
    $('example').classList.remove('flipped');
    $('try').textContent='黄色い点に黒を置いてみよう';
    $('rules').querySelectorAll('details').forEach(d=>d.open=false);
    openPanel('rules');
  });
  $('example').onclick=()=>{
    const placed=$('example').classList.toggle('flipped');
    $('try').textContent=placed?'挟んだ白が黒に！　もう一度見る':'黄色い点に黒を置いてみよう';
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const help=document.querySelector('pare-controls');
    if(help)$('inputHelp').append(help);
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.repeat||e.isComposing||document.querySelector('dialog[open]')||e.target.closest?.('pare-surface'))return;
    if(e.key==='Escape'&&!$('match').hidden){
      e.preventDefault();
      if(picked!=null){unpick();turnMessage()}else $('back').click();
    }
    if($('home').hidden||!['ArrowDown','ArrowUp'].includes(e.key))return;
    const buttons=[...document.querySelectorAll('#home button.choose:not([hidden])')];
    const index=buttons.indexOf(e.target);
    if(index<0&&e.target!==document.body)return;
    e.preventDefault();
    buttons[index<0?0:(index+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length].focus();
  });
  $('confirmMove').onchange=()=>{save();render()};
  $('hint').onclick=()=>preview(choose(choices,current().turn,2),true);
  $('undo').onclick=()=>{
    audio?.clearEffects();
    do{frames.pop()}while(!pair&&current().turn===2&&frames.length>1);
    choices=moves(current().b,current().turn);save();render();
  };
  $('review').onclick=$('endReview').onclick=()=>{
    if($('settings').open)$('settings').close();
    T.review(game,frames);
  };
  $('reset').onclick=()=>{if(mayReset()){$('settings').close();reset()}};
  $('again').onclick=()=>enter(false);
  first();
  if(Array.isArray(state.moves)&&state.moves.length<=60){
    for(const i of state.moves){
      const m=choices.find(x=>x.i===i);if(!m){first();break}
      advance(m);
    }
    if(!current().turn)first();
  }
  if(frames.length>1)started=true;
  menu();
  // At most six empty squares. Both sides play for their best final margin.
  function finish(b,p,passed=false){
    const choices=moves(b,p);
    if(!choices.length){
      if(passed)return {score:diff(b),end:b,line:[]};
      return finish(b,3-p,true);
    }
    let best;
    for(const m of choices){
      const result=finish(m.b,3-p);
      if(!best||(p===1?result.score>best.score:result.score<best.score)){
        best={...result,line:[color(p)+square(m.i),...result.line]};
      }
    }
    return best;
  }
  T.today(game,(b,level)=>{
    const answers=[];
    for(const m of moves(b,1)){
      const result=finish(m.b,2),[x,y]=T.tally(result.end);
      const line=['黒'+square(m.i),...result.line].join(' → ').replace(/([黒白])([A-H])/g,'$1\u2060$2');
      answers[m.i]={ok:x>y,b:result.end,marks:[m.i],text:line+'　黒 '+x+' 対 白 '+y};
    }
    return {
      task:'残り'+(2+2*level)+'マス。黒が勝てる一手は'+(level?'どれ？':'どっち？'),
      tip:level?'黄色の点から選ぼう。続きは黒も白も最善の手で進みます。':'黒を置くと、最後の一手まで進みます。',
      hint:['最後にどの方向から挟み返されるか、数えてみよう。','白の次の手と、その後に黒が打てる場所を比べよう。','今たくさん返せる手より、最後に黒が多く残る手を探そう。'][level],
      answers
    };
  },{backLabel:'メニューへ',levels:true});
  document.querySelector('[data-today]').addEventListener('click',()=>{
    const question=document.querySelector('.pt-dialog[open]');
    if(!question)return;
    audio?.enter();
    question.addEventListener('click',event=>{
      if(event.target.closest('button.pt-square'))audio?.move();
    },true);
    question.addEventListener('close',()=>audio?.leave(),{once:true});
  });
})();
