(()=>{'use strict';
/* In-game audio. Runway / Gamemaster Audio Pro Sound Collection. */
const soundBank=["workshop.mp3","",{"kick":[[0,0.31],[0.47,0.31]],"light":[[0.951969,0.55],[1.661969,0.55],[2.371969,0.55]],"round":[[3.081969,1.09],[4.331969,1.09],[5.581969,0.969406]],"deep":[[6.711375,1.59],[8.461375,1.59]],"crackle":[[10.211375,0.88]],"learn":[[11.251375,0.725625]],"rare":[[12.137,0.756469]],"master":[[13.053469,1.94]]}];
// Illustrations are assembled from individually interactive vector pieces.
const ink='#57311f',dark='#382421',cream='#fff2cb',gold='url(#gold)',metal='url(#steel)',wood='url(#walnut)',mint='url(#jade)',rub='url(#scarlet)',clay='url(#honey)',fur='url(#fur)',pink='url(#rose)';
const T=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const rad=a=>a*Math.PI/180, cos=a=>Math.cos(rad(a)),sin=a=>Math.sin(rad(a));
const polar=(x,y,r,a)=>[x+r*sin(a),y-r*cos(a)];
function style(f,s,w,a){return ' fill="'+f+'" stroke="'+(s||'none')+'" stroke-width="'+w+'" '+a}
function C(x,y,r,f,s=ink,w=2,a=''){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+style(f,s,w,a)+'/>'}
function E(x,y,rx,ry,f,s='',w=2,a=''){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" '+style(f,s,w,a)+'/>'}
function R(x,y,u,v,r,f,s=ink,w=2,a=''){return '<rect x="'+x+'" y="'+y+'" width="'+u+'" height="'+v+'" rx="'+r+'" '+style(f,s,w,a)+'/>'}
function P(d,f='none',s=ink,w=2,a=''){return '<path d="'+d+'" '+style(f,s,w,a)+'/>'}
const L=(x,y,X,Y,s=ink,w=2,a='')=>P('M'+x+' '+y+'L'+X+' '+Y,'none',s,w,a);
function G(x,y,v,k=1,b=0,a=''){return '<g transform="translate('+x+' '+y+') rotate('+b+') scale('+k+')" '+a+'>'+v+'</g>'}
function tx(x,y,v,n=16,f=ink,a=''){return '<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+n+'" fill="'+f+'" '+a+'>'+v+'</text>'}
const rot=(a,x,y,v)=>'<g transform="rotate('+a+' '+x+' '+y+')">'+v+'</g>';
const cls=(cl,v)=>'<g class="'+cl+'">'+v+'</g>';
function svg(body,view='0 0 360 420',extra=''){return '<svg viewBox="'+view+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" '+extra+'>'+body+'</svg>'}
const defs=(()=>{
 let cols={gold:'fff0a7 ffd466 e79a37 b15b22 f3ad38',steel:'fffdf1 d5e4df 9caaa6 687578 bfc7bd',walnut:'da9250 b46631 8f4120 602e20',jade:'b1ead3 5eb9a6 248c81 125956 164e4a',scarlet:'ffae7e f66c4f da4335 a22124 83252c',honey:'fff3bf ffd171 f3a02f d46a20',fur:'fffcdf ffebc1 f5ce91 d99b63',rose:'fff2d8 ffae9c ee7972 b94345',blue:'a8e2e6 669dc5 346497 183952',violet:'efb7da b583c1 875397 4b4166',dial:'fffef0 fff1c7 f6d3a4',black:'806450 483537 2a242c 392a26',grass:'d7e788 8fbb52 488744 2c6144',sky:'75cde1 b3ebe7 e6f7e0',lake:'70c8eb 58b8e9 4d92cb 305c8e',gloss:'ffffff fffbec fff3d9',ruby:'ffbaa7 f17a6f b53a42',lilac:'ecc7fc ba9be4 746bc8',leaf:'d7f7a6 85d778 3f9d6d',aqua:'abf8f8 53c6cd 267c9a'};
 let grad=Object.entries(cols).map(([id,colors])=>{let c=colors.split(' ');return '<linearGradient id="'+id+'" x1="0" y1="0" x2=".14" y2="1">'+T(c.length,i=>'<stop offset="'+(i/(c.length-1))+'" stop-color="#'+c[i]+'"/>')+'</linearGradient>'}).join('');
 return '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>'+grad+
 '<radialGradient id="shine"><stop stop-color="#fffcac"/><stop offset="1" stop-color="#ffdf77" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="bubble" cx=".4" cy=".4" r=".66"><stop stop-color="white" stop-opacity=".05"/><stop offset=".77" stop-color="#c2faff" stop-opacity=".09"/><stop offset=".93" stop-color="#70a5c8" stop-opacity=".44"/><stop offset="1" stop-color="#e0faff" stop-opacity=".8"/></radialGradient>'+
 '<pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse">'+R(0,0,8,8,0,'#ffe5b4','')+P('M0 2H8M2 0V8','none','#dc8064',3,'opacity=".6"')+'</pattern>'+
 '<pattern id="cloth" width="6" height="6" patternUnits="userSpaceOnUse">'+P('M0 0L6 6M-1 5L1 7M5 -1L7 1','none','#824b2b',.65,'opacity=".21"')+'</pattern>'+
 '<pattern id="mesh" width="10" height="10" patternUnits="userSpaceOnUse">'+C(2,3,2.1,'#321e1a','#cc9050',.8)+C(7,8,2.1,'#321e1a','#cc9050',.8)+'</pattern></defs></svg>'
})();
const colors=[mint,rub,'url(#blue)','url(#violet)','url(#grass)',clay],dial='url(#dial)',black='url(#black)';
const shadow=(x,y,r)=>E(x,y,r,r*.118,'#572814','',0,'opacity=".19"')+E(x,y-1,r*.7,r*.06,'#4b2312','',0,'opacity=".17"');
function screw(x,y,b=0,r=10){return G(x,y,C(0,2,11,'#674735')+C(0,0,10,metal)+P('M-6 0H6M0 -6V6','none','#4b3a32',3)+P('M-5 -5Q-2 -9 3 -7','none','white',1.5),r/10,b)}
const bolt=(x,y,r=5)=>C(x,y,r,gold,ink,1.4)+C(x-r*.3,y-r*.3,r*.32,'#fffdd5','');
const heart=(x,y,k=1,f=rub)=>G(x,y,P('M0 -6C-13 -21 -28 -3 0 15C28 -3 13 -21 0 -6Z',f,ink,1.7),k);
function flower(x,y,k=1,f=cream){return G(x,y,T(6,i=>rot(i*60,0,0,E(0,-7,4,6,f,'#9f6136',.9)))+C(0,0,4,clay,ink,1),k)}
const star=(x,y,k=1,f='#ffe289')=>G(x,y,P('M0 -13Q2 -2 10 0Q2 2 0 13Q-2 2 -10 0Q-2 -2 0 -13Z',f,'#b96a26',.9),k);
function bear(k=1){return svg(G(40,43,[-1,1].map(h=>C(h*24,-22,12,wood,ink,3)+C(h*24,-22,6,'#f8b082',ink,2)).join('')+E(0,0,33,30,'#d5894e',ink,3)+E(0,8,16,13,cream)+[-1,1].map(h=>C(h*14,-4,3.3,dark,'')+E(h*22,4,5,3,'#f9a879')).join('')+E(0,3,5,3.5,dark)+P('M0 5V9Q-4 14 -7 10M0 9Q4 14 7 10','none',dark,2),k),'0 0 80 80')}
function gear(x,y,r,n=12,tint=gold,spin=false){
 let d='M'+Array.from({length:n*4},(_,i)=>polar(0,0,r*([.85,1,1,.85][i%4]),i*90/n)).join('L')+'Z';
 let shape=P(d,tint,ink,1.8)+C(0,0,r*.66,'#784322',cream,1.5)+C(0,1,r*.59,'#472f27','')+T(6,i=>rot(i*60,0,0,R(-r*.07,-r*.67,r*.14,r*.7,1,tint,'',0)))+C(0,0,r*.29,tint,ink,1.4)+C(0,0,r*.118,black,ink,1);
 return G(x,y,P(d,'#562e21',ink,2,'transform="translate(0 3)"')+(spin?cls('spin',shape):shape))
}
function clock(l,mode='done',h=10,m=2,omit=[],spin=false,phase=0){
 const tint=[mint,rub,'url(#blue)'][l],back=mode==='back'||mode==='gear';
 let b=shadow(180,331,104)+P('M141 93V66Q143 8 180 15Q217 8 219 66V93','none',ink,10)+P('M141 93V66Q143 8 180 15Q217 8 219 66V93','none','#db9c49',5)+R(174,47,12,54,5,gold)+R(156,42,48,14,7,gold);
 for(let s of [-1,1]){
  b+=G(180+72*s,301,R(-11,-22,22,55,9,gold,ink,3)+R(-15,20,30,12,6,wood),1,-s*27);
  b+=tagPart('bell'+s,G(180+s*76,66,R(-6,10,12,58,5,gold)+C(0,-27,10,gold)+P('M-52 15Q-53 -30 0 -29Q53 -30 52 15Z',tint,ink,3.6)+P('M-39 1Q-28 -22 -7 -20','none','#ffffffa8',5)+R(-57,9,114,14,6,gold,ink,3)+P('M-47 13H28','none',cream,2),1,29*s+phase*s));
 }
 b+=C(180,198,133,'#422b26',ink,3)+C(180,192,133,tint,ink,3.5)+P('M63 148A126 126 0 0 1 203 68','none','#ffffff83',5)+C(180,192,117,gold,ink,3)+C(180,192,108,'#53332a',ink,2);
 if(back){
 b+=C(180,194,102,black,ink,2)+T(12,i=>rot(i*30,180,192,bolt(180,97,3)));
 if(mode==='back')b+=C(180,192,105,tint,ink,3)+C(180,192,96,'none','#fff9c490',1.5)+T(6,i=>R(144,163+i*10,72,6,3,'#44291d',ink,1))+bolt(180,243,11);
 return b}
 b+=C(180,194,104,dial,ink,2)+C(180,194,65,'none','#cba573',1.3)+T(60,i=>rot(i*6,180,194,L(180,96,180,i%5?100:104,i%5?'#9b7852':ink,i%5?1.3:3)))+T(12,i=>tx(180+81*sin(i*30),202-81*cos(i*30),i||12,22));
 b+=flower(180,148,.73,'#eaa255')+P('M154 150Q160 143 168 150M192 150Q200 143 206 150','none','#ba7043',1.8);
 if(mode==='done')b+=rot(150,180,194,L(180,115,180,217,'#c43c30',2.5)+C(180,127,4,rub,ink,1));
 b+=tagPart('hour',rot(h*30,180,194,P('M174 201L175 148L180 134L185 148L186 201Z',phase===100?mint:black,ink,2)))+tagPart('minute',rot(m*30,180,194,P('M176 207L177 130L180 119L183 130L184 207Z',rub,ink,1.7)))+bolt(180,194,9)+P('M89 156C101 125 132 104 157 101','none','#fff',6,'opacity=".65"');
 return b
}
function bow(x,y,k=1,tint=rub){
 return G(x,y,P('M-6 -2L-23 32L-11 29L-5 37L4 4L10 35L17 28L27 31L8 -3Z',tint)+P('M0 0Q-45 -39 -40 -3Q-46 35 0 5Q45 35 40 -3Q45 -39 0 0Z',tint,ink,2.5)+P('M-33 -11Q-29 -15 -18 -9M31 -11Q28 -15 18 -9','none','#fffae09c',4)+P('M-25 0L-10 3M25 0L10 3','none',ink,1.5)+R(-9,-9,18,23,6,tint,ink,2.4),k)
}
function buttonArt(x,y,r,f){return G(x,y,C(0,2,14,f,ink,2.2)+C(0,0,13,f,ink,1.8)+C(0,0,9,'none','#522b23',1.3)+P('M-4 -4L4 4M4 -4L-4 4','none',cream,2.8),r/14)}
function bunny(l,mode='done',placed=[],happy=false){
 let f=[fur,'url(#rose)',dial][l],tie=[rub,mint,'url(#violet)'][l];
 let b=shadow(180,345,104)+E(180,257,79,87,f,ink,3.5)+E(180,268,55,60,'url(#weave)',ink,2)+E(180,268,50,55,'none',cream,2,'stroke-dasharray="4 5"');
 for(let h of [-1,1]){
  b+=G(180+54*h,79,E(0,0,32,81,f,ink,3.3)+E(0,0,19,66,'url(#weave)','#984c32',1.8)+E(0,0,14,60,'none',cream,2,'stroke-dasharray="5 5"'),1,h*(15+(happy?5:0)));
  b+=G(180+77*h,240,E(0,0,29,58,f,ink,3.2)+E(0,22,19,23,'url(#weave)','#b57450',1.4),1,-h*(27+(happy?42:0)));
  b+=G(180+65*h,307,E(0,0,38,46,f,ink,3.4)+E(0,0,27,34,'url(#weave)','#ac6e46',1.8)+E(0,10,14,13,cream,'#a67150',1.7)+[-1,0,1].map(i=>E(13*i,-10+(i==0?-5:0),4.7,6,cream,'#a77354',1.3)).join(''),1,h*24)
 }
 b+=P('M180 71Q258 67 278 129Q309 211 180 220Q51 211 82 129Q102 67 180 71Z',f,ink,3.6)+P('M180 71Q258 67 278 129Q309 211 180 220Q51 211 82 129Q102 67 180 71Z','url(#cloth)','',0)+P('M180 75Q164 95 180 130','none','#ad7351',1.8,'stroke-dasharray="4 6"')+E(180,177,38,28,'#fff6dc');
 for(let h of [-1,1]){let x=180+43*h;b+=E(180+65*h,172,15,8,'#ec9477','',1,'opacity=".69"')+(happy?P('M'+(x-9)+' 151q9 -15 18 0','none',dark,5):E(x,149,8.5,11,black,dark,1.6)+C(x-2,145,2.7,'#fff',''))}
 b+=P('M171 163Q180 158 189 163Q191 168 180 173Q169 168 171 163',black,dark,2)+P('M180 173V179Q174 190 165 182M180 179Q186 190 195 182','none',dark,2.4)+E(177,164,3,1.6,'#ffcdac');
 if(mode==='done'||placed.includes(0))b+=bow(180,222,.88,tie);
 if(mode==='done'||placed.includes(1))b+=flower(246,98,1.6,cream);
 if(l>0&&(mode==='done'||placed.includes(2)))b+=buttonArt(180,302,13,clay);
 if(l>1&&(mode==='done'||placed.includes(3)))b+=heart(118,305,.95,rub);
 return b
}

function wheel(x,y,r,k=0,f=rub,index=-1){
 return G(x,y,C(0,3,40,black,dark,3)+C(0,0,39,gold,ink,3)+C(0,0,33,f,ink,2.3)+C(0,0,27,black,ink,2)+tagPart('spokes'+index,rot(k,0,0,T(10,i=>rot(i*36,0,0,R(-3.5,-30,7,31,2,f,ink,1.3)))))+C(0,0,12,gold,ink,2.4)+bolt(0,0,6)+P('M-29 -19A35 35 0 0 1 0 -35','none',cream,3),r/40)
}
const wheels=l=>[[[79,262,32],[155,254,40],[257,242,52]],[[67,268,26],[132,263,31],[204,258,36],[289,252,42]],[[60,269,25],[132,253,41],[217,259,35],[292,265,29]]][l];
function train(l,mode='done',placed=[],turn=0){
 let f=[mint,'url(#blue)',rub][l],trim=[rub,clay,mint][l],w=wheels(l);
 let b=shadow(180,302,156)+R(24,205,317,41,9,black,ink,3)+R(15,217,25,15,4,gold)+P('M54 158L50 118H44L38 82H104L99 118H92L89 158Z',black,ink,3.4)+R(34,76,74,15,6,gold,ink,3)+R(46,112,52,9,4,gold)+R(58,122,6,26,3,'#fff7db59','')+R(123,105,42,65,20,trim,ink,3)+R(118,127,52,10,4,gold)+R(38,137,192,85,24,f,ink,3.5)+R(41,149,175,7,3,'#fffac961','')+R(28,144,29,75,11,gold,ink,3)+R(20,154,20,55,9,black,ink,3)+C(30,174,13,gold)+C(30,174,8,cream)+R(78,137,15,84,5,gold)+R(174,137,15,84,5,gold)+R(204,72,123,152,11,f,ink,3.3)+P('M192 85Q176 46 266 46Q349 46 339 85Z',trim,ink,3.5)+R(188,75,155,15,7,gold,ink,3)+P('M203 66Q216 55 256 55','none','#fff7d990',5);
 for(let x of [219,274])b+=R(x,104,39,55,15,gold,ink,3)+R(x+5,110,29,43,11,'url(#sky)',ink,2)+P('M'+(x+8)+' 136l18 -20M'+(x+12)+' 144l18 -20','none','#fff9',3);
 b+=R(12,206,336,19,6,trim,ink,3)+L(20,211,336,211,'#fff4bd',2)+T(9,i=>bolt(27+i*38,217,3.6))+R(232,169,69,26,9,gold)+tx(266,189,'0'+(l+1),19)+flower(133,174,1.55,'#ffe6a2');
 w.forEach(([x,y,r],i)=>{b+=mode==='done'||placed.includes(i)?wheel(x,y,r,turn,trim,i):C(x,y,r-2,black,ink,3)+C(x,y,r-7,'none',cream,2,'stroke-dasharray="5 6"')+bolt(x,y,8)});
 if(mode==='done'){
  let path='M'+w.map(([x,y])=>[x,y]).join('L');
  b+=tagPart('rod',G(11*sin(turn),-11*cos(turn),P(path,'none',ink,13)+P(path,'none',metal,8)+w.map(([x,y])=>bolt(x,y)).join('')))
 }
 return b
}
const glassF=['url(#aqua)','url(#ruby)',clay,'url(#leaf)','url(#lilac)','url(#blue)',pink,mint];
const glassAngles=[[0,79,135,234,291],[5,51,129,180,242,321],[0,50,85,127,180,216,263,305]];
function glassPieces(l){
 let a=glassAngles[l];return a.map((v,i)=>{
 let end=a[i+1]||a[0]+360,mid=(v+end)/2,p=(r,a)=>polar(0,0,r,a),start=p(28,v),e=p(28,end),c=p(77,mid);
 let d='M'+start+'L'+p(111,v)+'A111 111 0 0 1 '+p(111,end)+'L'+e+'A28 28 0 0 0 '+start+'Z';
 let f=glassF[(i+2*l)%8],marq='M'+p(29,mid)+'Q'+p(77,v-5)+' '+p(108,mid)+'Q'+p(77,end+5)+' '+p(29,mid)+'Z';
 let face=P(d,f,ink,3.3)+P(marq,glassF[(i+2*l+2)%8],ink,2.8)+P('M'+p(38,mid)+'Q'+p(78,v+4)+' '+p(95,mid),'none','#fffee0a3',3)+star(...c,.68,cream);
 return {x:180+c[0],y:189+c[1],d,face:G(-c[0],-c[1],face),edge:p(113,v)}
 })
}
function glass(l,mode='done',placed=[]){
 let b=shadow(180,336,104)+P('M123 70L180 13L237 70','none',ink,6)+P('M123 70L180 13L237 70','none',gold,3)+bolt(180,14,10)+C(180,192,135,wood,ink,3.5)+C(180,189,134,gold,ink,3)+C(180,189,127,black,ink,2)+T(32,i=>rot(i*11.25,180,189,P('M180 62L189 69L180 76L171 69Z',glassF[(i%4+2*l)%8],ink,1.8)))+C(180,189,114,dial,ink,3.4);
 glassPieces(l).forEach(({x,y,d,face},i)=>{b+=(mode==='done'||placed.includes(i))?G(x,y,face):G(180,189,P(d,'#704f3e',ink,2)+P(d,'none',cream,1.5,'stroke-dasharray="3 6"'))});
 b+=C(180,189,28,gold,ink,3)+C(180,189,21,glassF[l+1],ink,2)+flower(180,189,1.38,cream);
 return b
}
const radioPalette=[rub,mint,clay];
function radio(l,back=false,meter=.39,tune=false,beat=0){
 let f=radioPalette[l];
 let b=shadow(180,304,145)+R(53,280,46,24,8,black)+R(261,280,46,24,8,black)+P('M87 127V78Q87 55 106 55H254Q273 55 273 78V127','none',ink,23)+P('M87 127V78Q87 55 106 55H254Q273 55 273 78V127','none','#c57841',16)+P('M85 94V76Q85 50 111 51H249Q267 50 270 67','none','#ffdfa8',3)+R(64,89,43,24,6,gold)+R(253,89,43,24,6,gold)+R(20,106,320,189,30,f,ink,4)+P('M29 157Q24 113 60 114H305','none','#fff6cb95',5)+R(33,121,294,154,20,gold,ink,2.7);
 if(back)return b+R(40,128,280,140,13,black,ink,2.6)+R(48,136,264,124,10,'#376f58',ink,1.7)+T(5,i=>P('M56 '+(146+i*25)+'h37l15 -12h'+(95+i*13)+'l11 12h35','none','#ffed973d',2))+[56,304].map(x=>bolt(x,144)+bolt(x,252)).join('');
 b+=R(41,129,278,138,14,dial,ink,2.2)+R(53,141,121,113,26,wood,ink,2.6)+R(55,143,117,109,24,'url(#mesh)','',0)+tagPart('cone1',C(114,197,45+beat,'none','#f9cf7894',2))+tagPart('cone2',C(114,197,39+beat,'none','#f9cf7864',1.4))+L(55,197,171,197,ink,10)+L(55,197,171,197,'#ffd879',5)+C(114,197,16,gold)+star(114,197,1,cream);
 b+=R(187,141,119,51,9,wood)+R(191,145,111,43,7,black)+T(19,i=>L(198+i*5.4,154,198+i*5.4,154+(i%3===0?13:7),cream,1.5))+L(198,172,295,172,cream,1.3)+tagPart('dialNeedle',L(198+meter*97,151,198+meter*97,183,'#ff715b',3.5));
 for(let x of [213,279])b+=tagPart(x===279?'knob':'fixedKnob',G(x,227,C(0,3,26,wood)+C(0,0,25,gold,ink,2.2)+C(0,0,19,dial)+L(0,-17,0,-6,ink,3.5),1,x===213?-23:-130+meter*260));
 return b+tagPart('led',C(246,214,5,tune?'#aaffac':f,ink,1.5))
}
function cottage(x,y,k,tint=rub){
 return G(x,y,R(-31,-14,62,51,3,dial,ink,2.2)+R(15,-42,12,32,1,wood)+P('M-39 -12L0 -51L39 -12Z',tint,ink,2.7)+P('M-39 -12L0 -51L39 -12','none',ink,11)+P('M-39 -12L0 -51L39 -12','none','#fffbee',7)+R(-8,7,16,30,7,wood)+bolt(2,23,2.6)+C(0,-23,7,clay)+[-1,1].map(h=>R(h*20-6,0,12,16,2,clay,ink,1.6)+L(h*20,1,h*20,15,ink,1)+L(h*20-6,8,h*20+6,8,ink,1)).join(''),k)
}
function tree(x,y,k,f=mint){return G(x,y,R(-4,18,8,21,3,wood)+T(3,i=>G(0,14-i*19,P('M0 -39L-31 10Q0 18 31 10Z',f,ink,2.2)+P('M0 -39L-19 -9Q-12 -5 -5 -12Q3 -4 8 -13Q13 -8 19 -9Z','#fff9e8',ink,1.6),1-i*.16)),k)}
function snowman(x,y,k,f=rub){return G(x,y,C(0,14,24,'#fffdf1')+C(0,-16,19,dial)+C(-7,-19,2.3,dark,'')+C(7,-19,2.3,dark,'')+P('M-1 -16L-16 -12L1 -11Z','#fc8537',ink,1)+R(-20,-1,40,9,4,f)+R(7,3,10,21,4,f)+R(-15,-52,30,20,4,black)+R(-22,-36,44,7,3,black)+C(-2,15,3,dark)+C(-2,26,3,dark),k)}
const snowParts=l=>[
 [[119,192,tree,1.1],[197,199,cottage,1.18],[254,220,snowman,.76]],
 [[235,165,tree,1.08],[94,201,tree,.84],[164,198,cottage,1.2],[237,234,snowman,.76]],
 [[223,162,cottage,.88],[135,158,tree,1.04],[87,212,tree,.76],[162,228,snowman,1.06],[252,217,tree,.89]]
][l].map(([x,y,fn,k],i)=>({x,y,art:fn(0,0,k,fn===tree?[mint,'url(#grass)','url(#blue)'][l]:[rub,'url(#blue)','url(#violet)'][l])}));
const waterPath=level=>'M33 '+level+'q37 -9 71 0t74 0t74 0t74 0V317H33Z';
const flakeY=(i,time)=>33+((i*43+time*(19+i%19))%263);
function globe(l,placed=null,water=1,snow=1,time=0){
 let f=[wood,'url(#blue)',mint][l],level=300-252*water,sz=snowParts(l);
 let b=shadow(180,330,119)+C(180,166,135,'url(#sky)',ink,3.5)+C(180,166,129,'none','#fffde0',2);
 b+='<svg x="45" y="31" width="270" height="270" viewBox="45 31 270 270" style="border-radius:50%;overflow:hidden"><defs><clipPath id="snowclip"><circle cx="180" cy="166" r="134"/></clipPath></defs><g clip-path="url(#snowclip)">';
 b+=P('M49 193L113 118L158 173L212 97L326 213V319H49Z','#92becb','')+P('M82 155L113 118L138 149L118 142L111 151L102 145ZM183 137L212 97L248 133L219 124L215 136L203 125Z','#fff8ea','')+E(180,278,147,82,'#f6fbef','#85b8ba',1.4);
 sz.forEach(({x,y,art},i)=>{if(!placed||placed.includes(i))b+=G(x,y,art)});
 b+=tagPart('water',P(waterPath(level),'#7ad8f558','#e4ffff',water<1?3:0));
 b+=T(Math.floor(snow*54),i=>tagPart('snow'+i,C((67*i+23)%260+54,flakeY(i,time),1.5+i%3*.77,'#fffefa','')));
 b+='</g></svg>';
 return b+C(180,166,133,'url(#bubble)','#406881',1.6)+P('M72 125A118 118 0 0 1 149 53','none','#ffffffe0',11)+P('M284 212Q297 191 296 158','none','#fffb',6)+E(68,151,5.5,10,'#fffc')+P('M87 264H273L297 316Q303 327 281 328H79Q57 327 63 316Z',f,ink,3)+R(77,258,206,18,8,gold,ink,2.7)+R(59,311,242,16,8,gold,ink,2.6)+R(113,281,134,25,9,gold)+bolt(124,293,3.7)+bolt(236,293,3.7)+star(180,294,.9,cream)+P('M137 294H161M199 294H223','none',ink,2)
}
const models=[clock,bunny,train,glass,radio,globe];
const frames=['25 0 310 350','13 -6 334 372','0 22 360 300','18 -2 324 350','-7 15 374 322','13 6 334 350'];
// Standalone vector previews share one cached URL per object and badge.
const thumbnails=[],previewDefs=defs.match(/<defs>.*<\/defs>/)[0];
function thumb(i,l,small=false){
 const slot=i*3+l,pin=book.pins[slot]||0;
 let cached=thumbnails[slot];
 if(!cached||cached.pin!==pin){
  const markup=svg(previewDefs+models[i](l)+adorn(i,l),frames[i],'style="font-family:system-ui,sans-serif;font-weight:900"');
  let url;
  if(typeof URL!=='undefined'&&URL.createObjectURL&&typeof Blob!=='undefined'){
   url=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml'}));
   if(cached)URL.revokeObjectURL(cached.url)
  }else url=smallArt(markup);
  cached=thumbnails[slot]={pin,url}
 }
 return '<img decoding="async" '+(small?'loading="lazy" ':'')+'alt="" draggable="false" src="'+cached.url+'">'
}
function pin(choice){
 if(!choice)return '';
 let fig=[null,
  flower(0,0,1.05,'#fff6da'),
  heart(0,-1,.94,rub),
  T(4,i=>rot(45+90*i,0,0,E(0,-6,5,7,'url(#grass)',ink,1.25)))+bolt(0,0,3.8),
  P('M-6 10Q-10 1 -4 -8L4 -8Q10 1 6 10Z',clay,ink,1.6)+P('M-13 -4Q0 -24 13 -4Q16 2 8 2H-8Q-16 2 -13 -4Z',rub,ink,1.5)+C(-5,-6,2.3,cream,'')+C(4,-8,2.3,cream,'')][choice];
 return C(0,1,17,wood,ink,1.6)+C(0,0,16,gold,ink,1.5)+C(0,0,13.6,'#fff4d3','#99532a',1)+fig
}
function adorn(i,l,offset=0){
 let n=book.pins[i*3+l];if(!n)return '';
 let [x,y,k]=[[180,241,.96],[180,263,1],[133,174,1.2],[180,189,1.2],[114,197,1],[180,293,.97],[281,212,.85],[180,287,.84],[113,257,.85],[182,111,.87],[180,267,.78],[180,264,.8],[144,275,.8],[270,235,1],[180,262,.74],[185,250,.74],[180,284,.8],[181,137,.8],[168,225,.88],[180,70,.92],[180,302,.83],[180,275,.8],[171,239,.9],[52,234,.94],[178,298,.82],[180,53,.84],[126,274,.79],[181,299,.78],[181,284,.9],[180,169,.87]][i];
 return G(x,y+offset,pin(n),k)
}

;
// The cabinet and the workpiece share the original paths. Only elements on
// the active mat are indexed. The map is discarded whenever a scene changes.
const tagPart=(name,markup)=>markup.replace(/^<(\w+)/,'<$1 data-part="'+name+'"');
const trans=(x,y,k=1,b=0)=>'translate('+x+' '+y+') rotate('+b+') scale('+k+')';
const rotate=(a,x,y)=>'rotate('+a+' '+x+' '+y+')';
let partsByName=Object.create(null),motionFrame=0;
function forgetFrame(){
 if(motionFrame)cancelAnimationFrame(motionFrame);
 motionFrame=0
}
// Retain the top-level objects of the current workpiece across taps and
// keyboard changes. The game only produces balanced, quoted SVG tags here.
let roots=[],sceneKey='',liveRoot=null;
const touched=new Set(),parentArt=new WeakMap();
function chunks(body){
 let result=[],p=0,depth=0,start=0;
 for(;;){
  const a=body.indexOf('<',p);
  if(a<0)break;
  const b=body.indexOf('>',a);if(b<0)return null;
  if(body.charCodeAt(a+1)===47)depth--;else if(body.charCodeAt(b-1)!==47)depth++;
  p=b+1;
  if(depth===0){result.push(body.slice(start,p));start=p}
 }
 return depth===0&&start===body.length?result:null
}
function refreshRoots(list){
 const old=new Map();
 for(const entry of roots){
  // An animated pose is not necessarily the initial pose in its markup.
  if(touched.has(entry.node))continue;
  let bucket=old.get(entry.code);
  if(!bucket)old.set(entry.code,bucket=[]);bucket.push(entry)
 }
 const pending=[],next=[];
 for(const code of list){
  let entry=old.get(code)?.pop();
  if(!entry){entry={code,node:null};pending.push(entry)}
  next.push(entry)
 }
 if(pending.length){
  const tmp=document.createElementNS('http://www.w3.org/2000/svg','svg');
  tmp.innerHTML=pending.map(e=>e.code).join('');
  if(tmp.children.length!==pending.length)return false;
  for(let i=0;i<pending.length;i++)pending[i].node=tmp.children[i]
 }
 const keep=new Set(next);
 for(const entry of roots)if(!keep.has(entry))entry.node.remove();
 let anchor=liveRoot.firstElementChild;
 for(const entry of next){
  if(anchor===entry.node)anchor=anchor.nextElementSibling;
  else liveRoot.insertBefore(entry.node,anchor)
 }
 roots=next;
 return true
}
function setScene(body){
 forgetFrame();
 // Keep the workpiece and tray in one paint pass, including the last drop.
 const fitting=tools.some(t=>t.type==='item')||!!(v.win&&s.placed.length);
 pad.classList.toggle('fitting',fitting);
 const key=id+'-'+l+'-'+s.phase;
 const list=!fitting&&document.createElementNS?chunks(body):null;
 let patched=false;
 if(list&&sceneKey===key&&liveRoot&&liveRoot===pad.firstElementChild&&roots.length===liveRoot.children.length){
  try{patched=refreshRoots(list)}catch{}
 }
 if(!patched){
  pad.innerHTML=svg(body);liveRoot=pad.firstElementChild;roots=[];
  if(list&&liveRoot&&liveRoot.children.length===list.length){
   roots=list.map((code,i)=>({code,node:liveRoot.children[i]}));sceneKey=key
  }else sceneKey=''
 }
 touched.clear();partsByName=Object.create(null);
 if(body.includes('data-part=')){
  for(const node of pad.querySelectorAll('[data-part]'))partsByName[node.dataset.part]=node
 }
}
function attr(key,name,value){
 const node=partsByName[key];
 if(node&&node.getAttribute(name)!==String(value)){
  if(liveRoot){
   let top=parentArt.get(node);
   if(!top){
    top=node;while(top.parentNode&&top.parentNode!==liveRoot)top=top.parentNode;
    parentArt.set(node,top)
   }
   touched.add(top)
  }
  node.setAttribute(name,value)
 }
}
const transform=(key,value)=>attr(key,'transform',value);
function progress(t){const el=$('status');if(el.textContent!==t)el.textContent=t}
function scheduleMotion(){
 if(motionFrame||v.win||!held)return;
 motionFrame=requestAnimationFrame(()=>{motionFrame=0;if(held&&!v.win&&stageOpen)updateMotion(held)})
}
const leadPath=(a,q)=>'M68 '+a+'C150 '+(a+24)+' '+(q.x-69)+' '+(q.y+19)+' '+q.x+' '+q.y;
function threadPath(a,b,q){return 'M'+a+' '+b+'Q'+((a+q.x)/2)+' '+(b+12)+' '+q.x+' '+q.y}
function updateMotion(h){
 const {type,i,now:p}=h;
 switch(type){
 case 'item':
  if(!h.moved)return;
  if(h.art)transform('piece',trans(p.x,p.y));
  else if(id===4){let path=leadPath(h.y,p);for(let j=0;j<3;j++)attr('lead'+j,'d',path)}
  break;
 case 'rub':
  transform('rag',trans(p.x,p.y,1,-22));
  for(const j of h.dirty){
   if(done(j)){attr('dirt'+j,'display','none');continue}
   const [x,y]=dustSpots()[j],q=s.pressure[j]||0;
   transform('dirt'+j,trans(x,y,1-q*.52,j*59));
   attr('dirt'+j,'opacity',.88-.45*q)
  }
  h.dirty.clear();progress(s.placed.length+' / '+dustSpots().length);break;
 case 'needle':
  if(s.count&&h.moved){let [x,y]=stitches[l][s.count-1];attr('thread','d',threadPath(x,y,p))}
  break;
 case 'hour':
  transform('hour',rotate(s.h*30,180,194));transform('minute',rotate(s.m*30,180,194));break;
 case 'tuner':{
  let m=s.meter,delta=Math.abs(m-stations[l][s.count]),bars=clamp(Math.round(13-27*delta),1,13);
  attr('dialNeedle','d','M'+(198+m*97)+' 151L'+(198+m*97)+' 183');
  transform('knob',trans(279,227,1,-130+m*260));attr('led','fill',delta<.04?'#aaffac':radioPalette[l]);
  transform('slider',trans(50+m*260,0));
  if(v.bars!==bars){for(let j=0;j<13;j++)attr('bar'+j,'fill',j<bars?'#8adea8':'#70564d');v.bars=bars}
  break
 }
 case 'screw':{
  let q=s.pressure[i]||0;
  transform('screw'+i,trans(h.x,h.y-5*q,(13+2*q)/10,q*380));
  attr('arc'+i,'stroke-dasharray',q*126+' 129');attr('arc'+i,'opacity',q?1:0);break
 }
 case 'pull':{
  const delta=(v.pull||0)*152;
  attr('cord','d','M319 46L319 '+(98+delta));
  attr('cordGold','d','M319 46L319 '+(98+delta));transform('grip',trans(0,delta));break
 }
 case 'fill':
  attr('water','d',waterPath(300-252*s.water));progress(Math.round(s.water*100)+' %');break;
 case 'swipe':
  transform('globe',rotate(v.tilt||0,180,300));break
 }
}
// Same poses, paths and timing as the six illustrated closing sequences.
function updateFinal(t){
 if(id>=24){animateMaple(t);return}
 if(id>=18){animateHoney(t);return}
 if(id>=12){animateWalnut(t);return}
 if(id>=6){animateSecond(t);return}
 let wave=Math.sin(t*7),dy=0;
 switch(id){
 case 0:
  for(let side of [-1,1])transform('bell'+side,trans(180+side*76,66,1,side*(29+Math.sin(t*32)*4)));
  for(let i=0;i<6;i++)transform('shine'+i,trans(180,25,1+.4*wave));break;
 case 1:{
  dy=10-Math.abs(wave)*18;
  transform('bunny',trans(0,dy));
  let happy=wave>.2;attr('up','display',happy?'inline':'none');attr('down','display',happy?'none':'inline');
  for(let i=0;i<5;i++)transform('heart'+i,trans(i%2?37:316,305-(t*70+i*84)%272,.56+.26*sin(t*99+i*37)));
  break
 }
 case 2:{
  dy=19+wave*2;const turn=t*225;
  transform('train',trans(0,dy));
  for(let i=0;i<wheels(l).length;i++)transform('spokes'+i,rotate(turn,0,0));
  transform('rod',trans(11*sin(turn),-11*cos(turn)));
  for(let i=0;i<5;i++){
   const q=(t*1.6+i*.23)%1,k='steam'+i;
   attr(k,'cx',72+q*q*102);attr(k,'cy',97-q*84);attr(k,'r',5+13*q);attr(k,'opacity',1-q)
  }
  break
 }
 case 3:
  transform('glass',rotate(wave*2,180,16));
  for(let i=0;i<7;i++)transform('shine'+i,trans(...polar(180,188,115,i*51+5),.85+sin(t*145+i*63)*.7));
  break;
 case 4:
  attr('cone1','r',45+3*wave);attr('cone2','r',39+3*wave);
  for(let i=0;i<3;i++)attr('note'+i,'y',60-((t*30+15*i)%37));
  break;
 case 5:
  transform('globe',rotate(Math.sin(t*6)*2,180,300));
  for(let i=0;i<54;i++)attr('snow'+i,'cy',flakeY(i,t*1.8));break
 }
 if(id===1||id===2)transform('badge',trans(0,dy))
}


;
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const jobs=[
 {name:'めざまし時計',names:['パン屋さんの朝','おやつの約束','夜行列車の出発'],titles:['裏ぶた','歯車','時刻合わせ'],fin:['焼きたてパンの香りに間に合った！','これでもう、焼きりんごを冷まさずにすむね。','ベルが鳴ったら、旅の始まり。']},
 {name:'うさぎのぬいぐるみ',names:['木いちご摘み','花畑の昼寝','どろんこ遠足'],titles:['しみ抜き','縫いもの','おめかし'],fin:['大切なリボン、ちゃんと残してくれたんだね。','お花のかざりが、おそろいになったよ。','次の遠足も一緒に行けるね。']},
 {name:'ブリキの汽車',names:['森の始発便','青い急行','りんご貨物線'],titles:['車輪','線路','出発の合図'],fin:['森の駅まで、出発進行！','車輪の音が遠くまで聞こえるね。','かごいっぱいのりんごを、町まで運ぼう。']},
 {name:'ステンドグラス',names:['朝日の小窓','花の礼拝堂','夕映えの食堂'],titles:['ガラス','絵合わせ','みがき'],fin:['台所の床に、虹がかかったよ。','花びらの色が、壁にゆらゆら映ってる。','晩ごはんの時間が楽しみになったよ。']},
 {name:'レトロラジオ',names:['丘の天気予報','午後の放送','港のたより'],titles:['電池','配線','選局'],fin:['明日は晴れだって。干し草を運べるぞ。','おばあちゃんのお気に入りの時間だ。','船が帰ってくるって、いま聞こえたよ！']},
 {name:'スノードーム',names:['小さな雪の家','冬の遊び場','思い出の村'],titles:['雪景色','水入れ','初雪'],fin:['この赤い屋根、ぼくの生まれた家だよ。','あの日作った雪だるまに、また会えた。','窓に明かりがつくと、帰ってきた気がする。']}
];
const key='koguma.crafts.v1';
let book={master:[],pins:{},stamps:[],work:{},last:{},fx:true,bgm:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};
let memoryOnly=false;
try{let data=JSON.parse(localStorage.getItem(key));if(data?.work&&Array.isArray(data.stamps))Object.assign(book,data)}catch{memoryOnly=true}
let lastSaved,saveTimer=0;
// One write for a burst of inputs. Milestones, pagehide, shelf changes and
// backgrounding always flush synchronously.
function queueSave(){
 if(!saveTimer)saveTimer=setTimeout(save,120)
}
function save(){
 if(saveTimer){clearTimeout(saveTimer);saveTimer=0}
 try{
  const state=JSON.stringify(book);
  if(state!==lastSaved){localStorage.setItem(key,state);lastSaved=state}
 }catch{memoryOnly=true}
}
window.addEventListener('storage',e=>{if(!e.key||e.key===key)lastSaved=undefined});
const music=new Audio();music.preload='none';music.loop=true;music.volume=.12;
let ac,clips,seq=0,fxBytes,needsFetch=false,decoding=false;
function prepareFX(){
 if(clips||decoding||!book.fx)return;
 if(!soundBank[1]){
  if(needsFetch||!document.head)return;
  needsFetch=true;
  const kit=document.createElement('script');
  kit.src='workbench-fx.js?v=1';kit.async=true;kit.fetchPriority='low';
  kit.receive=data=>{soundBank[1]=data;prepareFX()};
  kit.onload=kit.onerror=()=>{kit.remove();needsFetch=false};
  document.head.appendChild(kit);
  return
 }
 if(!fxBytes){
  const data=soundBank[1];
  if(Uint8Array.fromBase64)fxBytes=Uint8Array.fromBase64(data);
  else{
   const chars=atob(data);
   fxBytes=new Uint8Array(chars.length);
   for(let i=0;i<chars.length;i++)fxBytes[i]=chars.charCodeAt(i)
  }
 }
 if(!ac)return;
 const buffer=fxBytes.buffer;fxBytes=null;decoding=true;
 try{
  ac.decodeAudioData(buffer,b=>{clips=b;decoding=false;soundBank[1]=''},()=>{decoding=false})?.catch?.(()=>{decoding=false})
 }catch{decoding=false}
}
function audioStart(){
 if(book.bgm&&music.paused&&!document.hidden){
  if(!music.src)music.src=soundBank[0];
  music.play().catch(()=>{})
 }
 if(!book.fx)return;
 try{
  if(!ac){
   const AudioCtx=window.AudioContext||window.webkitAudioContext;
   if(!AudioCtx)return;
   ac=new AudioCtx()
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  if(!clips)prepareFX()
 }catch{}
}
function play(k='kick',volume=.26){
 if(!clips||!book.fx||document.hidden)return;
 let marks=soundBank[2][k], [start,len]=marks[seq++%marks.length], a=ac.createBufferSource(),g=ac.createGain();
 a.buffer=clips;g.gain.value=volume;a.connect(g);g.connect(ac.destination);a.start(0,start,len)
}
let id=0,l=0,s,tools=[],v={},held=null,kbd=-1,stageOpen=false,sceneText='',advice='',nextTimer,noticeTimer,anim=0,loopOn=false,desk=$('desk'),pad=$('pad');
let code=()=>id*3+l;
let spot=(x,y,r,type,i=0,data=null)=>tools.push({x,y,r,type,i,data});
let stamp=i=>book.stamps.includes(i);
function newStep(phase){return {phase,placed:[],count:0,pressure:[],rail:null,water:0,meter:.055,h:10,m:2}}
function clearTemp(){clearTimeout(hintTimer);forgetFrame();partsByName=Object.create(null);held=null;v={};kbd=-1;cancelAnimationFrame(anim);loopOn=false;clearTimeout(nextTimer);clearTimeout(noticeTimer);$('tip').className=''}
function start(i,n,again=false,extra=false){
 if(i>=24&&!masterOpen()){masterDoor();return}
 clearTemp();id=i;l=n;book.shelf=Math.floor(i/6);let b=book.work[code()];
 s=(!again&&b&&b.phase<4)?b:newStep(extra?3:0);book.work[code()]=s;book.last[id]=l;save();stageOpen=true;
 $('menu').hidden=true;desk.hidden=false;$('bg').classList.toggle('soft',true);$('badges').hidden=true;$('task').hidden=false;$('over').hidden=true;pad.removeAttribute('aria-disabled');
 header();render();pad.focus({preventScroll:true});transition();window.PareAnalytics?.start?.()
}
function header(){
 let j=jobs[id];$('job').textContent=j.names[l];$('type').textContent=j.name;
 $('tabs').innerHTML=T(3,i=>'<button data-act="level" data-n="'+i+'" aria-label="依頼'+(i+1)+'　'+j.names[i]+'" aria-pressed="'+(i===l)+'" class="'+(stamp(3*id+i)?'earned':'')+'">'+(i+1)+'</button>');
 $('steps').innerHTML=j.titles.map((x,i)=>'<span class="'+(i<s.phase?'past':i===s.phase?'current':'')+'"><b>'+(i<s.phase?'✓':i+1)+'</b>'+x+'</span>').join('');
}
let enteringUntil=0;
function transition(){
 if(pad.classList.contains('fitting')){enteringUntil=0;return}
 enteringUntil=book.motion?performance.now()+300:0;
 if(book.motion)pad.animate([{opacity:.2,transform:'translateY(9px) scale(.97)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'})}
function note(str,ms=1850){
 clearTimeout(noticeTimer);$('tip').textContent=str;$('tip').className='show';
 noticeTimer=setTimeout(()=>$('tip').className='',ms)
}
const petalArt=[],petalPool=[];
function smallArt(markup){
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup)
}
function sparkle(x,y,big=false){
 if(!book.motion)return;let b=(held&&dragBounds)||pad.getBoundingClientRect(),d=Math.min(b.width/360,b.height/420);
 let n=big?24:8;for(let i=0;i<n;i++){
 let el=petalPool.pop()||document.createElement('img');el.className='flake';el.style.left=(b.left+b.width/2+(x-180)*d)+'px';el.style.top=(b.top+b.height/2+(y-210)*d)+'px';el.alt='';el.src=petalArt[i%6]??=smallArt(svg(i%3?star(14,14,1,i%2?'#fff9b6':'#ffd15a'):flower(14,14,.82,i%2?'#ffb595':'#fff3bd'),'0 0 28 28'));
 $('effects').appendChild(el);let a=i*360/n,q=d*(big?100+Math.random()*94:23+Math.random()*38);
 let ax=q*cos(a),ay=q*sin(a);let an=el.animate([{transform:'scale(.18)',opacity:0},{transform:'translate('+ax*.7+'px,'+(ay*.7-10)+'px) scale(1)',opacity:1,offset:.52},{transform:'translate('+ax+'px,'+(ay+(big?60:20))+'px) rotate(100deg) scale(.24)',opacity:0}],{duration:(big?1050:520)+i*9,easing:'ease-out'});an.onfinish=()=>{el.remove();if(petalPool.length<36)petalPool.push(el)}
 }}
function tickAt(x,y,snd='light'){play(snd);sparkle(x,y);queueSave()}
function complete(ms=620){
 if(v.win||s.phase===4)return;
 v.win=true;held=null;kbd=-1;
 // Commit at the instant of success. A tab switch during the animation cannot lose a step.
 const pending=newStep(s.phase+1),wasOpen=masterOpen();
 if(id===4&&s.phase===2)pending.meter=s.meter;
 if(pending.phase<4) book.work[code()]=pending;
 else {if(!book.master.includes(code()))book.master.push(code());pending.meter=s.meter;delete book.work[code()];if(!stamp(code()))book.stamps.push(code())}
 if(pending.phase===4&&!wasOpen&&masterOpen())pending.openedMaple=true;
 save();if(s.phase===3)window.PareAnalytics?.complete?.();play(s.phase===3?'master':'learn',.3);
 $('instruction').textContent=['いい調子！','いい感じ！','仕上げに挑戦！','できあがり！'][s.phase];
 render();if(id===2&&s.phase===1)rolling();
 nextTimer=setTimeout(()=>{clearTemp();s=pending;
 if(s.phase===4)finish();
 else{header();render();transition()}
 },book.motion?ms:240)
}
function showPins(){
 $('badges').innerHTML='<small>仕上げの<br>バッジ</small>'+['なし','お花','ハート','四つ葉','きのこ'].map((title,n)=>'<button aria-pressed="'+((book.pins[code()]||0)===n)+'" data-act="badge" data-n="'+n+'" aria-label="'+title+'">'+(n?svg(pin(n),'-20 -20 40 40'):'なし')+'</button>').join('');
 $('explain').textContent=book.motion?'品物にさわると動くよ':'仕上げのバッジを選べるよ';
}
function revisit(a,n){
 if(a>=24&&!masterOpen()){masterDoor();return}
 clearTemp();id=a;l=n;book.shelf=Math.floor(a/6);stageOpen=true;$('menu').hidden=true;desk.hidden=false;$('bg').classList.toggle('soft',true);
 s=newStep(4);if(a===4)s.meter=stations[l].at(-1);finish();pad.focus({preventScroll:true})
}
function finish(){
 header();$('over').hidden=false;$('badges').hidden=false;showPins();$('task').hidden=true;
 $('finishText').textContent=s.openedMaple?'Master 解放！ もみじの棚で遊べるよ。':jobs[id].fin[l];$('nextJob').textContent=book.stamps.length===totalJobs?'手しごと帳を見る':s.openedMaple?'もみじの棚へ':'次の依頼へ';
 $('job').textContent='できあがり！';$('status').textContent='完成　'+book.stamps.length+' / '+totalJobs;
 render();sparkle(180,165,true);transition();animateFinal()
}
function status(t,a,prog=''){
 sceneText=t;advice=a;if(!v.win){if($('instruction').textContent!==t)$('instruction').textContent=t;progress(prog)}
}
function ring(x,y,r,col='#fff6b5',pulse=false){
 let b=C(x,y,r,'none','#794629',3)+C(x,y,r,'none',col,2.3,'stroke-dasharray="5 5"');
 return pulse?cls('breathe',b):b
}
const chip=(x,y,val,w=106)=>G(x,y,R(-w/2,-17,w,34,16,'#603826','#ffdf90',1.8)+tx(0,6,val,16,'#ffefc7'));
let sceneBase;
function render(overlayOnly=false){
 if(!stageOpen)return;
 if(!overlayOnly){tools=[];sceneBase=s.phase===4?finishedArt():id>=24?masterStage():id>=18?expertStage():s.phase===3?challenge():id>=12?walnutStage():id>=6?secondGames[id-6]():[clockGame,stitchGame,trainGame,glassGame,radioGame,snowGame][id]();}
 let body=sceneBase;
 if(kbd>=0&&tools.length){kbd%=tools.length;let q=tools[kbd];body+=C(q.x,q.y,q.r+3,'none','#fff',6)+C(q.x,q.y,q.r+3,'none','#116998',3)}
 if(v.hint&&v.hint>performance.now()&&s.phase<4&&!v.win)body+=hintMark();
 if(held?.art&&held.moved)body+=tagPart('piece',G(held.now.x,held.now.y,held.art,1,0,'class="floating"'));
 v.hasOverlay=kbd>=0||v.hint>performance.now();setScene(body)
}
function hintMark(){
 let hot=tools.find(o=>o.type==='craft'&&o.data.good)||tools.find(o=>o.type==='target'&&o.i===v.select)||tools.find(o=>o.type==='item')||tools.find(o=>o.type==='rail'&&o.data.bad)||tools.find(o=>o.type==='needle'&&o.i===s.count)||tools.find(o=>o.type==='hour'&&o.i===times[l][s.count])||tools.find(o=>o.type==='tuner'&&o.i===Math.round(stations[l][s.count]*20))||tools[0];
 if(!hot)return '';return cls('breathe',C(hot.x,hot.y,hot.r+3,'none','#fff',7)+C(hot.x,hot.y,hot.r+3,'none','#059680',4))
}
let hintTimer;
function taskHint(){
 if(v.win||s.phase===4)return;
 clearTimeout(hintTimer);
 v.hint=performance.now()+4400;note(advice,4400);render(true);
 hintTimer=setTimeout(()=>{if(v.hint&&stageOpen&&!v.win&&s.phase<4&&performance.now()>v.hint)render()},4500)
}
function done(i){return s.placed.includes(i)}
function slot(x,y,r,f=''){return C(x,y,r,'#6939224d','#82502e',1.5)+ring(x,y,r-1)+f}
// Paint the empty part as an opaque, pale imprint. Group opacity on
// nested SVGs can require a separate offscreen surface for every socket.
const imprint=new Map(Object.entries({
 gold:'#f6cd79',steel:'#c4d2cd',walnut:'#c8966a',jade:'#8fcabe',
 scarlet:'#ee9381',honey:'#ffc67a',fur:'#ffdfb0',rose:'#f8b4a9',
 blue:'#97bcdf',violet:'#c5a2d1',black:'#886758',dial:'#ffefcf',
 grass:'#acd187',leaf:'#adce88',lilac:'#c2b3dc',ruby:'#ec938a',lake:'#8ec6db',aqua:'#b3ddd8',sky:'#b6dce4'
}).map(([id,color])=>['url(#'+id+')',color]));
function guidePart(x,y,art){
 return G(x,y,art.replace(/\b(fill|stroke)="([^"]+)"/g,(m,key,c)=>{
  if(c==='none')return m;
  let pale=imprint.get(c);
  if(!pale&&/^#[\da-f]{6}$/i.test(c)){
   const tint=(i,paper)=>Math.round(parseInt(c.slice(i,i+2),16)*.48+paper*.52);
   pale='rgb('+tint(1,255)+','+tint(3,230)+','+tint(5,184)+')'
  }
  return key+'="'+(pale||(key==='stroke'?'#a36b42':'#ffeabd'))+'"'
 }))
}
function parts(items,body,text,hint,scale=.81){
 let n=items.length;
 status(text,hint,s.placed.length+' / '+n);
 let multi=n>=6,cols=multi?Math.ceil(n/2):n,span=Math.min(315/cols,103),top=multi?292:340;
 body+=R(9,top,342,412-top,18,wood,ink,2.2)+R(15,top+5,330,401-top,14,'#593322','#ffce89',1.3)+R(19,top+9,322,393-top,11,'#6f4532','#3b271a',1.8);
 items.forEach((o,i)=>{
 if(done(i))return;let slotIndex=s.tray?.[i]??i,index=(n-1-slotIndex+Math.floor(n/3)+l)%n,j=index%cols,row=Math.floor(index/cols);
 let y=multi?323+row*55:375,x=180+span*(j-(cols-1)/2);
 let r=Math.min(30,span*.43,multi?24:29);
 spot(o.x,o.y,o.r||39,'target',i);
 if(v.select===i){body+=ring(x,y,r+2,'#ffe977',true);if(id<18)body+=ring(o.x,o.y,(o.r||34)*.82,'#ffef8e',true)}
 else body+=E(x,y+5,r,r*.7,'#352117','',1,'opacity=".56"');
 let a=o.art;spot(x,y,Math.min(38,span*.49,multi?27:36),'item',i,{art:a,label:o.label});
 if(!(held?.moved&&held.i===i))body+=G(x,y,a,o.k||scale);
 if(o.label&&!(held?.moved&&held.i===i))body+=G(x+r*.68,y+r*.52,C(0,0,11,'#fff4ca',ink,1.6)+tx(0,5,o.label,14));
 });
 return body
}
function connect(items,text,hint,art,thread){
 let total=items.length;status(text,hint,s.count+' / '+total);
 let pts=items.slice(0,s.count);
 if(pts.length>1)art+=P('M'+pts.join('L'),'none',ink,6)+P('M'+pts.join('L'),'none',thread,3.6);
 if(held?.type==='needle'&&s.count&&!v.win){
  let [a,b]=pts.at(-1);
  art+=tagPart('thread',P(held.moved?threadPath(a,b,held.now):'M'+a+' '+b,'none',thread,3))
 }
 items.forEach(([x,y],i)=>{
 if(i<s.count)art+=bolt(x,y,5);
 else{let now=i===s.count;art+=C(x,y,now?13:9,now?'#ffe883':cream,ink,2)+tx(x,y+(now?5:4),i+1,now?14:11);if(now){art+=ring(x,y,18,'#fffdcf',true);spot(x,y,25,'needle',i)}}
 });return art
}
const times=[[3,0],[8,4],[1,9]];
function screwList(){return Array.from({length:3+l},(_,i)=>polar(180,192,78,360*i/(3+l)))}
const gears=[[[141,175,47],[218,167,37],[193,226,32]],[[135,158,39],[208,150,40],[225,221,37],[152,226,40]],[[177,140,43],[240,182,36],[207,235,31],[148,240,31],[124,184,32]]];
function clockGame(){
 let p=s.phase;if(!p){
 let b=clock(l,'back'),list=screwList();status('ねじを長押しして外そう','ねじを押し続けるか、同じねじを3回タップしよう。',s.placed.length+' / '+list.length);
 list.forEach(([x,y],i)=>{
 let q=Math.min(1,s.pressure[i]||0);b+=C(x,y,12,black,ink,2);if(done(i))return;
 b+=ring(x,y,20)+tagPart('screw'+i,screw(x,y-5*q,q*380,13+2*q));
 b+=tagPart('arc'+i,C(x,y,20,'none','#ffce3f',5,'opacity="'+(q?1:0)+'" stroke-dasharray="'+q*126+' 129" transform="rotate(-90 '+x+' '+y+')"'));spot(x,y,33,'screw',i)
 });return b+chip(180,374,'長押しで くるくる',170)
 }
 if(p===1){
 let b=clock(l,'gear'),pieces=gears[l].map(([x,y,r],i)=>{
 let c=1+gears[l].filter((g,j)=>g[2]<r||g[2]===r&&j<i).length;
 b+=done(i)?gear(x,y,r,Math.floor(r/3),gold,!!v.win):slot(x,y,r-1,tx(x,y+6,c,19,cream));
 return {x,y,r:r+3,label:c,art:gear(0,0,r,Math.floor(r/3)),k:Math.min(.83,29/r)}
 });
 return parts(pieces,b,'歯車を同じ番号の軸へ','下の歯車を運ぼう。選んでから同じ番号を押しても置けるよ。')
 }
 let [hour,min]=times[l],str=hour+'時'+(min?min*5+'分':'ちょうど'),m=s.count===0?'短い針を '+hour+' に合わせよう':'赤い針を '+(min||12)+' に合わせよう';
 status(m,'文字盤の数字を押すか、時計の中心から針を動かして離そう。',s.count+' / 2');
 let b=clock(l,'edit',s.h+(s.count===2?s.m/12:0),s.m);
 for(let i=0;i<12;i++){let [x,y]=polar(180,194,81,i*30);spot(x,y,25,'hour',i);if(i===[hour,min][s.count])b+=ring(x,y,18,'#f29331',true)}
 return b+chip(180,374,'目標　'+str,200)
}
const dustSets=[[[127,118],[241,170],[113,288],[242,300],[181,254],[215,68],[76,249]],[[113,127],[226,124],[173,247],[254,217],[118,209],[177,160],[185,286]]].map(a=>[a.slice(0,4),a.slice(0,5),a]);
function dustSpots(){return dustSets[id===1?0:1][l]}
function clean(b){
 let points=dustSpots();
 status(id===1?'しみを指でこすって落とそう':'ガラスのくもりをふき取ろう','汚れているところを何度かなぞろう。軽く3回押してもきれいになるよ。',s.placed.length+' / '+points.length);
 points.forEach(([x,y],i)=>{
 if(done(i))return;let q=s.pressure[i]||0,fill=id===1?'#875934':'#f7e9c7';
 b+=tagPart('dirt'+i,G(x,y,T(17,j=>C(17*sin(j*143)*(1+j%4*.14),16*cos(j*135),j%4+5,fill,'',0,'opacity=".50"'))+E(0,0,22,19,fill,'',0,'opacity=".86"')+P('M-13 -8q8 -7 21 -2M-10 -1L4 1','none',id===1?'#47231563':'#fff',3),1-q*.52,i*59,'opacity="'+(.88-.45*q)+'"'));
 spot(x,y,35,'rub',i)
 });
 if(held?.type==='rub')b+=tagPart('rag',G(held.now.x,held.now.y,R(-30,-22,60,46,10,'url(#weave)',ink,2)+R(-24,-17,48,35,8,'none',cream,2,'stroke-dasharray="4 3"')+C(-26,-21,6,'#fffce8','#9fc6c3',1.3)+C(-16,-28,5,'#fffce8','#9fc6c3',1.3)+star(26,-23,.8),1,-22));
 return b
}
const stitches=[[[125,102],[147,83],[166,106],[188,85],[209,103]],[[131,231],[158,247],[133,264],[160,282],[133,301],[160,320]],[[102,130],[129,108],[156,127],[182,102],[205,124],[228,101],[253,122]]];
function stitchGame(){
 let b=bunny(l,'edit',s.phase===2?s.placed:[]);
 if(!s.phase)return clean(b);
 if(s.phase===1){
 let pts=stitches[l];
 b+=P('M'+pts.join('L'),'none','#88533c',2.8,'stroke-dasharray="4 6"');
 return connect(pts,'番号順に糸を通そう','光る穴を順になぞろう。ひとつずつ押しても縫えるよ。',b,'#f2735a')
 }
 let pieces=[[180,222,bow(0,0,.88,[rub,mint,'url(#violet)'][l])],[246,98,flower(0,0,1.6,cream)],[180,302,buttonArt(0,0,13,clay)],[118,305,heart(0,0,.95,rub)]].slice(0,2+l).map(([x,y,art],i)=>{
 y=y*.92;if(!done(i))b+=guidePart(x,y/.92,art)+ring(x,y/.92,i===0?30:23);
 return {x,y,art,r:35,k:i>=2?1.4:.82}
 });
 return parts(pieces,G(14,0,b,.92),'かざりをもとの場所に戻そう','リボンは首もと、お花は耳。かざりを押すと置く場所が光るよ。')
}

const paths=[[0,1,2,5,4,3,6,7,8],[0,4,8,9,5,1,2,6,10,11,7,3],[0,1,5,4,8,12,13,9,10,14,15,11,7,6,2,3]];
function trackData(){
 let order=paths[l],n=order.length,cols=l?4:3,rows=n/cols,d=286/cols;
 if(!s.rail)s.rail=Array.from({length:n},(_,i)=>(i*5+1+l)%4);
 let center=i=>[180+(i%cols-(cols-1)/2)*d,209+(Math.floor(i/cols)-(rows-1)/2)*d];
 let dir=(i,j)=>j-i===1?1:j-i===-1?3:j>i?2:0;
 let tiles=order.map((i,k)=>{
 let a=k?dir(i,order[k-1]):3,b=k<n-1?dir(i,order[k+1]):1,st=(a+2)%4===b,angle=s.rail[i];
 let ends=[(a+angle)%4,(b+angle)%4];
 return {i,c:center(i),ends,bad:angle%(st?2:4)!==0,st,base:((b+4-a)%4===1||st)?a:b,angle}
 });
 let list=[],i=0,inlet=3,t;
 while(list.length<n&&(t=tiles.find(o=>o.i===i))&&t.ends.includes(inlet)&&!list.includes(i)){
  list.push(i);let out=t.ends.find(v=>v!==inlet);inlet=(out+2)%4;
  if((i%cols===0&&out===3)||(i%cols===cols-1&&out===1)){i=i===order[n-1]&&out===1?-5:-1;break}i+=[-cols,1,cols,-1][out]
 }
 return {tiles,d,list,ok:i===-5&&list.length===n}
}
function tracks(){
 let {tiles,d,list,ok}=trackData(),first=tiles[0].c[1],last=tiles.at(-1).c[1];
 status('線路をタップで回して全てつなごう','左の汽車から右の旗まで、すべてのマスを通ろう。つながった線路は緑になるよ。',list.length+' / '+tiles.length);
 let b=R(29,first-8,16,16,2,wood)+R(315,last-8,15,16,2,wood)+G(20,first,P('M-14 -7H0V-13L16 0L0 13V7H-14Z',mint,ink,2))+G(337,last,L(-5,12,-5,-22,ink,4)+P('M-5 -22L15 -15L-5 -7Z',rub));
 tiles.forEach(o=>{
 let [x,y]=o.c,h=d/2,filled=list.includes(o.i),path=o.st?'M0 -47V47':'M0 -47Q0 0 47 0';
 let rails=P(path,'none','#673b29',32,'stroke-dasharray="6 7"')+P(path,'none','#d59c58',29,'stroke-dasharray="4 9"')+P(path,'none',ink,21)+P(path,'none',filled?'#ffe370':'#e1e6df',17)+P(path,'none',filled?'#499269':'#885338',10);
 b+=R(x-h+1,y-h+2,d-2,d-2,9,'#62391c',ink,1.6)+R(x-h+1,y-h-1,d-2,d-3,9,filled?'#81bd85':'#ecc387',ink,1.6)+bolt(x-h+10,y-h+8,2.7)+G(x,y,rails,d/94,(o.base+o.angle)*90,'stroke-linecap="butt"');
 spot(x,y,d*.51,'rail',o.i,o);
 });
 v.route=[[22,first],...tiles.map(t=>t.c),[338,last]];
 b+=tagPart('runner','<g transform="'+railPose(v.run||0)+'"><g transform="translate(22 -22) scale(-.12 .12)">'+train(l)+'</g></g>');
 return b+chip(180,28,'全てのマスを通ろう',180)
}
function railPose(position){
 let route=v.route,u=clamp(position,0,route.length-1.01),k=Math.floor(u);
 let [x,y]=route[k],[X,Y]=route[k+1],a=Math.atan2(Y-y,X-x)*180/Math.PI;
 return trans(x+(X-x)*(u-k),y+(Y-y)*(u-k),1,a)
}
function rolling(){
 let start=performance.now();function frame(t){
 if(!stageOpen||!v.win||s.phase!==1||id!==2)return;
 v.run=(t-start)/155;transform('runner',railPose(v.run));
 if(v.run<v.route.length-1)anim=requestAnimationFrame(frame)
 }if(book.motion)anim=requestAnimationFrame(frame)
}
function trainGame(){
 if(!s.phase){
 let w=wheels(l),pieces=w.map(([x,y,r],i)=>{
 let rank=w.filter(o=>o[2]<r).length+1;
 return {x,y,r:r+4,label:rank,art:wheel(0,0,r,0,[rub,clay,mint][l]),k:Math.min(1,30/r)}});
 let b=train(l,'edit',s.placed)+T(w.length,i=>done(i)?'':C(w[i][0],w[i][1],12,cream)+tx(w[i][0],w[i][1]+5,pieces[i].label,15));
 return parts(pieces,b,'同じ番号の車輪をはめよう','車輪と軸の番号を合わせよう。大きい車輪ほど番号が大きいよ。')
 }
 if(s.phase===1)return tracks();
 let q=v.pull||0;status('赤い取っ手を下へ引いて出発！','赤い取っ手を下まで引こう。長押しでも引けるよ。',s.count+' / '+(1+l));
 let b=G(0,8,train(l,'done',[],s.count*46))+bolt(319,40,9)+tagPart('cord',L(319,46,319,98+q*152,ink,7))+tagPart('cordGold',L(319,46,319,98+q*152,'#ffe3a4',3))+tagPart('grip',G(0,q*152,R(290,88,58,26,12,rub,ink,3)+L(301,95,337,95,'#ffb993',3)));
 spot(319,101+q*152,37,'pull');
 return b+chip(180,365,s.count>=l+1?'出発進行！':'あと '+(l+1-s.count)+' 回',145)
}
function glassGame(){
 let pieces=glassPieces(l),multi=pieces.length>=6,k=multi?.83:.95,dx=180*(1-k),dy=multi?-3:-1;
 if(!s.phase){
 let b=glass(l,'edit',s.placed);
 pieces=pieces.map(({x,y,face},i)=>{
 if(!done(i))b+=C(x,y,12,'#fff8d9',ink,1.5)+tx(x,y+5,i+1,14);
 return {x:dx+x*k,y:dy+y*k,r:31,label:i+1,art:face,k:multi?.40:.43}
 });
 return parts(pieces,G(dx,dy,b,k),'色ガラスを同じ番号の枠へ','形と番号を見比べてみよう。下のガラスを押してから枠を押しても入るよ。')
 }
 if(s.phase===1)return flowerLock();
 return clean(glass(l))
}
const stations=[[.65],[.35,.8],[.75,.25,.55]];
const wireSets=[[1,0],[2,0,1],[2,3,1,0]],wireColors=['#ef6349','#7ed9f4','#ffd666','#a7d974'],marks=['●','▲','■','◆'];
function radioGame(){
 if(!s.phase)return batteryPuzzle();
 if(s.phase===1){
 let map=wireSets[l],n=map.length,b=G(63,-14,radio(l,true),.65)+R(21,173,318,228,21,wood,ink,3)+R(30,182,300,209,17,'#376750',ink,2.4);
 const yy=i=>286+(i-(n-1)/2)*48;
 status('同じ印の端子どうしをつなごう','左の端子から同じ印の右の端子まで線を引こう。順に押してもつながるよ。',s.placed.length+' / '+n);
 b+=T(9,i=>P('M39 '+(197+i*21)+'h80l11 -10h75l24 15h84','none','#f3dc862e',1.8));
 map.forEach((j,i)=>{if(done(i)||v.select===i&&held?.moved){
 let a=yy(i),q=done(i)?{x:292,y:yy(j)}:held.now;
 let path=leadPath(a,q);
 const cable=(d,j)=>done(i)?d:tagPart('lead'+j,d);
 b+=cable(P(path,'none',ink,13),0)+cable(P(path,'none',wireColors[i],8),1)+cable(P(path,'none','#fff8',1.5),2)
 }});
 map.forEach((j,i)=>{for(let [x,y] of [[68,yy(i)],[292,yy(j)]]){
 b+=C(x,y,21,gold,ink,2)+C(x,y,16,wireColors[i],ink,2)+tx(x,y+6,done(i)?'✓':marks[i],17,dark);
 if(!done(i)){spot(x,y,27,x===68?'item':'target',i);if(v.select===i&&x===68)b+=ring(x,y,24,'#fff7c9',true)}
 }});
 return b
 }
 let n=stations[l],goal=n[Math.min(s.count,n.length-1)],delta=Math.abs(s.meter-goal),bars=clamp(Math.round(13-27*delta),1,13);
 status('赤い針を動かして緑の帯で離そう','下のつまみを左右に動かそう。緑の帯を直接押しても受信できるよ。',s.count+' / '+n.length);
 let b=G(0,-12,radio(l,false,s.meter,delta<.04))+R(22,304,316,98,16,wood,ink,2.4)+R(30,311,300,82,12,black)+R(50+goal*260-12,320,24,55,7,'#69cb9b','')+T(21,i=>L(50+i*13,324,50+i*13,324+(i%5?7:15),cream,1.6))+L(50,352,310,352,'#f6d697',3)+T(13,i=>tagPart('bar'+i,R(59+i*19,384-i*.86,13,3+i*.86,2,i<bars?'#8adea8':'#70564d','')))+tagPart('slider',G(50+s.meter*260,0,L(0,319,0,361,'#ff6246',4)+C(0,355,12,rub)+bolt(0,355,5)));
 v.bars=bars;
 for(let i=0;i<=20;i++)spot(50+i*13,350,26,'tuner',i);
 return b
}
const fillTargets=[.78,.87,.93];
function snowGame(){
 if(!s.phase){
 let partsList=snowParts(l),b=globe(l,s.placed,0,0);
 partsList.forEach(({x,y,art},i)=>{if(!done(i))b+=guidePart(x,y,art)+C(x,y,12,cream)+tx(x,y+5,i+1,14)});
 return parts(partsList.map(({x,y,art},i)=>({x,y,art,r:36,k:.5,label:i+1})),b,'雪の上に小さな村を作ろう','下のミニチュアを同じ番号のところに運ぼう。')
 }
 if(s.phase===1){
 let q=s.water,goal=fillTargets[l],y=300-252*goal,band=waterTolerance()*252;
 status('水を入れて緑の帯で離そう','下のボタンを長押し。少しずつ足してもいいよ。入れすぎたら少し戻るよ。',Math.round(q*100)+' %');
 let b=globe(l,null,q,0)+R(39,y-band,282,band*2,8,'#38a97838','#267650',1.8,'stroke-dasharray="6 5"')+P('M19 '+(y-9)+'l17 9l-17 9Z',mint)+R(78,345,204,59,24,wood,ink,2.6)+R(78,341+(held?5:0),204,54,24,mint,ink,2.6)+tx(180,376+(held?4:0),'長押しで注ぐ',19,cream);
 spot(180,370,43,'fill');return b
 }
 let n=4+l*2;
 status('ドームを左右に往復させよう','ドームに触れたまま左右に大きく動かそう。左右の丸を交互に押しても振れるよ。',s.count+' / '+n);
 let a=(v.tilt||0);
 let b=tagPart('globe',rot(a,180,300,globe(l,null,1,s.count/n,(v.time||0))))+L(85,370,275,370,'#ac7148',5);
 for(let i=0;i<2;i++){let x=85+190*i;b+=C(x,370,23,s.count%2===i?mint:wood)+tx(x,377,i?'右':'左',18,cream);spot(x,370,35,'shake',i)}
 return b
}
function waterTolerance(){return [.074,.06,.05][l]}

let dragBounds=null;
window.addEventListener('resize',()=>{dragBounds=null});
function point(e){
 // While the workpiece fades in, its transform is still changing.
 if(enteringUntil){dragBounds=null;if(performance.now()>=enteringUntil)enteringUntil=0}
 let r=dragBounds||(dragBounds=pad.getBoundingClientRect()),d=Math.min(r.width/360,r.height/420);return {x:(e.clientX-r.left-r.width/2)/d+180,y:(e.clientY-r.top-r.height/2)/d+210}}
function closest(p,type,extra=0){
 return tools.filter(o=>(!type||o.type===type)&&(dist(o,p)<=o.r+extra||o.type==='rail'&&Math.max(Math.abs(p.x-o.x),Math.abs(p.y-o.y))<o.r)).sort((a,b)=>dist(a,p)-dist(b,p))[0]
}
function inColumn(o,p){
 const [w,top,bottom]=o.data.box;
 return Math.abs(o.x-p.x)<=w&&p.y>=top&&p.y<=bottom
}
function targetAt(p){
 let o=tools.find(o=>o.data?.box&&inColumn(o,p))||closest(p);
 if(s.phase===3)return o;
 if(id===0&&s.phase===2&&dist(p,{x:180,y:194})<137)return {x:p.x,y:p.y,type:'hour',i:0};
 if((id===1&&s.phase===0||id===3&&s.phase===2)&&p.y<355)return o||{x:p.x,y:p.y,type:'rub'};
 if(id===3&&s.phase===1){
 let radius=dist(p,{x:180,y:189});
 return closest(p,'rosette',3)||tools.find(z=>radius>=z.data.ri&&radius<=z.data.r)
 }
 if(id===4&&s.phase===0&&p.y>102&&p.y<291)return tools.find(z=>Math.abs(p.x-z.x)<30);
 if(id===1&&s.phase===1)return o||{x:p.x,y:p.y,type:'needle'};
 if(id===4&&s.phase===2&&p.y>=290&&p.y<418)return {x:p.x,y:p.y,type:'tuner'};
 if(id===5&&s.phase===1&&p.y>330&&Math.abs(p.x-180)<114)return tools[0];
 if(id===5&&s.phase===2&&!o&&p.y<347)return {x:p.x,y:p.y,type:'swipe'};
 return o
}
function fitsPart(i){
 if(i===v.select)return true;
 const item=k=>tools.find(o=>o.type==='item'&&o.i===k)?.data;
 const a=item(v.select),b=item(i);
 if(!a?.art||a.art!==b?.art||a.label!==b.label)return false;
 // Two indistinguishable pieces can trade places. Leave the untouched
 // one in its original tray position, even if the game is reopened.
 s.tray??={};
 s.tray[v.select]=s.tray[i]??i;
 return true
}
function fixPart(i){
 if(i===undefined||done(i))return;
 let t=tools.find(o=>o.type==='target'&&o.i===i);if(!t)return;
 let last=tools.filter(o=>o.type==='item').length===1;
 v.select=null;s.placed.push(i);tickAt(t.x,t.y,'light');
 if(last)complete()
}
function applyRub(p,strength){
 let changed=false;
 dustSpots().forEach(([x,y],i)=>{
 if(done(i)||Math.hypot(x-p.x,y-p.y)>38)return;
 s.pressure[i]=(s.pressure[i]||0)+strength;held?.dirty?.add(i);changed=true;
 if(s.pressure[i]>=.99){s.placed.push(i);tickAt(x,y)}
 });if(s.placed.length===dustSpots().length)complete();return changed
}
function sew(p){
 let t=tools.find(o=>o.type==='needle'&&o.i===s.count);
 if(!t||dist(p,t)>t.r)return;
 s.count++;tickAt(t.x,t.y,'kick');render();
 if(!tools.some(o=>o.type==='needle'))complete()
}
function shake(i){
 if(s.count%2!==i||v.win)return;
 s.count++;v.tilt=i?6:-6;v.time=(v.time||0)+1.5;tickAt(i?265:95,139,'kick');
 if(s.count>=4+2*l){v.tilt=0;complete(690)}
}
function changeAngle(p){
 let x=p.x-180,y=p.y-194;
 if(Math.hypot(x,y)<31)return;
 let a=(Math.round(Math.atan2(x,-y)*6/Math.PI)+12)%12;
 if(held)held.angle=a;
 s[s.count?'m':'h']=a
}
function holdStep(q){
 if(!held||v.win)return;
 let {type,i,x,y}=held;
 if(type==='screw'){
 s.pressure[i]=(s.pressure[i]||0)+q/545;
 if(s.pressure[i]>=1){held=null;s.placed.push(i);tickAt(x,y);if(s.placed.length===3+l)complete(520)}
 }
 if(type==='pull'){
 v.pull=Math.min(1,(v.pull||0)+q/695);
 if(v.pull===1){held=null;s.count++;v.pull=0;tickAt(76,86,'round');if(s.count>=l+1)complete()}
 }
 if(type==='fill'){
 s.water=clamp(s.water+q/(2400-l*240),0,1);
 if(s.water>fillTargets[l]+waterTolerance()){s.water=fillTargets[l]-.22;held=null;note('少し水を戻したよ。もうひと息！');save()}
 }
}
function pump(){
 if(loopOn)return;loopOn=true;let last=performance.now();
 function frame(t){if(!held||!stageOpen||v.win){loopOn=false;return}
 if(t-last>21){
   holdStep(Math.min(t-last,64));last=t;
   if(!held||v.win){loopOn=false;if(!v.win)render();return}
   updateMotion(held)
  }
  anim=requestAnimationFrame(frame)}
 anim=requestAnimationFrame(frame)
}
function press(o,p,pointer=-1){
 if(!stageOpen||s.phase===4||v.win||held)return;
 if(!o){v.select=null;render();return}
 if($('tip').className==='show')$('tip').className='';
 v.hint=0;held={...o,origin:p,now:p,pointer,start:performance.now(),travel:0,art:o.data?.art};let i=o.i;
 switch(o.type){
 case 'item':v.select=i;play('kick',.18);break;
 case 'screw':case 'pull':case 'fill':pump();break;
 case 'crank':turnCrank(p);return;
 case 'rub':held.dirty=new Set();applyRub(p,.34);break;
 case 'needle':sew(p);if(v.win||partsByName.thread)return;break;
 case 'hour':changeAngle(p);break;
 case 'tuner':s.meter=clamp((p.x-50)/260,0,1);break;
 case 'swipe':held.pivot=p.x;break;
 }
 if(v.win)return;
 if(['craft','rail','battery','rosette','shake','screw','pull','swipe'].includes(o.type)&&!v.hasOverlay)return;
 render()
}
function drag(p){
 let h=held;if(!h||v.win)return;
 let len=dist(h.now,p);if(len<.2)return;
 let firstMove=!h.moved,previousCount=s.count,prev=h.now;h.travel+=len;h.now=p;if(dist(p,h.origin)>6)h.moved=true;
 if(h.type==='rub'||h.type==='needle'||h.type==='crank'){
 let n=Math.ceil(len/8);
 for(let j=1;j<=n&&!v.win;j++){
 let pt={x:prev.x+(p.x-prev.x)*j/n,y:prev.y+(p.y-prev.y)*j/n};
 if(h.type==='rub')applyRub(pt,len/n/98);else if(h.type==='crank')turnCrank(pt);else sew(pt)
 }
 }
 if(h.type==='pull'){v.pull=clamp((p.y-h.origin.y)/146,0,1);holdStep(0)}
 if(h.type==='hour')changeAngle(p);
 if(h.type==='tuner')s.meter=clamp((p.x-50)/260,0,1);
 if(h.type==='swipe'){
 let goal=s.count%2===0?-1:1;
 if((p.x-h.pivot)*goal>=59){shake(s.count%2);h.pivot=p.x}
 else if((p.x-h.pivot)*goal<0)h.pivot=p.x;
 if(!v.win)v.tilt=clamp((p.x-180)/17,-7,7)
 }
 if(v.win)return;
 if(!held||(firstMove&&h.moved&&h.type==='item')||(h.type==='swipe'&&s.count!==previousCount)){render();return}
 if(h.type==='item'||h.type==='rub'||h.type==='needle'||h.type==='hour'||h.type==='tuner'||h.type==='swipe'||h.type==='pull')scheduleMotion()
}
function release(p,cancel=false){
 let h=held;if(!h||v.win)return;
 if(!cancel&&dist(h.now,p)>1)drag(p);if(!held||v.win)return;
 let {type,i}=h;
 if(!cancel&&type==='screw'&&performance.now()-h.start<180){
 s.pressure[i]=Math.max(s.pressure[i]||0,(h.initial||0)+.337);holdStep(0)
 }
 if(!held||v.win){if(!v.win)render();return}
 held=null;forgetFrame();
 if(loopOn){cancelAnimationFrame(anim);loopOn=false}
 if(!cancel)switch(type){
 case 'craft':pressCraft(h);break;
 case 'crank':return;
 case 'item':case 'target': {
 let target=closest(p,'target',h.moved?9:0);
 if(v.select!=null&&target){
 if(fitsPart(target.i))fixPart(target.i);
 else {note(id===4&&s.phase===1?'同じ印を探してみよう':'もう一度、置く場所を見てみよう');v.select=null}
 }else if(h.moved)v.select=null;
 else if(type==='target'&&v.select==null)note(id===4&&s.phase===1?'左の端子から始めよう':'まず下のトレーから選んでね');
 break}
 case 'hour':{
 if(h.angle===undefined)break;
 if(h.angle===times[l][s.count]){s.count++;tickAt(p.x,p.y);if(s.count===2)complete(820)}
 else note(s.count?'長い針を光る数字に合わせよう':'短い針を光る数字に合わせよう');
 break}
 case 'battery':{
 s.cells[i]=i%2;tickAt(h.x,h.y);
 if(s.cells.every((x,i)=>x===i%2))complete();
 break}
 case 'rosette':{
 s.rings[i]=(s.rings[i]+1)%[6,6,8][l];
 if(!s.rings[i])tickAt(180,189-(h.data.r+h.data.ri)/2);
 else play('kick');
 if(s.rings.every(x=>x===0))complete();
 break}
 case 'rail':{
 if(h.moved&&dist(p,h)>h.r)break;
 s.rail[i]=(s.rail[i]+1)%4;play();if(trackData().ok)complete((paths[l].length+1)*155+310);break}
 case 'pull':v.pull=0;note('下まで引くか、長押ししてね');break;
 case 'shake':shake(i);break;
 case 'swipe':v.tilt=0;break;
 case 'tuner':{
 let goal=stations[l][s.count];
 if(Math.abs(s.meter-goal)<.052){
 s.meter=goal;s.count++;tickAt(180,196,'rare');if(s.count===stations[l].length)complete(880)
 }else note('針の先を緑の帯の中に合わせよう');
 break}
 case 'fill':{
 if(performance.now()-h.start<160)s.water=clamp(Math.max(s.water,h.before+.035),0,1);
 let g=fillTargets[l],diff=s.water-g;
 if(Math.abs(diff)<=waterTolerance()+.001){tickAt(180,90);complete(720)}
 else if(diff>0){s.water=g-.18;note('少し戻したよ。もう一度注ごう')}
 break}
 }
 if(cancel){v.select=null;v.pull=0;v.tilt=0}
 if(v.win)return;
 if(!cancel&&type==='item'&&!h.moved)return;
 queueSave();render()
}
function begin(o,p,pointer){
 let initial=s.pressure[o?.i]||0,before=s.water;press(o,p,pointer);if(held){held.initial=initial;held.before=before}
}
function playAgain(){if(s.phase!==4)return;play('rare');sparkle(180,158,true);animateFinal()}
pad.onpointerdown=e=>{
 if(held||v.win||e.button>0)return;e.preventDefault();pad.focus({preventScroll:true});audioStart();if(s.phase===4){playAgain();return}
 kbd=-1;dragBounds=null;pad.setPointerCapture(e.pointerId);let p=point(e);begin(targetAt(p),p,e.pointerId)
};
pad.onpointermove=e=>{if(e.pointerId===held?.pointer)drag(point(e))};
pad.onpointerup=e=>{if(e.pointerId===held?.pointer)release(point(e))};
pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===held?.pointer)release(held.now,true)};
pad.onkeydown=e=>{
 if(v.win)return;
 if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();if(!tools.length||held)return;
 kbd=kbd<0?0:(kbd+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+tools.length)%tools.length;render(true);return}
 if(e.key==='Enter'||e.key===' '){
 e.preventDefault();if(e.repeat)return;
 if(s.phase===4){playAgain();return}
 if(kbd<0)kbd=0;
 let t=tools[kbd];if(t)begin(t,{x:t.x,y:t.y},-1)
 }
};
pad.onkeyup=e=>{if((e.key==='Enter'||e.key===' ')&&held?.pointer===-1){e.preventDefault();let selected=held.type==='item';kbd=-1;release(held.now);if(selected&&!v.win)render()}};
pad.onblur=()=>{if(held?.pointer===-1)release(held.now,true)};
function finishedArt(){
 if(id>=24)return mapleModel(id-24,l,false,true)+adorn(id,l);
 if(id>=18)return honeyModel(id-18,l,false,true)+adorn(id,l);
 if(id>=12)return built(id-12,l,true)+adorn(id,l);
 if(id>=6)return secondFinish();
 let b='';
 if(id===0)b=clock(l,'done',times[l][0]+times[l][1]/12,times[l][1])+T(6,i=>rot(i*60,180,177,tagPart('shine'+i,star(180,25,1))));
 if(id===1)b=tagPart('bunny',G(0,10,'<g data-part="down">'+bunny(l)+'</g><g data-part="up" display="none">'+bunny(l,'done',[],true)+'</g>'))+T(5,i=>tagPart('heart'+i,heart(i%2?37:316,305-i*84%272,.56+.26*sin(i*37),pink)));
 if(id===2)b=tagPart('train',G(0,19,train(l)))+T(5,i=>{let j=i*.23%1;return tagPart('steam'+i,C(72+j*j*102,97-j*84,5+13*j,'#fff9e1','#d6b37e',1,'opacity="'+(1-j)+'"'))})+L(16,318,344,318,ink,5);
 if(id===3)b=C(180,175,202,'url(#shine)','')+tagPart('glass',rot(0,180,16,glass(l)))+T(7,i=>tagPart('shine'+i,star(...polar(180,188,115,i*51+5),.85+sin(i*63)*.7,cream)));
 if(id===4)b=radio(l,false,s.meter,true)+T(3,i=>tagPart('note'+i,tx(54+132*i,60-(15*i%37),'♪',23,[ink,'#d55c37','#347362'][i])));
 if(id===5)b=tagPart('globe',rot(0,180,300,globe(l)));
 return b+tagPart('badge',G(0,id===1?10:id===2?19:0,adorn(id,l)))
}
function animateFinal(){
 cancelAnimationFrame(anim);
 let start=performance.now(),last=-100;
 function f(now){if(!stageOpen||s.phase!==4||!book.motion)return;if(now-last>=48){
 let t=(now-start)/1000;last=now;if(t>=4.5){updateFinal(0);return}updateFinal(t)
 }anim=requestAnimationFrame(f)}
 if(book.motion)anim=requestAnimationFrame(f)
}

