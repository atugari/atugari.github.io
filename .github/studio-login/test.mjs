import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read = name => readFileSync(new URL(name,import.meta.url),'utf8');
export const html = read('confirm.html');
const inline = html.match(/<script>(.*?)<\/script>/)[1];
export const entry = read('entry.mjs').replace('BACK_HASH','sha256-'+createHash('sha256').update(inline).digest('base64'));
assert.match(html,/<button type="submit" name="continue" value="google">Google で続ける/);
assert.match(html,/<a id="cancel" href="\/">/);
assert(!/adsbygoogle|<script src|http-equiv|https:\/\/accounts.google.com/.test(html));
const build = entry.slice(entry.indexOf('export default')).replace('export default','return');
const requests=[];
const handler = Function('studio','confirmation',build)({fetch(req){requests.push(req);return new Response('OK')}},html);
const get = path => new Request('https://studio.pareasobi.com'+path);
for(const url of ['/api/login','/api/login?continue=no']){
  const r=await handler.fetch(get(url));
  assert.equal(r.status,200);
  assert.equal(await r.text(),html);
  assert(!r.headers.get('location'));
}
assert.equal(requests.length,0);
await handler.fetch(get('/api/login?continue=google'));
assert.equal(requests.length,1);
assert.equal(requests[0].url,get('/api/login').url);
for(const path of ['/api/me','/api/callback?code=sample','/api/mine','/api/logout','/api/save','/']){
  const input=get(path);
  await handler.fetch(input);
  assert.equal(requests.at(-1),input);
}
console.log('Login confirmation and API pass-through tests passed.');
