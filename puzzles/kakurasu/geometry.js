'use strict';
const Geo=(()=>{
 const area=p=>Math.abs(p.reduce((s,a,i)=>{let b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/2;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const signed=p=>p.reduce((s,a,i)=>{let b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0);
 const ccw=p=>signed(p)>0?p.slice():p.slice().reverse();
 function clip(subject,polygon){
  let out=subject.slice();polygon=ccw(polygon);
  for(let j=0;j<polygon.length;j++){
   let a=polygon[j],b=polygon[(j+1)%polygon.length],prior=out;out=[];if(!prior.length)break;
   let prev=prior.at(-1),cp=cross(a,b,prev);
   for(const v of prior){let cv=cross(a,b,v);if((cv>=-1e-9)!==(cp>=-1e-9)){let t=cp/(cp-cv);out.push([prev[0]+t*(v[0]-prev[0]),prev[1]+t*(v[1]-prev[1])])}if(cv>=-1e-9)out.push(v);prev=v;cp=cv}
  }return out.length<3?0:area(out);
 }
 function triangles(p){
  p=ccw(p);let result=[],guard=0;
  while(p.length>3&&guard++<200){
   let found=false;
   for(let i=0;i<p.length;i++){
    let a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];if(cross(a,b,c)<=1e-8)continue;
    if(p.some((v,j)=>![i,(i+p.length-1)%p.length,(i+1)%p.length].includes(j)&&cross(a,b,v)>=-1e-8&&cross(b,c,v)>=-1e-8&&cross(c,a,v)>=-1e-8))continue;
    result.push([a,b,c]);p.splice(i,1);found=true;break;
   }if(!found)throw Error('輪郭の読込に失敗しました');
  }result.push(p);return result;
 }
 function atom([x,y,k]){const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];return [corners[k],corners[(k+1)%4],[x+.5,y+.5]]}
 function outline(atoms){
  let edges=new Map(),key=v=>v.join(',');
  for(const a of atoms){let t=atom(a);for(let j=0;j<3;j++){let u=t[j],v=t[(j+1)%3],k=[key(u),key(v)].sort().join('|');if(edges.has(k))edges.delete(k);else edges.set(k,[u,v])}}
  let links=new Map();for(const [a,b] of edges.values()){if(!links.has(key(a)))links.set(key(a),[]);if(!links.has(key(b)))links.set(key(b),[]);links.get(key(a)).push(b);links.get(key(b)).push(a)}
  let first=edges.values().next().value[0],p=[first],prev=null,cur=first;
  for(let count=0;count<300;count++){let next=links.get(key(cur)).find(v=>!prev||key(v)!==key(prev));if(key(next)===key(first))break;p.push(next);prev=cur;cur=next}
  return ccw(p);
 }
 function target(g){return g.puzzle.outline?triangles(g.puzzle.outline):g.puzzle.atoms.map(atom)}
 function solution(g){return g.solution.map(([kind,p])=>({kind,polygon:g.puzzle.outline?p.map(v=>v.slice()):outline(p)}))}
 function congruent(a,b){
  if(a.length!==b.length)return false;
  for(const direction of [1,-1])for(let offset=0;offset<a.length;offset++){
   let valid=true;
   for(let i=0;i<a.length;i++)for(let j=0;j<a.length;j++){
    const u=b[(offset+direction*i+b.length*2)%b.length],v=b[(offset+direction*j+b.length*2)%b.length];
    if(Math.abs(Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1])-Math.hypot(u[0]-v[0],u[1]-v[1]))>1e-6)valid=false;
   }if(valid)return true;
  }return false;
 }
 function check(g,polygons){
  if(polygons.length!==7)return false;const original=solution(g);if(polygons.some((poly,i)=>!congruent(poly,original[i].polygon)))return false;let mesh=target(g),total=0;
  for(let i=0;i<7;i++){let poly=polygons[i],a=area(poly);total+=a;
   if(Math.abs(mesh.reduce((sum,t)=>sum+clip(poly,t),0)-a)>1e-5)return false;
   for(let j=0;j<i;j++)if(clip(poly,polygons[j])>1e-6)return false;
  }return Math.abs(total-8)<1e-5;
 }
 return {area,clip,triangles,atom,outline,target,solution,check};
})();
