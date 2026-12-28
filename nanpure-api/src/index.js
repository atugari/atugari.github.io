import {duo} from './duo/service.js';
export {DuoRoom} from './duo/service.js';
import{hanabiPage}from'./hanabi-report.js';
import {generation,cleanGeneration} from './generation.js';
import{Problem,json,siteOrigins,fail}from'./http.js';
import{japanDay}from'./shared/daily-plan.js';
import{daily,ranking,archive}from'./daily.js';
import{contact,contactImage,admin}from'./contact.js';
import{cloud}from'./cloud.js';
import{cloudRetired,cloudRetirement,deleteRetiredCloudData}from'./shared/cloud-retirement.js';
import{achievements}from'./achievements.js';
import{rankingProfile}from'./ranking-profile.js';
import{importLegacy}from'./import.js';
import{visit,overview,apiVersion}from'./owner.js';
import{pareAnalytics}from'./pare-analytics.js';
const tables=['generation_relays','generation_requests','attempts','daily_stock','daily_assignments','daily_maintenance','inquiries','cloud_saves','rate_limits','contact_images','cloud_uploads','cloud_chunks','visit_sessions','visit_browsers','visit_days','owner_usage_snapshots','achievement_members','achievement_owned','ranking_profiles','pare_analytics_daily','pare_analytics_unique','pare_analytics_sessions','pare_metric_total','pare_metric_record','pare_metric_daily','pare_metric_dedupe','hanabi_play_day'];
export default {async scheduled(event,env){if(cloudRetired())await deleteRetiredCloudData(env.DB);await cleanGeneration(env.DB);if(env.DB){const cutoff=japanDay(Date.now()-90*86400000);await env.DB.batch([env.DB.prepare('DELETE FROM hanabi_play_day WHERE day<=?').bind(cutoff),env.DB.prepare('DELETE FROM pare_analytics_unique WHERE day<?').bind(cutoff),env.DB.prepare('DELETE FROM pare_analytics_sessions WHERE day<?').bind(cutoff),env.DB.prepare('DELETE FROM pare_analytics_daily WHERE day<?').bind(cutoff),env.DB.prepare('DELETE FROM pare_metric_dedupe WHERE day<?').bind(cutoff),env.DB.prepare('DELETE FROM pare_metric_daily WHERE day<?').bind(cutoff)]);}},async fetch(request,env){let response;const url=new URL(request.url),origin=request.headers.get('origin');
 try{
  if(url.pathname.startsWith('/api/duo/')&&request.method!=='OPTIONS')return await duo(request,env,url);
  if(origin!==null&&!siteOrigins.includes(origin)&&origin!==url.origin)fail(403,'送信元を確認できません。');
  if(url.pathname==='/api/wado/web-search')fail(410,'ネット検索機能は提供を終了しました。');
  if(url.pathname==='/api/cloud'&&cloudRetired()){if(env.DB)await deleteRetiredCloudData(env.DB);fail(410,'クラウド保存は提供を終了しました。引き継ぎファイルをご利用ください。');}
  if(request.method==='OPTIONS'){
   const method=request.headers.get('access-control-request-method'),headers=(request.headers.get('access-control-request-headers')||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
   if(!['GET','POST'].includes(method)||headers.some(h=>!['content-type','x-nanpure-key','x-cloud-key','x-contact-key','authorization'].includes(h)))fail(405,'この操作は利用できません。');
   response=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Nanpure-Key, X-Cloud-Key, X-Contact-Key, Authorization','Access-Control-Max-Age':'600'}});
  }else{
   if(!['GET','POST'].includes(request.method))fail(405,'この操作は利用できません。');
   if(request.method==='POST'&&!origin)fail(403,'送信元を確認できません。');
   if(!env.DB)fail(503,'サーバーに接続できません。');
   if(url.pathname==='/'||url.pathname==='/api/health'){
    if(request.method!=='GET')fail(405,'この操作は利用できません。');
    const rows=await env.DB.prepare('SELECT name FROM sqlite_master WHERE type=?').bind('table').all();const names=new Set(rows.results.map(r=>r.name));
    response=json({ok:true,service:'puzzle-api',version:apiVersion,siteVersion:env.SITE_VERSION||null,database:'connected',schema:tables.every(t=>names.has(t))?'installed':'pending',gameApi:'ready',cloud:{...cloudRetirement,retired:cloudRetired()}});
   }else if(['/api/generation','/api/generation/relay'].includes(url.pathname))response=await generation(request,env,url);
   else if(url.pathname==='/api/daily')response=await daily(request,env.DB);
   else if(url.pathname==='/api/ranking'&&request.method==='GET')response=await ranking(url,env.DB,request);
   else if(url.pathname==='/api/ranking-profile')response=await rankingProfile(request,env.DB);
   else if(url.pathname==='/api/daily/archive'&&request.method==='GET')response=await archive(url,env.DB);
   else if(url.pathname==='/api/contact')response=await contact(request,env,url);
   else if(url.pathname==='/api/contact/image'&&request.method==='GET')response=await contactImage(request,env,url);
   else if(url.pathname==='/api/achievements')response=await achievements(request,env.DB);
   else if(url.pathname==='/api/cloud')response=await cloud(request,env.DB,url);
   else if(url.pathname==='/api/admin')response=await admin(request,env);
   else if(url.pathname==='/api/admin/import'&&request.method==='POST')response=await importLegacy(request,env);
   else if(url.pathname==='/api/visits')response=await visit(request,env);
   else if(url.pathname==='/api/pare/hanabi'&&request.method==='GET')response=hanabiPage();
   else if(url.pathname==='/api/pare/analytics')response=await pareAnalytics(request,env,url);
   else if(url.pathname==='/api/owner/overview')response=await overview(request,env);
   else fail(404,'ページがありません。');
  }
 }catch(error){response=json({error:error instanceof Problem?error.message:'通信できませんでした。少し待って再試行してください。'},error instanceof Problem?error.status:503)}
 const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','no-referrer');headers.set('Vary','Origin');if(origin!==null&&siteOrigins.includes(origin))headers.set('Access-Control-Allow-Origin',origin);
 return new Response(response.body,{status:response.status,headers});
}};
