// Only inspect the Studio deployment. Never print bindings, code or API responses.
import assert from 'node:assert/strict';
const origin = 'https://api.cloudflare.com/client/v4/accounts/3fb1db1d33caddf96fec77fac7d571e6/workers/';
const hostname = 'studio.pareasobi.com';
const headers = {Authorization:'Bearer ' + process.env.CLOUDFLARE_API_TOKEN};
async function read(path) {
  const response = await fetch(new URL(path, origin), {headers, redirect:'error'});
  if (!response.ok) throw Error('Cloudflare GET ' + path + ': HTTP ' + response.status);
  return response;
}
async function api(path) {
  const data = await (await read(path)).json();
  if (!data.success) throw Error('Cloudflare could not check ' + path);
  return data.result;
}
const service = 'puzzle-studio-api';
const domains = await api('domains?service='+service);
console.log('Studio domain match',domains.some(d=>d.hostname===hostname));
const script = 'scripts/' + service;
const deployments = (await api(script + '/deployments')).deployments;
const versions = deployments[0].versions;
assert.equal(versions.length,1);
const current = versions[0].version_id;
const version = await api(script + '/versions/' + current);
const types = version.resources.bindings.map(b => b.type);
console.log('Studio', service, 'version', current, 'binding types', types.join(','));
console.log('Build features:', Object.keys(version.resources).join(','), Object.keys(version.resources.script || {}).join(','));
const content = await read(script + '/content/v2').catch(()=>read(script));
console.log('Entry point',content.headers.get('cf-entrypoint'),content.headers.get('content-type')?.split(';')[0]);
const modules = await content.formData();
for (const [name, part] of modules) {
  if (!part.type?.includes('javascript')) continue;
  const text = await part.text();
  console.log('Studio origins',text.includes(hostname),'client name',text.includes('パズル製作ルーム'),'login route',text.includes('/api/login'));

  console.log('JS module',name,part.size,'login controls',text.includes('auth-link'),'HTML',text.includes('パズル製作ルーム'),'static assets',text.includes('ASSETS.fetch'));
}
console.log('Studio hostname in app config',version.resources.bindings.some(b=>b.type==='plain_text' && b.text?.includes(hostname)));
for(const [name,part] of modules){
  if (part.type?.includes('javascript')){
    const js=await part.text();
    console.log('Static strategy', ['text/html','DecompressionStream','index.html','fetch(','Content-Security-Policy','/api/callback','/api/me','/api/logout','pages.dev','pathname','/api/mine','loggedIn','/credits.txt'].filter(key=>js.includes(key)).join(','));
    console.log('Worker exports', /export\s*\{/.test(js), /export default/.test(js),'proxies origin', /fetch\(\s*request\s*\)/.test(js),'app path', /["']\/api\/login["']/.test(js));
    console.log('Own route names', [...new Set(js.match(/\/api\/[a-z_-]+/g))].filter(x=>['/api/login','/api/logout','/api/callback','/api/me','/api/save','/api/mine'].includes(x)));
  }
}
const pages=[];
console.log('Studio Pages',pages.filter(p=>p.domains?.includes(hostname)||/puzzle|studio/.test(p.name)).map(p=>p.name));
const zones=await api('../../../zones?name=pareasobi.com').catch(e=>{console.log(e.message);return []});
console.log('Studio zones',zones.length);
for (const zone of zones.filter(z=>z.name==='pareasobi.com')) {
  const routes=await api('../../../zones/'+zone.id+'/workers/routes').catch(e=>{console.log('Routes unavailable',e.message.match(/HTTP .+/)?.[0]);return []});
  console.log('Studio routes',routes.filter(r=>r.pattern.includes(hostname)||r.script===service).map(r=>r.pattern+' -> '+r.script));
}

console.log('Runtime features',Object.keys(version.resources.script_runtime));
