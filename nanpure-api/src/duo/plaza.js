const Plaza=(()=>{
 function clean(v,n){return String(v||'').normalize('NFKC').replace(/[^ぁ-ゖァ-ヶ一-龥々A-Za-z0-9ー !?・☆★♥○△□]/g,'').trim().slice(0,n)}
 function valid(O,s){
  if(typeof s!=='string'||!/^[.0-5LGCp]{49}$/.test(s))return false;
  let spec=O.userSpec(s);
  if(!spec)return false;
  const g=O.bake(spec);if(g.unstable)return false;
  for(const item of g.blocks.filter(b=>b.type>=0&&b.tag!=='lock').sort((a,b)=>Math.abs(b.x-210)-Math.abs(a.x-210))){
   let trial=O.bake(spec);
   if(trial.replay([item.id])&&!trial.lost)return true
  }return false
 }
 function action(O,db,id,a){
  let row=db.items.find(x=>x.id===a.id),modified=false;
  if(a.k==='post'){
   let title=clean(a.title,18),author=clean(a.author,10)||'プリン職人';
   if(!title)return {error:'塔の名前を入れてね'};
   if(db.items.some(x=>x.code===a.code))return {error:'同じ形の塔がすでにあります'};
   if(db.items.filter(x=>x.owner===id).length>=60||db.items.length>=1200)return {error:'満員です。古い作品を整理してください'};
   if(!valid(O,a.code))return {error:'初めの一手が成功するように配置を見直してね'};
   row={id:++db.seq,title,author,owner:id,code:a.code,votes:[],count:a.code.replace(/[.p]/g,'').length,cakes:a.code.split('p').length-1};
   db.items.unshift(row);modified=true
  }else if(a.k==='remove'){
   if(!row||row.owner!==id)return {error:'自分の作品だけ取り下げられます'};
   db.items.splice(db.items.indexOf(row),1);modified=true
  }else if(a.k==='vote'){
   if(!row)return {error:'この作品は取り下げられました'};
   let n=row.votes.indexOf(id);if(n<0)row.votes.push(id);else row.votes.splice(n,1);modified=true
  }
  const items=db.items.map(({owner,votes,...x})=>({...x,own:owner===id,stars:votes.length,liked:votes.includes(id)}));
  return {items,modified}
 }
 return {action,valid,clean}
})();
export default Plaza;
