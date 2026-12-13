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
const matches = (await api('domains?hostname='+hostname)).filter(d => d.hostname===hostname);
if (!matches.length) {
  const workers = (await api('scripts')).filter(w => /studio|puzzle.*(maker|editor)|room/.test(w.id));
  console.log('Studio workers',workers.map(w => w.id));
  const pages = await api('../pages/projects').catch(()=>[]);
  console.log('Studio Pages projects',pages.filter(p=>p.domains?.includes(hostname)).map(p=>p.name));
  const zones = await api('../../zones?name=pareasobi.com').catch(()=>[]);
  if (zones.length===1) {
    const routes = await api('../../zones/'+zones[0].id+'/workers/routes').catch(()=>[]);
    for (const route of routes.filter(r => r.pattern.includes(hostname))) {
      console.log('Studio route',route.pattern,route.script);
      if (route.pattern === hostname+'/*') matches.push({service:route.script,environment:'production'});
    }
  }
  if (!matches.length && workers.length===1) matches.push({service:workers[0].id,environment:'production'});
}
assert.equal(matches.length,1);
const {service,environment} = matches[0];
assert.match(service, /^[a-z0-9_-]+$/);
assert.equal(environment, 'production');
const script = 'scripts/' + service;
const deployments = (await api(script + '/deployments')).deployments;
const versions = deployments[0].versions;
assert.equal(versions.length,1);
const current = versions[0].version_id;
const version = await api(script + '/versions/' + current);
const types = version.resources.bindings.map(b => b.type);
console.log('Studio', service, 'version', current, 'binding types', types.join(','));
console.log('Build features:', Object.keys(version.resources).join(','), Object.keys(version.resources.script || {}).join(','));
const content = await read(script + '/content/v2');
console.log('Entry point',content.headers.get('cf-entrypoint'),content.headers.get('content-type')?.split(';')[0]);
const modules = await content.formData();
for (const [name, part] of modules) {
  if (!part.type?.includes('javascript')) continue;
  const text = await part.text();
  console.log('JS module',name,part.size,'login controls',text.includes('auth-link'),'HTML',text.includes('パズル製作ルーム'),'static assets',text.includes('ASSETS.fetch'));
}
