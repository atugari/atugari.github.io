(() => {
  'use strict';
  const M=LanternMap,C=LanternCombat,G=LanternGear,S=LanternSave,V=LanternView,$=id=>document.getElementById(id);
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=s=>'<i aria-hidden="true" data-ico="'+s+'"></i>', icons=()=>window.LanternArt?.icons(document);
  let profile=G.clean(S.read('profile',null)),prefs={music:true,sfx:true,volume:.8,musicGain:.85,sfxGain:.8,motion:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,...S.read('prefs',{})};
  let g=null,key='',pid='p',online=false,finished=false,paused=false,tag='',lastFrame=0,clock=0,nextHud=0,sinceSave=0,previousRewards='',noticeTimer=0,bannerTimer=0,tabSlot='weapon',saved=S.read('expedition',null);
  if(!saved?.g?.heroes?.p||saved.g.phase!=='play')saved=null;
  const input={keys:new Set(),joyX:0,joyY:0,mouse:false,touch:false,bits:0,gate:false,point:null},skills=['slash','flare','lance','ward','dash'],skillNames=['剣撃','燈火輪','三光槍','灯護','回避'];
  let audioDraft=null,draftName='',footIndex=-1,padWake=false;
  const pad=globalThis.LanternPad,ritual=globalThis.LanternRitual;
  let seenEvent=0,stopOffer=null,showPrizeAd=null,offerState='',adPlaying=false;
  function sound(name,detail){window.LanternSound?.effect(name,audioDraft||prefs,detail);}
  function discardDraft(){if(audioDraft){audioDraft=null;window.LanternSound?.set(prefs);}}
  function labels(){
    document.body.classList.toggle('using-pad',!!pad?.using);
    const keyboard=['J','Q','E','R','␣'];
    [...$('skills').children].forEach((b,i)=>{
      const key=pad?.using?pad.label('play',skills[i]):keyboard[i],small=b.querySelector('small');
      if(small)small.textContent=key;b.title=skillNames[i]+' · '+key;
    });
  }
  function notify(str){clearTimeout(noticeTimer);$('notice').textContent=str;noticeTimer=setTimeout(()=>{$('notice').textContent='';},3200);}
  function banner(str){clearTimeout(bannerTimer);$('area-banner').textContent=str;bannerTimer=setTimeout(()=>{$('area-banner').textContent='';},2000);}
  function makeTitle(){const h=$('home');h.hidden=false;$('arena').hidden=true;$('home-level').textContent='Lv.'+profile.level;
    $('home-best').textContent='最深記録 '+(profile.best?'地下'+profile.best+'階':'—');$('enter').querySelector('span').textContent=saved?'探索を再開':('迷宮に入る');
    $('sound').innerHTML=icon(prefs.music?'sound':'mute');$('sound').setAttribute('aria-label',prefs.music?'BGMをオフにする':'BGMをオンにする');icons();}
  function keep(){S.put('profile',profile);}
  function checkpoint(){if(g&&!online&&g.phase==='play'){saved={key,g};S.put('expedition',saved);}keep();}
  function resetInput(){input.keys.clear();input.joyX=input.joyY=input.bits=0;input.gate=input.mouse=input.touch=false;input.point=null;$('stick').firstElementChild.style.transform='';}
  function panel(title,html,type='menu'){
    if(type!=='vault')leaveOffer();
    if(type!=='settings'&&type!=='controller')discardDraft();
    const d=$('sheet');tag=type;$('panel-title').textContent=title;$('panel').innerHTML=html;icons();if(!d.open)d.showModal();
    resetInput();pad?.screen();if(g&&!online&&g.phase==='play'){paused=true;checkpoint();}return $('panel');
  }
  let frameRequest=0;
  function wake(){
    if(frameRequest||!g||paused||finished||document.hidden)return;
    lastFrame=performance.now();frameRequest=requestAnimationFrame(frame);
  }
  function close(){leaveOffer();discardDraft();pad?.screen();if($('sheet').open)$('sheet').close();tag='';paused=false;resetInput();wake();}
  function button(id,fn){$(id)?.addEventListener('click',fn);}
  function help(){
    const p=panel('遊び方','<div class="stack"><p>敵を倒して灯りを取り戻し、金色に光った階段へ。3階の「鐘楼の門番」を倒して帰還すると、次の3階が開きます。</p><div><b>移動と攻撃</b><p>PCは WASD・矢印で移動、マウスで照準、左ボタン長押しで剣撃。Jでも近くの敵に向けて攻撃できます。スマホは左スティックで移動し、右下の剣を長押しします。</p></div><div><b>技と回避</b><p>Q / 1 は周囲を焼く燈火輪、E / 2 は前方への三光槍、R / 3 は回復と一度の防御。Spaceで回避します。足元に赤い予兆が出たら離れましょう。</p></div><div><b>コントローラー</b><p>左スティックで移動し、右スティックで照準を合わせます。メニューは十字キーで移動できます。設定の「コントローラー」でボタンの割り当てを変更できます。</p></div><div><b>装備と階段</b><p>戦利品は近づくと拾えます。かばん（I）で装備や能力を変更。ミニマップの赤い点は敵、金の枠は階段です。階段のそばで画面のボタンかFを押します。</p></div><button class="primary" id="okay">わかった</button></div>','help');button('okay',close);
  }
  const buildNames={power:'腕力',guard:'体力',focus:'灯術'}, effects={power:'攻撃力 +3',guard:'最大HP +10・防御力 +1',focus:'最大MP +5・技威力上昇'};
  function modText(v){return Object.entries(v).map(([k,n])=>G.TYPES[k]+' +'+n+(k==='crit'?'%':'')).join(' ／ ');}
  function bag(slot=tabSlot,mode='equip'){
    tabSlot=slot;const s=G.sheet(profile);
    const loadout='<div class="loadout"><div class="loadout-portrait"><b>Lv.'+profile.level+'</b></div><div class="worn">'+G.SLOTS.map((k,i)=>{
      const held=profile.items.find(it=>it.id===profile.equipped[k]);if(!held)return '';
      const v=G.info(held);return '<button class="worn-item" data-worn="'+k+'">'+icon(k)+'<span><small>'+G.SLOT_NAMES[i]+'</small><b class="rar'+v.rarity+'">'+esc(v.name)+'</b></span></button>';
    }).join('')+'</div></div>';
    let html=loadout+'<div class="stats"><div><b>'+s.atk+'</b><small>攻撃力</small></div><div><b>'+s.armor+'</b><small>防御力</small></div><div><b>'+Math.round(s.crit*100)+'%</b><small>会心率</small></div></div><div class="tabs"><button id="tab-gear" class="tab '+(mode==='equip'?'active':'')+'">装備</button><button id="tab-grow" class="tab '+(mode==='grow'?'active':'')+'">能力強化'+(profile.points?' ＋'+profile.points:'')+'</button></div>';
    if(online&&g)html+='<p class="hint">協力遠征中の装備と能力の変更は、次の出発時に反映します。</p>';
    if(mode==='grow'){html+='<p>Lv.'+profile.level+'　未使用ポイント <strong>'+profile.points+'</strong></p>';
      for(const k of Object.keys(buildNames))html+='<div class="stat-row"><div><strong>'+buildNames[k]+' '+profile.build[k]+'</strong><br><small class="dim">'+effects[k]+'</small></div><button class="small-btn" data-stat="'+k+'" '+(!profile.points?'disabled':'')+'>＋1</button></div>';
    }else {html+='<div class="tabs">'+G.SLOTS.map((x,i)=>'<button class="tab '+(x===slot?'active':'')+'" data-slot="'+x+'">'+G.SLOT_NAMES[i]+'</button>').join('')+'</div><div class="equip-list">';
      const items=profile.items.map(it=>({it,s:G.info(it)})).filter(o=>o.s.slot===slot).sort((a,b)=>Number(b.it.id===profile.equipped[slot])-Number(a.it.id===profile.equipped[slot])||b.s.score-a.s.score);
      for(const o of items){const active=o.it.id===profile.equipped[slot];html+='<div class="item-row"><div><strong class="rar'+o.s.rarity+'">'+icon(slot)+esc(o.s.name)+'</strong><small>'+G.RARITY[o.s.rarity]+' · '+modText(o.s.mods)+'</small></div>'+(active?'<span class="equip-tag">装備中</span>':'<button class="small-btn" data-equip="'+esc(o.it.id)+'">装備する</button>')+'</div>';}html+='</div>';}
    if(profile.vault&&profile.vault.extra<0)html+='<button class="secondary" id="bag-vault">'+icon('crown')+' 門番の宝物庫</button>';
    const p=panel('装備・強化',html,'bag');button('bag-vault',vault);
    p.querySelectorAll('[data-worn]').forEach(b=>b.onclick=()=>bag(b.dataset.worn));
    button('tab-gear',()=>bag(slot));button('tab-grow',()=>bag(slot,'grow'));
    p.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>bag(b.dataset.slot));p.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{G.equip(profile,b.dataset.equip);if(g&&!online)G.syncHero(g.heroes[pid],profile);keep();sound('equip');bag(slot);});
    p.querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{if(G.spend(profile,b.dataset.stat)){if(g&&!online)G.syncHero(g.heroes[pid],profile);keep();bag(slot,'grow');}});
  }
  function settings(){
    if(!audioDraft){audioDraft={...prefs};draftName=profile.name;}
    const levels=[['volume','全体の音量'],['musicGain','BGMの音量'],['sfxGain','効果音の音量']];
    const ranges=levels.map(([id,title])=>'<label class="form-row">'+title+' <b id="'+id+'-pct">'+Math.round(audioDraft[id]*100)+'%</b><input type="range" id="'+id+'" min="0" max="100" step="5" value="'+Math.round(audioDraft[id]*100)+'"></label>').join('');
    const checks=[['music','BGM'],['sfx','効果音'],['motion','揺れ・粒子演出']].map(([id,title])=>'<label class="form-row">'+title+'<input type="checkbox" id="opt-'+id+'" '+(audioDraft[id]?'checked':'')+'></label>').join('');
    panel('設定','<div class="stack"><label>表示名<input id="nick" maxlength="14" value="'+esc(draftName)+'"></label>'+ranges+checks+'<button id="audition" class="secondary">剣と盾の音を試す</button><button id="controls" class="secondary">コントローラー設定</button><button id="save-settings" class="primary">設定を保存</button></div>','settings');
    function preview(){
      levels.forEach(([id])=>{audioDraft[id]=Number($(id).value)/100;$(id+'-pct').textContent=Math.round(audioDraft[id]*100)+'%';});
      for(const k of ['music','sfx','motion'])audioDraft[k]=$('opt-'+k).checked;
      window.LanternSound?.set(audioDraft);
    }
    for(const [id] of levels)$(id).oninput=preview;
    for(const k of ['music','sfx','motion'])$('opt-'+k).onchange=preview;
    $('nick').oninput=()=>{draftName=$('nick').value;};
    button('audition',()=>{preview();if(!audioDraft.sfx){notify('効果音をオンにすると試聴できます。');return;}window.LanternSound?.unlock(audioDraft);sound('slash');setTimeout(()=>{if(tag==='settings')sound('block');},180);});
    button('controls',()=>{draftName=$('nick').value;controller();});
    button('save-settings',()=>{preview();profile.name=$('nick').value.trim().slice(0,14)||'名もなき燈守';prefs={...audioDraft};audioDraft=null;
      S.put('prefs',prefs);keep();window.LanternSound?.set(prefs);sound('confirm');close();if(!g)makeTitle();});
  }
  function controller(){
    const p=panel('コントローラー','<div class="stack"><p class="hint" id="pad-device"></p><p>左スティックで移動、右スティックで照準。変更したい操作を選び、使うボタンを押してください。</p><label class="form-row">ボタンの表記<select id="pad-layout">'+[['auto','自動'],['xbox','Xbox'],['ps','PlayStation'],['switch','Nintendo Switch'],['number','ボタン番号']].map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label>'+Object.entries(pad.groups).map(([group,keys])=>'<section class="pad-list"><strong>'+(group==='play'?'戦闘':'メニュー')+'</strong>'+Object.keys(keys).map(key=>'<button class="pad-bind secondary" data-pad-group="'+group+'" data-pad-key="'+key+'"><span>'+pad.names[key]+'</span><b></b></button>').join('')+'</section>').join('')+'<p class="hint" id="pad-info" role="status">変更はこの端末に自動保存されます。</p><button class="secondary" id="pad-reset">標準の割り当てに戻す</button><button class="primary" id="pad-back">設定に戻る</button></div>','controller');
    $('pad-layout').value=pad.settings.layout;$('pad-layout').onchange=()=>{pad.layout($('pad-layout').value);padDisplay();};
    p.querySelectorAll('[data-pad-key]').forEach(el=>el.onclick=()=>pad.begin(el.dataset.padGroup,el.dataset.padKey));
    button('pad-reset',()=>pad.reset());button('pad-back',()=>{pad.cancelCapture();settings();});padDisplay();
  }
  function padDisplay(message,focus){
    if(tag!=='controller')return;
    $('pad-device').textContent=pad.device?'接続中　'+pad.device.id:'コントローラーを接続して、いずれかのボタンを一度押してください。';
    document.querySelectorAll('[data-pad-key]').forEach(el=>{
      const waiting=pad.capture?.key===el.dataset.padKey;
      el.querySelector('b').textContent=waiting?'入力待ち…':pad.label(el.dataset.padGroup,el.dataset.padKey);el.classList.toggle('listening',waiting);
    });
    if(message)$('pad-info').textContent=message;
    if(focus)pad.restoreFocus(focus);
  }
  function back(){
    if(pad.capture){pad.cancelCapture('割り当てを取り消しました。');return;}
    if(adPlaying)return;
    if(tag==='vault'){leaveOffer();if(g&&finished)showResult();else bag();return;}
    if(tag==='controller'){settings();return;}
    if(tag==='result'){toHome();return;}
    if(tag==='lobby')window.LanternNet?.exitLobby();
    if($('sheet').open)close();
  }
  function menu(){
    panel('探索メニュー','<div class="stack"><button id="back-run" class="primary">戦いに戻る</button><button id="bag-menu" class="secondary">装備・強化</button><button id="set-menu" class="secondary">設定</button><button id="help-menu" class="secondary">遊び方</button><button id="home-menu" class="secondary">'+(online?'部屋から退出':'探索を保存して中断')+'</button></div>','pause');
    button('back-run',close);button('bag-menu',()=>bag());button('help-menu',help);button('set-menu',settings);button('home-menu',()=>{if(online)window.LanternNet?.leave();else checkpoint();toHome();});
  }
  function toHome(){ritual.cancel();close();g=null;online=false;finished=false;previousRewards='';makeTitle();window.LanternSound?.scene('home');}
  function sequence(kind){
    if(!g||g.phase!=='play')return;
    if(!online){resetInput();pad.screen();}
    clearTimeout(bannerTimer);$('area-banner').textContent='';if(!online)V.draw(g,pid,.016,prefs);
    ritual.start(kind,{depth:g.depth,coop:online,reduced:!prefs.motion,sound,
      done(){if(!online){resetInput();pad.screen();lastFrame=performance.now();wake();}}});
  }
  function enterView(){window.LanternArt?.prepareActors?.();close();$('home').hidden=true;$('arena').hidden=false;$('loot-toast').innerHTML='';$('party-state').textContent='';$('area-banner').textContent='';$('next-floor').hidden=true;finished=false;paused=false;previousRewards='';footIndex=-1;clock=0;nextHud=0;sinceSave=0;seenEvent=g.serial;V.reset(g.serial);V.resize();wake();window.LanternSound?.scene(g.bossSpawned&&!g.gateOpen?'boss':'game');}
  function startSolo(tier=Math.min(90,profile.clears+1),resume=false){
    online=false;pid='p';if(resume&&saved){g=saved.g;key=saved.key;}else {key='s'+S.token();const seed=crypto.getRandomValues(new Uint32Array(1))[0];g=C.create(seed,tier,[{id:pid,stats:G.sheet(profile)}]);}
    enterView();if(!resume)window.LanternNet?.ticket(key,g.tier,profile);checkpoint();updateHUD();if(resume)banner('探索を再開');else sequence('enter');
  }
  function enter(){if(saved){startSolo(saved.g.tier,true);return;}if(!profile.clears){startSolo();return;}
    panel('遠征する階層','<div class="stack"><label>出発地点<select id="tier">'+Array.from({length:Math.min(90,profile.clears+1)},(_,i)=>'<option value="'+(i+1)+'" '+(i===Math.min(89,profile.clears)?'selected':'')+'>地下'+(i*3+1)+'〜'+(i*3+3)+'階</option>').join('')+'</select></label><button class="primary" id="go-tier">迷宮に入る</button></div>');button('go-tier',()=>startSolo(Number($('tier').value)));
  }
  function toastItem(it){const s=G.info(it),el=document.createElement('div');el.className='toast-item rar'+s.rarity;el.textContent='＋ '+s.name+'　'+G.RARITY[s.rarity];const box=$('loot-toast');box.prepend(el);while(box.childElementCount>3)box.lastChild.remove();setTimeout(()=>el.remove(),2600);}
  function reward(){
    if(!g)return;const sig=[g.xp,g.kills,g.prizes.length,g.depth,g.phase].join('/');if(sig===previousRewards)return;
    previousRewards=sig;const result=G.apply(profile,g,key);result.got.forEach(toastItem);keep();if(!online)checkpoint();
  }
  function leaveOffer(){
    if(adPlaying)return;
    stopOffer?.();stopOffer=null;showPrizeAd=null;offerState='';
  }
  function vault(){
    if(!profile.vault)return;
    const v=profile.vault,items=G.vaultItems(v),canPick=v.free<0||(v.unlocked&&v.extra<0);
    const message=v.free<0?'門番の遺宝を1点、持ち帰れます。':v.extra>=0?'選んだ遺宝をかばんに収めました。':v.unlocked?'封印が解けました。追加でもう1点選んでください。':'選んだ遺宝はかばんに収めました。';
    const cards=items.map((it,i)=>{const a=G.info(it),owned=i===v.free||i===v.extra;
      return '<article class="relic-card">'+icon(a.slot)+'<small>'+G.SLOT_NAMES[i]+' ・ '+G.RARITY[a.rarity]+'</small><b class="rar'+a.rarity+'">'+esc(a.name)+'</b><span>'+modText(a.mods)+'</span>'+(owned?'<strong>獲得済み</strong>':canPick?'<button class="small-btn" data-relic="'+i+'">この遺宝を選ぶ</button>':'')+'</article>';}).join('');
    const optional=v.free>=0&&!v.unlocked&&v.extra<0&&LanternRewardAd.enabled();
    const ad=optional?'<section class="vault-extra"><b>もうひとつの封印</b><p>広告を1回最後まで見ると、残った2点から好きな遺宝をもう1点選べます。</p><button id="reward-watch" class="secondary"></button><p class="hint" id="reward-status" role="status"></p></section>':'';
    const p=panel('門番の宝物庫','<div class="stack"><p>'+message+'</p><div class="relics">'+cards+'</div>'+ad+'<button class="secondary" id="vault-back">戻る</button></div>','vault');
    p.querySelectorAll('[data-relic]').forEach(b=>b.onclick=()=>{
      if(adPlaying)return;const it=G.claimVault(profile,v.run,Number(b.dataset.relic));if(!it)return;
      keep();sound('loot');vault();notify(G.info(it).name+' を獲得');});
    button('vault-back',back);
    if(optional){updateOffer();button('reward-watch',()=>{if(showPrizeAd){const show=showPrizeAd;showPrizeAd=null;show();return;}fetchOffer(v.run);});}
  }
  function updateOffer(){
    const b=$('reward-watch');if(!b)return;
    b.disabled=adPlaying||offerState==='loading';
    b.textContent=showPrizeAd?'広告を見て追加の遺宝を選ぶ':offerState==='loading'?'広告を確認中…':'視聴できる広告を確認';
    $('reward-status').textContent=offerState==='empty'?'現在は視聴できる広告がありません。獲得済みの遺宝は保存されています。':offerState==='dismissed'?'視聴を中断しました。追加の封印は閉じています。':'';
  }
  function fetchOffer(run){
    if(stopOffer||adPlaying)return;offerState='loading';updateOffer();
    stopOffer=LanternRewardAd.request({
      ready(show){if(profile.vault?.run!==run||tag!=='vault')return;showPrizeAd=show;offerState='ready';updateOffer();},
      mute(value){adPlaying=value;window.LanternSound?.set(value?{...prefs,volume:0}:prefs);pad.screen();updateOffer();},
      grant(){if(profile.vault?.run===run&&profile.vault.free>=0){profile.vault.unlocked=true;keep();}},
      end(reason,granted){stopOffer=null;showPrizeAd=null;adPlaying=false;offerState=granted?'':reason==='dismissed'?'dismissed':'empty';if(tag==='vault')vault();}
    });
    if(!stopOffer){offerState='empty';updateOffer();}
  }
  function result(){
    if(!g||finished)return;ritual.cancel();finished=true;reward();const won=g.phase==='victory';
    if(!online){saved=null;S.put('expedition',null);window.LanternNet?.score(key,g,profile);}else window.LanternNet?.completed();
    if(won){G.unlockVault(profile,g,key);keep();}
    window.LanternSound?.scene(won?'victory':'defeat');showResult();
  }
  function showResult(){
    const won=g.phase==='victory',wasOnline=online;
    panel(won?'遠征を踏破した':'灯火が消えた','<div class="result-hero">'+icon(won?'crown':'lantern')+'</div><p>'+ (won?'門番が崩れ、地下聖堂に火が戻った。さらに深い階層へ進めます。':'集めた装備と経験値を持って、拠点に帰還しました。')+'</p><div class="stats"><div><b>'+g.depth+'</b><small>到達階層</small></div><div><b>'+g.kills+'</b><small>討伐数</small></div><div><b>'+g.prizes.length+'</b><small>戦利品</small></div></div><div class="stack">'+(won?'<button id="result-vault" class="primary">'+icon('crown')+' 門番の宝物庫を開く</button>':'')+'<button id="result-gear" class="secondary">装備・強化</button><button id="retry" class="primary">'+(wasOnline?'協力プレイへ':won?'次の深層に挑む':'もう一度挑む')+'</button><button id="result-home" class="secondary">タイトルへ</button></div>','result');
    button('result-vault',vault);button('result-gear',()=>{toHome();bag();});button('result-home',toHome);button('retry',()=>{const tier=won?Math.min(90,g.tier+1):g.tier;toHome();if(wasOnline)window.LanternNet?.lobby();else startSolo(tier);});
  }
  function accepted(e){
    if(e.id<=seenEvent)return;seenEvent=e.id;
    const self=g.heroes[pid];
    const nearby=self&&Math.hypot(e.x-self.x,e.y-self.y)<350;
    if(e.owner===pid||e.type==='open'||(nearby&&['death','slam','slash','flare','lance','ward','dash','hit','block','enemyStrike'].includes(e.type)))sound(e.type,e);
    if(e.type==='boss'&&!g.gateOpen){window.LanternSound?.scene('boss');sequence('boss');}
    if(e.type==='floor'&&g.stage>1)sequence('stairs');
    if(e.type==='level'&&e.owner===pid)banner('LEVEL UP　Lv.'+e.n);
    if(e.type==='open')banner(g.stage===3?'帰還の門が開いた':'下層への階段が開いた');
  }
  function updateHUD(){if(!g)return;const h=g.heroes[pid];if(!h)return;
    const bar=(cls,value,max)=>{$(cls==='hp'?'health':'mana').textContent=(cls==='hp'?'HP ':'MP ')+Math.ceil(value)+' / '+Math.ceil(max);document.querySelector('.'+cls+' span').style.transform='scaleX('+Math.max(0,value/max)+')';};
    $('level').textContent=h.level;bar('hp',h.hp,h.maxHp);bar('mp',h.mp,h.maxMp);document.querySelector('.xp span').style.transform='scaleX('+Math.min(1,h.xp/C.xpNeed(h.level))+')';
    $('depth').textContent='地下 '+g.depth+' 階';$('objective').textContent=g.gateOpen?'光る階段へ':('残り '+g.enemies.length+' 体');
    for(let i=0;i<5;i++){const b=$('skills').children[i],v=h.cd[i];b.style.setProperty('--charge',Math.min(100,v/C.COOL[i]*100)+'%');b.querySelector('span').textContent=v>.39?Math.ceil(v):'';b.style.opacity=h.mp<C.COST[i]?'.55':'1';}
    const near=g.gateOpen&&h.hp>0&&C.distance(h,M.generate(g.seed,g.depth).gate)<66;$('next-floor').hidden=!near;$('next-floor').querySelector('span').textContent=g.stage===3?'帰還する':'次の階へ';
    const boss=g.enemies.find(e=>e.kind==='boss');$('bossbar').hidden=!boss;if(boss)$('bossbar').querySelector('i').style.transform='scaleX('+Math.max(0,boss.hp/boss.maxHp)+')';
    if(online)$('party-state').textContent=h.hp<=0?'仲間が次の階へ進むと復帰します':'協力中　'+Object.keys(g.heroes).length+'人';
  }
  function packet(consume=true){const k=input.keys;let x=input.joyX+(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0),
    y=input.joyY+(k.has('KeyS')||k.has('ArrowDown')?1:0)-(k.has('KeyW')||k.has('ArrowUp')?1:0);
    const gamepad=pad.sample;
    x+=gamepad.x;y+=gamepad.y;
    const aim=gamepad.aim??(input.point&&g?V.aim(input.point.x,input.point.y,g.heroes[pid]):null);
    const p={x,y,aim,held:input.mouse||input.touch||gamepad.held||k.has('KeyJ'),bits:input.bits,gate:input.gate};
    if(consume){input.bits=0;input.gate=false;}return p;
  }
  function frame(ts){frameRequest=0;if(!g||paused||finished||document.hidden)return;frameRequest=requestAnimationFrame(frame);const dt=Math.min(.08,(ts-(lastFrame||ts))/1000);lastFrame=ts;
    if(!online&&ritual.active)return;
    if(!online){const cmd=packet();const parts=Math.max(1,Math.ceil(dt/.025));for(let i=0;i<parts;i++){C.tick(g,{[pid]:cmd},dt/parts);cmd.bits=0;cmd.gate=false;}}
    const view=online?(window.LanternNet?.visual(g,pid,dt,packet(false))||g):g;
    V.watch(view,accepted);
    const me=view.heroes[pid],step=Math.floor((me.gait||0)*2);
    if(me.walking&&step!==footIndex&&footIndex>=0)sound('step',{kind:'hero'});
    footIndex=step;reward();sinceSave+=dt;if(sinceSave>6){sinceSave=0;if(!online)checkpoint();}if(g.phase!=='play')result();
    if(!paused){V.draw(view,pid,dt,prefs);clock+=dt;if(clock>=nextHud){updateHUD();nextHud=clock+.11;}}
  }
  function networkState(state,self,runId){
    if(!state?.heroes?.[self])return;
    const fresh=!online||key!==runId;
    if(fresh){if(g&&!online)checkpoint();online=true;pid=self;key=runId;g=state;enterView();}
    else g=state;
    if(fresh){updateHUD();if(state.t<1.8)sequence('enter');}
    if(g.phase!=='play')result();
  }
  function lost(text){if(!online)return;toHome();panel('協力遠征', '<p>'+esc(text)+'</p><button class="primary" id="lost-ok">拠点へ</button>');button('lost-ok',close);}
  function bind(){
    $('skills').innerHTML=skills.map((s,i)=>'<button class="skill '+(!i?'first':'')+'" aria-label="'+skillNames[i]+'" title="'+skillNames[i]+'">'+icon(s)+'<span></span><small>'+['J','Q','E','R','␣'][i]+'</small></button>').join('');
    [...$('skills').children].forEach((b,i)=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input.point=null;input.bits|=1<<i;if(!i)input.touch=true;};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(!i)input.touch=false;};});
    const stick=$('stick');let stickId=null;
    const joystick=e=>{const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),lim=r.width*.33,k=Math.max(lim,l);input.joyX=dx/k;input.joyY=dy/k;stick.firstElementChild.style.transform='translate('+input.joyX*lim+'px,'+input.joyY*lim+'px)';};
    stick.onpointerdown=e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e);};stick.onpointermove=e=>{if(e.pointerId===stickId)joystick(e);};stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId){stickId=null;input.joyX=input.joyY=0;stick.firstElementChild.style.transform='';}};
    const world=$('world');world.onpointerdown=e=>{if(e.pointerType!=='touch'&&e.button===0){world.setPointerCapture(e.pointerId);input.mouse=true;input.point={x:e.clientX,y:e.clientY};}};world.onpointermove=e=>{if(e.pointerType==='mouse')input.point={x:e.clientX,y:e.clientY};};world.onpointerup=world.onlostpointercapture=world.onpointercancel=()=>{input.mouse=false;};
    const binds={KeyQ:1,Digit1:1,KeyE:2,Digit2:2,KeyR:3,Digit3:3,Space:4};addEventListener('keydown',e=>{
      if(!g||finished||$('sheet').open)return;const key=e.code;
      if(ritual.active&&!online){if(['Escape','Space','Enter'].includes(key)){e.preventDefault();if(!e.repeat)ritual.finish();}return;}if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Tab'].includes(key)&&key!=='Tab')e.preventDefault();
      input.keys.add(key);if(key==='KeyJ')input.point=null;if(e.repeat)return;
      if(key in binds)input.bits|=1<<binds[key];if(key==='KeyF')input.gate=true;if(key==='KeyI')bag();if(key==='Escape'){e.preventDefault();menu();}
    });addEventListener('keyup',e=>input.keys.delete(e.code));addEventListener('blur',resetInput);addEventListener('pagehide',checkpoint);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();checkpoint();if(g&&!online&&!finished&&!$('sheet').open)menu();}else wake();window.LanternSound?.visibility();});
    $('sheet').addEventListener('cancel',e=>{e.preventDefault();back();});
    button('ritual-skip',()=>ritual.finish());button('close',back);button('next-floor',()=>{input.gate=true;});button('enter',enter);button('guide',help);button('gear',()=>bag());button('settings',settings);
    button('sound',()=>{prefs.music=!prefs.music;S.put('prefs',prefs);window.LanternSound?.set(prefs);makeTitle();});button('pause',menu);button('in-gear',()=>bag());
    for(const [id,fn] of [['coop','lobby'],['ranking','rankings'],['cloud','cloud']])button(id,()=>window.LanternNet?.[fn]());
    const unlock=()=>{if(!adPlaying)window.LanternSound?.unlock(audioDraft||prefs);};
    addEventListener('pointerdown',unlock,{capture:true});addEventListener('keydown',unlock,{capture:true});
    document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.disabled&&!b.closest('#skills')&&b.id!=='audition')sound(['close','pad-back','back-run'].includes(b.id)?'back':'ui');},true);
    pad.init({
      context:()=>adPlaying?'ad':ritual.active&&!online?'cinema':g&&!finished&&!$('sheet').open?'play':'menu',tag:()=>tag,labels,device:()=>{padDisplay();padWake=false;},
      binding:padDisplay,back,skip:()=>ritual.finish(),uiMove:()=>sound('ui'),
      padUsed(){input.point=null;if(!padWake){unlock();padWake=true;}},
      action(name){const i=skills.indexOf(name);if(i>=0)input.bits|=1<<i;else if(name==='gate')input.gate=true;else if(name==='bag')bag();else if(name==='pause')menu();}
    });
  }
  globalThis.LanternApp={panel,close,esc,icon,icons,notify,button,toHome,networkState,lost,packet,profile:()=>profile,tag:()=>tag,
    replaceProfile(p){profile=G.clean(p);saved=null;S.put('expedition',null);keep();makeTitle();},getGame:()=>g,isOnline:()=>online};
  bind();makeTitle();if(!S.available())notify('このブラウザでは端末保存を利用できません。');
})();