function flowerLock(){
 const n=l===0?2:3,division=[6,6,8][l],radii=n===2?[111,65,27]:[111,82,54,27];
 if(!s.rings)s.rings=[[4,3],[3,5,4],[6,3,5]][l];
 let solved=s.rings.filter(x=>!x).length,pic=glass(l),cx=180,cy=189;
 status('輪を回して宝石を上にそろえよう','印のついた輪を押すたびに右に回るよ。全部の宝石を真上にそろえよう。',solved+' / '+n);
 if(v.win)return pic;
 let b=pic+P('M166 31H194L180 49Z',clay,ink,2.2),layers='';
 let petals=glassPieces(l).map(o=>G(o.x,o.y,o.face)).join('');
 for(let i=0;i<n;i++){
 let r=radii[i],ri=radii[i+1],mid=(r+ri)/2,angle=s.rings[i]*360/division,[x,y]=polar(cx,cy,mid,angle);
 let art=rot(angle,cx,cy,petals);
 layers+='<defs><clipPath id="floral'+i+'">'+C(cx,cy,r,'white','')+'</clipPath></defs><g clip-path="url(#floral'+i+')">'+art+'</g>'+C(cx,cy,r,'none',ink,4.2)+C(cx,cy,r,'none','#ffd77e',1.9);
 layers+=rot(angle,cx,cy,G(cx,cy-mid,P('M0 -12L10 0L0 12L-10 0Z',s.rings[i]?'#fff6c3':'#69ebae',ink,2)+P('M0 -7L5 0L0 7L-5 0Z',s.rings[i]?'#e68638':'#15795b',ink,1.2)));
 if(s.rings[i])spot(x,y,18,'rosette',i,{ri,r});
 else layers+=C(cx,cy,mid,'none','#fffce068',2.2);
 }
 b+=layers+C(cx,cy,28,gold,ink,3)+C(cx,cy,21,glassF[l+1],ink,2)+flower(cx,cy,1.38,cream);
 return b+chip(180,377,'宝石を 真上に',158)
}
function batteryPuzzle(){
 let count=l+2,b=G(-6,-9,radio(l,true),1.03),width=246/count;
 if(!s.cells)s.cells=[[1,1],[0,0,1],[1,0,1,0]][l];
 let ok=0;
 for(let i=0;i<count;i++){
 let x=180+(i-(count-1)/2)*width,y=200,match=s.cells[i]===i%2;
 let cell=R(-8,-47,16,9,2,metal)+R(-19,-40,38,81,6,colors[(i+1)%5],ink,2.2)+R(-19,-40,38,24,4,metal)+P('M-6 -28H6M0 -34V-22','none',ink,3)+L(-10,-10,-10,14,'#fff9',3)+L(-6,29,6,29,cream,3.8);
 b+=R(x-24,145,48,107,8,black,ink,2.4)+G(x,y,cell,1,s.cells[i]*180);
 let sign=C(0,0,14,match?'#a0e5ae':cream,ink,2)+P('M-6 0H6M0 -6V6','none',ink,3);
 b+=G(x,i%2?272:127,sign)+C(x,i%2?127:272,10,match?'#72e6a8':'#6f4330',ink,2);
 if(match){ok++;b+=tx(x,(i%2?127:272)+5,'✓',14)}
 else {spot(x,y,36,'battery',i);b+=ring(x,y,25,cream,true)}
 }
 status('電池をタップして ＋ をそろえよう','電池の銀色の端を、外側の ＋ 印と同じ向きにしよう。',ok+' / '+count);
 return b+chip(180,356,'＋ の向きを合わせる',208)
}


