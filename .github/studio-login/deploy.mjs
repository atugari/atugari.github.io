// One-version update. No changes to callbacks, credentials, data, domains or routes.
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {entry,html} from './test.mjs';

const base = 'https://api.cloudflare.com/client/v4/accounts/3fb1db1d33caddf96fec77fac7d571e6/workers/scripts/puzzle-studio-api/';
const site = 'https://studio.pareasobi.com';
const from = '7d4b33f7-45a5-4b2b-a9f5-325fb084859e';
async function send(path,body) {
  const headers = {Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN};
  if(body && !(body instanceof FormData)) {
    headers['Content-Type']='application/json';
    body=JSON.stringify(body);
  }
  const response=await fetch(base+path,{method:body?'POST':'GET',body,headers,redirect:'error'});
  if(!response.ok) {
    const data=await response.json().catch(()=>({}));
    throw Error('Cloudflare '+path+' HTTP '+response.status+' codes '+(data.errors||[]).map(e=>e.code));
  }
  if (path==='content/v2') return response;
  const result=await response.json();
  assert(result.success);
  return result.result;
}
async function current() {
  const {versions}=(await send('deployments')).deployments[0];
  assert.equal(versions.length,1);
  assert.equal(versions[0].percentage,100);
  return versions[0].version_id;
}
const status=path=>fetch(site+path,{redirect:'manual',signal:AbortSignal.timeout(7000)});
function oauth(response) {
  return response.status===302 && new URL(response.headers.get('location')).origin==='https://accounts.google.com'
    && new URL(response.headers.get('location')).searchParams.get('redirect_uri')===site+'/api/callback';
}
async function setVersion(expected,version_id,message) {
  assert.equal(await current(),expected);
  await send('deployments',{strategy:'percentage',versions:[{version_id,percentage:100}],annotations:{'workers/message':message}});
}
assert.equal(await current(),from);
assert(oauth(await status('/api/login?continue=google')));
const {resources}=await send('versions/'+from);
assert(resources.bindings.some(b=>b.type==='plain_text' && b.text?.includes('studio.pareasobi.com')));
assert(resources.bindings.every(b=>['plain_text','secret_text','d1'].includes(b.type)));
const source = await send('content/v2');
assert.equal(source.headers.get('cf-entrypoint'),'entry.mjs');
const form=await source.formData();
const original=await form.get('index.js').text();
assert(['/api/login','/api/callback','/api/me','/api/save'].every(route=>original.includes(route)));
assert(form.has('entry.mjs') && form.has('confirm.html'));
const {compatibility_date,compatibility_flags}=resources.script_runtime;
assert(compatibility_date);
form.set('entry.mjs',new Blob([entry],{type:'application/javascript+module'}),'entry.mjs');
form.set('confirm.html',new Blob([html],{type:'text/plain'}),'confirm.html');
form.set('metadata',JSON.stringify({
  main_module:'entry.mjs',compatibility_date,compatibility_flags:compatibility_flags||[],
  bindings:resources.bindings.map(b=>({name:b.name,type:'inherit'})),
  annotations:{'workers/message':'Studio login confirmation before Google OAuth'}
}));
const next=await send('versions',form);
console.log('Studio candidate version',next.id);
const candidate=await send('versions/'+next.id);
const signature=v=>v.bindings.map(b=>b.type+':'+b.name).sort().join(',');
assert(signature(candidate.resources)===signature(resources));
await setVersion(from,next.id,'Confirm Studio login before Google');
try {
  for(let i=0;i<7;i++){
    await delay(3500);
    try {
      const r=await status('/api/login');
      console.log('Checking login page HTTP',r.status);
      if(r.status!==200||!(await r.text()).includes('キャンセルして製作ルームへ戻る'))continue;
      assert(oauth(await status('/api/login?continue=google')));
      const check=await status('/api/me');
      assert(check.ok && (await check.json()).loggedIn===false);
      console.log('Verified confirmation, explicit sign-in redirect and signed-out status.');
      process.exit(0);
    }catch{console.log('Checking deployment propagation');}
  }
  throw Error('Could not verify login confirmation');
} catch(e) {
  await setVersion(next.id,from,'Restore previous Studio authentication version');
  console.log('Restored previous version');
  throw e;
}
