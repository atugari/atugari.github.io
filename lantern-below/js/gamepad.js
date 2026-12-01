(() => {
  'use strict';
  const groups={
    play:{slash:0,dash:1,flare:2,lance:3,ward:4,gate:5,bag:8,pause:9},
    menu:{confirm:0,back:1}
  };
  const names={slash:'剣撃',dash:'回避',flare:'燈火輪',lance:'三光槍',ward:'灯護',gate:'階段・帰還',bag:'装備',pause:'探索メニュー',confirm:'決定',back:'戻る'};
  const layouts={
    xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→','Home'],
    ps:['×','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','↑','↓','←','→','PS'],
    switch:['B','A','Y','X','L','R','ZL','ZR','−','＋','LS','RS','↑','↓','←','→','Home']
  };
  function clean(raw){
    const map={layout:['auto','xbox','ps','switch','number'].includes(raw?.layout)?raw.layout:'auto'};
    for(const [group,defaults] of Object.entries(groups)){
      const saved=raw?.[group]||{},keys=Object.keys(defaults),values=keys.map(k=>saved[k]);
      const valid=values.every(i=>Number.isInteger(i)&&i>=0&&i<=63)&&new Set(values).size===keys.length;
      map[group]=Object.fromEntries(keys.map(k=>[k,valid?saved[k]:defaults[k]]));
    }
    return map;
  }
  function rebind(map,group,key,button){
    if(!groups[group]||!(key in groups[group])||!Number.isInteger(button)||button<0||button>63)return;
    const binds=map[group],old=binds[key],conflict=Object.keys(binds).find(k=>binds[k]===button);
    if(conflict)binds[conflict]=old;
    binds[key]=button;
  }
  function stick(x=0,y=0,dead=.18){
    const r=Math.hypot(x,y);if(!Number.isFinite(r)||r<=dead)return [0,0];
    const gain=Math.min(1,(r-dead)/(1-dead))/r;return [x*gain,y*gain];
  }
  function glyph(index,style,pad){
    if(style==='auto'){
      if(pad&&pad.mapping!=='standard')style='number';
      else if(/dualsense|dualshock|playstation|054c|wireless controller/i.test(pad?.id||''))style='ps';
      else if(/nintendo|joy-con|057e|switch/i.test(pad?.id||''))style='switch';
      else style='xbox';
    }
    return layouts[style]?.[index]??'B'+index;
  }
  let api=null,saved,device=null,using=false,prev=[],blocked=new Set(),capture=null,marked=null;
  let anim=0,idle=0,repeatAt=0,lastDir='',hidden=false,awaitNeutral=false;
  let sample={x:0,y:0,aim:null,held:false};
  const resetSample=()=>{sample={x:0,y:0,aim:null,held:false};};
  function clearFocus(){marked?.removeAttribute('data-pad-focus');marked=null;}
  function point(el){
    if(!el)return;clearFocus();marked=el;el.setAttribute('data-pad-focus','');
    if(el!==document.activeElement)el.focus({preventScroll:true});
    const box=document.getElementById('panel');
    if(box?.contains(el))el.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function targets(){
    const dialog=document.getElementById('sheet'),root=dialog?.open?dialog:document.getElementById('home');
    if(!root||root.hidden)return [];
    return [...root.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
  }
  function defaultTarget(list){return list.find(el=>el.matches('#enter,#back-run,#result-gear,#pad-back'))||list.find(el=>el.id!=='close')||list[0];}
  function adjust(el,dir){
    if((dir!=='left'&&dir!=='right')||!el)return false;
    const change=dir==='right'?1:-1;
    if(el.type==='range'){
      const step=Number(el.step)||1;
      el.value=String(Math.max(Number(el.min)||0,Math.min(Number(el.max)||100,Number(el.value)+change*step)));
      el.dispatchEvent(new Event('input',{bubbles:true}));return true;
    }
    if(el.tagName==='SELECT'){
      el.selectedIndex=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+change));
      el.dispatchEvent(new Event('change',{bubbles:true}));return true;
    }
    return false;
  }
  function navigate(dir){
    const list=targets();if(!list.length)return;
    if(!list.includes(marked)){point(defaultTarget(list));return;}
    if(adjust(marked,dir))return;
    const box=marked.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
    const horizontal=dir==='left'||dir==='right',sign=dir==='left'||dir==='up'?-1:1;
    let best=null,score=Infinity;
    for(const el of list){
      if(el===marked)continue;
      const r=el.getBoundingClientRect(),dx=r.left+r.width/2-x,dy=r.top+r.height/2-y;
      const forward=sign*(horizontal?dx:dy),side=Math.abs(horizontal?dy:dx);
      if(forward<3)continue;
      const cost=forward+side*2+side*side/(forward+1);
      if(cost<score){score=cost;best=el;}
    }
    if(best){point(best);api.uiMove?.();}
  }
  function persist(){LanternSave.put('padControls',saved);api?.labels();}
  function cancelCapture(message=''){if(capture){capture=null;api?.binding(message);}}
  function suppress(){
    resetSample();prev.forEach((held,i)=>{if(held)blocked.add(i);});lastDir='';repeatAt=0;awaitNeutral=true;
  }
  function screen(){clearFocus();suppress();if(capture&&api?.tag()!=='controller')cancelCapture();}
  function switchMode(pad){
    if(using===pad)return;using=pad;if(!pad)clearFocus();api?.labels();
  }
  function disconnect(){
    const had=!!device;device=null;prev=[];blocked.clear();resetSample();cancelCapture('コントローラーが外れました。');switchMode(false);
    if(had)api?.device(null);
  }
  function read(){
    try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false);}
    catch{return [];}
  }
  function update(now,pads){
    const pad=pads.find(p=>p.index===device?.index)||pads[0];
    if(!pad){disconnect();return;}
    const held=Array.from(pad.buttons||[],b=>typeof b==='number'?b>.55:!!(b?.pressed||b?.value>.55));
    if(!device||pad.index!==device.index||pad.id!==device.id){
      device=pad;prev=held.slice();suppress();api?.device(pad);api?.labels();
    }else device=pad;
    const edges=[];held.forEach((b,i)=>{if(!b)blocked.delete(i);if(b&&!prev[i]&&!blocked.has(i))edges.push(i);});prev=held;
    const [x,y]=stick(pad.axes?.[0],pad.axes?.[1]),[rx,ry]=stick(pad.axes?.[2],pad.axes?.[3],.22);
    if(edges.length||x||y||rx||ry){switchMode(true);api.padUsed();}
    if(awaitNeutral&&!x&&!y&&!rx&&!ry)awaitNeutral=false;
    if(capture){
      resetSample();
      if(now>=capture.until){cancelCapture('割り当てを取り消しました。');return;}
      if(!capture.released){if(!held.some(Boolean))capture.released=true;return;}
      if(edges.length){
        const {group,key}=capture;capture=null;rebind(saved,group,key,edges[0]);persist();suppress();
        api.binding(names[key]+' を '+glyph(saved[group][key],saved.layout,pad)+' に設定しました。',key);
      }
      return;
    }
    const context=api.context();
    if(context==='ad'){resetSample();return;}
    if(context==='cinema'){resetSample();if(edges.includes(saved.menu.confirm)||edges.includes(saved.menu.back)){api.skip();suppress();}return;}
    const menu=context!=='play';
    if(menu){
      resetSample();
      const list=using?targets():[];
      if(using&&(!marked||!list.includes(marked)))point(defaultTarget(list));
      if(edges.includes(saved.menu.back)){api.back();suppress();return;}
      if(edges.includes(saved.menu.confirm)){
        const target=marked||defaultTarget(list);if(target)target.click();suppress();return;
      }
      const ax=awaitNeutral?0:x,ay=awaitNeutral?0:y;
      const dir=held[12]&&!blocked.has(12)?'up':held[13]&&!blocked.has(13)?'down':held[14]&&!blocked.has(14)?'left':held[15]&&!blocked.has(15)?'right':
        Math.max(Math.abs(ax),Math.abs(ay))>.38?(Math.abs(ax)>Math.abs(ay)?(ax<0?'left':'right'):(ay<0?'up':'down')):'';
      if(dir&&(dir!==lastDir||now>=repeatAt)){navigate(dir);repeatAt=now+(dir===lastDir?145:350);}
      lastDir=dir;return;
    }
    clearFocus();lastDir='';
    const down=i=>held[i]&&!blocked.has(i),dpad=i=>!Object.values(saved.play).includes(i)&&down(i);
    sample={x:awaitNeutral?0:Math.max(-1,Math.min(1,x+Number(!!dpad(15))-Number(!!dpad(14)))) ,
      y:awaitNeutral?0:Math.max(-1,Math.min(1,y+Number(!!dpad(13))-Number(!!dpad(12)))),
      aim:!awaitNeutral&&(rx||ry)?Math.atan2(ry,rx):null,held:!!down(saved.play.slash)};
    for(const [key,b] of Object.entries(saved.play))if(edges.includes(b)){
      api.action(key);if(api.context()!=='play'){suppress();break;}
    }
  }
  function loop(t){
    anim=0;idle=0;if(hidden||document.hidden)return;
    update(t??performance.now(),read());
    if(device)anim=requestAnimationFrame(loop);else idle=setTimeout(()=>loop(performance.now()),1100);
  }
  function restart(){if(anim)cancelAnimationFrame(anim);clearTimeout(idle);anim=idle=0;if(!hidden&&!document.hidden)anim=requestAnimationFrame(loop);}
  function init(hooks){
    api=hooks;saved=clean(LanternSave.read('padControls',null));
    addEventListener('gamepadconnected',restart);addEventListener('gamepaddisconnected',restart);
    addEventListener('blur',()=>{hidden=true;suppress();restart();});
    addEventListener('focus',()=>{hidden=false;restart();});
    document.addEventListener('visibilitychange',()=>{hidden=document.hidden;suppress();restart();});
    for(const ev of ['pointerdown','keydown'])addEventListener(ev,()=>{switchMode(false);if(!device)restart();},true);
    restart();
  }
  function begin(group,key){
    if(!groups[group]?.hasOwnProperty(key))return;
    if(!device){api.binding('接続してコントローラーのボタンを一度押してください。');return;}
    capture={group,key,released:!prev.some(Boolean),until:performance.now()+9000};resetSample();
    api.binding(names[key]+' に使うボタンを押してください。9秒で取り消します。',key);
  }
  function layout(style){saved=clean({...saved,layout:style});persist();}
  function reset(){saved=clean({layout:saved.layout});persist();suppress();cancelCapture();api.binding('標準の割り当てに戻しました。');}
  function restoreFocus(key){if(using)point(document.querySelector('[data-pad-key="'+key+'"]'));}
  globalThis.LanternPad={init,begin,cancelCapture,layout,reset,screen,restoreFocus,groups,names,clean,rebind,stick,glyph,
    get sample(){return sample;},get device(){return device;},get using(){return using;},get capture(){return capture;},
    get settings(){return saved;},label(group,key){return glyph(saved[group][key],saved.layout,device);}};
})();