;
// Second shelf. Keep the original 18 save identifiers stable.
jobs.push(
 {name:'レトロカメラ',names:['森の記念日','秋の運動会','家族の写真'],titles:['組み立て','ピント','撮影'],fin:['ぴんと立った耳までくっきり！','ゴールの瞬間を、ぱちり。','みんなで並んだ、大切な一枚。']},
 {name:'花のランプ',names:['絵本の時間','庭の音楽会','夜のお茶会'],titles:['つなぐ','点灯','色かざり'],fin:['これで最後の一ページまで読めるね。','暗いお庭に、光の花が咲いたよ。','テーブルに花びらの影がゆらゆら。']},
 {name:'おもちゃの船',names:['はじめての海','サンゴの入り江','宝島の地図'],titles:['帆を張る','ロープ','航海'],fin:['小さな船の、大きな船出！','浅瀬を抜けて、港に着いたよ。','あの島に、きっと宝物があるよ。']},
 {name:'ティーポット',names:['朝の一杯','木かげの休憩','三時の紅茶'],titles:['金つぎ','カップ','お茶作り'],fin:['朝日が金の線にきらきら。','ひと息ついたら、また遊ぼう。','焼きたてのスコーンをどうぞ。']},
 {name:'木彫りのフクロウ',names:['森の案内役','どんぐり市','大きな木の上'],titles:['羽の修理','模様','つり合い'],fin:['森の入口で、みんなをお出迎え。','お店の看板にぴったりだね。','風にゆられて、こちらを見てるよ。']},
 {name:'小さな風車',names:['丘のパン屋','小麦の収穫','村のお祭り'],titles:['羽根','仕分け','粉ひき'],fin:['明日のパンに使う粉ができた！','今年もたくさん収穫できたね。','焼き菓子のいい香りがしてきたよ。']}
);

