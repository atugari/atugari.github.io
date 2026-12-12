(()=>{
'use strict'
const levels=[{"n":5,"g":"..G....o..S.A............","starts":[[10,1]],"m":1,"total":1,"answer":[-1]},{"n":5,"g":".......AoG..o....A.S.....","starts":[[19,3]],"m":1,"total":2,"answer":[1]},{"n":5,"g":"..BoG..o..S.A....B.......","starts":[[10,1]],"m":2,"total":2,"answer":[-1,1]},{"n":5,"m":2,"g":"S..B..AoB.Ao.A.BG.......B","starts":[[0,2]],"echo":false,"total":2,"answer":[-1,-1]},{"n":6,"m":2,"g":".AAoA.....o...AB.SA.........G..B....","starts":[[17,3]],"echo":false,"total":2,"answer":[1,0]},{"n":6,"m":3,"g":"..CS..BG....Co.CB.CoBBB...AC...BB...","starts":[[3,2]],"echo":false,"total":2,"answer":[0,1,-1]},{"n":6,"m":3,"g":"..B.B..Go.CC...CoS...Bo..A.BCC.ABA..","starts":[[17,3]],"echo":false,"total":3,"answer":[1,0,-1]},{"n":6,"m":3,"g":"AASBB....B.ACo.CGo.....C.o.....A..CA","starts":[[2,3]],"echo":false,"total":3,"answer":[-1,1,0]},{"n":6,"m":1,"g":"....\\./AS...AoA...GA.........A......","starts":[[8,2]],"echo":false,"total":1,"answer":[1]},{"n":6,"m":2,"g":".A.......AA.S.....\\B.....AB.....Ao.G","starts":[[12,2]],"echo":false,"total":1,"answer":[-1,1]},{"n":6,"m":2,"g":".BB..A..o...SA....G./......./......B","starts":[[12,1]],"echo":false,"total":1,"answer":[-1,1]},{"n":6,"m":3,"g":".S.BB.C/....CAG/A.C.B./C.CoC..CoC.A.","starts":[[1,2]],"echo":false,"total":2,"answer":[1,0,-1]},{"n":7,"m":3,"g":"...C...GCoCB.B..B...C....CA\\......CS.C.oBC....A.A","starts":[[35,1]],"echo":false,"total":2,"answer":[1,-1,0]},{"n":7,"m":3,"g":"...B.CC......o/.CC.......CA......A...C.ABo.GBSB\\C","starts":[[45,0]],"echo":false,"total":2,"answer":[0,1,-1]},{"n":7,"m":4,"g":"A.D....B.SD.DC.D.BD.o....BBo.GAoCB/....CD..\\.....","starts":[[9,1]],"echo":false,"total":3,"answer":[0,-1,1,1]},{"n":7,"m":4,"g":"BB\\....C..D.oA.D.C\\.CGC.DBD..S..DDo/..Ao.AB..B.B.","starts":[[29,0]],"echo":false,"total":3,"answer":[1,-1,0,1]},{"n":6,"m":2,"g":"................A..AS....BoMB..BAGB.","starts":[[20,3]],"echo":false,"total":1,"answer":[-1,-1]},{"n":6,"m":2,"g":".GB..A........M..S..Bo.AA.........B.","starts":[[17,2]],"echo":false,"total":1,"answer":[1,1]},{"n":6,"m":3,"g":".GCB...Bo.B.M.BC.ASA.BB.MA..A.CC....","starts":[[18,2]],"echo":false,"total":1,"answer":[0,-1,1]},{"n":6,"m":3,"g":"BoCBB.BMBM...CAoB...GA...B.....A.SB.","starts":[[33,1]],"echo":false,"total":2,"answer":[1,-1,0]},{"n":7,"m":3,"g":"...B.B..C.AoBB.CMoC.....AS........A.G.AB...C.CA..","starts":[[25,0]],"echo":false,"total":2,"answer":[0,1,-1]},{"n":7,"m":4,"g":"B.B../..AAD.B.G.C...B.../oDA.S.D...D..MC.....BoB.","starts":[[29,0]],"echo":false,"total":2,"answer":[1,1,-1,0]},{"n":7,"m":4,"g":"...B.BB.G.o.S.A\\.CoA.DM.C.BDAoCDBDA....B.....\\...","starts":[[12,0]],"echo":false,"total":3,"answer":[1,-1,0,1]},{"n":7,"m":4,"g":"......B.B..S...../.C.M/MBC...ADo\\CD.C\\o.oD..CCCG.","starts":[[11,2]],"echo":false,"total":3,"answer":[0,-1,1,1]},{"n":6,"m":1,"g":"......SA......A....A.AoA...A.G......","starts":[[6,1]],"echo":true,"total":1,"answer":[1]},{"n":6,"m":2,"g":".....B...B..ABBAB.G.oB...A.A....BABS","starts":[[35,3]],"echo":true,"total":1,"answer":[-1,1]},{"n":6,"m":2,"g":".A.....S.B..B..A..B...B.A.o.G..B....","starts":[[7,1]],"echo":true,"total":1,"answer":[1,1]},{"n":6,"m":3,"g":"....G.Boo.BS...BB.BA....AB..CC.C..B.","starts":[[11,3]],"echo":true,"total":2,"answer":[1,-1,0]},{"n":7,"m":3,"g":"BCA.S.C.o......GA.ABB......oC........C..C/.......","starts":[[4,2]],"echo":true,"total":2,"answer":[-1,0,1]},{"n":7,"m":4,"g":"DGB....D..o.A.B.oB..\\...C.DB..\\..\\....S.......C.A","starts":[[38,0]],"echo":true,"total":2,"answer":[1,-1,1,0]},{"n":7,"m":4,"g":"/oB.\\D.CoMD/..ACBC...S/.o..AGAMD..AB.......D.....","starts":[[21,1]],"echo":true,"total":3,"answer":[1,0,-1,-1]},{"n":7,"m":4,"g":".C....B.......BDMoACBG...ooD...D./...SC/..C......","starts":[[37,1]],"echo":true,"total":3,"answer":[1,1,0,-1]},{"n":7,"m":2,"g":"A...A...BA....A.AA.B..A..oA.G....B.BSATo...A.HA..","starts":[[36,0],[38,0]],"echo":false,"total":2,"answer":[1,1]},{"n":7,"m":3,"g":"..CoC...B.AC..SCBAH..G.T.A...o......A.B..ABBB....","starts":[[14,1],[23,0]],"echo":false,"total":2,"answer":[0,1,-1]},{"n":7,"m":3,"g":"...H..A..B.BGABooA.CC.....BABTB...S..BBAA........","starts":[[34,3],[29,3]],"echo":false,"total":2,"answer":[-1,1,0]},{"n":7,"m":3,"g":"........A..A...AB\\.S.GoABoC.CA..HA..oBT....C/A...","starts":[[19,2],[38,0]],"echo":false,"total":3,"answer":[-1,0,1]},{"n":8,"m":4,"g":".AoB.BS.T.CAC..H.CADoAG./D.o.AA.A.CA....................D.D.....","starts":[[6,3],[8,1]],"echo":false,"total":3,"answer":[-1,-1,0,1]},{"n":8,"m":4,"g":"C.\\..T..o.D.BM.\\C..AAD.AoS...D......G...A.......C.Mo.H.B.C...D..","starts":[[25,1],[5,2]],"echo":false,"total":3,"answer":[0,1,1,-1]},{"n":8,"m":4,"g":"...BDGD\\....BAo/...DDBS....BMoAC.BA....oHABo.\\DTDD.MB.M..DBB.CC.","starts":[[22,0],[47,0]],"echo":false,"total":4,"answer":[0,1,-1,1]},{"n":8,"m":5,"g":".A......TA.......DD..ED.EACoM.B.M.G...M..o.D.B..A.o.EoC.S/.C..H.","starts":[[56,1],[8,2]],"echo":false,"total":4,"answer":[1,1,-1,1,0]},{"n":7,"m":4,"g":".....B\\/..A.oA...M...ADBBC..CDC.....S.....CAA..G.","starts":[[36,0]],"echo":true,"total":1,"answer":[0,-1,1,-1]},{"n":7,"m":4,"g":"AB.SDBBo..../D.A.....C.M..A..CC...D.G.DM....B....","starts":[[3,1]],"echo":true,"total":1,"answer":[1,0,-1,0]},{"n":7,"m":4,"g":".....A.DADBo.D.Bo..MDGDDMS.MD.C.H.AD../CC....D.T.","starts":[[25,3],[47,3]],"echo":false,"total":2,"answer":[0,1,-1,1]},{"n":7,"m":5,"g":"..AA.TDC.oMBD.DSE.EA..GEEM.....A...\\MHooC.E..\\.D.","starts":[[15,3],[5,3]],"echo":true,"total":3,"answer":[-1,0,1,1,0]},{"n":8,"m":5,"g":"..AoDE../A.MoA.CD.M...To..CC.SAB.DC.A..HCE.ADC/G.D..DBA......M..","starts":[[29,3],[22,3]],"echo":true,"total":3,"answer":[-1,0,0,-1,1]},{"n":8,"m":5,"g":"../.oC....DA.M..T.oB...DM/.BEAM.C.AM....C.BB.G..oBBCS..DH.......","starts":[[52,0],[16,2]],"echo":false,"total":3,"answer":[-1,-1,1,0,1]},{"n":8,"m":5,"g":"GEH..DA.A.D..DM.ECo.CCB..T..\\.oA.BEE.S..../\\ooMD...D....DD..B...","starts":[[37,0],[25,2]],"echo":true,"total":4,"answer":[1,-1,1,1,0]},{"n":8,"m":6,"g":".G.ABAF.\\DDBoo...DM.ACM..CD..AF.S.DE../...TBBAEB..BDoo.F..FF..H.","starts":[[32,1],[42,2]],"echo":true,"total":4,"answer":[0,-1,1,-1,1,0]}]
const letters='ABCDEF',dx=[0,1,0,-1],dy=[-1,0,1,0]
function route(L,rules){
 let {n,g,starts,echo}=L, flames=new Set(),path=[],ok=true,error='',uses=[],vis={},turns=0
 for(let k=0;k<starts.length;k++){
  let [p,d]=starts[k],r=[...rules],flip=1,seen=new Set()
  for(let count=0;;count++){
   let state=p+','+d+','+flip+','+r.join(''),c=g[p],a=letters.indexOf(c),from=d,old=flip
   if(count>0&&'ST'.includes(c)){error='start'}
   if(seen.has(state)||count>=100)error='loop'
   if(error){path.push({p,d,from,k,error,flip,old,r});break}
   seen.add(state)
   if(a>=0){
    uses.push(c)
    d=(d+flip*r[a]+4)%4
    if(echo){r=r.slice();r[a]=r[a]===1?-1:r[a]+1}
   }
   if(c==='/')d^=1
   if(c==='\\')d=3-d
   if(c==='M')flip*=-1
   if(c==='o')flames.add(p)
   if('GH'.includes(c)&&c!=='GH'[k])error='gate'
   if(from!==d)turns++
   vis[p]=(vis[p]||0)+1
   let u={p,from,d,k,c,flip,old,r,lit:flames.size}
   path.push(u)
   if('GH'.includes(c)||error)break
   let x=p%n+dx[d],y=Math.floor(p/n)+dy[d]
   if(x<0||x>=n||y<0||y>=n){error='out';break}
   p=y*n+x
  }
  if(error){ok=false;path.at(-1).error=error;break}
 }
 if(ok&&flames.size!==L.total){error='dark';ok=false;path.at(-1).error=error}
 return {ok,path,error,turns,uses,vis}
}
function solutions(L){
 let out=[]
 for(let i=0;i<3**L.m;i++){
  let r=Array.from({length:L.m},(_,j)=>Math.floor(i/3**j)%3-1)
  if(route(L,r).ok)out.push(r)
 }
 return out
}
function decodeGrid(code){
 if(typeof code!=='string'||code.length!==43)return null
 let r=/^MK1-([0-3])([01])-([.SoGABCDEFxyM]{36})$/.exec(code)
 if(!r)return null
 let g=r[3].replaceAll('x','\\').replaceAll('y','/'),m=Math.max(...[...g].map(c=>letters.indexOf(c)))+1,total=g.split('o').length-1
 if(!total||!m||g.split('S').length!==2||g.split('G').length!==2)return null
 return {n:6,g,m,total,starts:[[g.indexOf('S'),+r[1]]],echo:r[2]==='1',custom:true}
}
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],screenEl=$('#screen'),dlg=$('dialog'),audio=$('#bgm')
const marks={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 settings:'M10 2h4l.7 3 2.2 1.2 3-.6 2 3.5-2.3 2.1v2l2.3 2.1-2 3.5-3-.8-2.2 1.1L14 22h-4l-.7-2.9L7 18l-3 .8-2-3.5 2.3-2.1v-2L2 9.1l2-3.5 3 .6L9.3 5z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2z M9 3v15m6-12v15',
 book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 back:'M20 12H4l7-7m-7 7 7 7',go:'M4 12h16l-7-7m7 7-7 7',close:'M5 5l14 14M19 5 5 19',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',undo:'M4 9h10a6 6 0 0 1 0 12h-3M9 4 4 9l5 5',
 hint:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9z M10 21h4',
 play:'M6 4l13 8-13 8z',pause:'M8 5v14m8-14v14',next:'M5 5l10 7-10 7z M19 5v14',prev:'M19 5 9 12l10 7z M5 5v14',
 l:'M18 20v-7q0-5-5-5H4l5-5M4 8l5 5',f:'M12 21V3l-6 6m6-6 6 6',r:'M6 20v-7q0-5 5-5h9l-5-5m5 5-5 5',
 tick:'M3 12l6 6L21 5',download:'M12 3v12l-5-5m5 5 5-5M4 16v5h16v-5',
 home:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9'
}
const icon=(key,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="${key==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${['l','f','r','pause'].includes(key)?2.3:1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[key]}"/></svg>`
const emblem=`<svg class="emblem" viewBox="0 0 220 83" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="M1 51Q48 61 78 52M142 52q35 9 77-1M25 62q30 2 54-5m62 0q21 6 54 5M72 50A38 38 0 0 1 148 50" opacity=".72"/><path d="M110 1l2 7 5 2-5 2-2 7-2-7-5-2 5-2zM46 54l5-4 5 4-5 4zm118 0 5-4 5 4-5 4z" fill="currentColor"/><path d="M110 79C99 68 96 60 79 56l10-9-4-25 17 13q8-3 16 0l17-13-4 25 10 9c-17 4-20 12-31 23Z" fill="#092330" stroke-width="1.8"/><path fill="currentColor" stroke="none" d="M90 30l10 8-8 6zm40 0-10 8 8 6zM84 55l9-8q13 3 15 19-4-10-14-10l8 4-4 1zM136 55l-9-8q-13 3-15 19 4-10 14-10l-8 4 4 1zM110 38l3 8-3 9-3-9zm-4 30h8l-4 5z"/><path d="M57 43l7 3-3-7m102 4-7 3 3-7"/></svg>`
const hues=['#ff9b98','#75e2d3','#ffdc7b','#c3a3ff','#9ecbff','#b4e588'],flowers=['桜','笹','菊','藤','雪','葵'],dirs=['左折','直進','右折']
function crest(i){
 const shapes=['M0-4C-20-15-16-38-5-39L0-33 5-39C16-38 20-15 0-4','M0-5Q-17-27 0-43Q17-27 0-5L0-31Z','M0-5Q-12-34 0-41Q12-34 0-5','M0-7L-12-23 0-42 12-23Z','M-2-5V-22L-13-31-10-35-2-28V-40H2V-28L10-35 13-31 2-22V-5Z','M0-6C-34-20-14-47 0-34 14-47 34-20 0-6']
 let n=[5,3,12,4,6,3][i]
 return `<g fill="${hues[i]}">${Array.from({length:n},(_,j)=>`<path transform="rotate(${j*360/n})" d="${shapes[i]}"/>`).join('')}<circle r="8" fill="#102430"/><circle r="4"/></g>`
}
const small=s=>`<svg viewBox="-50 -50 100 100">${s}</svg>`
function lantern(on){return `<g stroke="#ffda8a" stroke-width="3" fill="${on?'#ffd467':'#572f29'}" stroke-linecap="round" ${on?'filter="url(#bloom)"':''}><path d="M-10-31q10-18 20 0M0 27v12"/><rect x="-23" y="-28" width="46" height="54" rx="20"/><path d="M-20-14H20M-23 0H23M-20 14H20" opacity=".55"/><path d="M-16-31H16M-16 29H16" stroke-width="6"/><path d="M-4 42v-5h8v5"/></g>`}
function gate(k){return `<g fill="${k?'#7eeafa':'#ff7050'}" stroke="#101621" stroke-width="1"><path d="M-27-20h11l-4 56h-12zm54 0H16l4 56h12zM-36-6h72v7h-72zm32-15h8v18h-8z"/><path d="M-44-33Q0-22 44-33L38-20Q0-14-38-20z"/><path d="M-44-34Q0-23 44-34" fill="none" stroke="#ffe1a0" stroke-width="4"/><path d="M-22 6q22 13 44 0" fill="none" stroke="#ffe1a0" stroke-width="2.4"/></g>`}
function fox(k){return `<g fill="#fff3d5" stroke="${k?'#4ecfef':'#fa6e42'}" stroke-width="4" stroke-linejoin="round"><path d="M-25-2l-2-27 17 12q10-4 20 0l17-12-2 27 6 9Q15 11 6 23q-6 7-12 0Q-15 11-31 7z"/><path d="M-18-1l10 6m26-6L8 5M0-12v6" fill="none"/><path d="M-5 13H5L0 18z" fill="#1e242a" stroke="none"/></g>`}
const moon='<path d="M13-35A37 37 0 1 0 35 16 32 32 0 0 1 13-35" fill="#d1d4ff"/><path fill="#ffeeb8" d="M19-22l4 11 9 3-9 3-4 11-4-11-9-3 9-3z"/>'
const mirror=c=>`<g transform="rotate(${c==='/'?45:-45})"><path d="M0-47L8-29V29L0 47-8 29V-29Z" fill="#8abacc" stroke="#e3faff" stroke-width="3"/><path stroke="#fff" stroke-width="2" d="M-3-26V24"/></g>`
const chapters=['花の道','水鏡','月の裏','輪舞','ふたり','朝ぼらけ']
const names='はじめの一歩 同じ花 曲がり角 遠回り 桜の下 三つの色 迷い道 山の入口 斜めの光 折り返し 雨つぶ 波の跡 すれ違い 沢の音 四つの岸 湖の底 三日月 逆さ道 宵の風 朧月 月のかけら 鏡の月 夜の橋 満ち欠け 花が回る もう一度 桜吹雪 踊る影 水車 風まかせ 夜神楽 祭りのあと 二つの鳥居 待ち合わせ 同じ約束 交差点 水切り 離れ島 見送る月 また明日 残り星 薄明 朝露 近道 鳥の声 東の空 朝焼け おかえり'.split(' ')
const story=['森の入口で、白い鹿がふり返った。尾の先に、小さな火がともる。','岸辺に一頭、水の中にもう一頭。水面の鹿だけが先へ歩き出した。','月が池に落ちた夜、右へ続いていた足跡が、左へ折れた。','同じ枝をくぐるたび、花びらは違う方角へ舞っていく。','向こう岸からも鈴が鳴る。ひとりだと思っていた。','朝が近い。二匹の足跡をたどって、森の灯がひとつずつ消えていく。']
const pad=n=>String(n).padStart(2,'0'),chap=i=>Math.floor(i/8),num=i=>pad(chap(i)+1)+' – '+pad(i%8+1)
let save={clear:{},last:0,volume:40,sfx:65,speed:1,mute:false,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,seen:{}}
try{Object.assign(save,JSON.parse(localStorage.getItem('kogi-1')))}catch{}
function persist(){try{localStorage.setItem('kogi-1',JSON.stringify(save))}catch{}}
let view='home',idx=0,L,rules=[],historyStack=[],trial=null,pos=0,timer=0,playing=false,tries=0,mapPage=0
const cleared=()=>Object.keys(save.clear).length
let ac
function sound(f=540,dur=.36,gain=.08){
 if(!ac||save.mute||!save.sfx)return
 for(let [ratio,amp] of [[1,1],[2.01,.25],[3.96,.08]]){
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.value=f*ratio;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp*gain*save.sfx/100,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(ac.destination);o.start();o.stop(t+dur+.01)}
}
function wake(){try{ac??=new AudioContext();ac.resume();audio.volume=save.volume*.006;audio.muted=save.mute;if(!save.mute&&save.volume&&audio.paused)audio.play().catch(()=>{})}catch{}}
function tones(seq){seq.forEach((v,i)=>setTimeout(()=>sound(v,1.32,.11),i*130))}
const btn=(a,s,c='',label='')=>`<button data-a="${a}" class="${c}" ${label?'title="'+label+'" aria-label="'+label+'"':''}>${s}</button>`
const circle=(a,key,label)=>btn(a,icon(key),'round',label)
function tools(){
 $('#tools').innerHTML=circle('mute',save.mute?'mute':'sound',save.mute?'音を出す':'消音')+(document.fullscreenEnabled?`<span id="full">${circle('full','full','全画面')}</span>`:'')+circle('settings','settings','設定')
 document.body.classList.toggle('calm',save.calm)
}
function render(v,html){
 stop();if(dlg.open)dlg.close();view=v;document.body.dataset.mode=v;document.body.classList.toggle('inside',v!=='home');screenEl.innerHTML=html;scrollTo(0,0);tools()
}
function home(){
 render('home',`<section class="home"><h1 class="brand">${emblem}<span class="title">狐廻り</span><span class="seal" aria-hidden="true">花</span></h1><div class="subtitle">花の法則を変えるパズル</div><div class="actions">${btn('begin',icon('play')+(save.started?'つづきから':'はじめる')+icon('go','edge'),'primary')}${btn('map',icon('map')+'章を選ぶ','glass')}${btn('guide',icon('book')+'遊び方','glass')}${btn('refresh','庭園','toGarden')}</div></section><div class="foot">${btn('credits','制作ノート')}${save.started?`<button data-a="map">${small(lantern(false))} ${cleared()} / 48</button>`:''}<a href="#about">遊び方 ↓</a><a href="/">パレあそび</a></div>`)
}
function header(t,s,a='home'){return `<header>${circle(a,a==='map'?'map':'back',a==='map'?'章を選ぶ':a==='gallery'?'庭園へ':a==='edit'?'庭づくりへ':'タイトルへ')}<span class="eyebrow">${s}</span><h2>${t}</h2></header>`}
function atlas(c){
 mapPage=c
 render('map',header('章を選ぶ',cleared()+' / 48')+`<div class="panel map"><nav class="chap">${chapters.map((name,i)=>btn('page:'+i,'<small>'+pad(i+1)+'</small>'+name,i===c?'active':'')).join('')}</nav><p class="desc">${story[c]}</p><div class="tiles">${names.slice(c*8,c*8+8).map((t,j)=>{let i=c*8+j;return btn('stage:'+i,'<span>'+pad(j+1)+'</span>'+t+(save.clear[i]?icon('tick'):''),'tile '+(save.clear[i]?'done':''))}).join('')}</div><div class="flex">${btn('home',icon('home')+'タイトル')}${btn('garden','庭づくり','glass garden')}${btn('guide',icon('book')+'遊び方')}</div></div>`)
}
function popup(title,content,close=true){
 stop()
 dlg.innerHTML=(close?btn('dismiss',icon('close'),'round close','閉じる'):'')+(title?'<h2 class="dlgtitle">'+title+'</h2>':'')+content
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
const group=(s,t,x)=>`<div class="group">${small(s)}<div class="copy"><h3>${t}</h3>${x}</div></div>`
const lessons=[
 [fox(0),'鳥居を目指そう','顔の横の矢印から出発。すべての提灯を通って、赤い鳥居に入ればクリアです。'],
 [crest(0),'同じ花は、同じ曲がり方','花ごとに左折・直進・右折を選びます。左右はこぎつねの進む向きが基準です。花のない場所では直進します。'],
 [lantern(false),'足跡をたどる','「出発」で試します。途中で止めたり、下のバーで巻き戻したりできます。法則を変えると最初の位置に戻ります。'],
 [mirror('/'),'鏡','鏡の線で光のように反射します。左から ／ に進むと上へ、＼ に進むと下へ曲がります。'],
 [moon,'月','月を通るとすべての花の左右が反転。次の月で元に戻ります。直進や鏡の向きは変わりません。'],
 [crest(2),'輪舞','「輪舞」の面では、花を通るたび、同じ種類の花すべてが 左折 → 直進 → 右折 → 左折 の順で変化します。月は実際の左右だけを反転します。'],
 [fox(1),'二匹の旅','赤、青の順に同じ初期設定で進みます。二匹目は月と輪舞が初期状態に戻ります。提灯は二匹合わせてすべて灯せば成功。自分の色の鳥居に入りましょう。']
]
function guide(){
 popup('遊び方',lessons.map(row=>group(...row)).join('')+'<p class="copy" style="margin-top:16px">出発点に戻ったり、ほかの出発点に入ったりすると失敗です。試行回数に制限はありません。<br><br>Space　出発・停止　／　← →　一歩ずつ<br>1〜6　花を切替　／　Z　元に戻す<br>R　やり直す　／　Esc　閉じる・章選択</p><div class="dactions">'+btn('dismiss','わかった','primary')+'</div>')
}
function settings(){
 popup('設定',`<div class="copy">${[['volume','音楽'],['sfx','効果音']].map(([a,t])=>`<label class="group">${t}<input type="range" aria-label="${t}" data-setting="${a}" value="${save[a]}"><output>${save[a]}</output></label>`).join('')}<label class="group">動きを控えめに<input type="checkbox" data-setting="calm" ${save.calm?'checked':''}></label><p style="margin-top:20px">クリア記録と設定は、このブラウザに自動保存されます。</p></div><div class="dactions">${view==='home'?btn('credits','制作ノート','glass'):btn('home','タイトルへ','glass')}${btn('dismiss','戻る','primary')}</div>`)
}
function credits(){popup('制作ノート',`<div class="copy">「狐廻り」　第一版<br><br>同じ場所で右を向いても、来た道が違えば向かう先も変わる。その小さな違いから、森をめぐる48の道を作りました。<br><br>絵はこの作品のために画像生成AIで制作。音楽は弦と鈴を思わせる合成音を重ねたオリジナル曲です。<br><br>題字　Yuji Syuku<br>© 2021 The Yuji Project Authors<br>SIL Open Font License 1.1（本文はHTML内に収録）</div><div class="dactions">${btn('dismiss','戻る','primary')}</div>`)}
function customHeader(custom,i){if(custom?.entry)return header(custom.entry.title,'庭園','gallery');return custom?header('庭の試遊','六 × 六','edit'):header(names[i],num(i),'map')}
function explain(){
 if(L.custom)return '提灯をすべて灯し、鳥居へ。'+(L.echo?'<b>輪舞</b> 左→直→右　':'')+(L.g.includes('M')?'<b>月</b> 反転':'')
 if(L.starts.length>1&&idx!==32)return '二匹で分担。'+(L.echo?'<b>輪舞</b> 左→直→右　':'')+(L.g.includes('M')?'<b>月</b> 反転':'')
 if(idx===0)return '桜で<b>左折</b>して、提灯を灯そう。<br>そのまま赤い鳥居へ。'
 if(idx===1)return '右も左も、<b>進む向き</b>が基準。二つの桜は同じように曲がります。'
 if(idx===2)return '桜と笹に、それぞれ別の法則を設定できます。'
 if(idx===8)return '斜めの<b>鏡</b>では、光のように反射します。'
 if(idx===16)return '<b>月</b>を通ると左右が反転。次の月で元に戻ります。'
 if(idx===24)return '<b>輪舞</b>では、使った花が毎回変化。<br>左折 → 直進 → 右折 → 左折 …'
 if(idx===32)return '<b>赤と青</b>で法則を共有。それぞれの鳥居へ。提灯は二匹合わせて灯そう。'
 return [L.starts.length>1?'二匹で分担し、各色の鳥居へ。':'すべての提灯を灯し、鳥居へ。',L.echo?'<b>輪舞</b>　左 → 直 → 右 → 左':'',L.g.includes('M')?'<b>月</b>　左右反転':''].filter(Boolean).join(' ')
}
function level(i,custom){
 idx=i;L=custom||levels[i];rules=Array(L.m).fill(0);historyStack=[];pos=tries=0;trial=null
 if(!custom){save.started=true;save.last=i;persist()}
 render('game',customHeader(custom,i)+`<div class="play"><div class="board">${['top:7px;left:7px','top:7px;right:7px','bottom:7px;right:7px','bottom:7px;left:7px'].map(p=>'<i class="corner" style="'+p+'"></i>').join('')}<svg id="grid" role="group" aria-label="こぎつねの通り道" viewBox="0 0 ${L.n*100} ${L.n*100}"></svg></div>
 <div class="panel"><div class="flex"><h2>花の法則</h2><span class="stat"></span></div><p class="desc">${explain()}</p>
 <section class="rows ${L.m===1?'single':''}">${rules.map((v,j)=>`<div class="rule" data-flower="${j}" style="--hue:${hues[j]}"><div class="rune" style="color:var(--hue)">${small(crest(j))}${flowers[j]}</div><div class="choices">${dirs.map((d,v)=>btn('set:'+j+':'+(v-1),icon('lfr'[v]),'',flowers[j]+'・'+d)).join('')}</div></div>`).join('')}</section>
 <div class="minis">${btn('undo',icon('undo')+'戻す')}${btn('reset',icon('reset')+'最初から')}${btn('hint',icon('hint')+'ヒント')}${btn('guide',icon('book'),'','遊び方')}</div>
 <div class="status" aria-live="polite"></div>
 <div class="transport">${btn('play','','primary')}${btn('next',icon('next'),'glass','一歩進む')}${btn('speed',save.speed+'×','glass','速さを変える')}</div>
 <div class="scrub">${btn('prev',icon('prev'),'','一歩戻る')}<input id="seek" type="range" min="0" value="0" aria-label="足跡をたどる"><span></span></div></div></div>`)
 paint()
 let lesson=[0,8,16,24,32].indexOf(i)
 if(lesson>0&&!save.seen[i]){
 let entry=lessons[lesson+2]
 popup('第'+(lesson+1)+'章　'+chapters[lesson],'<p class="copy">'+story[lesson]+'</p>'+group(...entry)+'<div class="dactions">'+btn('dismiss','進む','primary')+'</div>');save.seen[i]=true;persist()
 }
}
function point(p){return [p%L.n*100+50,Math.floor(p/L.n)*100+50]}
function paint(){
 const {n,g}=L,track=trial?trial.path.slice(0,pos+1):[],now=track.at(-1),lit=new Set(track.filter(u=>u.c==='o').map(u=>u.p)),f=now?.flip||1,rr=now?.r||rules
 let grid='',objects='',trackSVG='',fx='',w=100*n
 for(let i=0;i<=n;i++)grid+=`M${100*i} 0v${w}M0 ${100*i}h${w}`
 for(let i=0;i<n*n;i++){
  let c=g[i],a=letters.indexOf(c),[x,y]=point(i),body='',id='ST'.indexOf(c),at=now?.p===i
  if(c==='.')body='<path d="M-4 0 0-4 4 0 0 4Z" fill="#95b7b7" opacity=".4"/>'
  if(a>=0){
   let d=rr[a]*f
   body=`<g class="glyph" data-a="cycle:${a}" data-flower="${a}" role="button" tabindex="0" aria-label="${flowers[a]}・${dirs[d+1]}"><rect class="halo" fill="${hues[a]}" fill-opacity=".18" x="-47" y="-47" width="94" height="94" rx="8"/><circle r="40" fill="#061c29" stroke="${hues[a]}" stroke-opacity=".48" stroke-width="1.6"/><g transform="scale(.84)">${crest(a)}</g><g transform="translate(29,28)"><circle r="17" fill="#081922" stroke="${hues[a]}" stroke-width="2"/><path d="${marks['lfr'[d+1]]}" stroke="${hues[a]}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4" fill="none" transform="translate(-12,-12)"/></g></g>`
  }
  if(id>=0)body=fox(id)+`<path d="M-15-32L0-47 15-32 0-36Z" fill="${id?'#8cfaff':'#ffcd65'}" transform="rotate(${90*L.starts[id][1]})"/>`
  if(c==='o')body=lantern(lit.has(i))
  if(c==='G'||c==='H')body=gate(+(c==='H'))
  if(c==='M')body=moon
  if(c==='/'||c==='\\')body=mirror(c)
  objects+=`<g transform="translate(${x},${y})">${body}</g>`
 }
 L.starts.forEach((start,k)=>{
  const t=track.filter(u=>u.k===k),color=k?'#8ef3ff':'#ffcc6f'
  if(!t.length)return
  let path='M'+t.map(u=>point(u.p).join(' ')).join(' L')
  if(t.at(-1).error==='out')path+='l'+dx[now.d]*47+' '+dy[now.d]*47
  trackSVG+=`<g class="flow" stroke="${color}"><path d="${path}" stroke-width="15" opacity=".2"/><path d="${path}" stroke-width="5"/><path d="${path}" stroke="#fffbd8" stroke-width="2" stroke-dasharray="2 13"/></g>`
 })
 if(now){
 let [x,y]=point(now.p)
 fx=`<g transform="translate(${x},${y})" pointer-events="none"><rect x="-46" y="-46" width="92" height="92" rx="12" fill="${now.error?'#ff7664':'#fff59e'}" fill-opacity=".12" stroke="${now.error?'#ff7968':'#fff1a4'}" stroke-width="3"/>${!now.error&&pos<trial.path.length-1&&!('GH'.includes(now.c))?`<path transform="rotate(${90*now.d})" d="M-10-39L0-50 10-39Z" fill="#fff4ad" filter="url(#bloom)"/>`:''}</g>`
 }
 $('#grid').innerHTML=`<defs><filter id="bloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="${grid}" fill="none" stroke="#9ac7ba" stroke-opacity=".26" stroke-width="1.4"/>${trackSVG}${objects}${fx}`
 if(now&&playing&&pos>0&&!save.calm&&track[pos-1].k===now.k){
 let [x,y]=point(now.p),[u,v]=point(track[pos-1].p)
 const ball=document.createElementNS('http://www.w3.org/2000/svg','circle')
 for(let [a,b] of Object.entries({cx:x,cy:y,r:10,fill:now.k?'#d6ffff':'#fffac0',filter:'url(#bloom)','pointer-events':'none'}))ball.setAttribute(a,b)
 $('#grid').append(ball);ball.animate([{transform:'translate('+(u-x)+'px,'+(v-y)+'px)'},{transform:'translate(0,0)',opacity:.5}],{duration:duration()*.86,fill:'forwards'})
 }
 if(view==='edit')return
 $('.stat').innerHTML=small(lantern(false))+lit.size+' / '+L.total
 $$('.rule').forEach((row,j)=>{
 row.classList.toggle('hot',now?.c===letters[j])
 row.querySelectorAll('button').forEach((b,v)=>{let on=rules[j]===v-1;b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)})
 })
 $('[data-a=undo]').disabled=!historyStack.length
 $('[data-a=prev]').disabled=!pos
 $('[data-a=play]').innerHTML=playing?icon('pause')+'一時停止':icon('play')+(trial&&pos<trial.path.length-1?'つづける':trial?'もう一度':'出発')
 $('#seek').disabled=!trial;$('#seek').max=trial?trial.path.length-1:1;$('#seek').value=pos
 $('.scrub span').textContent=pos+' / '+(trial?trial.path.length-1:'–')
 const errors={start:'出発点には入れません。',gate:'もう一匹の鳥居です。',loop:'同じ道を巡っています。',out:'森の外に出てしまいました。',dark:'灯していない提灯が残っています。'}
 let msg=idx===0?'桜の曲がり方を選んで「出発」。':'花の矢印を選んで「出発」。'
 if(now){
 let a=letters.indexOf(now.c)
 msg=now.error?errors[now.error]:pos===trial.path.length-1?'すべての提灯が灯りました。':
 a>=0?flowers[a]+'で'+dirs[((now.d-now.from+5)%4)] +(L.echo?'。次の'+flowers[a]+'は'+dirs[rr[a]*f+1]:''):
 now.c==='M'?'月を通過。'+(f===1?'左右が元に戻りました。':'左右が反転しました。'):
 now.c==='o'?'提灯を通過しました。':now.c==='G'?'先に赤い鳥居へ。次は青の番です。':playing?'足跡をたどっています…':'一歩ずつ道を確認できます。'
 if(f<0&&now.c!=='M')msg='☾  '+msg
 }
 $('.status').textContent=msg
}
function stop(){clearTimeout(timer);playing=false;if(view==='game'&&$('[data-a=play]'))$('[data-a=play]').innerHTML=icon('play')+(trial&&pos<trial.path.length-1?'つづける':trial?'もう一度':'出発')}
function edit(r,remember=true){
 stop();if(remember&&rules.join()!==r.join())historyStack.push([...rules])
 rules=r;pos=0;trial=null;paint()
}
function setRule(j,v){if(j>=L.m)return;let r=[...rules];r[j]=v;edit(r);sound([440,554,659][v+1],.4)}
function duration(){return 350/save.speed}
function prepare(){
 if(!trial||pos===trial.path.length-1){pos=0;trial=route(L,rules);tries++}
}
function step(p){
 pos=Math.min(trial.path.length-1,Math.max(0,p))
 let u=trial.path[pos]
 paint()
 if(pos===trial.path.length-1){
 stop()
 if(trial.ok)win()
 else sound(180,.68,.09)
 }else if(u.c==='o')tones([659,988])
 else if(u.c==='M')tones([740,554])
 else sound(letters.includes(u.c)?[392,440,523,587,659,784][letters.indexOf(u.c)]:293,.21,.044)
}
function run(){
 if(playing){stop();paint();return}
 prepare();playing=true;paint()
 function advance(){if(!playing)return;step(pos+1);if(playing)timer=setTimeout(advance,duration())}
 timer=setTimeout(advance,duration()*.6)
}
function win(){
 if(L.custom){
 tones([440,659,880])
 if(L.entry){save.gardenWins[L.entry.tag]=true;persist()
 popup('道がつながった','<p class="copy center">'+L.entry.title+' を踏破しました。</p><div class="dactions">'+btn('dismiss','足跡を見る','glass')+btn('gallery','庭園へ','primary')+'</div>');return}
 const can=trial.uses.length>0
 popup('道がつながった','<p class="copy center">'+(can?'完成した庭をみんなに公開できます。':'公開するには、花を通る道を作ってください。')+'</p><div class="dactions">'+btn('edit','庭づくりへ','glass')+(can?btn('ask','庭園に公開','primary'):'')+'</div>');return}
 let first=!save.clear[idx],next=(idx+1)%48
 save.clear[idx]=true
 for(let j=0;j<48&&save.clear[next];j++)next=(next+1)%48
 save.last=cleared()===48?idx:next;persist()
 const complete=cleared()===48&&first,done=first&&levels.slice(chap(idx)*8,chap(idx)*8+8).every((_,a)=>save.clear[chap(idx)*8+a])
 tones([392,523,659,784,1046])
 popup('',`<div class="center"><div class="reward">${emblem}</div><h2 class="win">${complete?'おかえり':done?'章を踏破':'道がつながった'}</h2><p class="eyebrow">${num(idx)}　${names[idx]}</p><p class="copy" style="margin:16px 0">${complete?'朝霧が晴れると、白い鹿はもういない。<br>二匹のしっぽに、最後の星が光っていた。<br>全48問、踏破。遊んでくれてありがとう。':done?'「'+chapters[chap(idx)]+'」の八つの道に灯がともりました。':(trial.path.length-L.starts.length)+' 歩　・　試行 '+tries+' 回　・　提灯 '+L.total+' 個'}</p>${btn('dismiss','足跡を見る')}<div class="dactions">${btn('map','章を選ぶ','glass')}${cleared()<48?btn('stage:'+next,'次の道へ'+icon('go'),'primary'):btn('home','タイトルへ','primary')}</div></div>`)
 $('.dactions .primary').focus()
}
function hint(){
 stop()
 const right=route(L,L.answer).path
 let h=route(L,rules).ok?null:right.find(u=>letters.includes(u.c)&&rules[letters.indexOf(u.c)]!==L.answer[letters.indexOf(u.c)])
 if(!h){popup('ヒント','<p class="copy">法則がそろいました。「出発」で確かめましょう。</p><div class="dactions">'+btn('dismiss','戻る','primary')+'</div>');return}
 let a=letters.indexOf(h.c),[x,y]=point(h.p),loc='上から'+Math.ceil(y/100)+'段目、左から'+Math.ceil(x/100)+'列目'
 popup('ヒント',group(crest(a),flowers[a]+'に注目',loc+'です。'+['下','左','上','右'][h.from]+'から来たとき、'+['上','右','下','左'][h.d]+'へ抜けるにはどうすればいいでしょう。'+(h.old<0?' ここでは月の反転が効いています。':''))+'<div class="dactions">'+btn('dismiss','自分で試す','glass')+btn('reveal:'+a,'この花を合わせる','primary')+'</div>')
}
function action(key){
 wake()
 let [op,a,v]=key.split(':'),j=+a
 if(!['set','cycle','mute','prev','next'].includes(op))sound(523,.22,.046)
 switch(op){
 case 'home':home();break
 case 'map':atlas(view==='edit'?mapPage:chap(view==='game'?idx:save.last));break
 case 'offline':saveOffline();break
 case 'refresh':pages=[0];gallery();break
 case 'gallery':gallery();break
 case 'older':pages.push(j);gallery();break
 case 'newer':pages.pop();gallery();break
 case 'visit':visit(j);break
 case 'ask':askPublish();break
 case 'publish':changeGarden();break
 case 'share':share(shown[j].id);break
 case 'remove':popup('取り下げますか？','<p class="copy">第'+shown[j].id+'番は、以前のリンクでも遊べなくなります。</p><div class="dactions">'+btn('dismiss','やめる','glass')+btn('confirm:'+j,'取り下げる','primary')+'</div>');break
 case 'confirm':changeGarden(shown[j]);break
 default:gardenAction(op,j);break
 case 'page':atlas(j);break
 case 'begin':level(save.last);break
 case 'stage':level(j);break
 case 'dismiss':dlg.close();break
 case 'guide':guide();break
 case 'settings':settings();break
 case 'credits':credits();break
 case 'mute':save.mute=!save.mute;wake();tools();persist();sound();break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});break
 case 'set':setRule(j,+v);break
 case 'cycle':setRule(j,rules[j]===1?-1:rules[j]+1);break
 case 'undo':if(historyStack.length)edit(historyStack.pop(),false);break
 case 'reset':edit(Array(L.m).fill(0));break
 case 'play':run();break
 case 'prev':if(trial){stop();step(pos-1)}break
 case 'next':stop();prepare();step(pos+1);break
 case 'speed':save.speed=save.speed===4?1:save.speed*2;$('[data-a=speed]').textContent=save.speed+'×';persist();break
 case 'hint':hint();break
 case 'reveal':dlg.close();setRule(j,L.answer[j]);break
 }
}
document.addEventListener('click',e=>{let el=e.target.closest('[data-a]');if(el)action(el.dataset.a)})
document.addEventListener('input',e=>{
 let el=e.target,k=el.dataset.setting
 if(k){save[k]=k==='calm'?el.checked:Number(el.value);if(el.nextElementSibling)el.nextElementSibling.value=el.value;persist();wake();tools();if(k==='sfx')sound()}
 if(el.id==='seek'&&trial){stop();step(+el.value)}
})
document.addEventListener('keydown',e=>{
 if(dlg.open||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Escape'){if(view==='game'&&playing)action('play');else action(view==='game'?(L.entry?'gallery':L.custom?'edit':'map'):view==='edit'?'map':'home');return}
 if(e.target.closest('#about'))return
 if(view==='home'&&e.key==='Enter'&&!e.target.closest('button,a')){action('begin');return}
 if(view!=='game')return
 if(e.key==='Enter'&&e.target.closest('.glyph')){action(e.target.closest('.glyph').dataset.a);return}
 let a=({' ':'play','ArrowRight':'next','ArrowLeft':'prev',z:'undo',r:'reset'})[e.key]
 if(e.key>='1'&&e.key<='6'&&e.key.length===1&&+e.key<=L.m)a='cycle:'+(+e.key-1)
 if(a){e.preventDefault();if(!e.repeat||a==='prev'||a==='next')action(a)}
})
for(let type of ['pointerover','pointerout'])document.addEventListener(type,e=>{
 let el=e.target.closest('[data-flower]')
 if(!el||el.contains(e.relatedTarget))return
 $$('[data-flower="'+el.dataset.flower+'"]').forEach(t=>t.classList.toggle('hot',type==='pointerover'))
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();audio.pause()}else if(ac)wake()})
const motes=$('#motes'),ctx=motes.getContext('2d')
let sparks=Array.from({length:94},()=>[Math.random(),Math.random(),Math.random(),Math.random()*7]),prev=0
function drift(t){
 requestAnimationFrame(drift)
 if(t-prev<40)return
 prev=t
 if(motes.width!==innerWidth||motes.height!==innerHeight){motes.width=innerWidth;motes.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight)
 if(save.calm)return
 let s=t/1000
 ctx.globalAlpha=view==='home'?1:.48
 for(let [u,v,w,r] of sparks){
 let x=u*innerWidth+16*Math.sin(r+s*.42),y=((v+1-s*(.003+w*.007))%1+1)%1*innerHeight,D=1+2*w,b=(.56+.44*Math.sin(2*r+s*1.35))*.95
 let g=ctx.createRadialGradient(x,y,0,x,y,D*4);g.addColorStop(0,'rgba(255,254,174,'+b+')');g.addColorStop(.18,'rgba(255,220,98,'+b*.85+')');g.addColorStop(.32,'rgba(255,169,66,'+b*.28+')');g.addColorStop(1,'rgba(255,166,53,0)');ctx.fillStyle=g;ctx.fillRect(x-D*4,y-D*4,D*8,D*8)
 }
}

