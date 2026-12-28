// Lists recent public mine ideas. Only an explicit --adopt call issues a reward.
// Supply the existing owner key via the environment, never in command arguments.
import {parseArgs} from 'node:util';

const {values}=parseArgs({options:{adopt:{type:'string'},offset:{type:'string'},help:{type:'boolean'}}});
const usage='node scripts/mine-ideas.mjs [--offset 50 | --adopt 提案番号]';
if(values.help){console.log(usage);process.exit(0)}
const adopt=values.adopt===undefined?undefined:Number(values.adopt);
const offset=Number(values.offset??0);
if((adopt!==undefined&&(!Number.isSafeInteger(adopt)||adopt<1||values.offset!==undefined))||
   !Number.isSafeInteger(offset)||offset<0)throw new Error(usage);
const key=process.env.NANPURE_OWNER_KEY;
if(!/^[0-9a-f]{64}$/.test(key||''))throw new Error('NANPURE_OWNER_KEY を設定してください。');
const response=await fetch('https://puzzle-api.puzzle-hub-4826.workers.dev/api/duo/mine-ideas',{
 method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},
 body:JSON.stringify({adopt,offset}),redirect:'error',signal:AbortSignal.timeout(15000)
});
const result=await response.json();
if(!response.ok)throw new Error(result.err||result.error||'操作できませんでした。');
if(adopt===undefined){
 for(const row of result.ideas)console.log(JSON.stringify(row));
 if(result.ideas.length===50)console.log('次の50件は --offset '+(offset+50));
}else if(result.accepted===adopt)console.log('提案 '+adopt+' を採用しました。300 Gと称号「鉱山発明家」を贈りました。');
else throw new Error('採用結果を確認できませんでした。一覧で確認してください。');