const jadeLeaf=(x,y,k=1,a=0,f='url(#leaf)')=>G(x,y,P('M0 12Q-23 -3 0 -21Q23 -3 0 12Z',f,ink,1.8)+P('M0 12V-11M-6 -4L0 3L6 -4','none','#456333',1.4),k,a);
function emblem(j,x=0,y=0,k=1){
 return G(x,y,[heart(0,0,.78,rub),jadeLeaf(0,3,.83,18),flower(0,0,1.13,clay),star(0,0,1.16,cream)][j%4],k)
}
function littleFace(j){
 let f=[fur,clay,metal,'#cc8754',cream,'#efaa73'][j],ears='';
 for(let d of [-1,1]){
  if(j===0||j===4)ears+=G(13*d,-19,E(0,0,7,15,f,ink)+E(0,0,3,10,'#ef9482'),1,14*d);
  else if(j%3===0||j===2)ears+=C(17*d,-16,10,f)+C(17*d,-16,5,'#f4a783','');
  else ears+=G(14*d,-17,P('M-10 8L0 -14L11 9Z',f)+P('M-4 2L0 -7L5 3Z','#f09e85',''),1,d*18)
 }
 return ears+E(0,0,24,20,f,ink,2.3)+E(0,6,11,8,cream)+E(0,2,4,2.7,dark)+P('M0 4Q-1 10 -5 8M0 4Q1 10 5 8','none',ink,1.6)+[-1,1].map(d=>C(10*d,-3,2.8,dark,'')+E(15*d,5,4,2.6,'#fd9982')).join('')+G(0,21,j<3?bow(0,0,.48,[mint,rub,clay][j]):flower(0,0,.68,cream))
}
function lens(){
 return C(0,5,65,black,ink,3)+C(0,0,64,metal,ink,3)+C(0,0,55,black)+C(0,0,46,gold)+C(0,0,41,'url(#blue)')+C(2,3,30,'#163343')+C(4,5,20,black)+C(-14,-15,10,'#fff8','')+C(-27,-3,4,'white','')+P('M3 33Q28 29 31 8','none','#8cd9da',4)+T(12,i=>rot(i*30,0,0,L(0,-60,0,-56,ink,2)))
}
function camParts(n){
 return [[180,209,lens(),65,.4],[179,99,R(-37,-16,74,32,7,metal)+R(-27,-10,54,20,4,cream)+T(6,i=>L(i*8-20,-7,i*8-20,7,'#ddb574',2)),35,.76],[283,177,C(0,0,24,gold)+C(0,0,17,black)+C(0,0,12,'url(#blue)')+C(-4,-6,4,cream,''),27,1],[80,214,emblem(n,0,0,1.8),26,1],[83,118,R(-26,-12,52,24,8,metal)+R(-18,-18,36,13,6,rub),27,1]]
}
function camera(n,missing=0,final=false){
 let f=[mint,rub,'url(#blue)'][n];
 let b=shadow(180,318,145)+P('M55 186C-56 44 141 56 163 121M302 184C407 48 243 28 200 111','none',ink,16)+P('M55 186C-56 44 141 56 163 121M302 184C407 48 243 28 200 111','none','#bc6437',10);
 if(final)b+=tagPart('print',G(255,75,photo(n),1,12));
 b+=R(35,126,290,180,28,wood,ink,4)+R(35,119,290,179,27,metal,ink,3.4)+R(35,145,290,129,9,f,ink,3)+R(43,154,274,111,9,'url(#cloth)','')+P('M115 135L135 79Q138 70 148 70H213Q222 70 225 79L245 135Z',metal,ink,3)+R(257,101,46,20,6,black)+T(7,i=>L(262+6*i,105,262+6*i,114,'#bb9791'))+R(57,242,44,13,5,gold)+bolt(49,134)+bolt(310,284)+bolt(48,284)+bolt(310,134);
 b+=tagPart('cameraBody',camParts(n).map(([x,y,p],i)=>i<missing?'':G(x,y,p)).join('')+R(252,236,58,22,6,gold)+T(3,i=>C(265+i*16,247,4,i===n?rub:cream)));
 if(final)b+=tagPart('flash',G(180,97,C(0,0,115,'url(#shine)','')+star(0,0,3,cream),1,0,'opacity="0"'));
 return b
}
const photo=n=>R(-50,-61,100,122,5,'#ffffe9')+R(-43,-54,86,86,3,'url(#sky)')+G(0,-9,littleFace(n),1.2)+heart(0,46,.58);
function lamp(n,finished=false){
 const f=[pink,'url(#violet)','url(#aqua)'][n];let b=shadow(180,319,107)+R(99,291,162,26,11,wood,ink,3)+E(180,289,80,17,gold,ink,3)+P('M140 288Q181 248 162 145H198Q178 248 220 288Z',gold,ink,3)+E(180,226,24,31,mint,ink,3)+R(153,196,54,13,6,gold);
 b+=L(262,149,262,239,ink,3)+T(7,i=>bolt(262,184+i*8,3))+heart(262,240,.95,rub);
 let shade=C(180,175,176,'url(#shine)','')+E(180,168,112,27,cream,ink,3)+C(180,171,31,'#fff9bf',ink,2.4)+P('M58 163Q83 43 180 43Q277 43 302 163Z',f,ink,3);
 shade+=T(5,i=>G(180,45,P('M0 0Q-48 49 -36 109Q0 157 36 109Q48 49 0 0Z',i%2?clay:f,ink,2.7)+P('M0 13Q-29 67 -20 96Q0 119 20 96Q26 59 0 13Z','#ffe7a2aa',ink,1.3)+emblem((i+n)%3,0,85,1.12)+bolt(0,120,6),1,(i-2)*25));
 shade+=E(180,48,30,10,gold,ink)+C(180,33,13,clay);
 b+=tagPart('shade',shade)+flower(180,225,1.25,cream);
 if(finished)b+=T(6,i=>tagPart('fly'+i,G(i%2?306:54,182+i*19,C(0,0,27,'url(#shine)','')+star(0,0,.7,cream))));
 return b
}
function sailParts(n){
 return [[126,154,P('M40 -74L40 63H-52Q5 14 40 -74Z',cream,ink,3)+P('M34 33H-21L-36 49H34Z',rub,'')+emblem(n,14,7,1.3),48,.34],[239,161,P('M-47 -83Q17 -43 63 56H-47Z','url(#dial)',ink,3)+P('M-41 -72L-41 51H-22L-22 -56Z',mint,'')+emblem((n+1)%3,6,11,1.1),46,.34],[213,46,P('M-30 -19L38 1L-30 19Z',rub,ink,2.7)+star(-10,0,.86,cream),29,.8],[180,260,C(0,0,20,gold)+C(0,0,13,'url(#blue)')+C(-5,-5,4,cream,''),25,1],[248,259,C(0,0,20,gold)+C(0,0,13,'url(#blue)')+C(-5,-5,4,cream,''),25,1]]
}
function ship(n,missing=0){
 let b=R(174,34,12,206,5,wood,ink,3)+bolt(180,29,9)+P('M34 228H325L273 293Q262 302 239 302H113Q84 296 34 228Z',[rub,mint,'url(#violet)'][n],ink,4)+R(25,223,310,16,6,gold,ink,3)+P('M83 280H284L274 291H99Z',cream,'')+C(113,258,20,gold)+C(113,258,13,'url(#blue)')+C(108,253,4,'white','')+sailParts(n).map(([x,y,p],i)=>i<missing?'':G(x,y,p)).join('');
 return tagPart('ship',b)+T(2,j=>tagPart('waves'+j,G(180,295+16*j,T(6,i=>G(-130+52*i,0,P('M-26 0Q-14 24 0 0Q14 -24 26 0','none',ink,13)+P('M-26 0Q-14 24 0 0Q14 -24 26 0','none',j?'#489ec4':'#b8f4ef',9))))))
}


const crackPaths=[[[107,157],[151,173],[138,218],[183,240],[176,289]],[[237,136],[209,173],[234,212],[190,222],[205,263],[176,289]],[[100,168],[153,146],[163,191],[209,164],[239,200],[224,250],[257,266]]];
function teapot(n,repair=false,finish=false){
 const f=['url(#blue)',mint,'url(#violet)'][n];
 let b=shadow(180,321,126)+P('M249 157C349 39 386 271 248 272','none',ink,28)+P('M249 157C349 39 386 271 248 272','none',f,21)+P('M113 249Q52 240 43 181Q37 151 15 134L56 124Q71 175 117 180Z',cream,ink,3.3)+G(37,130,E(0,0,23,8,gold,ink,3)+E(0,0,17,4,black),1,-14)+R(113,289,140,26,12,f,ink,3)+R(109,302,148,13,6,gold)+P('M124 113Q70 144 77 233Q85 316 188 299Q295 305 292 211Q287 139 233 113Z',dial,ink,3.4);
 b+=P('M92 253Q176 291 279 255L269 269Q192 306 101 269Z',f,ink,2.3)+P('M105 196Q101 159 150 143','none','#fffc',9)+T(5,i=>G(119+i*33,235-Math.abs(2-i)*12,jadeLeaf(0,0,.66,i%2?-40:35,f)))+emblem(n,181,183,2);
 if(!repair){let path='M'+crackPaths[n].join('L');b+=P(path,'none',ink,5)+P(path,'none','#ffca44',3)}
 b+=R(102,101,159,24,11,f,ink,2.6)+P('M109 104Q176 17 253 104Z',cream,ink,3)+P('M109 103Q185 62 253 103L259 112H103Z',f)+C(181,56,17,gold)+C(176,51,5,cream,'')+bolt(215,88,4);
 if(finish)b+=T(3,i=>tagPart('vapor'+i,G(28+i*15,111,P('M0 0Q-15 -14 0 -30T0 -56','none','#fffdf3',8),.78)));
 return b
}
function plumage(x,y,n,k=1){
 return G(x,y,P('M0 -24C31 -22 26 14 0 28C-26 14 -31 -22 0 -24Z',[mint,clay,pink][n],ink,2.3)+emblem(n,0,-2,.9),k)
}
function owl(n,hide=false){
 let f=[wood,'url(#violet)','url(#blue)'][n];
 let b=shadow(180,319,143)+P('M45 315Q202 293 316 311','none',ink,21)+P('M45 315Q202 293 316 311','none',wood,16)+jadeLeaf(300,287,1,41)+jadeLeaf(317,296,.9,86)+T(2,i=>G(125+i*110,292,T(3,j=>E(-12+j*12,0,7,14,clay,ink))));
 b+=E(180,199,105,99,f,ink,3)+E(180,216,82,73,fur,ink,2.6)+[-1,1].map(d=>G(180+d*96,200,E(0,0,27,67,f,ink,3)+T(3,j=>P('M-15 '+(j*24-36)+'q14 24 30 0','none','#fbdaa2',3)),1,-21*d)).join('');
 if(!hide)b+=T(5,i=>plumage(180+(i%3-1)*45+(i>=3?22:0),205+(i>=3?44:0),(i+n)%3,.87));
 let face=P('M64 35Q103 64 128 48Q180 25 232 48Q270 59 296 35L285 100Q286 171 182 174Q72 172 75 95Z',f,ink,3.4);
 for(let d of [-1,1])face+=G(180+d*51,107,C(0,0,51,fur,ink,2.6)+C(0,0,40,cream)+C(0,1,30,clay)+C(0,2,22,black)+C(-8,-5,8,cream,'')+C(6,10,4,'#f7bc6d','')+E(22*d,32,10,5,'#ed9564'));
 face+=P('M163 148Q180 129 197 148L180 171Z',gold,ink,2.6)+T(3,i=>G(165+i*15,i===1?59:50,P('M-5 0L0 6L5 0','none',cream,3)));
 return b+tagPart('face',face)
}
function vane(n){
 return R(-5,-140,10,143,4,wood,ink,2)+R(-9,-139,43,96,5,[rub,mint,'url(#blue)'][n],ink,2.5)+R(-2,-132,29,82,2,dial,ink,1.5)+T(4,i=>L(0,-116+i*17,26,-116+i*17,'#af643c',2))+L(13,-130,13,-52,'#af643c',2)+bolt(-3,-134,4)
}
function mill(n,skip=false){
 let b=shadow(180,321,150)+P('M121 133H240L269 310H91Z',dial,ink,3)+P('M237 155L260 301H239L216 155Z','#ac7c5f55','')+T(8,i=>R(110+(i%2)*111+(i%3)*6,203+Math.floor(i/2)*20,14,6,2,'#dba47b',''))+R(153,245,54,67,21,wood,ink,2.8)+L(180,250,180,302,ink,2)+bolt(168,278)+R(137,302,87,14,5,metal)+P('M85 161Q176 -26 275 161Z',[rub,mint,'url(#blue)'][n],ink,3)+R(82,150,196,15,6,wood,ink,2.5)+R(99,217,162,10,4,wood)+T(2,i=>G(62+i*231,292,T(3,j=>jadeLeaf(j*17-17,3,1,j*42-45))+flower(0,-20,1.34,cream)));
 if(!skip)b+=tagPart('rotor',rot(29,180,158,T(4,i=>G(180,158,vane(n),1,i*90))))+C(180,158,26,gold)+flower(180,158,1.35,cream);
 return b
}
const newer=[camera,lamp,ship,teapot,owl,mill];
models.push(...newer);frames.push(...newer.map(()=>'2 0 356 342'));
function secondFinish(){
 const art=[()=>camera(l,0,true),()=>lamp(l,true),()=>ship(l),()=>teapot(l,false,true),()=>owl(l),()=>mill(l)][id-6]();
 return tagPart('figure',art+adorn(id,l))
}
function animateSecond(t){
 let w=Math.sin(t*4);
 if(id===6){let q=t===0?1:Math.min(1,t*1.4);transform('print',trans(255,159-84*q,1,12));attr('flash','opacity',Math.max(0,1-6*Math.abs(t-.25)))}
 if(id===7){
  transform('shade',rotate(w*3,180,169));
  for(let i=0;i<6;i++)transform('fly'+i,trans((i%2?306:54)+12*Math.sin(t*4+i),182+i*19-28*Math.sin(t*2+i*2),.9+.4*Math.sin(t*3+i)))
 }
 if(id===8){
  transform('figure',trans(0,w*5));transform('ship',rotate(w*3,180,283));
  for(let i=0;i<2;i++)transform('waves'+i,trans(180+(i?1:-1)*14*w,295+i*16))
 }
 if(id===9)for(let i=0;i<3;i++){let q=(t*.8+i/3)%1;transform('vapor'+i,trans(28+i*15+w*6,111-q*54,.78));attr('vapor'+i,'opacity',.8*(1-q))}
 if(id===10)transform('face',rotate(Math.sin(t*3)*8,180,162));
 if(id===11)transform('rotor',rotate(29+t*160,180,158))
}
function choice(x,y,r,good,fn){
 spot(x,y,r,'craft',tools.length,{good:!!good,fn})
}
function pressCraft(t){
 if(t.data.box){if(!inColumn(t,t.now))return}else if(dist(t.now,t)>t.r+10)return;
 s.touched=true;t.data.fn();
 if(!v.win)play('kick',.2)
}
function install(base,layout,t,h){
 let items=layout.slice(0,3+l).map(([x,y,art,r,k],i)=>{
  base+=done(i)?G(x,y,art):guidePart(x,y,art)+slot(x,y,Math.min(28,r-2),tx(x,y+6,i+1,18,cream));
  return {x,y,r,k,art,label:i+1}
 });
 return parts(items,base,t,h)
}
const arrowPic=(x,y,d,f=mint)=>G(x,y,C(0,3,28,wood)+C(0,0,28,f)+P('M-15 1L0 -15L15 1H6V14H-6V1Z',cream,ink,1.6),1,d*90);
const moves=[[0,-1],[1,0],[0,1],[-1,0]];
function cameraJobs(){
 if(!s.phase)return install(camera(l,3+l),camParts(l),'カメラに部品をはめよう','同じ番号のところへ運ぼう。')
 if(s.phase===1){
  if(!s.shift)s.shift=[[-2,1],[2,-2],[-3,-3]][l].slice();
  let [dx,dy]=s.shift;
  status('矢印で二つの顔をぴったり重ねよう','薄い顔を真ん中の枠に動かそう。','ピント');
  let b=R(26,27,308,264,35,black,ink,3)+R(40,41,280,235,24,'url(#sky)',gold,4)+P('M85 123V78H132M228 78H275V123M85 187V232H132M228 232H275V187','none','#fffceb',5)+G(180,157,littleFace(l),1.82)+G(180+dx*23,157+dy*19,littleFace(l),1.82,0,'opacity=".58"')+P('M160 159H201M180 139V178','none',cream,2);
  moves.forEach(([x,y],i)=>{
   let cx=180+81*x,cy=352+30*y;
   b+=arrowPic(cx,cy,i);choice(cx,cy,32,dx*x+dy*y<0,()=>{
    s.shift=[clamp(dx+x,-3,3),clamp(dy+y,-3,3)];
    if(s.shift.every(a=>!a))complete()
   })
  });return b
 }
 let order=[[1,0,2],[2,5,3,1],[5,1,4,2,3]][l],goal=order[Math.min(s.count,order.length-1)];
 status('写真と同じ子を見つけて撮ろう','見本の耳の形や首かざりを見てね。',s.count+' / '+order.length);
 let b=G(180,76,photo(goal),.95,-4)+R(19,145,322,249,22,wood,ink,3)+R(28,153,304,231,18,'url(#sky)',ink,2);
 for(let i=0;i<6;i++){
  let c=(i*5+l+2+Math.min(s.count,order.length-1))%6,x=82+i%3*98,y=218+Math.floor(i/3)*107;
  b+=C(x,y,44,cream,'#a76d39',2)+G(x,y,littleFace(c),1.33);
  choice(x,y,46,c===goal,()=>{if(c!==goal){note('見本と同じ子を探してね');return}tickAt(x,y,'rare');if(book.motion)pad.animate([{opacity:.54},{opacity:1}],{duration:250});if(++s.count===order.length)complete()})
 }return b
}


function flipRow(row,i){return row.map((lit,j)=>Math.abs(i-j)<=1?!lit:lit)}
function lampGuide(row){
 let move=-1,score=Infinity;
 for(let mask=1;mask<2**row.length;mask++){
  let trial=row.slice(),clicks=[];
  for(let i=0;i<row.length;i++)if(mask&(1<<i)){trial=flipRow(trial,i);clicks.push(i)}
  if(trial.every(Boolean)&&clicks.length<score){score=clicks.length;move=clicks[0]}
 }return move
}
function lampJobs(){
 const n=3+l;
 let b=G(51,-6,lamp(l),.72);
 if(s.phase===1&&s.lit?.every(Boolean))b+=C(180,127,143,'url(#shine)','')+star(180,120,1.2,cream);
 if(!s.phase){
  const path=[[[60,263],[136,320],[215,264],[295,326]],[[44,313],[113,256],[180,322],[246,260],[310,321]],[[42,276],[121,264],[85,352],[180,318],[259,360],[230,263],[319,296]]][l];
  b+=R(12,236,336,158,23,'#43796b',ink,3)+P('M'+path.join('L'),'none','#ffde864d',7);
  return connect(path,'順番に触れてコードをつなごう','光っている端子をなぞるか押そう。',b,'#ffdb7a')
 }
 if(s.phase===1){
  if(!s.lit)s.lit=[[0,2],[1,2,3],[1,2,4]][l].reduce(flipRow,Array(n).fill(true));
  let count=s.lit.filter(Boolean).length,tip=lampGuide(s.lit);
  status('電球を押して全部つけよう','押した電球と左右の電球が一緒に切り替わるよ。',count+' / '+n);
  b+=chip(180,257,'左右の電球も切り替わるよ',242)+R(18,289,324,104,18,wood,ink,3);
  s.lit.forEach((lit,i)=>{
   let x=180+(i-(n-1)/2)*300/n;
   b+=G(x,345,(lit?C(0,-10,51,'url(#shine)',''):'')+R(-13,4,26,26,4,metal)+C(0,-11,25,lit?'#ffed90':black,ink,2.5)+(lit?star(0,-11,1.15,cream):L(-10,-11,10,-11,'#ad9677',3))+L(-11,21,11,21));
   choice(x,337,30,i===tip,()=>{s.lit=flipRow(s.lit,i);if(s.lit.every(Boolean))complete()})
  });return b
 }
 let pattern=[[0,2,1],[2,1,0,2],[1,0,2,0,1]][l];
 if(!s.decor)s.decor=Array(n).fill(-1);
 let right=s.decor.filter((a,i)=>a===pattern[i]).length;
 status('下の飾りを押して見本と同じ絵に','下の丸を押すたびに絵が変わるよ。',right+' / '+n);
 b+=R(15,235,330,160,24,wood,ink,3);
 pattern.forEach((k,i)=>{
  let x=180+(i-(n-1)/2)*301/n,z=s.decor[i];
  b+=C(x,273,23,dial)+emblem(k,x,273,1.14)+L(x,296,x,313,gold,6)+C(x,341,28,z===k?mint:clay)+C(x,341,21,cream)+(z<0?tx(x,347,'？',21):emblem(z,x,341,1.24));
  if(z!==k)choice(x,341,30,true,()=>{s.decor[i]=(z+1)%3;if(s.decor.every((v,j)=>v===pattern[j]))complete()})
 });return b
}
const seas=[
 ['...#','##..','...#','...G'],
 ['.#...','...#.','.#.#.','.#.##','##..G'],
 ['..#...','...##.','##.#..','...#.#','.#...#','...#.G']
];
function seaDist(grid,to){
 let n=grid.length,dist=Array(n*n).fill(99);dist[to]=0;
 let queue=[to];for(let i of queue){
  for(let [a,b] of moves){let x=i%n+a,y=Math.floor(i/n)+b,j=x+y*n;if(grid[y]?.[x]&&grid[y][x]!=='#'&&dist[j]===99){queue.push(j);dist[j]=dist[i]+1}}
 }return dist
}
function shipJobs(){
 if(!s.phase)return install(ship(l,3+l),sailParts(l),'帆と金具を取り付けよう','番号を合わせて部品を船に運ぼう。')
 if(s.phase===1){
  if(!s.lines)s.lines=[[1,2,0],[2,3,1,0],[3,2,4,1,0]][l].slice();
  let n=s.lines.length,q=s.lines.findIndex((a,i)=>a!==i),sel=v.knot,b=G(100,-5,ship(l),.44)+R(11,146,338,245,19,wood,ink,3)+R(20,155,320,225,15,'#73503d');
  let at=i=>180+(i-(n-1)/2)*302/n;
  status('下の金具を二つ押して入れ替えよう','ロープが交差しないようにまっすぐにしよう。',s.lines.filter((t,i)=>i===t).length+' / '+n);
  s.lines.forEach((a,i)=>{
   let d='M'+at(a)+' 186L'+at(i)+' 341';
   b+=P(d,'none',dark,13)+P(d,'none',colors[a],9)+P(d,'none','#fff8',2,'stroke-dasharray="5 7"')
  });
  s.lines.forEach((a,i)=>{
   let x=at(i);
   b+=C(x,184,20,clay)+tx(x,190,i+1,18)+C(x,342,25,colors[a])+C(x,342,17,dial)+tx(x,349,a+1,18);
   if(i===sel)b+=ring(x,342,30,cream,true);
   choice(x,342,30,sel==null?i===q:i===s.lines[sel],()=>{
    if(sel==null){v.knot=i;return}
    v.knot=null;[s.lines[i],s.lines[sel]]=[s.lines[sel],s.lines[i]];
    if(s.lines.every((val,j)=>val===j))complete()
   })
  });return b
 }
 let grid=seas[l],n=grid.length,d=316/n,p=s.pos||0,distances=seaDist(grid,n*n-1);
 status('隣の海を押して旗の港へ','岩のない上下左右のマスに進めるよ。','港まで');
 let b=R(15,36,330,330,20,'url(#blue)',ink,3);
 for(let i=0;i<n*n;i++){
  let col=i%n,row=Math.floor(i/n),x=22+d*(col+.5),y=43+d*(row+.5),rock=grid[row][col]==='#',near=Math.abs(col-p%n)+Math.abs(row-Math.floor(p/n))===1&&!rock;
  b+=R(x-d/2+2,y-d/2+2,d-4,d-4,9,near?'#b0f5dc':'#8ed7eb',near?cream:'#579eb9',near?3:1.4);
  if(rock)b+=G(x,y,E(0,7,21,10,'#4d9ead')+P('M-18 8L-8 -13L4 -17L19 6Q11 18 -18 8Z',metal)+L(-6,-10,2,-12,cream,3),d/62);
  else if(i===p){
   const dx=((v.stepFrom??p)%n-col)*d,dy=(Math.floor((v.stepFrom??p)/n)-row)*d;
   b+=G(x-d*.44,y-d*.43,((dx||dy)&&book.motion?'<animateTransform attributeName="transform" type="translate" additive="sum" from="'+dx*410/d+' '+dy*410/d+'" to="0 0" dur=".14s" fill="freeze"/>':'')+ship(l),d/410);
   delete v.stepFrom
  }
  else if(i===n*n-1)b+=G(x,y,E(0,13,19,6,clay,ink)+L(-6,14,-6,-19,ink,4)+P('M-6 -20L19 -11L-6 0Z',rub),d/62);
  else b+=P('M'+(x-11)+' '+y+'q6 6 11 0t11 0','none',cream,3);
  if(near)choice(x,y,d*.56,distances[i]<distances[p],()=>{v.stepFrom=p;s.pos=i;if(i===n*n-1)complete()})
 }return b
}
function cup(k,up=true){
 return P('M16 -13C50 -25 45 16 20 13','none',ink,9)+P('M16 -13C50 -25 45 16 20 13','none',cream,5)+E(0,23,32,7,cream,ink)+P('M-27 -18Q-26 26 0 22Q26 26 27 -18Z',up?dial:'url(#blue)',ink,2.4)+E(0,-18,27,7,up?wood:mint,ink)+ (up?emblem(k,0,2,.95):tx(0,10,'？',21,cream))
}
function teaJobs(){
 if(!s.phase){
  let trail=crackPaths[l],b=teapot(l,true)+P('M'+trail.join('L'),'none','#65341d',4);
  return connect(trail,'ひびをなぞって金でつなごう','光る丸を順に押してもつながるよ。',b,'#ffc128')
 }
 if(s.phase===1){
  if(!s.deck){
   s.deck=Array.from({length:4+l*2},(_,i)=>Math.floor(i/2));
   for(let i=s.deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[s.deck[i],s.deck[j]]=[s.deck[j],s.deck[i]]}
   save()
  }
  let deck=s.deck,cols=deck.length/2;
  let b=G(100,-5,teapot(l),.44)+R(12,151,336,244,18,wood,ink,3);
  status('同じ絵のカップを二つずつ探そう','違う絵は次に押したときに隠れるよ。',s.placed.length/2+' / '+cols);
  let reveal=v.shown||[],first=reveal.length===1?reveal[0]:null;
  deck.forEach((k,i)=>{
   let x=180+(i%cols-(cols-1)/2)*306/cols,y=216+Math.floor(i/cols)*112;
   b+=C(x,y,35,done(i)?mint:'#bb794b',ink,2)+G(x-3,y,cup(k,done(i)||reveal.includes(i)),.93);
   if(done(i)){b+=G(x+20,y+21,C(0,0,11,mint)+tx(0,5,'✓',15,cream));return}
   choice(x,y,37,first==null||first!==i&&deck[first]===k,()=>{
    if(first==null||first===i){v.shown=[i];return}
    if(deck[first]!==k){v.shown=[first,i];return}
    s.placed.push(first,i);v.shown=[];tickAt(x,y);if(s.placed.length===deck.length)complete()
   })
  });return b
 }
 let recipe=[[2,1,1],[1,3,2],[3,2,3]][l];
 if(!s.tea)s.tea=[0,0,0];
 let b=G(72,-14,teapot(l),.6)+R(14,196,332,202,19,wood,ink,3);
 status('材料を見本の数だけ入れよう','それぞれ上の数になるまで材料を押そう。','調合');
 recipe.forEach((target,i)=>{
  let x=77+i*103,u=s.tea[i];
  let icon=[jadeLeaf(0,3,1.15,34),R(-13,-15,26,36,6,cream)+R(-10,-21,20,10,3,mint)+heart(0,3,.5),R(-17,-11,34,31,7,clay)+R(-17,-17,34,10,3,rub)+flower(0,5,.65,cream)][i];
  b+=tx(x,227,['茶葉','ミルク','はちみつ'][i],16,cream)+tx(x,252,'× '+target,19,'#fff7d7')+C(x,300,36,u===target?mint:dial)+G(x,300,icon)+T(target,j=>C(x+(j-(target-1)/2)*22,363,8,j<u?clay:black,cream,1.5));
  if(u<target)choice(x,300,43,true,()=>{s.tea[i]++;tickAt(x,272);if(s.tea.every((m,j)=>recipe[j]===m))complete()})
 });return b
}


function nut(x,y,k=1){
 return G(x,y,E(0,1,14,18,clay,ink,2.2)+L(0,-15,5,-24,ink,4)+P('M-17 -6Q-15 -24 0 -19Q16 -21 17 -6Q1 1 -17 -6Z',wood,ink,2)+P('M-8 0Q-10 9 -4 12','none',cream,3),k)
}
function owlJobs(){
 if(!s.phase){
  let broken=[[0,4],[1,2,3],[0,1,3,4]][l],b=owl(l,true);
  status('割れた羽を見つけて直そう','ギザギザのひびがある羽を押そう。',s.placed.length+' / '+broken.length);
  for(let i=0;i<5;i++){
   let x=180+(i%3-1)*47+(i>=3?23:0),y=201+(i>=3?48:0);
   b+=plumage(x,y,(i+l)%3,.93);
   if(!broken.includes(i))continue;
   if(!done(i)){
    let path='M-8 -22L7 -6L-4 2L10 20';
    b+=G(x,y,P(path,'none',cream,8)+P(path,'none',dark,4),.95,i%2?0:180);
    choice(x,y,25,true,()=>{s.placed.push(i);tickAt(x,y,'light');if(s.placed.length===broken.length)complete()})
   }else b+=star(x+8,y-14,.7,cream)
  }
  return b+chip(180,366,'ひびのある羽を探そう',208)
 }
 if(s.phase===1){
  let n=3+l,w=310/n,desired=[[1,2,0],[2,0,2,1],[2,1,0,2,0]][l];
  if(!s.wing)s.wing=desired.map((a,i)=>(a+i%2+1)%3);
  let b=G(86,-12,owl(l),.52)+R(12,167,336,225,26,wood,ink,3)+tx(180,192,'上の列を鏡に映すと？',17,cream);
  status('上下の列を左右逆にそろえよう','上の左端の絵が下の右端に来るよ。',s.wing.filter((a,i)=>desired[i]===a).length+' / '+n);
  for(let i=0;i<n;i++){
   let x=180+w*(i-(n-1)/2),j=n-1-i;
   b+=plumage(x,230,desired[j],1.2)+G(x,331,(desired[i]===s.wing[i]?C(0,0,30,mint,cream,2):C(0,0,30,dial))+plumage(0,-2,s.wing[i],1));
   if(s.wing[i]!==desired[i])choice(x,331,31,true,()=>{s.wing[i]=(s.wing[i]+1)%3;if(s.wing.every((v,j)=>v===desired[j]))complete()})
  }
  return b+P('M55 274H305L295 265M55 274L65 283','none',cream,3)
 }
 let goals=[[3,4],[5,6,4],[7,5,8,6]][l],target=goals[s.count]??goals.at(-1),amount=s.weight||0;
 let b=G(115,-3,owl(l),.36)+P('M156 282L180 125L204 282Z',wood,ink,3)+R(118,273,124,16,8,gold);
 let angle=clamp((amount-target)*3,-13,13);
 b+=rot(angle,180,151,R(53,143,254,16,8,gold)+bolt(180,151,10));
 for(let i of [-1,1]){
  let x=180+104*i,y=151+i*104*sin(angle),val=i<0?target:amount;
  b+=G(x,y,P('M-50 74L0 0L50 74','none',ink,3)+P('M-53 71Q0 123 53 71Z',gold)+T(val,j=>nut((j%4-1.5)*19,58-25*Math.floor(j/4),.62))+C(0,88,17,mint)+tx(0,94,val,17,cream))
 }
 status('どんぐりを足してつり合わせよう','右のお皿に左と同じ数だけのせよう。',s.count+' / '+goals.length);
 for(let i=1;i<=3;i++){
  let x=180+(i-2)*99;
  b+=R(x-43,309,86,74,17,dial)+T(i,j=>nut(x+(j-(i-1)/2)*22,338,.78))+tx(x,374,'＋'+i,17);
  choice(x,345,42,i===Math.min(target-amount,3),()=>{
   let sum=amount+i;
   if(sum>target){note('少し重いね。小さい数にしよう');return}
   s.weight=sum;if(sum===target){s.count++;tickAt(180,150,'rare');if(s.count===goals.length)complete();else s.weight=0}
  })
 }return b
}
function seed(i,x=0,y=0,k=1){
 let a=i===0?L(0,-21,0,27,ink,3)+T(3,j=>[-1,1].map(d=>G(d*7,-14+j*12,E(0,0,5,10,clay,ink,1.6),1,40*-d)).join('')):i===1?P('M-12 15C-34 -7 6 -41 17 -11C20 4 11 -4 8 13Q0 28 -12 15Z',rub)+P('M-6 3Q-7 -8 6 -11','none',cream,3):jadeLeaf(0,3,1.26,20);
 return G(x,y,a,k)
}
function millJobs(){
 if(!s.phase){
  if(!s.torn)s.torn=[[2,0,1,0],[3,2,0,1],[3,1,2,3]][l].slice();
  let b=mill(l,true),n=s.torn.filter(a=>a===0).length;
  status('羽根を回して軸につなごう','羽根の細い棒を真ん中に向けよう。',n+' / 4');
  for(let i=0;i<4;i++){
   let [x,y]=polar(180,158,92,i*90),angle=s.torn[i]*90;
   b+=G(x,y,C(0,0,50,angle?dial:'#86b586',ink,2)+G(0,0,R(-5,-38,10,85,4,wood)+R(-19,-41,38,56,5,[rub,mint,'url(#blue)'][l])+R(-13,-35,26,44,3,dial)+T(3,j=>L(-13,-24+j*11,13,-24+j*11))+bolt(0,0),1,angle),1,i*90);
   if(angle)choice(x,y,50,true,()=>{s.torn[i]=(s.torn[i]+1)%4;if(s.torn.every(a=>!a))complete()})
  }
  return b+C(180,158,26,gold)+flower(180,158,1.48)+chip(180,370,'細い棒を中心に向けよう',226)
 }
 if(s.phase===1){
  let n=2+(l>0?1:0),seq=[[0,1,1,0,1],[1,2,0,1,0,0,2],[2,0,1,1,0,2,0,2,1]][l],kind=seq[s.count]??0;
  status('真ん中と同じ絵の箱を押そう',l?'小麦と豆と葉をそれぞれの箱に分けよう。':'小麦と豆をそれぞれの箱に分けよう。',s.count+' / '+seq.length);
  let b=G(110,-7,mill(l),.39)+R(42,139,276,94,38,black)+T(8,i=>R(54+i*33,145,18,81,9,wood,ink))+C(180,184,51,gold)+C(180,184,44,dial)+seed(kind,180,184,1.54);
  for(let i=0;i<n;i++){
   let x=180+(i-(n-1)/2)*105;
   b+=G(x,321,R(-46,-41,92,94,13,wood,ink,3)+R(-49,-45,98,19,6,gold)+E(0,-37,38,6,black)+C(0,10,31,dial)+seed(i,0,9));
   choice(x,328,49,i===kind,()=>{if(i!==kind){note('箱の絵をもう一度見てね');return}tickAt(x,320);if(++s.count===seq.length)complete()})
  }return b
 }
 let n=8+l*4;
 status('光る取っ手を順になぞって回そう','上から右回りに、順番に押しても回せるよ。',s.count+' / '+n);
 let b=G(114,-3,mill(l),.369)+C(180,251,137,wood,ink,3)+C(180,251,125,dial)+C(180,251,103,'none','#b9824a',5,'stroke-dasharray="4 12"')+G(180,251,gear(0,0,68,14,gold)+C(0,-52,6,rub),1,s.count*45);
 b+=R(141,232,78,40,16,mint)+tx(180,258,s.count+' / '+n,19,cream);
 for(let i=0;i<8;i++){
  let [x,y]=polar(180,251,106,i*45),next=i===s.count%8;
  b+=C(x,y,24,next?clay:wood)+C(x,y,17,next?cream:metal)+tx(x,y+6,i+1,17);
  if(next&&!v.win){b+=ring(x,y,29,'#fffdda',true);spot(x,y,34,'crank',i)}
 }return b
}
function turnCrank(p){
 let o=tools.find(a=>a.type==='crank');if(!o||dist(o,p)>o.r)return;
 s.count++;play('kick');if(s.count>=8+l*4){complete();return}
 queueSave();render()
}
const secondGames=[cameraJobs,lampJobs,shipJobs,teaJobs,owlJobs,millJobs];


