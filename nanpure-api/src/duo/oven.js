import planck from "./planck.cjs";
const Oven=(()=>{
const names=['山盛り','さかさま','おやつ橋','ふたご塔','かたむき階段','市松','キャンドル','ミルフィーユ'];
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const seq='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!$';
function layout(seed,shape=seed%8,hard=1){
 const r=rng(seed^0x7ff44),rows=[],cakes=[],spec={seed,shape,brim:318,rows,cakes};
 let sign=r()<.5?-1:1;
 function row(y,count,mid,span,panel=false){
 let cells=[],w=span/count;
 for(let i=0;i<count;i++){
  let kind=panel?5:Math.floor(r()*6),t=kind+6*Math.floor(r()*10);
  if(kind===4&&(w>62||r()<.64||y===0))t-=3;
  let special=panel?'':r()<hard*.065?'lock':r()<hard*.12?'crisp':'';
  let a=[Math.round(mid+(i-(count-1)/2)*w),y,Math.floor(w),t,special];
  rows.push(a);cells.push(a)
 }
 if(count>=2&&r()<.26*hard){let j=Math.floor(r()*(count-1));if(!cells[j][4]&&!cells[j+1][4])cells[j][4]='pair'}
 }
 let jitter=()=>Math.round((r()-.5)*10),shift=(r()-.5)*20;
 if(shape===3){
  spec.brim=330;
  for(let side of [-1,1]){
    let n=5+Number(r()>.35);
    for(let i=0;i<n;i++)row(i,i%2===0?3:2,210+side*88+jitter(),i%2===0?147:138);
    cakes.push([210+side*88+jitter(),n])
  }
 }else if(shape===2){
  for(let i=0;i<3;i++){row(i,2,99+jitter(),106);row(i,2,321+jitter(),106)}
  row(3,1,210,292,true);row(4,5,210,266);row(5,4,210,209);cakes.push([210+shift,6])
 }else{
  let ns=[[7,6,5,4,3,2],[3,3,4,5,6,7],null,null,[4,4,4,4,4,4],[6,5,6,5,6,5],[5,3,5,3,5,3],[5,6,4,5,4,5]][shape];
  if(shape===5)spec.brim=331;
  for(let i=0;i<6;i++){
   let x=shape===4?sign*(i-2.5)*12:shape===5?(i%2?7:-7):0;
   let width=shape===4?231:shape===6?(i%2?180:228):shape===7?[258,280,230,274,238,272][i]:ns[i]*(shape===5?52:48);
   if(shape===1)row(i,i%2?1:ns[i],210,[155,190,215,246,277,310][i],i%2===1);else row(i,ns[i],210+x+jitter(),shape===5?(i%2?295:300):width)
  }
  let twice=shape===1||shape===5&&r()<.5||shape===7&&hard>1;
  if(twice)cakes.push([150+shift,6],[270+shift,6]);else cakes.push([210+shift+(shape===4?sign*30:0),6])
 }
 return spec
}
function userSpec(s){
 if(!/^[.0-9pLGC]{49}$/.test(s))return;
 const rows=[],cakes=[];
 for(let i=0;i<49;i++){
  let v=s[i],x=66+i%7*48,y=Math.floor(i/7);
  if(v==='.')continue;if(v==='p'){if(y<1||s[i-7]==='.'||cakes.some(([a,b])=>Math.abs(a-x)<90&&Math.abs(b-y)<2))return;cakes.push([x,y]);continue}
  if(y>=6||s[i-7]==='p'||(v==='G'&&(i%7===6||!/[0-9]/.test(s[i+1]))))return;
  rows.push([x,y,48,isNaN(+v)?(v==='C'?5:0):+v,v==='L'?'lock':v==='C'?'crisp':v==='G'?'pair':''])
 }
 if(!cakes.length||cakes.length>3||!rows.some(a=>a[4]!=='lock'))return;
 return {seed:0,shape:8,edit:s,brim:340,rows,cakes}
}
function bake(spec){
 const P=planck,V=P.Vec2,S=42,W=new P.World(V(0,31)),base=381,blocks=[];
 const g={seed:spec.seed,spec,blocks,moves:[],eat:[],lost:false,running:0,base,brim:spec.brim,event:()=>{},unstable:false};
 W.createBody(V(210/S,394/S)).createFixture(P.Box(spec.brim/2/S,13/S),{friction:.64});
 function add(x,y,w,h,type,tag){
   let kind=type%6,round=kind===4,weight=type<0?.72:[1.34,.83,.65,1.1,.75,.56][kind],friction=type<0?.55:[.7,.49,.12,.51,.53,.65][kind];
   if(round)w=h;
   let body=W.createDynamicBody({position:V(x/S,y/S),angularDamping:round?.42:1.15,linearDamping:.18});
   body.createFixture(round?P.Circle((w-.65)/2/S):P.Box((w-.8)/2/S,(h-.62)/2/S),{density:weight,friction,restitution:round?.22:kind===1?.09:.009});
   let b={id:blocks.length,body,type,tag,w,h,x,y,a:0,dead:false,x0:x,y0:y};blocks.push(b);return b
 }
 for(let [x,i,w,t,k] of spec.rows)add(x,base-44*(i+.5),w,44,t,k);
 for(let [x,i] of spec.cakes)add(x,base-44*i-32,85,64,-1,'');
 for(let b of blocks)if(b.tag==='pair'){
   let n=blocks[b.id+1];b.pair=n.id;n.pair=b.id;n.tag='mate';
   W.createJoint(P.WeldJoint({},b.body,n.body,V((b.x+n.x)/2/S,b.y/S)))
 }
 g.custard=blocks.at(-1);
 function takeOut(b,reason){if(!b||b.dead||b.type<0)return;b.dead=true;W.destroyBody(b.body);g.eat.push(b.type);g.event(b,reason)}
 let still=0;
 function step(warm){
   W.step(1/60,10,6);let slow=true;
   for(let b of blocks){
    if(b.dead)continue;
    const p=b.body.getPosition(),v=b.body.getLinearVelocity();b.x=p.x*S;b.y=p.y*S;b.a=b.body.getAngle();
    if(v.lengthSquared()>.013||Math.abs(b.body.getAngularVelocity())>.1)slow=false;
    if(b.type<0){
      if(Math.abs(b.a)>1.09||b.y>base-12||b.x<6||b.x>414)g.lost=true
    }else if(b.y>430||b.x< -18||b.x>438)takeOut(b,'fall');
    else if(!warm&&b.tag==='crisp'&&v.y>5.7)takeOut(b,'crack');
   }
   still=slow?still+1:0
 }
 for(let i=0;i<70;i++)step(true);
 g.unstable=!!(g.eat.length||g.lost||blocks.some(b=>Math.abs(b.x-b.x0)>12||Math.abs(b.y-b.y0)>8||Math.abs(b.a)>.32));
 g.take=id=>{
  let b=blocks[id];if(g.lost||g.running||!b||b.dead||b.type<0||b.tag==='lock')return false;
  g.moves.push(id);takeOut(b,'tap');if(b.pair!==undefined)takeOut(blocks[b.pair],'pair');still=0;g.running=1;return true
 };
 g.tick=()=>{if(g.running){step(false);if(++g.running>=170||g.lost||still>=10&&g.running>13)g.running=0}};
 g.replay=ids=>{for(let i of ids){if(!g.take(i))return false;while(g.running)g.tick()}return true};
 return g
}
function tower(seed,shape=seed%8,hard=1){
 for(let j=0;j<36;j++){
  let g=bake(layout((seed+j*7331)>>>0,shape,hard));if(!g.unstable){g.seed=seed;g.shape=shape;g.hard=hard;return g}
 }
 const g=bake(layout(31278,0,0));g.seed=seed;g.shape=shape;g.hard=hard;g.fallback=true;return g
}
function day(s){let a=(Math.imul(s,198491317)^0x7ac145d)>>>0;return tower(a,(s+Math.floor(s/10))%8,1.8)}
function code(g){return !g.spec?g.seed.toString(36)+'-'+g.moves.map(i=>i.toString(36)).join(''):'v2.'+(g.spec.edit?'u'+g.spec.edit:'s'+g.seed.toString(36)+'_'+g.shape+'_'+Math.round(g.hard*100))+'~'+g.moves.map(i=>seq[i]).join('')}
function decode(v){
 let s=v.trim().split('#p=').pop(),a=/^v2\.(?:u([.0-9pLGC]{49})|s([0-9a-z]{1,7})_([0-7])_(\d{1,3}))~([a-zA-Z0-9!$]{0,42})$/.exec(s);
 if(!a)return;
 let spec=a[1]&&userSpec(a[1]);if(a[1]&&!spec)return;
 let g=spec?bake(spec):tower(parseInt(a[2],36),Number(a[3]),Number(a[4])/100);
 if(g.unstable||!g.replay([...a[5]].map(x=>seq.indexOf(x)))||g.lost)return;return g
}
return {tower,day,names,code,decode,userSpec,bake,layout,seq}
})();
export default Oven;