let draft,pen='A',past=[]
const stock=()=>({g:'...G..'+'...o..'+'......'+'S..A..'+'......'+'......',d:1,echo:false})
const pens=['.','S','G','o','A','B','C','D','E','F','/','\\','M'],pnames=['消す','出発','鳥居','提灯',...flowers,'鏡 ／','鏡 ＼','月']
function gardenTitle(){return '庭づくり'}
function workshop(){
 draft=save.garden||stock();pen='A';past=[]
 openGarden()
}
function openGarden(){
 trial=null;rules=Array(6).fill(0);pos=0
 render('edit',header(gardenTitle(),'六 × 六','map')+`<div class="play"><div class="board"><svg id="grid" viewBox="0 0 600 600"></svg><div class="field">${Array.from({length:36},(_,i)=>btn('place:'+i,'','','行'+(1+Math.floor(i/6))+' 列'+(i%6+1))).join('')}</div></div>
 <section class="panel"><div class="flex"><h2>道具箱</h2>${btn('code','共有コード '+icon('book'))}</div>
 <p class="desc">道具を選んで、マスに置きます。出発点はもう一度置くと回転します。</p>
 <div class="toolshed">${pens.map((p,i)=>btn('pen:'+i,small([ '<path d="M-24-24L24 24M24-24L-24 24" fill="none" stroke="currentColor" stroke-width="6"/>',fox(0),gate(0),lantern(false),...flowers.map((_,j)=>crest(j)),mirror('/'),mirror('\\'),moon][i]),'glass',pnames[i])).join('')}${btn('echo','輪舞','glass')}</div>
 <div class="minis">${btn('goBack',icon('undo')+'戻す')}${btn('blank','全消去')}${btn('guide',icon('book')+'遊び方')}</div>
 <div class="status"></div><div class="transport">${btn('test',icon('play')+'解いてみる','primary')}</div></section></div>`)
 drawGarden()
}
function drawGarden(){
 L={g:draft.g,n:6,starts:[[draft.g.indexOf('S'),draft.d]]}
 paint()
 $('#grid').setAttribute('inert','')
 $$('.toolshed button').forEach((el,i)=>el.classList.toggle('active',i===13?draft.echo:pens[i]===pen))
 $('[data-a=echo]').textContent='輪舞 '+(draft.echo?'入':'切')
 $('[data-a=goBack]').disabled=!past.length
 let q=compileGarden()
 $('.status').textContent=typeof q==='string'?q:q.count===0?'この配置では鳥居まで届きません。':q.count===1?'正解が一つの庭です。':'正解は'+q.count+'通りあります。'
 $('[data-a=test]').disabled=!q.count
 save.garden=draft;persist()
}
function put(i){
 past.push(draft)
 let g=draft.g.split(''),d=draft.d
 if(pen==='S'||pen==='G'){
 if(pen==='S'&&g[i]===pen)d=(d+1)%4
 let j=g.indexOf(pen);if(j>=0)g[j]='.'
 }
 g[i]=pen;draft={...draft,g:g.join(''),d}
 drawGarden()
}
function compileGarden(){
 const g=draft.g
 if(!g.includes('S')||!g.includes('G')||!g.includes('o'))return '出発点・鳥居・提灯が必要です。'
 let m=0,ids={}
 for(let ch of letters)if(g.includes(ch))ids[ch]=letters[m++]
 if(!m)return '花を一つ以上置きましょう。'
 let t={g:[...g].map(c=>ids[c]||c).join(''),starts:[[g.indexOf('S'),draft.d]],echo:draft.echo,total:g.split('o').length-1,n:6,m,custom:true}
 // Keep colors identical between the editor and the test.
 let count=0,answer
 for(let r of solutions(t)){
 count++
 answer=Array(6).fill(0)
 for(let ch in ids)answer[letters.indexOf(ch)]=r[letters.indexOf(ids[ch])]
 }
 return {...t,g,m:Math.max(...Object.keys(ids).map(c=>letters.indexOf(c)))+1,answer,count}
}
function code(){
 const str=gridCode(draft)
 popup('共有コード',`<p class="copy">この庭のコードをコピーするか、別のコードを貼り付けて読み込めます。読み込むと今の庭を置き換えます。ひとつ前の庭には「戻す」で戻れます。</p><textarea spellcheck="false" aria-label="共有コード">${str}</textarea><p class="copy" id="check"></p><div class="dactions">${btn('copy','コピー','glass')}${btn('import','読み込む','primary')}</div>`)
}
async function gardenAction(op,j){
 if(op==='garden')workshop()
 if(op==='edit')openGarden()
 if(op==='pen'){pen=pens[j];drawGarden()}
 if(op==='place')put(j)
 if(op==='test'){let q=compileGarden();if(q.count)level(-1,q)}
 if(op==='echo'){past.push(draft);draft={...draft,echo:!draft.echo};drawGarden()}
 if(op==='blank'){past.push(draft);draft={g:'.'.repeat(36),d:1,echo:false};drawGarden()}
 if(op==='goBack'&&past.length){draft=past.pop();drawGarden()}
 if(op==='code')code()
 if(op==='copy'){
 const el=$('textarea');el.select()
 try{await navigator.clipboard.writeText(el.value);$('#check').textContent='コピーしました。'}catch{if($('#check'))$('#check').textContent='選択した文字をコピーしてください。'}
 }
 if(op==='import'){
 let str=$('textarea').value.trim(),r=/^MK1-([0-3])([01])-([.SoGABCDEFxyM]{36})$/.exec(str)
 if(!r||r[3].split('S').length>2||r[3].split('G').length>2){$('#check').textContent='コードの形式を確認してください。';return}
 past.push(draft);draft={d:+r[1],echo:r[2]==='1',g:r[3].replaceAll('x','\\').replaceAll('y','/')};dlg.close();drawGarden()
 }
}
const apiURL='https://pare-kitsunemeguri.puzzle-hub-4826.workers.dev/gardens'
const examples=[{"n":6,"m":2,"g":"....B..A..G...AoBS..Ao.A......B.....","starts":[[17,2]],"echo":false,"total":2,"answer":[1,-1]},{"n":6,"m":3,"g":"B..BB.BCCMB.B\\.o.S/BCCAo.A.GBB......","starts":[[17,2]],"echo":false,"total":2,"answer":[-1,1,0]},{"n":6,"m":4,"g":".....MB../oSGoAM.C..ADC.A.BBAC...\\\\A","starts":[[11,3]],"echo":true,"total":2,"answer":[0,-1,-1,1]}]