;
// Keep the earlier shelf and task indices. All jobs have a fourth, independent finishing puzzle.
const finishNames=['調律','刺しゅう','連結','彩色','調整','氷の道','現像','光の道','積み荷','計量','枝渡り','袋詰め'];
jobs.forEach((j,i)=>j.titles.push(finishNames[i]));
jobs.push(
 {name:'足ぶみミシン',names:['花柄のハンカチ','仕立て屋の朝','晴れの日の服'],titles:['部品','糸巻き','模様','縫い目'],fin:['ポケットに春が来たね。','今日もたくさん縫えるね。','お出かけが待ち遠しいな。']},
 {name:'宝石箱',names:['小さな真珠','湖色の指輪','おばあさんの宝石'],titles:['金具','宝石','つまみ','指輪'],fin:['小さな真珠にも、おうちができたよ。','深い青がよく映えるね。','思い出も一緒にしまっておこう。']},
 {name:'ブリキのロボ',names:['ぼくの相棒','からくり市','ロボの遠足'],titles:['組立','配線','計器','帰り道'],fin:['おはよう。今日からよろしくね。','さあ、みんなに手を振ろう。','ひとりで帰ってこられたよ！']},
 {name:'映写機',names:['はじめての映画','森の上映会','思い出の映像'],titles:['レンズ','コマ順','光の道','映像'],fin:['ほら、大きく映ったよ。','切り株の特等席へどうぞ。','あの日の景色がよみがえったね。']},
 {name:'花かご',names:['野原の散歩','お見舞いの花','秋の収穫祭'],titles:['飾り','水分け','編み目','花束'],fin:['草原の香りまで届きそう。','この色なら元気が出るね。','お祭りの準備はばっちりだね。']},
 {name:'卓上扇風機',names:['夏の昼下がり','海辺の食堂','夏休みの宿'],titles:['部品','軸受け','調整','風向き'],fin:['涼しい風でお昼寝できそう。','かき氷がもっとおいしくなるね。','風鈴が気持ちよさそうに揺れてるよ。']}
);

const enamel=n=>[mint,rub,'url(#blue)'][n],grape='url(#violet)';
function reel(k=0){
 return C(0,3,50,black)+C(0,0,50,k?metal:gold,ink,2.6)+C(0,0,45,'none',ink,1.5)+T(6,i=>rot(i*60,0,0,C(0,-29,11,black,ink,1.4)+P('M-7 -33Q0 -42 7 -33','none',cream,1.5)))+C(0,0,13,wood)+bolt(0,0,7)
}
function spool(f){
 return R(-15,-24,30,48,6,f)+T(8,i=>L(-14,-18+5*i,14,-16+5*i,'#fff8',1.6))+R(-20,-27,40,8,3,wood)+R(-20,19,40,8,3,wood)
}
function jewel(k){
 return P('M-22 -5L-12 -16H12L22 -5L0 20Z',[rub,'url(#aqua)',grape,clay,'url(#leaf)'][k%5],ink,2.2)+P('M-22 -5H22M-10 -15L-7 -6L0 18L7 -6L11 -15M-7 -5L0 -15L7 -5','none','#fff8',1.7)+star(-9,-9,.55,'#fff')
}
function blade(f){
 return T(4,i=>rot(90*i,0,0,P('M0 2Q-11 -53 7 -83Q23 -106 54 -79Q86 -35 0 2Z',f,ink,2.5)+P('M12 -38Q15 -88 43 -74','none','#fff9',5)))+C(0,0,26,gold)+C(0,0,18,dial)+bolt(0,0,7)
}
function wDesign(which,n,active=false){
 const f=enamel(n),trim=[clay,pink,'url(#aqua)'][n],rims=R(48,284,264,23,9,wood,ink,3)+R(42,276,276,18,6,gold,ink,2.8);
 let base=shadow(180,317,143),items=[];
 const add=(x,y,p,r=29,k=.86,key='')=>items.push({x,y,art:p,r,k,key});
 switch(which){
 case 0:
  base+=rims+R(77,97,209,50,17,f,ink,3)+P('M213 118H279V238Q281 253 305 263V277H174V263Q221 249 211 195L201 165Q194 144 160 143L83 143V105Z',f,ink,3)+R(60,86,60,120,21,f,ink,3)+P('M133 111H219Q248 113 247 144V228','none',gold,5)+R(71,191,37,19,5,metal)+L(90,86,90,43,ink,5)+R(134,261,67,13,3,metal)+T(6,i=>L(141+i*10,265,141+i*10,269))+G(110,269,R(-55,-7,110,13,4,'url(#weave)'));
  add(283,123,reel(),49,.49,'pulley');add(90,54,spool(trim),29,.8);
  add(90,234,R(-6,-25,12,32,2,metal)+L(0,6,0,28,ink,3)+P('M-18 23H12L18 17','none',ink,4),27,.94,'needlework');
  add(165,124,flower(0,0,1.44,cream));add(241,205,C(0,0,20,gold)+screw(0,0,30,12));break;
 case 1:
  base+=R(49,252,42,58,9,gold)+R(269,252,42,58,9,gold)+R(34,44,292,155,38,wood,ink,4)+R(46,54,268,134,31,gold)+R(58,65,244,111,24,grape,ink,3)+T(10,i=>G(80+50*(i%5),88+56*(i>4),P('M0 -16L24 0L0 16L-24 0Z','#731f6133','#ffd79766',1.4)))+T(5,i=>bolt(80+50*i,116,3))+R(27,174,306,119,20,wood,ink,4)+P('M40 155H320L339 200H21Z',gold,ink,3)+P('M52 163H308L318 191H42Z','#703243')+R(24,198,312,16,5,gold)+R(37,266,286,14,5,gold);
  for(let i=0;i<3;i++)add(103+i*77,115,G(0,0,jewel((n+i)%5),i===1?1.52:1.09),32,.8,'gem'+i);
  add(180,236,R(-25,-21,50,43,9,gold)+heart(0,1,1.05,f),28,.87);
  add(78,239,flower(0,0,1.6,cream));break;
 case 2:
  base+=L(180,72,180,29,ink,7)+R(94,54,172,111,28,metal,ink,3.5)+R(105,65,150,85,21,f,ink,2.8)+R(150,154,60,30,4,black)+R(105,174,150,103,17,f,ink,3)+R(124,187,112,65,12,cream)+P('M153 131Q180 153 207 131','none',ink,4);
  for(let d of [-1,1]){
   let x=180+d*41;
   base+=R(x-15,268,30,30,5,metal)+R(x-29,288,58,24,10,black)+R(174+d*93,88,14,39,5,clay);
   let arm=R(-11,-4,22,59,9,metal)+C(0,0,17,clay)+T(3,i=>L(-10,21+i*10,10,21+i*10))+P('M-12 73A16 16 0 1 1 12 73','none',ink,11)+P('M-12 73A16 16 0 1 1 12 73','none',gold,6);
   base+=tagPart('arm'+d,G(180+d*89,195,arm,1,-d*27));
   add(x,102,C(0,0,28,cream)+C(0,0,19,black)+C(-6,-6,7,cream,'')+C(7,6,3,'#85c8ef',''),30,.9)
  }
  add(180,218,heart(0,0,1.56,rub),29,.9,'pulse');add(180,28,C(0,0,17,rub)+star(-6,-5,.5,cream),22,1);add(126,244,screw(0,0,45,12),20,1.4);break;
 case 3:
  base+=rims+R(126,236,94,48,9,black)+R(51,122,223,137,19,f,ink,3.5)+R(65,143,143,95,14,wood,ink,3)+R(73,150,127,80,10,black)+T(5,i=>R(81,160+i*13,111,5,2,metal,'',0))+P('M273 171L312 154V225L273 208Z',metal,ink,3)+R(216,137,40,55,9,cream)+T(4,i=>L(223,146+i*11,249,146+i*11,ink,4));
  if(active)base+=tagPart('beam',P('M314 166L355 130V250L314 213Z','#fffdb694',''));
  add(97,81,reel(1),49,.5,'filmA');add(219,81,reel(),49,.5,'filmB');
  add(315,190,R(-10,-41,20,82,7,black)+E(10,0,11,33,'url(#blue)',ink,2)+E(9,-9,3,13,'white'),31,.68);
  add(237,220,C(0,0,20,gold)+C(0,0,12,rub));add(141,190,emblem(n,0,0,1.6),27,.96);break;
 case 4:
  base+=P('M69 202C-6 -28 366 -28 293 202','none',ink,22)+P('M69 202C-6 -28 366 -28 293 202','none',clay,15)+P('M69 202C-6 -28 366 -28 293 202','none','#95532e',12,'stroke-dasharray="3 12"');
  base+=T(9,i=>G(56+i*31,165,jadeLeaf(0,0,1.48,25*(i%4)-40)))+P('M38 183H322L282 293Q277 306 256 306H104Q83 306 78 293Z',clay,ink,3)+P('M38 183H322L282 293Q277 306 256 306H104Q83 306 78 293Z','url(#weave)',ink,3)+T(4,i=>R(48+10*i,204+i*24,264-i*20,7,3,wood,ink,1.2))+R(31,176,298,25,9,wood,ink,3)+R(29,172,302,15,6,gold);
  add(180,235,bow(0,0,1.37,f),46,.62);add(180,93,flower(0,0,2.34,cream),32,.84,'leaf1');add(110,130,flower(0,0,2.6,pink),35,.78,'leaf2');
  add(245,130,flower(0,0,2.48,'url(#aqua)'),32,.82,'leaf3');add(179,156,flower(0,0,2,clay),28,.94,'leaf4');break;
 case 5:
  base+=R(104,284,152,28,11,f,ink,3)+R(95,296,170,16,8,wood)+P('M145 284Q165 250 163 185H197Q195 250 215 284Z',metal,ink,3)+C(180,137,118,f,ink,4)+C(180,137,107,cream,ink,3)+C(180,137,99,'url(#sky)',ink,2);
  add(180,137,blade(f),62,.28,'blades');add(180,277,R(-21,-12,42,24,7,gold)+bolt(0,0,8),24,1.17);add(76,137,screw(0,0,0,15),24,1.43);
  add(284,137,screw(0,0,45,15),24,1.43);add(180,31,emblem(n,0,0,1.11),22,1.4);break
 }
 const over=which===5?G(180,137,T(12,i=>rot(30*i,0,0,L(0,-98,0,-24,'#866044',2.25)))+C(0,0,65,'none','#866044',2)+C(0,0,96,'none','#866044',2.6)):'';
 return {base,items,over}
}
function built(w,n,active=false){
 let {base,items,over}=wDesign(w,n,active);
 return base+items.map(({x,y,art,key})=>key&&active?tagPart(key,G(x,y,art)):G(x,y,art)).join('')+over
}
models.push(...Array.from({length:6},(_,w)=>n=>built(w,n)));
frames.push(...Array(6).fill('1 -2 358 339'));
function assembly(){
 let {base,items,over}=wDesign(id-12,l);
 let partsInUse=items.slice(0,3+l);
 items.forEach(({x,y,art,r},i)=>{
  const placed=done(i)||i>=3+l;
  base+=placed?G(x,y,art):guidePart(x,y,art)+ring(x,y,Math.min(r,27));
 });
 return parts(partsInUse,base+over,'形を見て部品をはめよう','くぼみの中の形と部品を見比べよう。')
}
function animateWalnut(t){
 const a=Math.sin(t*6);
 switch(id){
  case 12:transform('pulley',trans(283,123,1,t*240));transform('needlework',trans(90,234+a*8));break;
  case 13:for(let i=0;i<3;i++)transform('gem'+i,trans(103+i*77,115-12*Math.abs(Math.sin(t*4+i)*a),1+.12*a));break;
  case 14:for(let d of [-1,1])transform('arm'+d,trans(180+d*89,195,1,-d*(27+Math.abs(a)*95)));transform('pulse',trans(180,218,1+.15*a));break;
  case 15:transform('filmA',trans(97,81,1,t*92));transform('filmB',trans(219,81,1,t*92));attr('beam','opacity',.74+.26*a);break;
  case 16:for(let [j,x,y] of [[1,180,93],[2,110,130],[3,245,130],[4,179,156]])transform('leaf'+j,trans(x,y+4*a,1,8*a*(j%2?1:-1)));break;
  case 17:transform('blades',trans(180,137,1,t*360));break
 }
}


;
// A hint describes one legal move from the current position. Indexes are per-open puzzle.
const listOf=(n,f=i=>i)=>Array.from({length:n},(_,i)=>f(i));
const same=(a,b)=>a.every((x,i)=>x===b[i]);
const swapIn=(a,i,j)=>{let b=a.slice();[b[i],b[j]]=[b[j],b[i]];return b};
function touchNext(next,win){
 s.puzzle=next;s.turns=(s.turns||0)+1;v.pick=null;
 if(win)complete()
}
function plaque(title,foot){
 return R(9,11,342,394,25,wood,ink,3)+R(16,18,328,380,20,'#ffdaa1','#794223',2)+R(21,23,318,370,16,'none','#fff2c6',2,'stroke-dasharray="4 5"')+
 [30,330].map(x=>bolt(x,37)+bolt(x,378)).join('')+chip(180,48,title,262)+chip(180,368,foot,270)
}
function coach(text,hint){status(text,hint,(s.turns||0)+'手')}
function syncDials(){
 const n=3+l,variant=id===0?0:id===13?1:2,g=s.puzzle??=listOf(n,i=>([1,3,1,2,1,2,3][i+variant]+l)%3+1);
 let b=plaque('針をみんな真上に','右どなりも一緒に回るよ'),step=310/n,tip=g.findIndex(t=>t);
 coach('つまみを押して針をそろえよう','左から順番に、針を真上に合わせよう。');
 b+=R(26,127,308,160,25,black,gold,3);
 return b+g.map((a,i)=>{
  let x=180+(i-(n-1)/2)*step,y=207;
  choice(x,y,step*.49,i===tip,()=>{let u=g.map((p,j)=>(p+(i===j||i+1===j?1:0))%4);touchNext(u,!u.some(Boolean))});
  return G(x,y,gear(0,0,42,12,metal)+C(0,0,34,a?dial:mint)+T(4,j=>bolt(...polar(0,0,27,j*90),3))+rot(a*90,0,0,P('M0 -27L7 5L0 13L-7 5Z',rub))+bolt(0,0,5),step/84)+P('M'+x+' 154l-7 -12h14Z',a?gold:mint)+C(x,264,7,a?'#76543a':'#86fbb5',cream,1.4)+tx(x,320,i+1,18)
 }).join('')
}
function stitchPath(){
 const w=l?4:3,h=3+(l===2?1:0),n=w*h,d=265/w,variant=id===1?0:id===12?1:2;
 // A continuous sample gives both endpoints. Each new order uses a different route.
 const path=[[[0,1,2,5,8,7,6,3,4],[1,2,5,8,7,4,3,0],[3,0,1,2,5,4,7,8]],
 [[0,4,8,9,10,11,7,3,2,1,5,6],[1,0,4,8,9,5,6,10,11,7,3],[4,0,1,5,9,10,11,7,3,2,6]],
 [[1,0,4,8,12,13,9,5,6,10,14,15,11,7,3,2],[2,3,7,11,15,14,10,6,5,1,0,4,8,12,13],[8,12,13,9,5,4,0,1,2,3,7,11,15,14,10,6]]][l][variant];
 const end=path.at(-1),a=s.puzzle??=[path[0]],last=a.at(-1);
 const near=(i,j)=>Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1;
 const next=(head,seen)=>path.filter(j=>!seen.includes(j)&&near(head,j)&&(j!==end||seen.length===path.length-1));
 function can(seen){return seen.length===path.length||next(seen.at(-1),seen).some(j=>can(seen.concat(j)))}
 const tip=next(last,a).find(j=>can(a.concat(j)))??a.at(-2),xy=i=>[180+(i%w-(w-1)/2)*d,208+(Math.floor(i/w)-(h-1)/2)*d];
 let b=plaque('全ての穴を通って花まで','縫った所を押すと戻れるよ')+R(38,75,284,266,23,'#ffedbc','#bc6834',3)+R(38,75,284,266,23,'url(#cloth)','');
 coach('上下左右にひと筆で縫おう',tip===a.at(-2)?'ひと針だけ戻して、別の道を試そう。':'花は最後に縫おう。斜めには進めないよ。');
 for(let i=1;i<a.length;i++)b+=L(...xy(a[i-1]),...xy(a[i]),ink,10)+L(...xy(a[i-1]),...xy(a[i]),'#be4147',6);
 return b+T(n,i=>{
  let [x,y]=xy(i);
  if(!path.includes(i))return jadeLeaf(x,y,1.15,30);
  let j=a.indexOf(i);
  if(i!==last)choice(x,y,d*.46,i===tip,()=>{
   if(j>=0)return touchNext(a.slice(0,j+1));
   if(!near(i,last))return note('隣の穴に針を通そう');
   if(i===end&&a.length!==path.length-1)return note('お花は最後だよ');
   touchNext(a.concat(i),i===end)
  });
  return (i===end?flower(x,y,1.7,rub):'')+C(x,y,13,i===last?mint:j<0?gold:rub)+C(x,y,6,j<0?black:cream,'')+(i===last?G(x,y,L(0,0,14,-18,ink,5)+L(0,0,14,-18,'white',2.5)+E(15,-19,3,4,metal,ink)): '')
 })
}
function cars(){
 const n=4+l;
 let a=s.puzzle??=[[4,2,3,1],[4,5,3,1,2],[6,5,3,4,1,2]][l].slice();
 let b=plaque('左から小さい順に','下のボタンで左右を交換'),d=304/n,tip=a.findIndex((z,i)=>z>a[i+1]);
 coach('車両を番号順につなごう','大きな番号が左に来たところで入れ替えよう。');
 b+=R(24,208,312,10,4,metal)+T(n*2,i=>R(28+i*d/2,219,d*.37,9,2,wood));
 return b+a.map((p,i)=>{
  let x=180+(i-(n-1)/2)*d;
  if(i+1<n)choice(x+d/2,289,Math.min(33,d*.49),i===tip,()=>{let u=swapIn(a,i,i+1);touchNext(u,u.every((x,j)=>x===j+1))});
  return G(x,174,R(-25,-37,50,65,6,colors[p-1])+R(-20,-30,40,48,6,dial)+tx(0,5,p,30)+(R(-27,-42,54,9,4,wood)+[-16,16].map(t=>C(t,30,8,black)+bolt(t,30,4)).join('')),Math.min(d/57,1))+(i+1<n?G(x+d/2,289,C(0,3,24,wood)+C(0,0,24,mint)+P('M-14 -5H13L6 -12M14 5H-13L-6 12','none',cream,3.5)):'')
 }).join('')
}
function mosaic(){
 const w=l?4:3,h=l===2?4:3,d=267/w,n=w*h,variant=id===3?0:id===12?1:2;
 const mask=s.puzzle??=[[85,158,341],[1261,1366,2790],[37173,42858,27561]][l][variant];
 const effect=i=>listOf(n,j=>Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))<=1?1<<j:0).reduce((a,b)=>a|b);
 const field=m=>listOf(n,i=>m>>i&1?effect(i):0).reduce((a,b)=>a^b),out=field(mask);
 const wire=id===14;
 let b=plaque(wire?'全てのランプをつけよう':'全てのマスに花を咲かせよう','上下左右も一緒に変わるよ');
 coach(wire?'配線をつないで点灯させよう':'つぼみと花を切り替えよう','押した所と上下左右が入れ替わるよ。');
 return b+T(n,i=>{
  let x=180+(i%w-(w-1)/2)*d,y=207+(Math.floor(i/w)-(h-1)/2)*d,off=out>>i&1;
  choice(x,y,d*.49,mask>>i&1,()=>{let u=mask^(1<<i);touchNext(u,!field(u))});
  return G(x,y,R(-31,-29,62,62,10,wood)+R(-31,-32,62,62,10,off?black:colors[(i+variant)%6])+P('M-25 12V-20Q-25 -26 -19 -26H5','none','#fff8',3)+(wire?C(0,0,17,off?metal:gold)+C(0,0,11,off?black:cream)+(off?'':T(6,j=>rot(j*60,0,0,L(0,-21,0,-25,cream,3)))):off?jadeLeaf(0,5,.91,25):flower(0,0,1.42,dial)+bolt(0,0,6)),d/68)
 })
}
function nearestSet(targets,current){
 const score=z=>z.toString(2).split('1').length;
 return targets.reduce((a,b)=>score(a^current)<=score(b^current)?a:b)^current
}
function circuits(){
 const n=6+l,offset=id===4?0:3,entries=[1,4,2,5,3,6,7,2,1,4,6,3,7,5,1,2].slice(offset+l,offset+l+n),a=s.puzzle??=0;
 function totals(m){return listOf(3,j=>entries.reduce((t,z,i)=>t+((m>>i&1)&&(z>>j&1)?1:0),0))}
 const aim=totals([45,91,189][l]),now=totals(a);
 const solutions=v.fits??=listOf(1<<n).filter(i=>same(totals(i),aim)),tip=nearestSet(solutions,a);
 let b=plaque('上の３つを目標の数に','スイッチの印を数えよう');
 coach('印の数をぴったり合わせよう','下のスイッチを押すと、付いている印の分だけ数が変わるよ。');
 b+=T(3,j=>G(80+100*j,128,R(-44,-43,88,86,14,now[j]===aim[j]?mint:metal)+R(-36,-35,72,70,10,dial)+emblem(j,0,-12,1.12)+tx(0,25,now[j]+' / '+aim[j],21)));
 return b+T(n,i=>{
  let x=180+(i%4-(Math.min(4,n-4*Math.floor(i/4))-1)/2)*77,y=218+Math.floor(i/4)*80,on=a>>i&1;
  choice(x,y,37,tip>>i&1,()=>{let u=a^(1<<i);touchNext(u,solutions.includes(u))});
  return G(x,y,R(-36,-30,72,68,11,wood)+R(-36,-34,72,67,11,on?gold:dial)+T(3,j=>entries[i]>>j&1?emblem(j,(j-1)*21,-10,.69):C((j-1)*21,-10,2,'#be9568',''))+R(-19,10,38,14,7,on?mint:black)+C(on?12:-12,17,9,on?cream:metal))
 })
}
// The largest search below has 360 reachable boards. Cache the remaining moves while playing.
function lead(state,goal,actions){
 if(same(state,goal))return -1;
 const key=a=>a.join(','),first=key(state);
 if(v.route?.has(first))return v.route.get(first);
 let todo=[state],parents=new Map([[first,null]]);
 for(let a of todo){
  for(let [step,next] of actions(a)){
   let k=key(next);
   if(parents.has(k))continue;
   parents.set(k,[step,key(a)]);
   if(same(next,goal)){
    v.route=new Map();
    while(k!==first){let [move,prev]=parents.get(k);v.route.set(prev,move);k=prev}
    return v.route.get(first)
   }
   todo.push(next)
  }
 }
 return -1
}
const ponds=[
 [[5,20,2,[21,3,24,0,9]],[6,30,15,[21,17,32,18,10,26,13,12]],[6,24,13,[34,2,30,18,31,9,26,12,23]]],
 [[5,10,2,[23,15,5,20,0]],[6,29,31,[35,18,0,33,4,28,11,20]],[6,12,10,[17,23,24,16,9,13,1,26,7]]]
];
function icePath(){
 const robot=id===14,[n,origin,end,rocks]=ponds[+robot][l],a=s.puzzle??=[origin],d=258/n;
 function actions([p]){
  return moves.map(([dx,dy],i)=>{
   let x=p%n,y=Math.floor(p/n);
   while(x+dx>=0&&x+dx<n&&y+dy>=0&&y+dy<n&&!rocks.includes(x+dx+(y+dy)*n)){x+=dx;y+=dy}
   return [i,[x+y*n]]
  })
 }
 const tip=lead(a,[end],actions);
 coach(robot?'ロボをおうちへ帰そう':'雪玉をおうちへ届けよう','岩か端まで滑るよ。家の上で止まろう。');
 return chip(180,29,'岩か端まで一直線に滑るよ',252)+R(42,54,276,276,14,wood,ink,3)+T(n*n,i=>{
  let x=180+(i%n-(n-1)/2)*d,y=192+(Math.floor(i/n)-(n-1)/2)*d;
  return G(x,y,R(-24,-24,48,48,6,i===end?gold:'url(#sky)','#71a6a2',1.2)+
  (rocks.includes(i)?P('M-20 11L-18 -9L-4 -19L12 -14L20 9L7 18H-10Z',metal)+P('M-17 -8L-4 -17L11 -13L12 -7L-4 -11Z',cream,''):i===end?R(-13,-3,26,19,3,dial)+P('M-20 -3L0 -19L20 -3Z',rub)+R(-4,4,8,12,1,wood):P('M-18 -6L-7 -17M-5 -13L2 -20','none','#fff8',3))+
  (i===a[0]?robot?R(-19,-15,38,32,8,mint)+C(-8,0,5,cream)+C(8,0,5,cream)+bolt(0,-18):C(0,0,18,dial)+E(-6,-6,6,4,'white')+C(0,0,18,'url(#bubble)'):'') ,d/50)
 })+actions(a).map(([i,next])=>{
  let x=63+78*i,y=372;
  choice(x,y,32,i===tip,()=>{if(same(a,next))return note('そちらへは進めないよ');touchNext(next,next[0]===end)});
  return arrowPic(x,y,i,same(a,next)?metal:mint)
 }).join('')
}
function tiles(){
 const target=[1,2,3,4,5,0],film=id===15;
 function actions(a){
  let i=a.indexOf(0);
  return listOf(6).filter(j=>Math.abs(i%3-j%3)+Math.abs((i/3|0)-(j/3|0))===1).map(j=>[j,swapIn(a,i,j)])
 }
 if(!s.puzzle){
  let boards=[target],known=new Set([target.join('')]);
  for(let b of boards)for(let [,a] of actions(b))if(!known.has(a.join(''))){boards.push(a);known.add(a.join(''))}
  s.puzzle=boards[[38,152,314][l]+(film?14:0)]
 }
 const a=s.puzzle,tip=lead(a,target,actions),allowed=actions(a);
 coach('空きマスに動かして並べよう','上に１・２・３、下に４・５。空きマスは右下だよ。');
 return plaque('上に 1・2・3　下に 4・5','空きマスの隣を押そう')+R(26,91,308,231,13,black)+T(6,i=>{
  let x=80+100*(i%3),y=152+109*Math.floor(i/3),p=a[i];
  if(!p)return E(x,y,30,26,'#200f0a')+P('M-9 0H9M0 -9V9','none','#f3d79b',3,'transform="translate('+x+' '+y+')"');
  const legal=allowed.find(([j])=>j===i);
  if(legal)choice(x,y,51,i===tip,()=>touchNext(legal[1],same(legal[1],target)));
  return G(x,y,R(-47,-51,94,102,6,dial,legal?'#fbce63':ink,3)+R(-41,-44,82,65,4,colors[(p+2*l+film)%6])+G(0,-10,littleFace((p+film)%6),.92)+tx(0,44,p,23))
 })
}
const glassBoards=[
 [[4,3,1,[12,2,6,5,0],25],[5,1,2,[15,16,3,7,11,2,18],121],[5,1,0,[4,24,5,10,12,23,3,6,2],403]],
 [[4,3,3,[1,3,15,13,6],25],[5,0,3,[17,8,12,7,2,6,13],100],[5,1,4,[21,17,20,2,0,1,19,9,4],372]],
 [[4,2,0,[2,11,14,9,13],7],[5,4,0,[7,19,2,1,20,9,15],94],[5,3,1,[9,18,0,12,1,15,8,6,19],301]]
];
function mirrors(){
 const air=id===17,[n,entrance,exit,glass,initial]=glassBoards[id===7?0:air?2:1][l],a=s.puzzle??=initial,d=266/n;
 const px=x=>180+(x-(n-1)/2)*d,py=y=>207+(y-(n-1)/2)*d;
 function trace(mask,line=false){
  let x=-1,y=entrance,dir=1,str=line?'M20 '+py(y):'';
  for(let k=0;k<4*n*n;k++){
   let [dx,dy]=moves[dir];x+=dx;y+=dy;
   if(x<0||x>=n||y<0||y>=n)return line?str+'L'+clamp(px(x),23,337)+' '+clamp(py(y),68,346):x===n&&y===exit;
   let j=glass.indexOf(x+n*y);
   if(j>=0){if(line)str+='L'+px(x)+' '+py(y);dir^=(mask>>j&1)?3:1}
  }
  return line?str:false
 }
 const valid=v.fits??=listOf(1<<glass.length).filter(m=>trace(m)),tip=nearestSet(valid,a),str=trace(a,true);
 coach(air?'羽根を回して風を花まで届けよう':'鏡を回して光を花まで届けよう','斜めの板を押すと向きが変わるよ。出口から逆にたどってみよう。');
 let b=plaque((air?'風':'光')+'を左から右の花へ','斜めの板で直角に曲がるよ')+R(42,69,276,276,12,black,gold,3)+T(n*n,i=>R(px(i%n)-d/2+1,py(i/n|0)-d/2+1,d-2,d-2,5,'#425658','#806347',1));
 b+=T(glass.length,j=>{
  let q=glass[j],x=px(q%n),y=py(q/n|0);
  choice(x,y,d*.49,tip>>j&1,()=>{let u=a^1<<j;touchNext(u,valid.includes(u))});
  return G(x,y,C(0,0,22,wood,gold,1.5)+R(-25,-6,50,12,5,metal)+L(-21,-2,20,-2,'white',2),d/58,a>>j&1?45:-45)
 });
 return b+P(str,'none',air?'#66efcc99':'#fb9f3699',10)+P(str,'none',air?'#cafff7':'#fff790',4)+G(22,py(entrance),C(0,0,18,air?mint:gold)+P('M-6 -9L9 0L-6 9Z',cream))+flower(337,py(exit),1.32,rub)
}
function cargo(){
 const gem=id===13,n=6+l+(gem?1:0),count=2+l+(gem?1:0),weight=[4,9,2,7,5,1,8,3,6].slice(0,n),a=s.puzzle??=0;
 const sum=m=>weight.reduce((z,p,i)=>z+(m>>i&1?p:0),0),size=m=>weight.reduce((z,p,i)=>z+(m>>i&1),0),goal=[11,14,19,24][count-2];
 const valid=v.fits??=listOf(1<<n).filter(u=>size(u)===count&&sum(u)===goal);
 const tip=nearestSet(valid,a);
 coach(gem?'宝石を選んで値段を合わせよう':'積み荷の重さを合わせよう','選んだ品物を押すと戻せるよ。数と合計の両方をそろえよう。');
 return plaque('目標　'+count+' 個で 合計 '+goal,'いま　'+size(a)+' 個で 合計 '+sum(a))+T(n,i=>{
  let x=180+(i%3-(Math.min(n-Math.floor(i/3)*3,3)-1)/2)*97,y=207+(Math.floor(i/3)-(Math.ceil(n/3)-1)/2)*88,on=a>>i&1;
  choice(x,y,42,tip>>i&1,()=>{let u=a^1<<i;touchNext(u,valid.includes(u))});
  return G(x,y,R(-41,-38,82,80,11,wood)+R(-41,-41,82,78,11,on?mint:gem?grape:clay,on?cream:ink,on?4:2)+
  (gem?G(0,-13,jewel(i),.92):P('M-34 -33L34 27M34 -33L-34 27','none','#8c4b29',5)+bolt(-34,-32,4)+bolt(34,-32,4))+
  (on?C(30,-31,12,mint,cream)+P('M24 -31l4 5l8 -10','none',cream,3):'')+R(-18,gem?4:-19,36,32,5,dial)+tx(0,gem?29:6,weight[i],24))
 })
}
function vessels(){
 const cap=(id===9?[[8,5,3],[10,7,3],[12,7,5]]:[[10,7,3],[14,9,5],[16,9,7]])[l],half=cap[0]/2,goal=[half,half,0],a=s.puzzle??=[cap[0],0,0];
 function actions(z){
  let list=[];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j&&z[i]&&z[j]<cap[j]){
   let t=Math.min(z[i],cap[j]-z[j]),q=z.slice();q[i]-=t;q[j]+=t;list.push([i*3+j,q])
  }
  return list
 }
 const step=lead(a,goal,actions),from=Math.floor(step/3),tip=v.pick==null?from:v.pick===from?step%3:v.pick;
 coach(v.pick==null?'注ぐ方を選ぼう':'受け取る方を選ぼう','空か満杯になるまで注ぐよ。同じ容器を押すと選び直せるよ。');
 return plaque('左から '+goal.join(' ・ ')+' に分けよう','上限は左から '+cap.join(' ・ '))+T(3,i=>{
  let x=78+i*102,y=282,h=cap[i]*190/cap[0],water=a[i]*190/cap[0],selected=v.pick===i;
  choice(x,204,50,i===tip,()=>{
   if(v.pick===i){v.pick=null;return}
   if(v.pick==null){if(!a[i])return note('空の容器だよ');v.pick=i;return}
   let u=actions(a).find(([p])=>p===v.pick*3+i);
   if(!u)return note('ここは満杯だよ');
   touchNext(u[1],same(u[1],goal))
  });
  tools.at(-1).data.box=[50,76,340];
  return G(x,y,(selected?R(-48,-202,96,258,17,'#f6ac49','#b74325',3):'')+R(-39,-h,78,h,12,dial)+
   (water?R(-35,-water+2,70,water-2,9,id===9?clay:'url(#aqua)','')+E(0,-water+7,34,5,id===9?'#ffc572':'#b6f5e9'):'')+
   R(-44,-h-6,88,13,6,metal)+T(cap[i]-1,j=>L(-36,-(j+1)*190/cap[0],-22,-(j+1)*190/cap[0],ink,2))+
   R(-24,13,48,35,10,a[i]===goal[i]?mint:dial)+tx(0,39,a[i],25))
 })
}
function branch(){
 const n=l+2,m=n*2+1,d=305/m,aim=listOf(m,i=>i<n?2:i===n?0:1),a=s.puzzle??=aim.slice().reverse();
 function actions(z){let hole=z.indexOf(0);return listOf(m).filter(i=>i!==hole&&Math.abs(i-hole)<=2).map(i=>[i,swapIn(z,i,hole)])}
 const valid=actions(a),tip=lead(a,aim,actions);
 coach('左右のフクロウを入れ替えよう','空き枝には、隣かひとつ飛ばした子が移れるよ。');
 return plaque('下の見本と同じ並びに','隣か１羽を飛び越えて移動')+P('M20 241Q177 222 341 240','none',ink,21)+P('M20 241Q177 222 341 240','none','#a7653a',15)+jadeLeaf(42,124,1.4,-48)+jadeLeaf(304,119,1.3,47)+T(m,i=>{
  let x=180+(i-n)*d,y=202,kind=a[i],next=valid.find(([p])=>p===i);
  if(kind)choice(x,y,d*.49,i===tip,()=>{if(!next)return note('もう少し近い子を選ぼう');touchNext(next[1],same(next[1],aim))});
  return G(x,y,kind?P('M-22 11Q-24 -18 -22 -27L-11 -20Q0 -24 11 -20L22 -27Q34 30 0 29Q-18 27 -22 11Z',kind===1?rub:mint)+[-9,9].map(z=>C(z,-6,10,dial)+C(z,-6,4,ink)).join('')+P('M-5 2L0 9L5 2Z',gold)+emblem(kind-1,0,16,.65):C(0,0,20,'none',ink,2,'stroke-dasharray="4 4"'),d/54)+
  (aim[i]?C(x,300,d*.33,aim[i]===1?rub:mint)+emblem(aim[i]-1,x,300,d/54):C(x,300,d*.28,'none',ink,2,'stroke-dasharray="3 3"'))
 })
}
function baskets(){
 const blooms=id===16,n=6+l,bin=l||blooms?3:2,weights=(blooms?[[3,8,6,7,4,2],[5,8,2,6,4,3,5],[5,9,3,7,2,6,1,6]]:[[7,5,8,3,4,1],[7,4,8,3,5,2,1],[4,8,5,3,6,7,2,1]])[l];
 const total=weights.reduce((a,b)=>a+b)/bin,a=s.puzzle??=Array(n).fill(0);
 function fill(z){let sums=Array(bin).fill(0);z.forEach((j,i)=>sums[j]+=weights[i]);return sums}
 const solved=z=>fill(z).every(t=>t===total),now=fill(a);
 if(!v.plans){
  v.plans=[];
  function walk(z,sums){
   if(z.length===n){v.plans.push(z);return}
   for(let i=0;i<bin;i++){let u=sums.slice();u[i]+=weights[z.length];if(u[i]<=total)walk(z.concat(i),u)}
  }
  walk([],Array(bin).fill(0))
 }
 const cost=z=>z.reduce((r,j,i)=>r+(j-a[i]+bin)%bin,0),plan=v.plans.reduce((b,c)=>cost(b)<=cost(c)?b:c);
 coach(blooms?'花束の本数をそろえよう':'袋の重さを同じにしよう','品物を押すたびに入れ先の印が変わるよ。上の合計をそろえよう。');
 return plaque('各'+(blooms?'花束':'袋')+'の合計を '+total+' に','押して入れ先を変えよう')+T(bin,i=>{
  let x=180+(i-(bin-1)/2)*101;
  return G(x,118,R(-46,-36,92,72,16,now[i]===total?mint:wood)+R(-40,-30,80,60,13,dial)+emblem(i,-21,0,1.2)+tx(16,9,now[i],25))
 })+T(n,i=>{
  let x=180+(i%4-(Math.min(n-4*Math.floor(i/4),4)-1)/2)*78,y=210+91*Math.floor(i/4);
  choice(x,y,38,a[i]!==plan[i],()=>{let u=a.slice();u[i]=(u[i]+1)%bin;touchNext(u,solved(u))});
  return G(x,y,R(-35,-40,70,78,13,colors[a[i]])+R(-30,-34,60,44,10,dial)+(blooms?flower(-16,-12,.88,colors[i%6]):seed(i%3,-15,-12,.6))+tx(13,-3,weights[i],24)+emblem(a[i],0,24,.88))
 })
}
function stackRings(){
 const n=3+l,last=1,initial=0,goal=Array(n).fill(last),a=s.puzzle??=Array(n).fill(initial);
 function actions(z){
  let list=[];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   let p=z.indexOf(i),q=z.indexOf(j);
   if(i!==j&&p!==-1&&(q<0||p<q)){let u=z.slice();u[p]=j;list.push([i*3+j,u])}
  }
  return list
 }
 const step=lead(a,goal,actions),from=Math.floor(step/3),tip=v.pick==null?from:v.pick===from?step%3:v.pick;
 coach(v.pick==null?'一番上を取る棒を選ぼう':'移したい棒を選ぼう','小さい輪の上には大きい輪を置けないよ。もう一度押すと選び直せるよ。');
 return plaque('真ん中の棒に全て移そう','小さい輪はいつも上に')+R(23,285,314,32,9,wood)+T(3,i=>{
  let x=78+i*102,tower=listOf(n).filter(j=>a[j]===i).reverse();
  choice(x,205,50,i===tip,()=>{
   if(v.pick===i){v.pick=null;return}
   if(v.pick==null){if(!tower.length)return note('この棒には何もないよ');v.pick=i;return}
   const u=actions(a).find(([p])=>p===v.pick*3+i);
   if(!u)return note('大きな輪は下に置こう');
   touchNext(u[1],same(u[1],goal))
  });
  tools.at(-1).data.box=[50,76,340];
  return G(x,283,R(-8,-156,16,159,7,metal)+C(0,-158,12,gold)+(i===last?star(0,-191,1.5,rub):'')+tower.map((z,k)=>{
   let w=23+z*5.6,up=v.pick===i&&k===tower.length-1;
   return G(0,-14-28*k-(up?25:0),R(-w,-13,2*w,26,9,colors[z],up?'white':ink,up?4:2)+L(-w+6,-7,w-6,-7,'#fff9',2)+tx(0,7,z+1,17,cream))
  }).join('')+bolt(0,18,7))
 })
}
function challenge(){
 return [syncDials,stitchPath,cars,mosaic,circuits,icePath,tiles,mirrors,cargo,vessels,branch,baskets,stitchPath,stackRings,icePath,tiles,baskets,mirrors][id]()
}
function walnutStage(){
 if(!s.phase)return assembly();
 return [[threading,mosaic],[cargo,syncDials],[mosaic,circuits],[filmstrip,mirrors],[vessels,stitchPath],[bearings,syncDials]][id-12][s.phase-1]()
}

