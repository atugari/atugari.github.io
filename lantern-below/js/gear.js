(() => {
  'use strict';
  const SLOTS=['weapon','armor','charm'], SLOT_NAMES=['武器','防具','護符'], RARITY=['コモン','レア','エピック','レジェンダリー'];
  const TYPES={atk:'攻撃力',hp:'最大HP',crit:'会心率',speed:'移動速度',armor:'防御力',mp:'最大MP'};
  const mainNames=[['短剣','曲刀','長剣','聖刃'],['旅装','胸当て','外套','甲冑'],['灯環','首飾り','護印','月章']];
  const titles=[['灰の','巡礼の','古塔の'],['翠影の','瑠璃の','泉守の'],['星喰いの','紫電の','宵闇の'],['不滅の','黎明の','暁天の']];
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Math.trunc(Number(v)||0)));
  function item(key,value,depth,boss=false){return {id:key,seed:value>>>0,depth:clamp(depth,1,270),boss:!!boss};}
  function info(it){
    if(/^start[0-2]$/.test(it.id)){
      const i=Number(it.id.slice(-1));return {slot:SLOTS[i],rarity:0,name:['燈守の小剣','旅人の外套','銅の灯環'][i],mods:[{atk:3},{armor:2},{mp:4}][i],score:[6,5,4][i]};
    }
    const rnd=globalThis.LanternMap.generator(it.seed),n=(v)=>Math.floor(rnd()*v),slot=n(3),roll=rnd();
    const rarity=it.boss?(roll<.34?3:2):(roll<.024?3:roll<.135?2:roll<.43?1:0);
    const name=titles[rarity][n(3)]+mainNames[slot][n(4)],d=Math.max(1,it.depth);
    const base=3+Math.round(Math.sqrt(d)*2)+rarity*3+n(3);
    const mods=[{atk:base},{armor:Math.ceil(base*.64)},{mp:base+2}][slot];
    const keys=Object.keys(TYPES).filter(k=>!(k in mods));
    for(let j=0;j<Math.min(3,1+rarity);j++){
      const typ=keys.splice(n(keys.length),1)[0], v=2+n(3)+rarity+Math.floor(Math.sqrt(d)/2);
      mods[typ]=typ==='hp'?v*3:typ==='crit'?Math.min(15,v):v;
    }
    const score=Math.round(Object.entries(mods).reduce((a,[k,v])=>a+v*({atk:2,hp:.29,crit:1.35,speed:.8,armor:1.75,mp:.65}[k]),0));
    return {slot:SLOTS[slot],rarity,name,mods,score};
  }
  function fresh(){
    return {v:1,name:'名もなき燈守',level:1,xp:0,points:0,build:{power:0,guard:0,focus:0},items:SLOTS.map((s,i)=>item('start'+i,0,1)),
      equipped:Object.fromEntries(SLOTS.map((s,i)=>[s,'start'+i])),best:0,clears:0,kills:0,ledger:{},vault:null};
  }
  function clean(input){
    const p=fresh();if(!input||typeof input!=='object')return p;
    p.name=String(input.name||p.name).trim().slice(0,14)||p.name;
    p.level=clamp(input.level||1,1,99);p.xp=clamp(input.xp,0,globalThis.LanternCombat.xpNeed(p.level)-1);
    let remain=p.level-1;for(const k of ['power','guard','focus']){p.build[k]=clamp(input.build?.[k],0,remain);remain-=p.build[k];}p.points=remain;
    p.best=clamp(input.best,0,270);p.clears=clamp(input.clears,0,89);p.kills=clamp(input.kills,0,99999999);
    const seen=new Set(p.items.map(x=>x.id));
    for(const it of (Array.isArray(input.items)?input.items:[]).slice(0,180)){
      if(!it||typeof it.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(it.id)||seen.has(it.id)||!Number.isInteger(it.seed))continue;
      p.items.push(item(it.id,it.seed,it.depth,it.boss));seen.add(it.id);
    }
    for(const slot of SLOTS){const chosen=p.items.find(x=>x.id===input.equipped?.[slot]);if(chosen&&info(chosen).slot===slot)p.equipped[slot]=chosen.id;}
    const vault=input.vault;
    if(vault&&/^[a-zA-Z0-9_-]{4,70}$/.test(vault.run)&&Number.isInteger(vault.seed)){
      p.vault={run:vault.run,seed:vault.seed>>>0,depth:clamp(vault.depth,1,270),free:clamp(vault.free??-1,-1,2),
        extra:clamp(vault.extra??-1,-1,2),unlocked:vault.unlocked===true};
    }
    const records=Object.entries(input.ledger||{}).filter(([k])=>/^[a-zA-Z0-9_-]{4,80}$/.test(k)).slice(-12);
    for(const [k,v] of records)if(v&&typeof v==='object')p.ledger[k]={xp:clamp(v.xp,0,1e5),prizes:clamp(v.prizes,0,200),kills:clamp(v.kills,0,1000),won:!!v.won};
    return p;
  }
  function sheet(p){
    const b=p.build,s={name:p.name,level:p.level,xp:p.xp,hp:105+(p.level-1)*7+b.guard*10,atk:15+(p.level-1)*2+b.power*3,
      mp:65+b.focus*5,speed:175,armor:2+b.guard,crit:.07,focus:b.focus};
    for(const it of p.items){if(!Object.values(p.equipped).includes(it.id))continue;
      for(const [k,v] of Object.entries(info(it).mods)){s[k]+=k==='crit'?v/100:v;}}
    s.crit=Math.min(.7,s.crit);return s;
  }
  function addItem(p,it,keepNew=false){
    if(p.items.some(x=>x.id===it.id))return;
    p.items.push(it);if(p.items.length<=180)return;
    const equipped=new Set(Object.values(p.equipped));const free=p.items.filter(x=>!x.id.startsWith('start')&&!equipped.has(x.id)&&(!keepNew||x.id!==it.id));
    free.sort((a,b)=>info(a).score-info(b).score);p.items=p.items.filter(x=>x!==free[0]);
  }
  function apply(p,g,key){
    if(!p.ledger[key]){if(Object.keys(p.ledger).length>=12)delete p.ledger[Object.keys(p.ledger)[0]];p.ledger[key]={xp:0,kills:0,prizes:0,won:false};}
    const l=p.ledger[key], before=p.level;
    p.xp+=Math.max(0,g.xp-l.xp);l.xp=Math.max(l.xp,g.xp);
    while(p.xp>=globalThis.LanternCombat.xpNeed(p.level)&&p.level<99){p.xp-=globalThis.LanternCombat.xpNeed(p.level++);p.points++;}
    if(p.level===99)p.xp=Math.min(p.xp,globalThis.LanternCombat.xpNeed(99)-1);
    p.kills+=Math.max(0,g.kills-l.kills);l.kills=Math.max(l.kills,g.kills);p.best=Math.max(p.best,g.depth);
    const got=[];for(let i=l.prizes;i<g.prizes.length;i++){const d=g.prizes[i],it=item(key+'_'+d.id,d.seed,d.depth,d.boss);addItem(p,it);got.push(it);}
    l.prizes=Math.max(l.prizes,g.prizes.length);
    if(g.phase==='victory'&&!l.won){p.clears=Math.max(p.clears,g.tier);l.won=true;}return {got,levels:p.level-before};
  }
  function unlockVault(p,g,key){
    if(g.phase!=='victory'||p.vault?.run===key||!p.ledger[key]?.won)return;
    p.vault={run:key,depth:g.depth,seed:(g.seed^Math.imul(g.depth,2654435761))>>>0,free:-1,extra:-1,unlocked:false};
  }
  function vaultItems(v){
    if(!v)return [];
    const rnd=globalThis.LanternMap.generator(v.seed),items=Array(3);
    for(let n=0;n<150&&items.filter(Boolean).length<3;n++){
      const seed=Math.floor(rnd()*4294967296)>>>0,it=item(v.run+'_v'+n,seed,v.depth,true);
      const slot=SLOTS.indexOf(info(it).slot);if(!items[slot])items[slot]=it;
    }
    return items;
  }
  function claimVault(p,run,slot){
    const v=p.vault;if(!v||v.run!==run||!Number.isInteger(slot)||slot<0||slot>2||v.free===slot||v.extra>=0)return;
    if(v.free>=0&&!v.unlocked)return;
    const it=vaultItems(v)[slot];if(!it)return;
    addItem(p,it,true);
    if(v.free<0)v.free=slot;else v.extra=slot;
    return it;
  }
  function spend(p,k){if(p.points<=0||!['power','guard','focus'].includes(k))return false;p.build[k]++;p.points--;return true;}
  function equip(p,id){const it=p.items.find(o=>o.id===id);if(!it)return false;p.equipped[info(it).slot]=id;return true;}
  function syncHero(h,p){const s=sheet(p);h.hp=Math.max(h.hp<=0?0:1,Math.min(s.hp,h.hp+(s.hp-h.maxHp)));h.mp=Math.min(s.mp,h.mp);
    Object.assign(h,{maxHp:s.hp,maxMp:s.mp,atk:s.atk,speed:s.speed,armor:s.armor,crit:s.crit,focus:s.focus,level:s.level,xp:s.xp});}
  globalThis.LanternGear={SLOTS,SLOT_NAMES,RARITY,TYPES,info,item,fresh,clean,sheet,apply,unlockVault,vaultItems,claimVault,spend,equip,syncHero};
})();
