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
const json=(v,status=200)=>Response.json(v,{status})
const err=(error,status=400)=>json({error},status)
const keyRE=/^[a-f0-9]{64}$/
async function digest(value){
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
}
export default {
 async fetch(req,env){
  const url=new URL(req.url),origin=req.headers.get('Origin')
  if(url.pathname==='/health')return new Response('ok')
  if(url.pathname!='/gardens')return err('missing',404)
  if(!['https://pareasobi.com','https://www.pareasobi.com'].includes(origin))return err('forbidden',403)
  const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store'}
  if(req.method==='OPTIONS')return new Response(null,{headers,status:204})
  if(!['GET','POST'].includes(req.method))return new Response(null,{headers,status:405})
  const resp=await env.GARDEN.get(env.GARDEN.idFromName('fox-v1')).fetch(req)
  return new Response(resp.body,{status:resp.status,headers:{...headers,'Content-Type':'application/json'}})
 }
}
export class Garden{
 constructor(ctx){
  this.sql=ctx.storage.sql
  this.sql.exec('CREATE TABLE IF NOT EXISTS puzzles (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, owner TEXT NOT NULL, created INTEGER NOT NULL)')
  this.limits=new Map()
 }
 take(id,max,span){
  const now=Date.now(),entry=this.limits.get(id)
  if(!entry||entry.until<now){
   if(this.limits.size>=8000)this.limits.delete(this.limits.keys().next().value)
   this.limits.set(id,{n:1,until:now+span});return true
  }
  return ++entry.n<=max
 }
 async fetch(req){
  const url=new URL(req.url),ip=req.headers.get('CF-Connecting-IP')||'local'
  if(!this.take('read'+ip,180,60000))return err('busy',429)
  if(req.method==='GET'){
   const id=Number(url.searchParams.get('id')||0),before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER)
   if(!Number.isSafeInteger(before)||!Number.isSafeInteger(id)||id<0||before<=0)return err('invalid')
   const rows=id?[...this.sql.exec('SELECT id,code,created FROM puzzles WHERE id=?',id)]:
   [...this.sql.exec('SELECT id,code,created FROM puzzles WHERE id<? ORDER BY id DESC LIMIT 7',before)]
   return json({items:rows.slice(0,6),more:rows.length>6})
  }
  if(!this.take('write'+ip,24,60000))return err('busy',429)
  if(!req.headers.get('Content-Type')?.startsWith('application/json')||!req.body)return err('invalid')
  const reader=req.body.getReader(),decoder=new TextDecoder()
  let text='',len=0
  for(;;){
   let {done,value}=await reader.read()
   if(done)break
   if((len+=value.length)>512){void reader.cancel();return err('invalid',413)}
   text+=decoder.decode(value,{stream:true})
  }
  let body
  try{body=JSON.parse(text)}catch{return err('invalid')}
  if(typeof body?.key!=='string'||!keyRE.test(body.key))return err('invalid')
  const owner=await digest(body.key)
  if(body.op==='remove'&&Number.isSafeInteger(body.id)){
   const row=[...this.sql.exec('DELETE FROM puzzles WHERE id=? AND owner=? RETURNING id',body.id,owner)][0]
   return row?json(row):err('denied',403)
  }
  if(body.op!=='publish'||typeof body.code!=='string')return err('invalid')
  const {code}=body
  const t=decodeGrid(code)
  if(!t||!Array.isArray(body.rules)||body.rules.length!==t.m||body.rules.some(x=>![-1,0,1].includes(x)))return err('invalid')
  const result=route(t,body.rules)
  if(!result.ok||!result.uses.length)return err('unsolved')
  const found=[...this.sql.exec('SELECT id,owner FROM puzzles WHERE code=?',code)][0]
  if(found)return found.owner===owner?json({id:found.id}):json({id:found.id,error:'duplicate'},409)
  if(!this.take('posts'+ip,12,3600000))return err('busy',429)
  return json([...this.sql.exec('INSERT INTO puzzles(code,owner,created) VALUES(?,?,?) RETURNING id',code,owner,Date.now())][0],201)
 }
}