// Wind back a length of film. Flipping the first k frames is its own inverse.
function filmstrip(){
 const n=4+l,goal=listOf(n,i=>i+1),a=s.puzzle??=[[3,1,4,2],[2,4,1,5,3],[4,1,6,2,5,3]][l].slice();
 const options=z=>listOf(n-1,i=>[i+1,z.slice(0,i+2).reverse().concat(z.slice(i+2))]);
 const tip=lead(a,goal,options),d=306/n;
 coach('フィルムを番号順に並べよう','左端から押したコマまでが逆順になるよ。大きい数字を右へ運ぼう。');
 return plaque('左から小さい順に','左端から押した所まで逆順')+
  G(83,122,reel(),.74)+G(277,122,reel(1),.74)+R(20,160,320,125,7,black)+
  T(20,i=>R(25+15.5*i,165,12,8,2,cream,'')+R(25+15.5*i,272,12,8,2,cream,''))+
  T(n,i=>{
   let p=a[i],x=180+(i-(n-1)/2)*d;
   if(i){choice(x,228,d*.48,i===tip,()=>{let u=options(a)[i-1][1];touchNext(u,same(u,goal))});
    tools.at(-1).data.box=[d*.49,174,342]}
   return G(x,222,R(-d*.46,-43,d*.92,86,5,colors[p-1])+G(0,-17,littleFace(p-1),.66)+R(-18,6,36,32,7,cream)+tx(0,31,p,24)+(i?G(0,95,arrowPic(0,0,3),.83):''))
  })
}
// Each pair of thread guides exchanges the colours and symbols that they carry.
function threading(){
 const n=4+l,goal=listOf(n),a=s.puzzle??=[[3,1,0,2],[2,4,3,0,1],[4,3,1,5,2,0]][l].slice(),d=304/n,px=i=>180+(i-(n-1)/2)*d;
 const patches=i=>i===4?G(0,0,jewel(2),.6):i===5?bolt(0,0,9):emblem(i);
 const tip=a.findIndex((z,i)=>z!==i),other=a.indexOf(tip),handle=v.pick==null?tip:v.pick===tip?other:v.pick===other?tip:v.pick;
 coach(v.pick==null?'２つの糸巻きを入れ替えよう':'もう１つの糸巻きを選ぼう','糸が交差しないように、糸巻きと下の印をそろえよう。');
 return plaque('糸の交差をほどこう','２つずつ押して入れ替え')+
  R(27,272,306,62,9,'url(#weave)')+
  a.map((z,i)=>{
   let str='M'+px(i)+' 141C'+px(i)+' 213 '+px(z)+' 202 '+px(z)+' 287';
   return P(str,'none',ink,8)+P(str,'none',colors[z],5)
  }).join('')+
  a.map((z,i)=>{
   let x=px(i),y=121;
   choice(x,y,d*.47,handle===i,()=>{
    if(v.pick===i)v.pick=null;
    else if(v.pick==null)v.pick=i;
    else {let u=swapIn(a,i,v.pick);touchNext(u,same(u,goal))}
   });
   tools.at(-1).data.box=[d*.49,77,165];
   return G(x,y,(v.pick===i?R(-24,-40,48,80,13,'#fffa9d','#2c7760',4):'')+spool(colors[z])+C(0,0,16,dial)+patches(z)+C(0,183,20,dial)+G(0,183,patches(i)))
  }).join('')
}
// Rotate adjacent bearings together. A notch at the top completes each concentric ring.
function bearings(){
 const n=3+l,base=6,goal=Array(n).fill(0),a=s.puzzle??=[[3,2,4],[4,1,5,2],[2,4,3,5,1]][l].slice();
 const tip=a.findIndex(Boolean),pitch=97/n;
 coach('切り欠きを真上にそろえよう','外側から順に合わせよう。ひとつ内側の輪は逆に回るよ。');
 return plaque('ひとつ内側も逆に回るよ','下の番号で輪を回そう')+
  G(180,188,C(0,0,115,black)+T(6,j=>rot(j*60,0,0,L(0,-117,0,-22,'#fff3',2)))+
  T(n,i=>{
   let r=110-pitch*(i+.5);
   return G(0,0,C(0,0,r,'none',colors[i],pitch-3,'stroke-dasharray="'+(2*Math.PI*r-pitch)+' '+pitch+'" stroke-dashoffset="'+(-pitch*.5)+'" stroke-linecap="butt"')+
    G(-r,0,C(0,0,pitch*.45,cream,ink,1.2)+tx(0,5,i+1,14),1,90-a[i]*60),1,a[i]*60-90)
  })+bolt(0,0,15)+P('M-8 -119H8L0 -105Z',rub))+
  T(n,i=>{
   let x=180+(i-(n-1)/2)*56,y=327;
   choice(x,y,24,tip===i,()=>{let u=a.map((z,j)=>(base+z+(i===j?1:i+1===j?-1:0))%base);touchNext(u,same(u,goal))});
   return G(x,y,C(0,0,21,colors[i])+C(0,0,14,cream)+tx(0,7,i+1,19))
  })
}

;
// Expert shelf. Save indices 0–53 stay unchanged.
jobs.push(
 {name:'蜜しぼり器',names:['初夏のアカシア','クローバーの丘','山栗のはちみつ'],titles:['組立','花畑','配管','蜂の巣'],fin:['ひとさじだけ、味見してみる？','草の香りがふわっと広がるね。','こんがり焼いたパンにぴったり。']},
 {name:'タイプライター',names:['森の喫茶店','お茶会の招待状','焼きたての看板'],titles:['キー','リボン','字模様','活字'],fin:['最初の一枚は、お品書きだよ。','これでみんなを招待できるね。','お店の入り口に貼っておこう。']},
 {name:'観覧車',names:['丘の遊園地','夕暮れの広場','夜のともしび'],titles:['組立','座席','電球','回転'],fin:['いちばん上から家が見えたよ。','夕焼けをもう一周、いいかな？','明かりがつくと、まるで花みたい。']},
 {name:'石窯オーブン',names:['朝の丸パン','りんごのパイ','お祝いの焼き菓子'],titles:['部品','焼き印','分量','火加減'],fin:['ぱりっといい音がしたよ。','窓の外までりんごの香り。','さあ、冷めないうちにどうぞ。']},
 {name:'からくり金庫',names:['木の実の貯金','小さな宝もの','店主の大切な物'],titles:['金具','合言葉','目盛','留め金'],fin:['冬の分は大事にしまおう。','宝ものは、拾ったボタンだって。','中身は工房の最初のはんこだよ。']},
 {name:'手織り機',names:['おそろいのしおり','野いちご色の帯','冬ごもりの毛布'],titles:['糸巻き','糸順','糸ほどき','花模様'],fin:['二人で同じ本を読もうね。','かごに結ぶとよく似合うね。','長い冬もあたたかく過ごせそう。']}
);

function honeyCell(f=gold){
 return P('M0 -29L25 -14V14L0 29L-25 14V-14Z',f,ink,2.4)+P('M-19 6V-10L0 -21L10 -15','none','#fff9',3.5)
}
function breadBun(k=0){
 return E(0,4,28,18,'#91452b',ink,2)+E(0,0,28,20,k===1?gold:clay,ink,2.4)+(k===2?flower(0,0,1.14,cream):T(3,i=>P('M'+(-14+10*i)+' -10l6 10','none','#fff1b7',3.4)))
}
function carCup(k,f){
 return R(-18,-17,36,35,13,cream,ink,2.2)+R(-15,-12,30,16,7,black)+G(0,-3,littleFace(k%6),.34)+R(-21,0,42,19,8,f,ink,2.3)+L(-16,5,16,5,'#fff7c6',2.1)+bolt(0,11,4)
}
function honeyModel(j,n,assemble=false,live=false){
 const color=[mint,rub,'url(#blue)'][n],accent=[clay,grape,mint][n],sw=i=>colors[(i+n)%6];
 let body=shadow(180,320,140),loose=[],finish='';
 const add=(x,y,art,r=25,k=.86,key='')=>loose.push({x,y,art,r,k,key});
 const tube=(x,y,x2,y2,w=10)=>L(x,y,x2,y2,ink,w+5)+L(x,y,x2,y2,gold,w);
 const trim=(x,y,w)=>R(x,y,w,17,6,wood,ink,2.8)+L(x+5,y+4,x+w-5,y+4,'#fff5ae',2);
 if(j===0){
  body+=R(67,236,23,77,8,wood)+R(246,236,23,77,8,wood)+P('M52 91Q158 50 282 91L263 245Q177 283 70 245Z',clay,ink,4)+T(9,i=>L(58+24*i,100,74+i*20,246,'#71382099',2.6))+T(2,i=>R(54+i*10,115+100*i,224-i*20,18,8,metal,ink,2.7))+E(167,90,115,31,gold,ink,3)+E(167,90,98,20,'#7b4430',ink,2)+tube(167,92,167,37,11)+tube(167,37,255,37,10)+tube(254,214,305,214)+tube(305,214,305,239)+R(278,268,56,47,10,'url(#aqua)',ink,3)+R(282,281,48,29,7,gold)+R(274,264,64,10,4,cream);
  if(live)body+=tagPart('drip',G(305,245,P('M0 -9Q-14 9 0 10Q14 9 0 -9',gold)));
  add(166,173,honeyCell(gold)+flower(0,0,1.12,cream),30,.7);add(255,40,R(-12,-24,24,48,10,color),25,.9);add(305,214,C(0,0,15,metal)+bolt(0,0,7));add(168,78,gear(0,0,25,10,color),25,.88,'press');
  add(82,113,screw(0,0,32,15));add(246,113,screw(0,0,-28,15));add(94,222,emblem(n,0,0,1.53));add(232,224,emblem(n+1,0,0,1.4));
 }else if(j===1){
  body+=R(40,130,280,165,27,color,ink,4)+R(31,102,298,44,11,black,ink,3)+R(26,109,308,11,5,metal)+R(83,23,194,108,8,cream,ink,3)+T(4,i=>R(107,47+i*17,141-14*i,4,2,'#b48567',''))+P('M56 179H304L336 262Q343 287 319 293H41Q17 287 24 262Z',color,ink,3)+R(31,274,298,30,11,wood,ink,3)+trim(25,276,310)+R(50,177,260,82,10,black);
  body+=T(14,i=>G(70+36*(i%7),198+39*(i>6),C(0,1,15,metal)+C(0,-1,13,dial)+tx(0,4,String.fromCharCode(65+i),14)));
  add(58,108,spool(accent),23,.77);add(302,108,spool(clay),23,.77);
  add(180,144,R(-29,-16,58,32,10,gold)+P('M-15 -6L0 6L15 -6',cream),25,.7,'type');
  add(98,151,C(0,0,22,black)+C(0,0,17,metal)+bolt(0,0,7));add(262,151,C(0,0,22,black)+C(0,0,17,gold)+bolt(0,0,7));
  add(180,267,R(-55,-9,110,19,8,cream),26,.41);add(63,268,buttonArt(0,0,16,rub));add(297,268,buttonArt(0,0,16,mint));
 }else if(j===2){
  body+=tube(85,303,180,152,18)+tube(275,303,180,152,18)+trim(46,296,268);
  const ringArt=C(0,0,111,'none',ink,14)+C(0,0,111,'none',gold,8)+C(0,0,86,'none',ink,4)+T(7,i=>rot(i*360/7,0,0,tube(0,0,0,-112,5)+bolt(0,-82,5)));
  body+=tagPart('ferris',G(180,147,ringArt));
  for(let i=0;i<7;i++){
   let [x,y]=polar(180,147,110,i*360/7);
   add(x,y,carCup(i,sw(i)),27,.98,'cabin'+i)
  }
  add(180,147,C(0,0,32,color)+flower(0,0,1.85,cream),32,.66);
 }else if(j===3){
  body+=R(33,221,294,93,14,wood,ink,3)+P('M31 248V161A149 133 0 0 1 329 161V248Z',clay,ink,3.2)+T(5,i=>L([81,45,35,34,34][i],63+i*40,360-[81,45,35,34,34][i],63+i*40,'#85452a',3))+T(17,i=>L(65+i%6*44+(Math.floor(i/6)%2)*21,104+Math.floor(i/6)*40,65+i%6*44+(Math.floor(i/6)%2)*21,140+Math.floor(i/6)*40,'#87452e',2));
  body+=P('M69 228V170A111 85 0 0 1 291 170V228Z',black,ink,8)+P('M79 221V170A101 76 0 0 1 281 170V221Z','#703527',gold,5)+tagPart('ovenlight',G(180,203,P('M-78 0Q-91 -22 -52 -57Q-51 -41 -35 -36Q-13 -54 -9 -91Q16 -83 25 -47Q52 -77 48 -51Q85 -42 77 0Z',rub)+P('M-39 0Q-53 -28 -14 -59Q-19 -36 2 -30Q21 -62 42 0Z',gold)))+trim(22,225,316)+R(66,256,228,41,13,color);
  add(180,62,C(0,0,24,metal)+C(0,0,19,dial)+L(0,0,10,-11,ink,4)+bolt(0,0,4));for(let i=0;i<3;i++)add(117+i*63,207,breadBun(i),28,.83);
  add(106,276,buttonArt(0,0,15,clay));add(254,276,buttonArt(0,0,15,cream));add(66,121,flower(0,0,1.3,dial));add(294,121,flower(0,0,1.3,accent));
 }else if(j===4){
  body+=R(57,253,48,61,9,wood)+R(255,253,48,61,9,wood)+R(39,31,282,262,25,wood,ink,4)+R(52,45,256,235,16,gold,ink,3)+R(66,56,228,209,13,color,ink,3)+R(75,66,210,190,13,'none','#ffdf9f',2)+C(172,158,76,black,ink,3)+C(172,158,65,gold,ink,3)+C(172,158,57,dial)+T(24,i=>rot(i*15,172,158,L(172,105,172,i%3?110:116,ink,i%3?2:4)));
  add(172,158,C(0,0,39,wood)+T(3,i=>rot(120*i,0,0,R(-7,-39,14,43,7,gold)))+bolt(0,0,14),41,.53,'handle');
  add(268,149,R(-12,-30,24,60,10,metal)+R(-5,-16,10,32,5,black),26,.77);
  for(let i=0;i<4;i++)add(i%2?275:84,i<2?79:243,screw(0,0,i*35,15));add(60,152,R(-15,-32,30,64,8,gold)+T(3,i=>L(-14,-16+i*16,14,-16+i*16)),27,.67);add(172,60,emblem(n,0,0,1.35));
 }else{
  body+=R(35,27,35,277,10,wood,ink,3.2)+R(290,27,35,277,10,wood,ink,3.2)+trim(22,46,316)+trim(21,278,318)+T(18,i=>L(85+11*i,62,85+11*i,281,i%2?'#fff2c6':'#bb7045',4))+R(78,175,205,107,3,'#ffe5b4')+P(T(25,i=>'M'+(84+8*i)+' 177v103')+T(13,i=>'M80 '+(180+8*i)+'h201'),'none','#eaa17f',2.6)+T(4,i=>R(80,182+i*24,201,11,2,i%2?color:accent,ink,1.3))+T(5,i=>emblem((i+n)%4,101+i*40,225,1.15))+trim(37,107,286);
  for(let i=0;i<4;i++)add(85+i*63,55,spool(sw(i)),25,.8);
  add(172,151,P('M-57 0Q-12 -31 57 0Q-14 31 -57 0Z',wood)+R(-25,-7,50,14,7,gold),30,.42,'shuttle');add(52,115,gear(0,0,22,10,gold));add(308,115,gear(0,0,22,10,metal));add(180,286,bow(0,0,.93,accent),29,.78)
 }
 const usable=6+n;
 for(let [i,o] of loose.entries()){
  let art=G(o.x,o.y,o.art);
  if(assemble&&i<usable&&!done(i))body+=guidePart(o.x,o.y,o.art)+ring(o.x,o.y,o.r-2);
  else body+=live&&o.key?tagPart(o.key,art):art
 }
 if(!assemble)return body+finish;
 const pieces=loose.slice(0,usable).map(o=>({...o,x:27+o.x*.85,y:5+o.y*.85,r:o.r*.88}));
 return parts(pieces,G(27,5,body+finish,.85),'部品の形と向きを見比べよう','部品を選んでヒントを押すと、合う場所が光るよ。')
}
models.push(...Array.from({length:6},(_,i)=>n=>honeyModel(i,n)));
frames.push(...Array(6).fill('3 -1 354 334'));
function animateHoney(t){
 const wave=Math.sin(t*5);
 switch(id){
 case 18:transform('press',trans(168,78,1,t*135));transform('drip',trans(305,242+(t*1.8%1)*22,.65));break;
 case 19:transform('type',trans(180+Math.sin(t*3)*29,144));break;
 case 20:transform('ferris',trans(180,147,1,t*80));for(let i=0;i<7;i++)transform('cabin'+i,trans(...polar(180,147,110,i*360/7+t*80)));break;
 case 21:transform('ovenlight',trans(180,203,1+.06*wave));break;
 case 22:transform('handle',trans(172,158,1,wave*120));break;
 case 23:transform('shuttle',trans(172+wave*58,151));break
 }
}

;
const railsPlans=[[[[1,2],[1,3],[6,3],[6,2],[1,3],[6,2],[1,2],[6,2],[6,3]],[13,3,9,26,18,11,30,10,0]],[[[1,2],[6,2],[6,2],[6,2],[6,2],[6,2],[1,3],[1,2],[1,2],[1,2]],[15,28,25,3,29,17,18,4,7,21]],[[[1,2],[6,2],[1,2],[1,2],[1,2],[1,3],[1,3],[6,2],[6,2]],[12,9,22,28,18,25,6,24,14]],[[[1,2],[6,2],[1,2],[1,3],[6,3],[6,2],[6,2],[6,2],[6,2],[1,2]],[13,17,4,20,0,26,25,3,10,18]],[[[1,2],[6,2],[1,3],[6,2],[6,2],[1,2],[1,2],[1,3],[1,3],[6,2]],[12,15,30,14,16,8,10,27,33,17]],[[[1,2],[6,2],[1,3],[1,2],[6,3],[6,3],[6,3],[1,2],[6,2]],[13,20,0,21,5,3,6,33,24]]];
const queenPlans=[[[4,2,0,5,3,1],[33,9,10,6]],[[4,0,3,6,2,5,1],[36,44,8,31,24,5,45,42,13,11,10,22,41,18,2]],[[2,4,6,1,3,5,0],[26,27,43,32,18,35,34,13,15,24,17,10,4,21,19]],[[3,0,4,1,5,2],[27,11,17,1]],[[4,0,5,3,1,6,2],[37,21,20,3,13,30,1,5,34,9,25,31,2,47,12]],[[4,0,5,3,1,6,2],[30,22,31,25,32,26,47,46,0,43,20,33,45,8,5]]];
const fabricPlans=["1011000010101010110011001","0110110010110011011000100","0110010010111100011001101","1100010101010111101100110","0001001111110001001001110","0110011001101001000100111"];
const bunsPlans=[[8,9,6,4,2,1,7,5,3],[7,5,3,4,1,2,8,6,9],[7,6,8,5,3,9,4,2,1],[5,9,8,2,4,7,1,3,6],[5,2,1,6,4,3,9,8,7],[3,1,5,7,4,9,6,2,8]];
const pressPlans=[[4,3,2,5,1,0],[5,3,1,4,2,0],[5,3,4,2,1,0],[5,4,3,0,1,2],[4,5,3,2,1,0],[5,3,4,2,1,0]];
const cabinPlans=[[1,5,2,3,0,6,4],[1,3,0,6,5,4,2],[2,1,0,6,5,4,3],[4,2,6,5,1,3,0],[2,1,0,6,4,5,3],[1,0,6,5,4,3,2]];
const kilnPlans=[[[[2,1,0],[0,1,1],[1,0,1]],[6,8,9]],[[[1,1,0],[0,1,1],[1,1,1]],[9,4,1]],[[[2,1,0],[1,1,1],[0,1,1]],[2,6,3]],[[[1,1,1],[1,2,0],[0,1,1]],[7,5,1]],[[[1,0,1],[0,1,1],[1,1,1]],[1,1,5]],[[[1,1,0],[0,2,1],[1,1,1]],[9,1,8]]];

