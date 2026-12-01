(() => {
  'use strict';
  const views={
    enter:{title:'灯を、ともす。',voice:'ignite',seconds:1.65},
    stairs:{voice:'stairs',seconds:1.55},
    boss:{title:'鐘楼の門番',voice:'bellWake',seconds:2.4}
  };
  let current=null,end=0,advance=null;
  const $=s=>document.getElementById(s);
  function finish(){
    clearTimeout(end);end=0;const done=advance;advance=null;current=null;
    const el=$('ritual');el.hidden=true;el.removeAttribute('data-kind');el.removeAttribute('data-brief');
    done?.();
  }
  function start(kind,{depth=1,coop=false,reduced=false,sound,done}={}){
    if(current)finish();
    const spec=views[kind],brief=coop||reduced;
    current=kind;advance=done;const el=$('ritual');
    el.dataset.kind=kind;el.dataset.brief=coop?'party':reduced?'still':'no';
    $('ritual-title').textContent=kind==='stairs'?'地下'+depth+'階':spec.title;
    $('ritual-detail').textContent=kind==='boss'?'封じた鐘が鳴る':kind==='stairs'?['静寂の回廊','蒼鐘の祭壇','門番の聖堂'][(depth-1)%3]:'地下'+depth+'階　静寂の回廊';
    $('ritual-mark').textContent=kind==='stairs'?'Ⅲ':kind==='boss'?'♢':'✧';
    $('ritual-skip').hidden=coop;
    el.hidden=false;const duration=brief?(coop?1.1:.85):spec.seconds;
    el.style.setProperty('--duration',duration+'s');el.getBoundingClientRect();
    window.LanternSound?.duck?.(duration,.52);sound?.(spec.voice);
    end=setTimeout(finish,duration*1000);
  }
  function cancel(){advance=null;if(current)finish();}
  globalThis.LanternRitual={start,finish,cancel,get active(){return !!current;}};
})();