let shown=[],pages=[0],stamp=0,writing=false
save.gardenWins??={}
save.myGardens??={}
function gridCode(d){return 'MK1-'+d.d+Number(d.echo)+'-'+d.g.replaceAll('\\','x').replaceAll('/','y')}
async function requestGarden(path='',body){
 let r=await fetch(apiURL+path,{method:body?'POST':'GET',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000),...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})})
 let res=await r.json()
 if(!r.ok)throw Error(res.error==='duplicate'?'この庭はすでに公開されています。庭園で第'+res.id+'番を確認してください。':res.error==='busy'?'しばらく待ってからもう一度お試しください。':res.error==='denied'?'投稿したブラウザから取り下げてください。':'公開できませんでした。配置と解き方を確認してください。')
 return res
}
function mini(q){
 return '<svg viewBox="0 0 600 600" aria-hidden="true">'+[...q.g].map((c,i)=>{
 let a=letters.indexOf(c),s=a>=0?crest(a):c==='S'?fox(0):c==='G'?gate(0):c==='o'?lantern(false):c==='M'?moon:c==='.'?'<circle r="6" fill="#a0bebe66"/>':mirror(c)
 return '<g transform="translate('+(50+i%6*100)+','+(50+Math.floor(i/6)*100)+')">'+s+'</g>'}).join('')+'</svg>'
}
function plot(t,i){
 const {q,id}=t
 return '<article>'+btn('visit:'+i,mini(q)+'<span><b>'+t.title+'</b><small>'+q.total+' 灯　'+(q.echo?'輪舞':q.g.includes('M')?'月あり':'通常')+'</small><small>'+(save.gardenWins[t.tag]?'✓ 踏破済み':id?new Date(t.created).toLocaleDateString('ja-JP'):'公式問題')+'</small></span>','plot')+
 (id?'<div class="plotlinks">'+btn('share:'+i,'リンク')+(save.myGardens[id]?btn('remove:'+i,'取り下げ'):'')+'</div>':'')+'</article>'
}
async function gallery(id=0){
 const ticket=++stamp
 render('gallery',header('庭園','狐廻り')+'<div class="panel collection"><div class="flex"><h2>みんなの庭</h2>'+btn('garden','庭をつくる','glass garden')+'</div><p class="copy">気になる庭を選んで、すべての提灯を灯しましょう。自分の庭は、試遊で解いたあとに公開できます。</p><div id="publicList" aria-live="polite">庭を探しています…</div><h2>お手本の庭</h2><div class="plots" id="examples"></div><div class="flex low">'+btn('refresh','庭園を更新')+'<a href="guide/#garden">公開と取り下げ</a><a href="/contact.html">問題を報告</a></div></div>')
 shown=examples.map((q,i)=>({q,title:['小さな沢','月の水面','花の渦'][i],tag:'e'+i}))
 $('#examples').innerHTML=shown.map(plot).join('')
 try{
 const data=await requestGarden(id?'?id='+id:pages.at(-1)?'?before='+pages.at(-1):'')
 if(view!=='gallery'||ticket!==stamp)return
 let cards=''
 for(let item of data.items){
 const q=decodeGrid(item.code)
 if(!q||!Number.isSafeInteger(item.id)||item.id<1)continue
 const t={q,id:item.id,created:item.created,title:'第'+item.id+'番',tag:'g'+item.id}
 cards+=plot(t,shown.push(t)-1)
 }
 $('#publicList').innerHTML=(cards?'<div class="plots">'+cards+'</div>':'<p class="copy">'+(id?'この庭は見つかりませんでした。':'このページに投稿はありません。お手本の庭も遊べます。')+'</p>')+
 '<div class="flex low">'+(id?btn('refresh','庭園の一覧へ'):pages.length>1?btn('newer','← 新しい庭'):'<span></span>')+(data.more?btn('older:'+data.items.at(-1).id,'前の庭を見る →'):'')+'</div>'
 }catch{if(ticket===stamp&&view==='gallery')$('#publicList').innerHTML='投稿を読み込めませんでした。'+btn('refresh','再試行','glass garden')}
}
function visit(i){
 let t=shown[i],q=t.q
 if(!q.answer)q.answer=solutions(q)[0]
 if(q.answer)level(-1,{...q,custom:true,entry:t})
}
function askPublish(){
 popup('庭園に公開', '<p class="copy">この庭の配置と法則、投稿日、問題番号が全員に公開されます。正解は表示されません。取り下げに必要な鍵は、このブラウザに保存されます。サイトデータを消すと鍵も失われます。</p><div class="dactions">'+btn('dismiss','やめる','glass')+btn('publish','公開する','primary')+'</div>')
}
async function changeGarden(t){
 if(writing)return
 writing=true
 let code=gridCode(draft||stock()),id=t?.id
 let key=save.myGardens[id]||save.pending?.[code]||Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
 try{
 if(!id){
 save.pending={[code]:key}
 try{localStorage.setItem('kogi-1',JSON.stringify(save))}catch{throw Error('鍵を保存できません。ブラウザの保存設定を確認してください。')}
 }
 let rulesToCheck=rules.slice()
 popup('', '<p class="center">送信中…</p>',false)
 let r=await requestGarden('',id?{op:'remove',id,key}:{op:'publish',code,key,rules:rulesToCheck})
 if(id)delete save.myGardens[id]
 else{save.myGardens[r.id]=key;delete save.pending}
 persist()
 pages=[0];gallery()
 if(!id)share(r.id,'第'+r.id+'番を公開しました')
 }catch(e){
 popup('庭園', '<p class="copy" id="failure"></p><div class="dactions">'+btn('dismiss','戻る','primary')+'</div>')
 $('#failure').textContent=/^[ぁ-龠ァ-ヶ]/.test(e.message)?e.message:'通信を確認して、もう一度お試しください。'
 }finally{writing=false}
}
function share(id,title='庭のリンク'){
 popup(title,'<p class="copy">このURLから、庭を直接選べます。</p><textarea readonly aria-label="庭のリンク">https://pareasobi.com/kitsunemeguri/?garden='+id+'</textarea><p id="check" class="copy"></p><div class="dactions">'+btn('dismiss','閉じる','glass')+btn('copy','コピー','primary')+'</div>')
}
dlg.addEventListener('cancel',e=>{if(writing)e.preventDefault()})
function openLink(){
 let id=Number(new URLSearchParams(location.search).get('garden'))
 if(Number.isSafeInteger(id)&&id>0)gallery(id)
}
async function saveOffline(){
 try{
 const get=async f=>{const r=await fetch(f);if(!r.ok)throw Error();return r}
 const data=async f=>new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;get(f).then(r=>r.blob()).then(b=>reader.readAsDataURL(b)).catch(reject)})
 let text=await (await get('standalone.txt')).text()
 for(let [name,file] of Object.entries({ART:'forest.webp',BG:'lake.webp',MUSIC:'music.mp3',FONT:'font.ttf'}))text=text.replace('@'+name,await data(file))
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type:'text/html'}));link.download='狐廻り.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }catch{popup('保存できませんでした','通信を確認してもう一度お試しください。')}
}

home();requestAnimationFrame(drift);openLink()
})()