;
// Nine puzzles on the honey shelf. Keep hints local to the currently open puzzle.
function expertStage(){
 if(!s.phase)return honeyModel(id-18,l,true);
 return [[flowerPlot,slideLocks,honeyLights],[untie,chartCloth,printType],[trayTotals,honeyLights,roundWheel],[chartCloth,trayTotals,heat],[printType,heat,slideLocks],[roundWheel,untie,flowerPlot]][id-18][s.phase-1]()
}
const changeAt=(a,i,v)=>a.map((n,j)=>i===j?v:n);
function exButton(x,y,w,text,tip,run,color=dial){
 if(run){
  choice(x,y,23,tip,run);tools.at(-1).data.box=[w/2,y-23,y+23]
 }
 return G(x,y,R(-w/2,-21,w,47,11,wood,ink,2.2)+R(-w/2,-23,w,44,10,run?color:'#cfa478',ink,2.2)+tx(0,6,text,17))
}
function slideLocks(){
 const safe=id===22,[bars,start]=railsPlans[l+(safe?3:0)],a=s.puzzle??=start.slice();
 function moves(u){
  const free=Array(36).fill(true);
  u.forEach((p,i)=>{let [d,n]=bars[i];for(let k=0;k<n;k++)free[p+k*d]=false});
  let out=[];
  for(let i=0;i<u.length;i++){
   let p=u[i],[d,n]=bars[i],j=d===1?p%6:Math.floor(p/6);
   if(j&&free[p-d])out.push([2*i,changeAt(u,i,p-d)]);
   if(j+n<6&&free[p+n*d])out.push([2*i+1,changeAt(u,i,p+d)])
  }
  return out
 }
 function next(){
  if(a[0]===16)return -1;
  const key=u=>u.map(x=>String.fromCharCode(x+48)).join(''),at=key(a);
  if(v.steps?.has(at))return v.steps.get(at);
  let queue=[a],p=new Map([[at,null]]);
  for(let u of queue){
   let prev=key(u);
   for(let [i,z] of moves(u)){
    let k=key(z);if(p.has(k))continue;
    p.set(k,[prev,i]);
    if(z[0]===16){
     v.steps=new Map();
     while(k!==at){let [before,move]=p.get(k);v.steps.set(before,move);k=before}
     return v.steps.get(at)
    }
    queue.push(z)
   }
  }
 }
 const hint=next(),options=new Map(moves(a)),step=43;
 coach(safe?'赤い留め金を右端まで動かそう':'赤い管を右の出口へつなごう','矢印を押すと１マス移動。先に縦の部品をどけて、赤い道をあけよう。');
 let b=plaque('赤い部品を右の出口へ','動かしたい方の矢印を押そう')+R(46,74,268,268,11,black)+T(36,i=>R(52+43*(i%6),80+43*Math.floor(i/6),41,41,6,'#845139','#ae7854',1))+P('M310 175H322V168L337 186L322 204V197H310Z',rub,ink,2);
 return b+a.map((p,i)=>{
  let [d,n]=bars[i],x=72.5+p%6*step,y=100.5+Math.floor(p/6)*step;
  let len=n*step,mid=len/2-step/2,rod=R(-19,-19,len-5,38,9,i?(d===6?mint:gold):rub,ink,2)+L(-12,-14,len-34,-14,'#fff8',2);
  if(n===3)rod+=bolt(mid,0,6);
  for(let t=0;t<2;t++){
   let offset=t*(n-1)*step,idx=i*2+t,u=options.get(idx);
   if(u)choice(x+(d===1?offset:0),y+(d===6?offset:0),21.4,idx===hint,()=>touchNext(u,u[0]===16));
   rod+=G(offset,0,u?C(0,0,13,cream)+P('M4 -7L-4 0L4 7','none',ink,3.6):screw(0,0,25,7),1,180*t)
  }
  return G(x,y,rod,1,d===1?0:90)
 }).join('')
}
function flowerPlot(){
 const loom=id===23,[answer,blocked]=queenPlans[l+(loom?3:0)],n=answer.length,d=270/n,a=s.puzzle??=Array(n).fill(-1);
 const clashes=(i,j)=>i!==j&&a[j]>=0&&(a[i]===a[j]||Math.abs(a[i]-a[j])===Math.abs(i-j));
 const tip=a.findIndex((x,i)=>x!==answer[i]);
 coach('縦・横・斜めに重ならず１行１輪','斜めは遠くまで一直線。赤い枠が付いた花は同じ列か斜めに仲間がいるよ。');
 return plaque(n+' 輪を置こう　斜めも１輪まで','同じ行を押すと植え替え')+R(41,71,278,274,15,wood)+T(n*n,i=>{
  let row=Math.floor(i/n),col=i%n,x=180+(col-(n-1)/2)*d,y=208+(row-(n-1)/2)*d;
  const on=a[row]===col,locked=blocked.includes(i),bad=on&&a.some((_,r)=>clashes(row,r));
  if(!locked){
   choice(x,y,d*.5,row===tip&&col===answer[row],()=>{let u=changeAt(a,row,on?-1:col);touchNext(u,same(u,answer))});
   tools.at(-1).data.box=[d/2,y-d/2,y+d/2]
  }
  return G(x,y,R(-d/2+1,-d/2+1,d-2,d-2,6,locked?wood:loom?(i+row*n+row+col)%2?dial:'#eed6b6':(row+col)%2?'#4f9278':'#7aae70',bad?'#b41f28':ink,bad?3:1.3)+
    (locked?P('M-6 -6L6 6M6 -6L-6 6','none',cream,3):on?flower(0,0,d/32,bad?rub:cream):C(0,0,2.4,loom?'#ae7d63':'#b7d79b','')))
 })
}
function honeyLights(){
 const night=id===20,idx=l+3*night;
 const cells=[];for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(Math.abs(x+y)<=2)cells.push([180+57*x+28.5*y,208+49.36*y]);
 const effects=cells.map(([x,y])=>cells.reduce((mask,[a,b],j)=>Math.hypot(x-a,y-b)<60?mask|(1<<j):mask,0));
 const a=s.puzzle??=[0b1001101100100010110,0b0111001100110110101,0b1011011110100111101,0b1100101011100010001,0b1010010101101011100,0b1101111010010111010][idx];
 const darkCells=m=>effects.reduce((t,x,i)=>m>>i&1?t^x:t,0),off=darkCells(a);
 coach(night?'電球を全部ともそう':'全部の部屋に蜜を満たそう','押した所と触れ合う全ての部屋が切り替わるよ。もう一度押すと元に戻るよ。');
 return plaque(night?'光を全部ともそう':'金色の蜂の巣にしよう','周りの６方向も切り替わる')+cells.map(([x,y],i)=>{
  const empty=off>>i&1;
  choice(x,y,28.5,a>>i&1,()=>{let u=a^(1<<i);touchNext(u,darkCells(u)===0)});
  return G(x,y,honeyCell(empty?black:gold)+(empty?C(0,0,7,'none','#f2dea5',2):night?star(0,0,1.43,'white'):P('M0 -16Q-21 13 0 15Q21 13 0 -16',clay,ink,1.8)+C(-4,5,3,cream,'')),1.07)
 }).join('')
}
// A swap puzzle can always be solved by fixing the first misplaced piece.
function pairSwap(a,goal,i,x,y,r){
 const first=a.findIndex((b,j)=>b!==goal[j]),second=a.indexOf(goal[first]);
 const pick=v.pick,tip=pick==null?first:pick===first?second:pick===second?first:pick;
 choice(x,y,r,i===tip,()=>{
  if(pick==null){v.pick=i;return}
  if(i===pick){v.pick=null;return}
  const u=swapIn(a,pick,i);touchNext(u,same(u,goal))
 });
 return pick===i
}
function trayTotals(){
 const oven=id===21,goal=bunsPlans[l+3*oven],a=s.puzzle??=goal.map((_,i)=>goal[[1,2,4,5,7,6,3,8,0][i]]);
 const sum=(arr,j)=>j<3?arr[j*3]+arr[j*3+1]+arr[j*3+2]:arr[j-3]+arr[j]+arr[j+3];
 coach(oven?'パンを替えて縦横の合計を合わせよう':'人数を入れ替え縦横の合計を合わせよう','横は右の数、縦は下の数が目標だよ。２つ選んで交換しよう。');
 return plaque('右と下の数が目標','２つ選んで交換　合えば緑')+R(38,77,227,218,16,wood)+T(6,j=>{
  const target=sum(goal,j),on=sum(a,j)===target;
  return G(j<3?292:79+(j-3)*72,j<3?115+j*70:319,R(-25,-21,50,42,9,on?mint:dial)+tx(0,7,(on?'✓':'')+target,19))
 })+T(9,i=>{
  const x=79+i%3*72,y=115+70*Math.floor(i/3),sel=pairSwap(a,goal,i,x,y,34);
  return G(x,y,R(-32,-32,64,64,11,sel?mint:oven?black:'#fce0aa',sel?'#fff':ink,sel?3:2)+(oven?breadBun():G(0,0,carCup(a[i],colors[a[i]%6]),1.29))+C(0,3,16,cream,ink,1.7)+tx(0,11,a[i],22))
 })
}
function chartCloth(){
 const pattern=fabricPlans[l+(id===21?3:0)],goal=Array.from(pattern,Number),a=s.puzzle??=listOf(25,()=>0);
 const clues=(arr,j)=>(listOf(5,k=>arr[j<5?j*5+k:j-5+k*5]).join('').match(/1+/g)||[]).map(x=>x.length);
 coach('数字の分だけ続けて塗ろう','数字が２つ以上ある列では、かたまりの間を１マス以上あけよう。');
 return plaque('数字は続けて塗るマスの数','かたまりの間は１マス以上')+R(35,76,282,266,16,wood)+T(10,j=>{
  let q=clues(goal,j),hit=clues(a,j).join()===q.join();
  return G(j<5?71:124+(j-5)*42,j<5?150+j*42:104,R(j<5?-28:-19,j<5?-19:-25,j<5?56:38,j<5?38:50,6,hit?mint:dial)+q.map((v,k)=>tx(j<5?(k-(q.length-1)/2)*16:0,j<5?6:6+15*(k-(q.length-1)/2),v,16)).join(''))
 })+T(25,i=>{
  const x=124+i%5*42,y=150+Math.floor(i/5)*42;
  choice(x,y,21,a[i]!==goal[i],()=>{let u=changeAt(a,i,1-a[i]);touchNext(u,same(u,goal))});
  tools.at(-1).data.box=[21,y-21,y+21];
  return G(x,y,R(-20,-20,40,40,5,a[i]?enamel(l):cream,ink,1.3)+(a[i]?P('M-12 -12L12 12M-12 12L12 -12','none','#fff2bd',3):C(0,0,2,'#d3ab83','')))
 })
}

// Use a reverse search from the goal once, then read the next hint in constant time.
function dialGuide(a,goal,back){
 const key=z=>z.join('');
 if(!v.guide){
  const queue=[goal];v.guide=new Map([[key(goal),-1]]);
  for(const p of queue)for(const [move,z] of back(p)){
   const k=key(z);if(!v.guide.has(k)){v.guide.set(k,move);queue.push(z)}
  }
 }
 return v.guide.get(key(a))
}
function printType(){
 const j=l+(id===22?3:0),word=['いちごたると','くまのおちゃ','はちみつぱん','どんぐりかぎ','にじのぼたん','こもれびみち'][j];
 const a=s.puzzle??=pressPlans[j].slice(),goal=listOf(6);
 const roll=(t,i,by)=>t.map((q,k)=>k<i||k>i+2?q:t[i+(k-i+by)%3]);
 const hint=dialGuide(a,goal,t=>listOf(4,i=>[i,roll(t,i,2)]));
 coach('３文字ずつ回して見本の順に','選んだ色の線の上の３文字だけが左にずれるよ。先頭は右端に回るよ。');
 return plaque('見本　'+word,'線の上の３文字が左回り')+R(25,83,310,85,11,black)+T(6,i=>{
  return G(55+i*50,125,C(0,1,23,gold)+C(0,-2,20,a[i]===i?mint:dial,ink,1.7)+tx(0,6,word[a[i]],23))
 })+T(4,i=>{
  let x=105+50*i,y=180+i*18;
  return P('M'+(x-67)+' '+y+'h134','none',ink,9)+L(x-67,y,x+67,y,colors[i],6)+C(x,y,10,cream)+tx(x,y+5,i+1,14)
 })+T(4,i=>{const x=66+i*76;
  return exButton(x,300,62,'← '+(i+1),hint===i,()=>{const u=roll(a,i,1);touchNext(u,same(u,goal))},cream)+C(x,266,8,colors[i])
 })
}
function roundWheel(){
 const thread=id===23,a=s.puzzle??=cabinPlans[l+3*thread].slice(),goal=listOf(7);
 const move=(t,i)=>i===0?t.slice(1).concat(t[0]):i===1?swapIn(t,0,1):[t[6],...t.slice(0,6)];
 const hint=dialGuide(a,goal,t=>listOf(3,i=>[i,move(t,2-i)]));
 coach('左上の１から時計回りに並べよう','左右のボタンで１つずつ回転。中央のボタンで上の２つだけを入れ替えよう。');
 return plaque('左上から １・２・３…','上の２つだけ交換できるよ')+C(180,178,88,wood)+C(180,178,78,dial)+T(7,i=>rot((i-.5)*360/7,180,178,L(180,178,180,92,ink,5)))+C(180,178,32,gold)+tx(180,184,'時計回り',13)+R(108,72,144,54,18,clay,ink,2)+T(7,i=>{
  let [x,y]=polar(180,178,89,(i-.5)*360/7);
  return G(x,y,(thread?G(0,0,spool(colors[a[i]%6]),.84):G(0,0,carCup(a[i],colors[a[i]%6]),1.12))+C(0,0,17,a[i]===i?mint:cream)+tx(0,7,a[i]+1,21))
 })+T(3,i=>exButton(80+100*i,318,91,['左回し','交換','右回し'][i],hint===i,()=>{let u=move(a,i);touchNext(u,same(u,goal))},i===1?gold:dial))
}
function heat(){
 const [vec,goal]=kilnPlans[l+(id===22?3:0)],a=s.puzzle??=[2,2,2];
 const next=(t,i)=>t.map((x,j)=>x+vec[i%3][j]*(i<3?1:-1)),legal=u=>u.every(x=>x>=0&&x<=9);
 const hint=dialGuide(a,goal,t=>listOf(6,i=>[i,next(t,(i+3)%6)]).filter(([_,z])=>legal(z)));
 coach('３つの目盛を目標に合わせよう','下の３つの数字は左・中央・右の変化量。０から９の範囲で増減できるよ。');
 return plaque('目標　'+goal.join(' ・ '),'３つの数字の分だけ変化')+T(3,i=>{
  let x=80+100*i;
  return G(x,136,R(-41,-60,82,121,11,wood)+R(-32,-54,64,76,6,black)+T(9,k=>R(-27,13-k*7.6,54,5.8,2,k<a[i]?a[i]===goal[i]?mint:gold:'#735246',''))+tx(0,48,a[i]+' / '+goal[i],19,cream))
 })+T(3,i=>chip(80+100*i,268,vec[i].join('・'),87))+T(6,i=>{
  let u=next(a,i);
  return exButton(80+100*(i%3),i<3?222:317,85,i<3?'＋':'−',i===hint,legal(u)?()=>touchNext(u,same(u,goal)):null,i<3?gold:mint)
 })
}
function untie(){
 const n=8+l,loom=id===23,a=s.puzzle??=listOf(n,i=>(i*([3,4,3][l])+(loom?3:0))%n);
 const circles=listOf(2*n,j=>listOf(n,i=>(n+j+(j<n?i:-i))%n)),goal=circles[0];
 const points=listOf(n,i=>polar(180,208,110,i*360/n));
 // Only adjacent pegs may be swapped. Sort from the left of an inversion.
 const pos=k=>points[a.indexOf(k)],adjacent=(i,j)=>Math.abs(i-j)===1||Math.abs(i-j)===n-1;
 const first=a.findIndex((x,i)=>x>a[i+1]),pick=v.pick,tip=pick==null?first:pick===first?first+1:pick===first+1?first:pick;
 coach(pick==null?'隣同士を替えて交差をなくそう':'隣の留め具と交換しよう','１本の輪になるように、１から順に外周をたどって並べよう。逆順でもいいよ。');
 let b=plaque('糸の交差をすべてなくそう','隣り合う２個を選んで交換')+C(180,208,128,wood)+C(180,208,110,dial);
 for(let i=0;i<n;i++){
  const p=pos(i),q=pos((i+1)%n);
  b+=L(...p,...q,ink,7)+L(...p,...q,colors[(i+3*loom)%6],4)
 }
 return b+T(n,i=>{
  const [x,y]=points[i];
  choice(x,y,28,i===tip,()=>{
   if(pick==null||!adjacent(i,pick)){v.pick=pick===i?null:i;return}
   const u=swapIn(a,pick,i);touchNext(u,circles.some(g=>same(g,u)))
  });
  return G(x,y,C(0,0,23,pick===i?gold:wood,pick===i?'#fff':ink,2.8)+C(0,0,17,pick!=null&&adjacent(i,pick)?mint:dial)+tx(0,7,a[i]+1,20))
 })
}

;
const mosaicBoards=[[7,8,2,1,5,0,4,3,6],[2,7,6,5,3,0,8,1,4],[3,8,2,6,5,4,7,0,1],[7,0,1,2,8,3,4,5,6],[8,0,7,2,5,1,6,4,3],[7,8,5,2,6,1,3,0,4],[3,6,1,5,2,4,7,0,8],[5,0,1,3,7,8,6,4,2],[7,8,5,4,6,3,1,0,2]];
const rotorBoards=[[6,7,5,4,3,1,2],[3,1,2,7,4,5,6],[5,3,4,2,6,7,1],[2,5,1,3,4,7,6],[7,4,2,3,1,5,6],[7,5,6,3,1,4,2],[2,3,5,7,6,1,4],[3,5,7,1,4,6,2],[5,7,1,2,6,3,4]];
const pourBoards=[[11,[3,5,8,17],[2,5,7,3]],[14,[3,6,10,19],[0,5,2,12]],[18,[3,6,17,19],[0,2,10,7]],[11,[3,5,8,18],[2,5,7,4]],[14,[3,6,10,20],[0,5,2,13]],[16,[3,6,14,16],[0,5,7,4]],[11,[3,5,8,20],[2,5,7,6]],[14,[3,6,11,19],[0,4,1,14]],[16,[3,6,16,20],[3,1,5,11]]];
const glideBoards=[[14,12,[1,6,10,15,16,19,26,33,34,38,39,42],[22,9,23,37,48,25]],[18,2,[0,5,13,24,25,27,28,29,40,44,46,48],[21,43,18,14,42,20,12,4]],[22,22,[0,11,29,34,35,38,42,43,46,47],[33,45,41,40,39,48]],[14,10,[0,4,8,9,19,26,34,38,41,45],[16,1,46,44,3,47]],[18,16,[2,5,8,17,23,28,30,32,35,37,48],[47,1,15,9,6,22,45]],[22,14,[4,8,10,16,19,23,28,34,37],[3,24,41,13,6,38,27,36]],[14,33,[0,2,6,9,25,28,34,38,45,48],[7,21,47,31,10,24,3,29]],[18,30,[2,3,5,9,10,12,17,21,34,37,39,43,44],[14,22,42,18,35,1,4]],[21,6,[2,3,9,12,17,19,23,25,34,36,37,42,45],[18,32,46,29,28,24,41]]];
const gardenBoards=[[[1,10,16,18,19,26,27],[4,7,17,20,24,28,32]],[[5,6,11,14,24,26,28,33],[0,4,8,17,18,20,29,32]],[[9,11,12,13,14,22,26,28,31],[3,5,7,18,20,23,30,32,34]],[[0,10,12,14,23,25,28],[4,6,15,17,18,26,29]],[[2,10,12,19,20,24,33,34],[3,6,14,16,18,28,30,32]],[[3,6,11,15,20,23,28,30,32],[0,2,5,17,19,21,29,31,33]],[[1,3,11,19,31,32,34],[7,9,17,18,26,28,30]],[[0,4,5,12,14,24,26,27],[3,6,11,15,18,28,30,32]],[[2,6,11,15,19,22,24,29,34],[1,5,9,12,20,23,30,33,35]]];
const skyBoards=[[[4,3,2,5,1,2,5,1,3,4,5,1,3,4,2,3,2,4,1,5,1,4,5,2,3],[0,0,1,3,0,0,0,3,0,2,0,2,4,1,3,3,2,0,0,2]],[[4,1,5,2,3,3,2,1,5,4,5,4,3,1,2,1,3,2,4,5,2,5,4,3,1],[0,2,0,0,0,0,0,4,0,4,0,4,1,2,3,2,0,0,0,2]],[[4,5,1,2,3,2,4,5,3,1,1,2,3,5,4,3,1,2,4,5,5,3,4,1,2],[0,3,4,0,0,2,0,0,1,0,0,0,0,0,3,1,3,0,3,0]],[[3,4,5,2,1,1,5,2,3,4,2,1,4,5,3,4,2,3,1,5,5,3,1,4,2],[3,0,3,0,1,3,0,0,1,3,0,2,0,3,3,0,0,4,0,2]],[[5,4,2,3,1,4,1,3,5,2,3,2,5,1,4,2,3,1,4,5,1,5,4,2,3],[0,2,0,4,0,0,0,0,0,3,1,0,3,0,4,0,1,2,0,2]],[[3,4,1,2,5,4,5,2,3,1,5,3,4,1,2,1,2,5,4,3,2,1,3,5,4],[0,0,0,3,3,0,0,3,3,0,3,0,4,0,0,2,4,0,0,0]],[[5,1,4,3,2,1,2,3,5,4,2,3,5,4,1,4,5,2,1,3,3,4,1,2,5],[0,4,3,0,3,4,0,3,2,1,0,0,0,0,0,3,2,3,0,1]],[[3,1,2,4,5,2,5,4,1,3,5,4,1,3,2,1,2,3,5,4,4,3,5,2,1],[0,0,0,4,0,1,3,4,0,0,2,2,0,2,0,0,0,1,2,0]],[[1,5,4,3,2,3,4,2,5,1,2,1,3,4,5,4,2,5,1,3,5,3,1,2,4],[0,0,4,0,0,0,2,1,0,0,4,0,2,0,2,0,3,0,3,0]]];

;
// The maple shelf appends 18 commissions without renumbering existing work.
jobs.push(
 {name:'コーヒーミル',names:['朝いちばんの豆','木の実のブレンド','深煎りの香り'],titles:['組立','歯車','計量','引き出し'],fin:['お店が開く前の、ひとやすみ。','くるみのクッキーも一緒にね。','隣の通りまで香りがとどいたよ。']},
 {name:'寄せ木の小箱',names:['森の道具箱','おばあちゃんの糸','秘密の隠し箱'],titles:['金具','寄せ木','木の高さ','花模様'],fin:['ぴったり、かなづちが収まった！','赤い糸、ここにしまってたんだね。','底の下にもう一段。二人の秘密だよ。']},
 {name:'水車小屋',names:['谷間の粉ひき','雪どけの川','麦刈りの朝'],titles:['板張り','水分け','水路','水車'],fin:['ひきたての粉で何を作ろう？','春の水が勢いよく流れ込んできた！','今年もいっぱいパンが焼けるね。']},
 {name:'ガラスの温室',names:['双葉の庭','色とりどりの苗','真冬の花だん'],titles:['窓辺','花だん','水やり','鉢の高さ'],fin:['小さな芽が、ふたつ並んだよ。','どの花も背すじがまっすぐだね。','雪の日にも、ここだけは春だ。']},
 {name:'回転木馬',names:['初めての乗馬','祭りの昼下がり','閉園前の一周'],titles:['組立','飾り柱','回転台','電飾'],fin:['ぼくの木馬、名前はきなこ！','たてがみをなびかせて駆けていくよ。','もう一周だけ。今度は一緒にね。']},
 {name:'冒険気球',names:['畑の上を飛んで','峠を越えて','森の大遠征'],titles:['かご','風の道','縫い目','花の地図'],fin:['畑がつぎはぎの布みたい！','雲の上ってこんなに静かなんだね。','いつもの工房、空からでも分かったよ。']}
);
const totalJobs=jobs.length*3;
function masterStage(){
 if(!s.phase)return mapleModel(id-24,l,true);
 const [k,n]=[[[0,0],[1,0],[2,0]],[[2,1],[3,0],[4,0]],[[1,1],[5,0],[0,1]],[[4,1],[1,2],[3,1]],[[3,2],[0,2],[5,1]],[[5,2],[2,2],[4,2]]][id-24][s.phase-1];
 return [rotors,pourMeasure,inlay,skyline,saplings,glide][k](n*3+l)
}
function masterCell(x,y,r,tip,fn){
 choice(x,y,r,tip,fn);tools.at(-1).data.box=[r,y-r,y+r]
}
// Cache the path in this phase only. A detour or reload starts from the current arrangement.
function routeTip(a,key,next,goal){
 const start=key(a);
 if(goal(a))return -1;
 if(v.path?.has(start))return v.path.get(start);
 const paths=new Map([[start,null]]),q=[a];
 for(let p of q){
  const prev=key(p);
  for(let [i,t] of next(p)){
   let z=key(t);if(paths.has(z))continue;
   paths.set(z,[prev,i]);
   if(goal(t)){
    v.path=new Map();
    while(z!==start){const [old,step]=paths.get(z);v.path.set(old,step);z=old}
    return v.path.get(start)
   }
   q.push(t)
  }
 }
}
function rotors(j){
 const a=s.puzzle??=rotorBoards[j].slice(),goal=listOf(7,i=>i+1),cycles=[[0,1,3,5],[3,2,4,6]];
 const move=(t,k,by)=>{let copy=t.slice(),c=cycles[k];c.forEach((x,i)=>copy[c[(i+by)%4]]=t[x]);return copy};
 const tip=dialGuide(a,goal,t=>[[0,move(t,0,3)],[1,move(t,1,3)]]);
 coach('２つの輪で番号を合わせよう','左の輪も右の輪も時計回り。真ん中の部品は両方の輪に乗るよ。小さい数字が置く場所だよ。');
 const pts=[[48,199],[114,133],[246,133],[180,199],[312,199],[114,265],[246,265]];
 return plaque('小さな番号とそろえよう','両方とも時計回り　中央を共有')+T(2,k=>{
  const x=114+132*k,col=k?mint:clay;
  return G(x,199,C(0,0,69,black)+C(0,0,63,'none',col,11)+gear(0,0,28,12,col)+bolt(0,0,12)+T(4,z=>rot(45+90*z,0,0,P('M-8 -72L5 -64L-8 -56Z',cream,ink,1.6))))+
   exButton(99+162*k,324,134,k?'右の輪':'左の輪',tip===k,()=>{const u=move(a,k,1);touchNext(u,same(u,goal))},k?'#9cddc8':'#ffc479')
 })+T(7,i=>{
  const [x,y]=pts[i];
  return G(x,y,C(0,0,23,wood)+C(0,-2,20,a[i]===i+1?mint:gold)+tx(0,5,a[i],22)+C(16,-20,11,cream,ink,1.6)+tx(16,-15,i+1,14))
 })
}
function pourMeasure(j){
 const [moves,cap,goal]=pourBoards[j],a=s.puzzle??=[0,0,0,cap[3]],donePour=t=>same(t,goal);
 function pour(t,i,k){
  const q=Math.min(t[i],cap[k]-t[k]);
  if(i===k||!q)return;
  const b=t.slice();b[i]-=q;b[k]+=q;return b
 }
 const step=routeTip(a,t=>t.join(','),t=>{let out=[];for(let i=0;i<4;i++)for(let k=0;k<4;k++){const b=pour(t,i,k);if(b)out.push([4*i+k,b])}return out},donePour);
 const src=Math.floor(step/4),pick=v.pick,tip=pick==null?src:pick===src?step%4:pick;
 coach(pick==null?'注ぐ方の容器を選ぼう':'次は注ぎ先を選ぼう','下の数が目標。注ぎ元が空になるか、相手が満杯になるまで止まらないよ。同じ容器を押すと選び直せるよ。');
 return plaque('下の数字まで分けよう','空か満杯まで注ぐ　最短'+moves+'手')+T(4,i=>{
  const x=63+78*i,h=158*a[i]/cap[i],sel=pick===i,ok=a[i]===goal[i],col=id===24?'#915238':'url(#lake)';
  choice(x,208,34,i===tip,()=>{
   if(pick==null){if(a[i])v.pick=i;else note('空の容器だよ');return}
   if(pick===i){v.pick=null;return}
   const b=pour(a,pick,i);if(!b){note('満杯の容器だよ');return}touchNext(b,donePour(b))
  });tools.at(-1).data.box=[37,78,342];
  return G(x,0,R(-34,76,68,264,13,sel?gold:ok?'#a5dec1':'#edbd80',sel?'#b0581f':ink,sel?3.5:1.6)+
   tx(0,102,'容量'+cap[i],15)+R(-26,112,52,167,9,'url(#sky)')+(h?R(-22,274-h,44,h,4,col,'')+E(0,274-h,22,4,id===24?'#d99256':'#a4f2f1',ink,1.1):'')+
   T(cap[i],r=>L(-25,274-158*r/cap[i],r%5?-18:-14,274-158*r/cap[i],ink,1.4))+R(-29,107,58,9,4,metal)+
   C(0,198,19,dial)+tx(0,205,a[i],20)+R(-24,292,48,39,10,ok?mint:black)+tx(0,319,goal[i],22,cream))
 })
}
// Sliding inlay: iterative deepening with an admissible Manhattan lower bound.
function mosaicTip(a){
 const key=a.join('');
 if(v.route?.has(key))return v.route.get(key);
 const t=a.slice(),path=[],loc=n=>[Math.floor(n/3),n%3];
 const distance=listOf(9,i=>listOf(9,j=>Math.abs(loc(i)[0]-loc(j)[0])+Math.abs(loc(i)[1]-loc(j)[1])));
 const free=listOf(9,i=>listOf(9).filter(k=>distance[i][k]===1));
 const h=t.reduce((n,x,i)=>x?n+distance[i][x-1]:n,0);
 function visit(z,from,score,left){
  if(!score)return true;
  if(score>left)return false;
  for(let k of free[z]){
   if(k===from)continue;
   const piece=t[k];t[z]=piece;t[k]=0;path.push(k);
   if(visit(k,z,score+distance[z][piece-1]-distance[k][piece-1],left-1))return true;
   path.pop();t[k]=piece;t[z]=0
  }
  return false
 }
 const zero=a.indexOf(0);
 for(let bound=h;bound<=31;bound+=2)if(visit(zero,-1,h,bound))break;
 let b=a.slice();v.route=new Map();
 for(let k of path){v.route.set(b.join(''),k);b=swapIn(b,k,b.indexOf(0))}
 return v.route.get(key)
}
function inlay(j){
 const a=s.puzzle??=mosaicBoards[j].slice(),blank=a.indexOf(0),tip=mosaicTip(a);
 coach('空きへ動かして１から順番に','空きの上下左右にある木片を選ぼう。上の段から１・２・３、４・５・６、７・８・空きが完成だよ。');
 return plaque('１から８　右下を空けよう','空きの隣の木片を押そう')+R(42,71,276,275,13,black)+T(9,i=>{
  const x=93+87*(i%3),y=121+87*Math.floor(i/3),n=a[i],active=Math.abs(i-blank)===3||Math.abs(i-blank)===1&&Math.floor(i/3)===Math.floor(blank/3);
  if(!n)return G(x,y,R(-40,-40,80,80,12,'#673a23','')+tx(0,8,'空',24,'#efc892'));
  if(active)masterCell(x,y,43,i===tip,()=>{const b=swapIn(a,blank,i);touchNext(b,b.join('')==='123456780')});
  const col=[mint,'url(#blue)',rub][Math.floor((n-1)/3)],ok=n===i+1;
  return G(x,y,R(-41,-39,82,83,8,wood)+R(-41,-42,82,80,8,ok?gold:dial,active?'#fff':ink,active?3:2)+T(4,k=>rot(k*90,0,-2,P('M-34 -14V-36H-12L-22 -24Z',col,ink,1.4)))+C(0,-2,23,col)+C(0,-2,19,cream,ink,1.6)+tx(0,6,n,25))
 })
}

