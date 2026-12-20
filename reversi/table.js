(() => {
  'use strict';
  const T=window.PareTable, $=id=>document.getElementById(id);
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
    frames.push({b:m.b,last:m.i,turn,marks:m.flips,text});
  }
  function play(m,keyboard=false){
    if(!started){started=true;document.dispatchEvent(new Event('pare-game-start'))}
    advance(m);
    if(!current().turn){
      if(!pair){
        const stats=T.read('rv-level-'+level,[0,0,0]);
        stats[1-Math.sign(diff(current().b))]++;
        T.save('rv-level-'+level,stats);
      }
      document.dispatchEvent(new Event('pare-game-complete'));
    }
    save();render(true);
    if(keyboard&&!current().turn)$('again').focus({preventScroll:true});
  }
  function mayReset(){
    return !current().turn||frames.length===1||confirm('今の対局を終了し、新しい対局を始めますか？');
  }
  function reset(){first();save();render()}
  function unpick(){
    picked=null;board.querySelectorAll('.bt-picked,.bt-target').forEach(c=>c.classList.remove('bt-picked','bt-target'));
  }
  function preview(m,hint=false){
    unpick();picked=m.i;
    cells[m.i].classList.add('bt-picked');m.flips.forEach(j=>cells[j].classList.add('bt-target'));
    const reply=moves(m.b,3-current().turn);
    let why=corners.includes(m.i)?'角はもう返されません':reply.some(x=>corners.includes(x.i))?'相手が角を取れます':'相手の候補は'+reply.length+'か所';
    msg.textContent=square(m.i)+' で'+m.flips.length+'枚返す　'+(hint?why:'もう一度押して確定');
  }
  function input(i,keyboard){
    const m=choices.find(x=>x.i===i);
    if(!m||(!pair&&current().turn===2))return;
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
      if(n&&cells[i+n]&&(Math.abs(n)>1||(i>>3)===((i+n)>>3))){e.preventDefault();cells[i+n].focus()}
    });
    board.append(c);cells.push(c);
  }
  function render(animate=false){
    clearTimeout(cpuTimer);unpick();
    const f=current(),p=f.turn,cpu=!pair&&p===2,[b,w]=T.tally(f.b);
    for(let i=1;i<=2;i++){
      const seat=$('seat'+i);seat.classList.toggle('active',p===i);
      seat.querySelector('small').textContent=(pair?(i===1?'先手':'後手'):(i===1?'あなた':'CPU'))+(p===i?'の番':'');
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
    if(!board.contains(document.activeElement)&&choices.length){
      cells[focusIndex].tabIndex=-1;focusIndex=choices[0].i;cells[focusIndex].tabIndex=0;
    }
    $('levels').hidden=pair;
    document.querySelectorAll('[data-vs]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.vs==='pair')===pair)));
    document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.level===level)));
    $('undo').disabled=frames.length<2||!p;$('review').disabled=frames.length<2||cpu;
    $('hint').disabled=cpu||!p;$('reset').hidden=!p;
    $('outcome').hidden=!!p;
    const stats=T.read('rv-level-'+level,[0,0,0]);
    $('matchStats').textContent=pair?'同じ画面で、黒と白を交代で打ちます。':'この強さでの戦績　'+stats[0]+'勝 '+stats[2]+'敗 '+stats[1]+'分';
    $('guideLine').textContent=$('confirmMove').checked?'返る石に輪がつきます。同じマスをもう一度押すと確定します。':'黄色い点に置くと、縦・横・斜めに挟んだ石が返ります。';
    msg.textContent=f.text||'黒が先手です。黄色い点に置いてみよう。';
    if(!p){
      const winner=b>w?1:b<w?2:0;
      $('outcome').querySelector('strong').textContent=!winner?'引き分け':(pair?color(winner):winner===1?'あなた':'CPU')+'の勝ち！';
      $('outcome').querySelector('span').textContent=(frames.length-1)+'手　黒 '+b+' 対 白 '+w;
    }
    if(cpu)cpuTimer=setTimeout(()=>play(choose(choices,p,level)),460);
  }
  $('confirmMove').onchange=()=>{save();render()};
  $('hint').onclick=()=>preview(choose(choices,current().turn,2),true);
  $('undo').onclick=()=>{
    do{frames.pop()}while(!pair&&current().turn===2&&frames.length>1);
    choices=moves(current().b,current().turn);save();render();
  };
  $('review').onclick=()=>T.review(game,frames);
  $('reset').onclick=()=>{if(mayReset())reset()};
  $('again').onclick=()=>{reset();board.scrollIntoView({block:'nearest'});cells[focusIndex].focus({preventScroll:true})};
  document.querySelectorAll('[data-vs],[data-level]').forEach(b=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true'||!mayReset())return;
    if(b.dataset.vs)pair=b.dataset.vs==='pair';else level=+b.dataset.level;
    reset();
  });
  first();
  if(Array.isArray(state.moves)&&state.moves.length<=60){
    for(const i of state.moves){
      const m=choices.find(x=>x.i===i);if(!m){first();break}
      advance(m);
    }
    if(!current().turn)first();
  }
  render();
  if(frames.length>1){started=true;msg.textContent='前の対局から再開　'+current().text}
  T.today(game,b=>{
    const answers=[];
    for(const m of moves(b,1)){
      const reply=moves(m.b,2)[0]||moves(m.b,1)[0],end=reply?.b||m.b;
      const [x,y]=T.tally(end);
      const next=reply?(reply.b[reply.i]===2?'白':'黒')+square(reply.i):'終局';
      answers[m.i]={ok:x>y,b:end,marks:m.flips,last:m.i,text:'黒'+square(m.i)+' → '+next+'　黒 '+x+' 対 白 '+y};
    }
    return {task:'残り2マス。黒が勝てる一手はどっち？',tip:'黒を置くと、最後の一手まで進みます。',hint:'最後にどの方向から挟み返されるか、数えてみよう。',answers};
  });
})();