function skyline(j){
 const [goal,h]=skyBoards[j],a=s.puzzle??=listOf(25,()=>0),pick=v.pencil||1;
 const tip=a.findIndex((x,i)=>x!==goal[i]);
 const line=k=>listOf(5,i=>a[k<5?k*5+i:(k%5)+i*5]);
 const visible=xs=>{let m=0,n=0;for(let x of xs)if(x>m){n++;m=x}return n};
 coach('縦横に１〜５。外から見える本数は？','低い柱は手前の高い柱に隠れるよ。例は２・１・５・３・４なら２本。下の数字を選んでマスを押そう。');
 let b=plaque('高い柱の後ろは見えない','');
 for(let k=0;k<20;k++){
  const edge=Math.floor(k/5),z=k%5,t=edge<2?line(z):line(z+5),value=h[k];
  if(!value)continue;
  if(edge%2)t.reverse();
  const ok=t.every(Boolean)&&new Set(t).size===5&&visible(t)===value;
  b+=G(edge<2?(edge?306:54):92+44*z,edge<2?115+44*z:(edge===2?77:329),C(0,0,14,ok?mint:black,ink,1.6)+tx(0,6,value,17,cream))
 }
 return b+T(25,i=>{
  const n=a[i],row=Math.floor(i/5),col=i%5,x=92+44*col,y=115+44*row;
  const clash=n&&[line(row),line(col+5)].some(t=>t.filter(q=>q===n).length>1);
  masterCell(x,y,22,i===tip&&pick===goal[i],()=>{const u=changeAt(a,i,pick===n?0:pick);touchNext(u,same(u,goal))});
  return G(x,y,R(-21,-21,42,42,7,n?dial:'#fff1d1',clash?'#af2424':'#975a37',clash?3:1.5)+(n?
   R(-16,16-6*n,32,n*6,3,clash?rub:colors[n-1],'',0,'opacity=".69"')+tx(0,7,n,24,ink,'font-weight="900"'):C(0,0,2,'#c78354','')))
 })+T(5,i=>exButton(63+i*58.5,369,51,''+(i+1),goal[tip]===i+1&&pick!==i+1,()=>{v.pencil=i+1},pick===i+1?mint:dial))
}
function saplings(j){
 const [trees,pattern]=gardenBoards[j],goal=listOf(36,k=>+pattern.includes(k)),a=s.puzzle??=listOf(36,()=>0);
 const near=(i,k)=>Math.max(Math.abs(i%6-k%6),Math.abs(Math.floor(i/6)-Math.floor(k/6)));
 const neighbor=(i,k)=>near(i,k)===1&&(i%6===k%6||Math.floor(i/6)===Math.floor(k/6));
 const total=(m,k)=>listOf(6,q=>m[k<6?k*6+q:k-6+q*6]).reduce((u,t)=>u+t,0);
 coach('木と花は１対１。斜めは組めないよ','木と花を１対１で組にするよ。花同士は斜めも隣に置けないよ。右と下の数字は花の数。');
 return plaque('木１本に花１輪　花は離す','斜めも花同士は隣り合わない')+T(12,i=>{
  const m=total(goal,i),n=total(a,i);
  return G(i<6?302:67+(i-6)*39,i<6?99+i*39:329,C(0,0,15,m===n?mint:n>m?rub:black)+tx(0,6,m,18,cream))
 })+T(36,i=>{
  const x=67+i%6*39,y=99+39*Math.floor(i/6),tree=trees.includes(i),on=a[i],bad=on&&(a.some((x,k)=>x&&near(i,k)===1)||!trees.some(k=>neighbor(i,k)));
  if(!tree)masterCell(x,y,19.5,a[i]!==goal[i],()=>{let u=changeAt(a,i,1-on);touchNext(u,same(u,goal))});
  return G(x,y,R(-18.5,-18.5,37,37,4,tree?'#e7c595':bad?'#ff9e89':(i+Math.floor(i/6))%2?'#d5e5a0':'#c3d895',bad?'#9f2528':'#825231',bad?2.7:1.3)+
   (tree?R(-3,-2,6,16,2,wood)+P('M0 -16L-12 0H-7L-14 8H14L7 0H12Z',mint,ink,1.9):on?flower(0,0,1.19,id===27?pink:cream):C(0,0,2.2,'#a3b56a','')))
 })
}
function glide(j){
 const [best,start,rocks,gems]=glideBoards[j],a=s.puzzle??=[start,0],completeMask=(1<<gems.length)-1;
 const key=t=>t[0]*256+t[1],goal=t=>t[0]===start&&t[1]===completeMask;
 function next([p,b],d){
  let z=p;
  for(;;){
   const q=z+[-7,1,7,-1][d];
   if(q<0||q>=49||rocks.includes(q)||d%2&&Math.floor(q/7)!==Math.floor(z/7))break;
   z=q;const k=gems.indexOf(z);if(k!==-1)b|=1<<k
  }
  return z===p?null:[z,b]
 }
 const paths=t=>listOf(4,d=>[d,next(t,d)]).filter(z=>z[1]);
 const tip=routeTip(a,key,paths,goal),left=gems.filter((_,i)=>!(a[1]>>i&1)).length;
 coach(left?'金の粒を集めて旗へ戻ろう':'全部集まった！ 旗まで戻ろう','矢印を押すと壁まで一直線。通り道の金の粒を全部集めて出発点の旗へ戻ろう。');
 const x=i=>69+i%7*37,y=i=>96+37*Math.floor(i/7);
 return plaque('残り '+left+' 粒　旗へ戻る　最短'+best+'手','')+R(46,73,268,268,10,wood)+T(49,i=>{
  const k=gems.indexOf(i),wall=rocks.includes(i),on=k>=0&&!(a[1]>>k&1);
  return G(x(i),y(i),R(-18,-18,36,36,4,wall?black:id===29?'url(#sky)':id===28?'#fff1cc':'#95dadd',ink,1.1)+
    (wall?screw(0,0,i*30,8):on?C(0,0,11,gold)+star(0,0,.72,cream):i===start?P('M-7 12V-13L11 -7L-7 -1',rub,ink,2.3):''))
 })+G(x(a[0]),y(a[0]),C(0,0,17,a[0]===start?rub:mint)+G(0,0,littleFace((l+2)%6),.47)+(a[0]===start?P('M10 -4V-22L22 -17L10 -11',rub,ink,1.7):''))+
 T(4,i=>{
  const d=[3,0,2,1][i],u=next(a,d);
  return exButton(74+i*71,369,62,'',tip===d,u?()=>touchNext(u,goal(u)):null,u?dial:'#d1b087')+G(74+i*71,369,P('M-12 2L0 -11L12 2H5V12H-5V2Z',u?mint:'#917459',ink,1.6),1,d*90)
 })
}


;
// Walnut joinery, hand-painted panels and turned brass fasteners.
const maplePanel=(x,y,w,h,f=wood)=>R(x,y+4,w,h,8,black)+R(x,y,w,h,8,f,ink,3)+L(x+6,y+5,x+w-6,y+5,'#fff4be99',3);
const mapleBean=(f=wood)=>E(0,0,13,19,f,ink,2.5)+P('M-4 -17C11 -4 -10 4 4 17','none','#ffc17e',2.7);
function mapleKite(n,f=gold){
 return T(4,i=>rot(90*i,0,0,P('M0 -23L9 -9L0 0L-9 -9Z',i%2?colors[n]:f,ink,1.7)))+bolt(0,0,6)
}
function pony(n){
 return P('M-18 -9Q-43 -24 -41 5Q-31 -1 -24 15L-11 5',wood,ink,2.6)+
 P('M-19 3L-31 24L-24 29L-6 12L7 11L30 26L36 19L18 0L27 -13L41 -10Q50 -15 42 -23L26 -34L21 -44L16 -36Q2 -32 0 -12L-17 -11Q-30 -10 -19 3Z',n===0?cream:n===1?'#edab65':'#dda37b',ink,2.7)+
 P('M18 -32Q-3 -34 -9 -2L6 -6L2 -11L10 -16L7 -21Z',wood,ink,2)+P('M-16 -12Q-11 9 5 -1L4 -12Z',colors[n],ink,2)+C(28,-23,2.7,black)+P('M21 -31L17 -18L38 -15L40 -23','none',rub,2.7)+bolt(-6,-5,3)
}
function mapleModel(j,n,fit=false,live=false){
 const color=[mint,rub,'url(#blue)'][n],second=[clay,'url(#violet)',pink][n],sw=i=>colors[(n+i)%6];
 let b=shadow(180,320,143),items=[];
 const add=(x,y,art,k=.84,r=25,key='')=>items.push({x,y,art,k,r,key});
 const liveArt=(name,x,y,art)=>live?tagPart(name,G(x,y,art)):G(x,y,art);
 const shaft=(x,y,x2,y2,w=8,col=gold)=>L(x,y,x2,y2,ink,w+4)+L(x,y,x2,y2,col,w);
 const hinge=(col=gold)=>R(-19,-16,38,32,5,col,ink,2)+R(-22,-5,44,10,4,metal)+bolt(0,-11,3)+bolt(0,11,3);
 const flowerPot=i=>jadeLeaf(-10,-10,.58,-28)+jadeLeaf(10,-11,.55,28)+flower(0,-15,1.08,[cream,pink,gold,'url(#lilac)'][i%4])+P('M-16 0H16L12 21H-12Z',sw(i),ink,2)+R(-19,-3,38,8,4,clay)+bolt(0,11,4);
 if(!j){
  b+=maplePanel(62,155,233,155,color)+maplePanel(46,290,263,24)+maplePanel(46,141,263,23)+
   R(89,183,181,98,8,black)+maplePanel(95,187,169,86)+R(106,197,147,66,4,'none','#fcd386',2,'stroke-dasharray="4 4"')+
   P('M83 71Q96 151 178 145Q261 151 276 71Z',gold,ink,4)+E(179,71,98,23,wood,ink,3)+E(179,73,89,14,black,ink,2)+
   T(8,i=>G(108+i*20,70+Math.sin(i*4)*6,mapleBean(i%2?wood:'#ae683f'),.65,60+i*37))+
   shaft(178,73,178,30,13,metal)+liveArt('crankArm',178,32,shaft(-25,0,93,0,11,metal)+C(0,0,12,gold)+E(91,-4,20,18,color,ink,3));
  add(179,230,C(0,0,23,gold)+C(0,0,16,black)+bolt(-3,-4,8));
  add(86,152,gear(0,0,19,10,metal));add(271,152,gear(0,0,20,8,gold));
  add(178,136,emblem(n,0,0,1.6));add(122,227,G(0,0,mapleBean(clay),1,33));add(236,227,G(0,0,mapleBean(cream),1,-33));
  add(81,299,screw(0,0,0,14));add(278,299,screw(0,0,36,15));
  add(129,103,flower(0,0,1.22,cream));add(229,103,flower(0,0,1.22,pink))
 }else if(j===1){
  b+=maplePanel(45,51,270,129)+R(55,63,250,106,5,black)+
   T(6,i=>T(3,r=>G(79+40*i,84+31*r,P('M-20 0L0 -16L20 0L0 16Z',(i+r)%2?dial:sw(i),ink,1.5)+C(0,0,4,wood,ink,1.5))))+
   P('M44 177H316L338 241H22Z',wood,ink,3)+P('M58 182H302L318 234H42Z',black)+
   liveArt('drawer',180,209,T(5,i=>G(-104+i*52,2,mapleKite((i+n)%6,cream),.95,45)))+
   maplePanel(22,231,316,81)+R(36,243,288,58,6,color,ink,2)+T(10,i=>P('M'+(45+28*i)+' 248l12 23l-12 24',i%2?gold:wood,ink,1.4));
  add(81,177,hinge());add(279,177,hinge(metal));add(180,268,R(-23,-26,46,52,10,gold)+C(0,-7,8,black)+P('M0 -7L-6 12H6Z',black),.8);
  add(180,114,G(0,0,mapleKite(n),1.28),.75,28);add(85,96,bow(0,0,.78,color));add(273,96,flower(0,0,1.78,cream));
  add(68,269,G(0,0,mapleKite(1),1,45));add(293,268,mapleKite(3));add(128,60,screw(0,0,22,14));add(232,60,bolt(0,0,13))
 }else if(j===2){
  b+=R(36,106,197,189,6,dial,ink,3)+T(5,i=>L(40,150+31*i,232,150+31*i,'#cba36d',2))+
   R(161,30,39,69,6,wood)+maplePanel(154,25,53,14,clay)+P('M14 122L126 26L258 122Z',color,ink,4)+
   P('M16 122L126 30L256 122M28 129H240','none',wood,13)+R(87,196,79,105,32,wood,ink,3)+L(126,201,126,293,ink,3)+
   maplePanel(18,289,318,22)+P('M9 309Q80 299 150 311T351 303V318H9Z','url(#lake)')+
   liveArt('splash',248,218,C(0,0,87,wood,ink,3)+C(0,0,71,black)+C(0,0,67,'#b2ddec')+T(12,i=>rot(i*30,0,0,shaft(0,0,0,-77,8,wood)+R(-14,-91,28,18,4,i%2?clay:gold)+bolt(0,-80,4)))+C(0,0,36,color));
  add(249,218,gear(0,0,25,10,gold),.8,26,'millGear');
  add(126,90,C(0,0,22,dial)+flower(0,0,1.4,pink));add(76,161,R(-19,-20,38,40,4,wood)+R(-14,-15,28,30,2,gold)+P('M-16 0H16M0 -20V20','none',ink,3));
  add(137,238,bolt(0,0,11));add(53,266,flowerPot(0),.76);
  add(245,136,screw(0,0,40,13));add(167,217,bolt(0,0,14));add(325,219,flower(0,0,1.03,cream));add(245,297,G(0,0,mapleKite(n),.72));add(184,83,G(0,0,mapleKite(n+1),.8))
 }else if(j===3){
  b+=P('M34 126L179 24L326 126V293H34Z','url(#sky)',ink,4)+T(3,i=>P('M'+(63+i*86)+' 151l52 -70M'+(64+i*86)+' 182l25 -33','none','#ffffff99',6))+
   T(4,i=>{let x=37+95*i;return shaft(x,292,x,123,9,color)+shaft(x,123,180,26,6,color)})+
   R(47,271,266,30,4,wood)+maplePanel(24,295,313,19,color)+maplePanel(22,115,316,19,color)+maplePanel(26,212,309,15)+
   T(5,i=>G(59+60*i,267,jadeLeaf(-11,-14,.7,-43)+jadeLeaf(7,-13,.9,32)))+
   liveArt('butterfly',186,149,G(0,0,E(-9,-5,9,14,gold,ink,2)+E(9,-5,9,14,pink,ink,2)+E(0,0,3,12,black,ink,1.3),.83));
  add(180,78,C(0,0,24,gold)+flower(0,0,1.46,cream));
  for(let i=0;i<3;i++)add(85+95*i,190,flowerPot(i+n),.75);
  for(let i=0;i<4;i++)add(66+i*75,270,flowerPot(i+3+n)+(i===3?bow(0,10,.43,cream):''),.74);
  add(79,119,bow(0,0,.73,second));add(283,119,emblem(n,0,0,1.4))
 }else if(j===4){
  b+=E(180,296,152,26,wood,ink,3)+E(180,284,152,25,color,ink,3)+T(9,i=>bolt(47+i*33,304+Math.sin(i*Math.PI/8)*8,4))+
   shaft(180,78,180,286,28,wood)+T(3,i=>shaft(78+i*102,105,78+i*102,283,7,gold))+
   E(180,128,155,29,wood,ink,3)+T(8,i=>P('M180 29L'+(25+i*38.75)+' 124q19 26 38.75 0Z',i%2?color:dial,ink,2))+
   P('M24 124Q180 155 336 124V145Q180 184 24 145Z',gold,ink,3)+shaft(180,18,180,48)+P('M183 14L223 21L183 34Z',rub);
  for(let i=0;i<3;i++)add(78+102*i,213,pony((i+n)%3),.55,35,'pony'+i);
  add(181,65,star(0,0,2.05,gold));for(let i=0;i<4;i++)add(57+i*82,i===0||i===3?140:149,emblem((i+n)%4,0,0,1.1));
  add(79,286,flower(0,0,1.2,cream));add(281,286,bow(0,0,.74,pink))
 }else{
  b+=T(4,i=>shaft(76+i*69,143,135+i*30,269,3,wood))+
   P('M180 10C39 10 6 117 100 187L139 217H221L260 187C354 117 321 10 180 10Z',color,ink,4)+
   T(2,i=>P(i?'M180 10C270 25 298 126 209 217H180Z':'M180 10C90 25 62 126 151 217H180Z',i?gold:dial,ink,2.4))+
   P('M180 10C124 51 139 171 166 217H194C221 171 236 51 180 10Z',second,ink,2.6)+
   P('M58 100Q111 166 143 124Q180 184 216 124Q258 164 302 100','none',wood,5)+maplePanel(129,206,102,22,gold)+
   liveArt('passenger',180,260,G(0,0,littleFace(n),.95))+
   maplePanel(120,259,120,52)+T(6,i=>L(131+19*i,267,131+19*i,308,'#ffcc74',3))+maplePanel(108,254,144,14,clay);
  add(180,102,C(0,0,25,dial)+mapleKite(n),.88,25);
  add(108,149,bow(0,0,.73,pink));add(253,149,bow(0,0,.74,mint));
  add(180,283,emblem(n,0,0,1.48));add(84,80,G(0,0,mapleKite(n+1),.84));add(275,80,flower(0,0,1.64,dial));
  add(181,30,screw(0,0,30,13));add(180,207,gear(0,0,18,8,gold));add(118,247,screw(0,0,31,14));add(242,247,bolt(0,0,14))
 }
 const size=8+n;
 for(const [i,o] of items.entries()){
  const art=G(o.x,o.y,o.art);
  if(fit&&i<size&&!done(i))b+=guidePart(o.x,o.y,o.art)+ring(o.x,o.y,o.r-2);
  else b+=live&&o.key?tagPart(o.key,art):art
 }
 if(!fit)return b;
 const pieces=items.slice(0,size).map(o=>({...o,x:27+.85*o.x,y:5+.85*o.y,r:.85*o.r}));
 return parts(pieces,G(27,5,b,.85),'形と色を合わせて組み立てよう','部品を選んでヒントを押すと、合う場所が光るよ。')
}
models.push(...listOf(6,i=>n=>mapleModel(i,n)));
frames.push(...Array(6).fill('0 -4 360 340'));
function animateMaple(t){
 const w=Math.sin(t*4);
 if(id===24)transform('crankArm',trans(178,32,1,w*8));
 if(id===25)transform('drawer',trans(180,209+w*7));
 if(id===26){transform('splash',trans(248,218,1,t*73));transform('millGear',trans(249,218,1,t*73))}
 if(id===27)transform('butterfly',trans(186+53*w,149+Math.cos(7*t)*7,.9+.1*w,w*16));
 if(id===28)for(let i=0;i<3;i++)transform('pony'+i,trans(78+102*i,213+Math.sin(t*4+i*2)*13,1,Math.cos(t*4+i)*5));
 if(id===29)transform('passenger',trans(180,255+6*w))
}

;
const icons={
 home:P('M3 11L12 3L21 11V21H15V14H9V21H3Z','#ffe5ad',ink,1.4)+P('M1 11L12 2L23 11','none','#ffc06d',2),
 redo:P('M4 10A8.3 8.3 0 1 1 5 17M3 4L4 11L10 9','none',ink,2.6),
 cog:gear(12,11,10,8,gold),
 light:P('M9 17C9 14 5 13 5 9A7 7 0 0 1 19 9C19 13 15 14 15 17Z',clay,cream,1.4)+L(9,19,15,19,cream,2)+L(10,22,14,22,cream,2)+P('M12 16V11L10 9M12 11L14 9','none',ink,1.6),
 album:R(3,2,18,20,3,cream,ink,1.3)+R(3,1,17,18,2,rub,ink,1.4)+L(6,2,6,18,'#fda270',1.4)+star(13,10,.6,cream)
};
$('defs').innerHTML=defs;$('bear').innerHTML=bear();
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=svg(icons[e.dataset.icon],'0 0 24 24'));
function paw(color){
 return svg(E(12,15.5,7,5.8,color,'#774225',1.4)+T(4,i=>E(3.8+5.3*i,i===1||i===2?5:8,2.35,3.2,color,'#774225',1.2)),'0 0 24 24')
}
function nextLevel(i){
 let last=book.last[i];if(last!=null&&book.work[3*i+last])return last;
 for(let j=0;j<3;j++)if(book.work[3*i+j])return j;
 for(let j=0;j<3;j++)if(!stamp(3*i+j))return j;
 return last??0
}
const pawPictures=[false,true].map(ok=>'<img alt="" draggable="false" src="'+smallArt(paw(ok?'#ffcd45':'#b88453'))+'">');
// Count unique finished requests, including stamps earned before there was a finishing phase.
const masterTargets=[18,15,12,9];
function masterProgress(){
 const counts=[0,0,0,0];
 for(const p of new Set(book.stamps))if(Number.isInteger(p)&&p>=0&&p<72)counts[Math.floor(p/18)]++;
 return counts
}
function masterOpen(){
 const n=masterProgress();return masterTargets.every((target,i)=>n[i]>=target)
}
function masterDoor(){
 const n=masterProgress();
 if(masterOpen()){chooseCabinet(4);return}
 const cards=masterTargets.map((need,i)=>{
  const label=['Easy','Normal','Hard','Expert'][i],rest=need-n[i];
  return '<button data-act="requirement" data-n="'+i+'" class="gateRow '+(rest<=0?'ready':'')+'"><b lang="en">'+label+'</b><span>'+n[i]+' / '+need+' 件</span><em>'+(rest<=0?'✓ 達成':'あと'+rest+'件 ›')+'</em><i><i style="width:'+Math.min(100,n[i]*100/need)+'%"></i></i></button>'
 }).join('');
 pop('もみじの棚を開くには','<div class="mapleGate"><p>４つの棚で下の数のはんこを集めよう。前に集めた分も使えるよ。</p>'+cards+'<p>行きたい棚を押してね。同じ依頼を何度完成させても、はんこは１個だよ。</p></div>');
 modal.scrollTop=0
}
function chooseCabinet(n){
 if(n===4&&!masterOpen()){masterDoor();return}
 book.shelf=n;home();save();
 $('shelfTabs').querySelector('[data-n="'+n+'"]').focus({preventScroll:true})
}

let shelfRecord='';
function drawShelf(){
 if(book.shelf===4&&!masterOpen())book.shelf=0;
 const page=book.shelf===4?4:book.shelf===3?3:book.shelf===2?2:book.shelf===1?1:0;
 const record=JSON.stringify([page,book.stamps,book.pins,book.last,book.work]);
 if(record===shelfRecord)return;
 shelfRecord=record;
 $('shelfTabs').innerHTML=['こぐまの棚','どんぐりの棚','くるみの棚','はちみつの棚','もみじの棚'].map((label,i)=>{
  const locked=i===4&&!masterOpen();
  let m=book.stamps.filter(q=>Math.floor(q/18)===i).length;
  let symbol=i===4?svg(mapleKite(2),'-30 -30 60 60'):i===3?svg(honeyCell(),'-32 -32 64 64'):i===2?svg(jewel(0),"-26 -26 52 52"):i?svg(nut(0,0),'-26 -26 52 52'):paw('#ffda90');
  return '<button data-act="shelf" data-n="'+i+'" aria-pressed="'+(page===i)+'" class="'+(locked?'lockTab':page===i?'index':'')+'" '+(locked?'aria-label="Master もみじの棚　挑戦条件を見る"':'')+'><b class="grade" lang="en">'+['Easy','Normal','Hard','Expert','Master'][i]+'</b><span>'+symbol+'</span>'+label+'<small>'+m+'/18</small></button>'
 }).join('');
 const from=page*6;
 $('shelf').innerHTML=jobs.slice(from,from+6).map(({name},idx)=>{
 let i=idx+from;

 let j=nextLevel(i),state=book.work[i*3+j],resume=state&&(state.touched||state.phase||state.placed.length||state.count||state.pressure.length||i===4&&state.cells?.[0]===0);
 return '<button data-act="start" data-id="'+i+'" class="cubby" aria-label="'+name+'　'+(resume?'続きから':'依頼'+(j+1))+'"><span class="toy">'+thumb(i,j)+'</span><span class="nameplate">'+name+'</span>'+
 (resume?'<span class="resume">つづき</span>':'')+
 '<span class="medals">'+T(3,k=>pawPictures[+stamp(i*3+k)])+'</span></button>'
 }).join('')
}
function home(){
 if(saveTimer)save();
 clearTemp();stageOpen=false;$('menu').hidden=false;desk.hidden=true;$('bg').classList.toggle('soft',false);
 $('count').textContent=book.stamps.length+' / '+totalJobs;
 drawShelf()
}
let modal=$('window');
function pop(title,body){$('subtitle').textContent=title;$('content').innerHTML=body;if(!modal.open)modal.showModal()}
function album(){
 const open=masterOpen();
 const available=book.stamps.filter(p=>(p<72||open)&&!book.master.includes(p)&&!book.work[p]);
 const trials=available.length?'<details class="trials" open><summary>仕上げだけに挑戦　'+available.length+'件</summary><p>前に完成させた品物だよ。はんこはそのまま残るよ。</p>'+available.map(p=>'<button data-act="extra" data-id="'+Math.floor(p/3)+'" data-n="'+p%3+'">'+jobs[Math.floor(p/3)].name+' '+(p%3+1)+'</button>').join('')+'</details>':'';

 pop('手しごと帳　'+book.stamps.length+' / '+totalJobs,'<div class="prefs"><p>'+(book.stamps.length===totalJobs?'全ての依頼が完成！　いつでもまた遊びにきてね。':'番号を押して遊ぼう。絵のはんこを押すと完成品を見返せるよ。')+'</p><p>仕上げ完了　'+book.master.length+' / '+totalJobs+'</p></div>'+(open?'':'<button class="gateLink" data-act="gate">Master　挑戦条件を確認する ›</button>')+trials+jobs.slice(0,open?30:24).map((j,i)=>'<div class="stampRow"><strong>'+j.name+'</strong>'+T(3,n=>'<button data-act="goto" data-id="'+i+'" data-n="'+n+'" class="'+(stamp(3*i+n)?'ok':'')+'" aria-label="'+j.names[n]+(stamp(3*i+n)?'　完成':'')+'">'+(stamp(3*i+n)?thumb(i,n,true):n+1)+'</button>')+'</div>').join('')+'<div class="credits">'+(memoryOnly?'この画面を閉じると記録が消えます。':'記録はこの端末のブラウザに保存されます。')+'</div>')
}
function prefs(){
 pop('設定と遊び方','<div class="prefs">'+[['fx','効果音'],['bgm','工房の音楽'],['motion','動く演出']].map(([k,t])=>'<div class="setting">'+t+'<button class="'+(book[k]?'primary':'')+'" data-act="toggle" data-key="'+k+'" aria-pressed="'+book[k]+'">'+(book[k]?'オン':'オフ')+'</button></div>').join('')+
 '<p>棚の難しさは Easy・Normal・Hard・Expert・Master の順に上がるよ。Master は Easy 18件、Normal 15件、Hard 12件、Expert 9件を完成させると開くよ。各依頼は4工程。右上の番号で3つの依頼を切り替えられるよ。</p><p>部品は指で運ぶか、部品と置く場所を順に押してね。迷ったら「ヒント」を押そう。</p><p>キーボードは Tab で移動。作業台では矢印キーで選んで、スペースか Enter で操作。Esc で工房へ。</p><div class="credits">'+(memoryOnly?'記録はこの画面を開いている間だけ残ります。':'このブラウザに自動で記録します。')+'<br>効果音　Gamemaster Audio / Pro Sound Collection<br>音楽　Runway　　書体　Zen Maru Gothic<br>こぐまの手しごと屋　1.6</div></div>')
}
document.addEventListener('click',e=>{
 let btn=e.target.closest('button');if(!btn)return;let {act,id:dest,n,key:k}=btn.dataset;audioStart();
 if(act!=='toggle')play('kick',.2);
 if(modal.open&&act!=='toggle')modal.close();
 switch(act){
 case 'start':start(+dest,nextLevel(+dest));break;
 case 'gate':masterDoor();break;
 case 'shelf':case 'requirement':chooseCabinet(+n);break;
 case 'home':home();break;
 case 'prefs':prefs();break;
 case 'toggle':book[k]=!book[k];save();document.body.classList.toggle('reduced',!book.motion);if(!book.bgm)music.pause();audioStart();if(book.fx)play();if(stageOpen&&s.phase===4){showPins();render()}prefs();modal.querySelector('[data-key="'+k+'"]').focus();break;
 case 'album':album();break;
 case 'hint':taskHint();break;
 case 'extra':if(stamp(+dest*3+(+n)))start(+dest,+n,false,true);break;
 case 'goto':if(stamp(+dest*3+(+n))&&!book.work[+dest*3+(+n)])revisit(+dest,+n);else start(+dest,+n);break;
 case 'badge':book.pins[code()]=+n;save();showPins();render();sparkle(180,224);break;
 case 'level':if(+n!==l)start(id,+n);else if(s.phase===4)start(id,l,true);break;
 case 'restart':if(v.win)break;pop('やり直す','<div class="prefs"><p>いまの工程を最初からやり直します。前の工程は残ります。</p></div><div class="actions"><button data-act="close">戻る</button><button class="primary" data-act="reset">やり直す</button></div>');break;
 case 'reset':clearTemp();s=newStep(s.phase);book.work[code()]=s;save();render();transition();pad.focus();break;
 case 'again':start(id,l,true);break;
 case 'next':{
 if(s.openedMaple&&masterOpen()){chooseCabinet(4);break}
 if(book.stamps.length===totalJobs){album();break}
 for(let i=1;i<=totalJobs;i++){
 let pos=(l*jobs.length+id+i)%totalJobs,a=pos%jobs.length,b=Math.floor(pos/jobs.length);
 if((a<24||masterOpen())&&!stamp(3*a+b)){start(a,b);break}
 }break}
 }
});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&stageOpen){home();$('shelf').children[id%6].focus()}});
document.addEventListener('pointerdown',audioStart,{capture:true,once:true});
document.addEventListener('keydown',audioStart,{capture:true,once:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();if(held)release(held.now,true);save()}else audioStart()});
window.addEventListener('pagehide',save);
document.body.classList.toggle('reduced',!book.motion);
home();
if(book.fx){
 if(window.requestIdleCallback)window.requestIdleCallback(prepareFX,{timeout:900});
 else if(document.head)requestAnimationFrame(()=>setTimeout(prepareFX,0))
}

})();