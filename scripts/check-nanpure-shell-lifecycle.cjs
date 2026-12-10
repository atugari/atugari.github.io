// Source-function checks for the real shell's lazy notebook load lifecycle.
// This uses no browser and does not replace full page/navigation validation.
// node scripts/check-nanpure-shell-lifecycle.cjs /path/to/app/game.tsx
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const sourcePath=process.argv[2];
if(!sourcePath)throw Error('Pass the source app/game.tsx path.');
const source=fs.readFileSync(sourcePath,'utf8');
function section(start,end,text=source){const a=text.indexOf(start),b=text.indexOf(end,a+start.length);assert(a>=0&&b>a,`Missing source section ${start}`);return text.slice(a,b)}
// Only these extracted functions contain TypeScript's `as any` assertions.
// Their control flow is evaluated verbatim from the source under test.
const dataSource=section('function syncNotebookPreferences(','const syncFrame=()=>{').replaceAll(' as any','').replaceAll('child:any','child').replaceAll('value:any','value').replaceAll('new Promise<void>','new Promise');
const dismissSource=section('function dismissPanel(){','function syncNotebookPreferences(');
const dialogHandlers=source.match(/<dialog ref=\{dialog\}[^]*?onCancel=\{(event=>\{[^]*?\})\} onClick=\{(event=>\{[^]*?\})\}>/);
assert(dialogHandlers,'Missing shell dialog cancellation handlers');
const readySource=section('const syncFrame=()=>{','const [tab,T]').replaceAll(' as any','');
const openSource=section('async function openPractice(','function navigatePracticeTool').replaceAll(' as any','');
const pollSource=section("useEffect(()=>{if(!practiceLoaded||practiceStatus==='ready')return;",'const [panel,P]');
const panelSource=section("useEffect(()=>{\n  if(panel!=='personal')",'useEffect(()=>{if(dataFrameLoaded)syncDataFrame()}');
const dataPollSource=section("useEffect(()=>{if(!dataFrameLoaded||dataFrameStatus==='ready'",'const [settings,SET]');
function environment({path='/notebook/index.html',state='complete',app=true,frame=true,error=false}={}){
  const actions=[],statuses=[],loads=[],tabs=[],panels=[],navigation=[],themes=[],languages=[],readings=[],timers=new Map(),effects=[],frameListeners=new Map();
  let pauseCalls=0,timerId=0;
  const child={location:{pathname:path,href:path==='blank'?'about:blank':'https://example.test'+path,replace:value=>navigation.push(value)},
    document:{readyState:state,getElementById:id=>error&&id==='storage-retry'?{}:null},
    NPSiteTheme:{get:()=>themes.at(-1)||'notebook',apply:value=>themes.push(value)},
    NPI18n:{get:()=>languages.at(-1)||'ja',set:value=>languages.push(value)},
    NPFurigana:{getEnabled:()=>readings.at(-1)?.[0]||false,setEnabled:(...values)=>readings.push(values)},
    appPause:async()=>{pauseCalls++}
  };
  if(app){child.NPWebsiteHome=()=>actions.push('rules');child.NPWebsiteTool=action=>actions.push(action);child.NPStorage={flush:async()=>{}};child.NPRecovery={capture:async()=>({}),validate(){}};child.NPVideo={allAttempts:()=>[]}}
  const frameElement={contentWindow:child,addEventListener:(type,fn)=>{if(!frameListeners.has(type))frameListeners.set(type,new Set());frameListeners.get(type).add(fn)},removeEventListener:(type,fn)=>frameListeners.get(type)?.delete(fn)};
  const ctx={console,frameRef:{current:frame?frameElement:null},pendingTool:{current:null},expectedDocument:{current:'/notebook/index.html'},
    practiceLoaded:false,practiceStatus:'loading',locale:'en',panel:null,settingsMenuReturn:{current:null},dataFrameRef:{current:null},dataFrameLoaded:false,dataFrameStatus:'loading',backupOperation:{current:false},restoreInProgress:{current:false},backupBusy:false,
    PS(value){ctx.practiceStatus=typeof value==='function'?value(ctx.practiceStatus):value;statuses.push(ctx.practiceStatus)},
    PL:value=>{ctx.practiceLoaded=value;loads.push(value)},T:value=>tabs.push(value),P:value=>panels.push(value),
    setDataFrameLoaded:value=>{ctx.dataFrameLoaded=value},setDataFrameStatus:value=>{ctx.dataFrameStatus=typeof value==='function'?value(ctx.dataFrameStatus):value},
    setBackupBusy:value=>{ctx.backupBusy=value},
    useEffect:(fn,deps)=>effects.push({fn,deps}),
    window:{NPSiteTheme:{get:()=> 'blue'},NPFurigana:{getEnabled:()=>true},
      setInterval:(fn,delay)=>{const id=++timerId;timers.set(id,{type:'interval',fn,delay});return id},
      setTimeout:(fn,delay)=>{const id=++timerId;timers.set(id,{type:'timeout',fn,delay});return id}},
    clearInterval:id=>timers.delete(id),clearTimeout:id=>timers.delete(id)
  };
  ctx.window.clearTimeout=ctx.clearTimeout;ctx.window.clearInterval=ctx.clearInterval;
  vm.createContext(ctx);vm.runInContext(dismissSource+dataSource+readySource+openSource+'\nthis.syncFrameForTest=syncFrame;this.syncDataFrameForTest=syncDataFrame;this.cancelDialogForTest='+dialogHandlers[1]+';this.backdropForTest='+dialogHandlers[2]+';',ctx);
  return {ctx,child,actions,statuses,loads,tabs,panels,navigation,themes,languages,readings,timers,
    get pauseCalls(){return pauseCalls},frameLoad(){for(const fn of frameListeners.get('load')||[])fn()},
    pollingEffect(){vm.runInContext(pollSource,ctx);return effects.at(-1).fn()},
    panelEffect(){vm.runInContext(panelSource,ctx);return effects.at(-1).fn()},
    dataPollingEffect(){vm.runInContext(dataPollSource,ctx);return effects.at(-1).fn()}
  };
}
let passed=0;
async function check(name,fn){await fn();passed++;console.log('PASS '+name)}
(async()=>{
  await check('first entry requests the iframe and retains the requested action',async()=>{
    const e=environment({frame:false});await e.ctx.openPractice('open-notebook');
    assert.deepEqual(e.loads,[true]);assert.deepEqual(e.tabs,['practice']);assert.deepEqual(e.panels,[null]);
    assert.equal(e.ctx.pendingTool.current,'open-notebook');assert.equal(e.ctx.practiceStatus,'loading');assert.deepEqual(e.navigation,[]);
  });
  await check('about:blank is allowed to finish the iframe initial navigation',async()=>{
    const e=environment({path:'blank',app:false,state:'loading'});await e.ctx.openPractice();
    assert.deepEqual(e.navigation,[]);assert.equal(e.ctx.syncFrameForTest(),false);assert.equal(e.ctx.practiceStatus,'loading');
  });
  await check('repeated entry does not restart a loading index document',async()=>{
    const e=environment({app:false,state:'loading'});await e.ctx.openPractice('open-guide');await e.ctx.openPractice('open-notebook');
    assert.deepEqual(e.navigation,[]);assert.equal(e.ctx.pendingTool.current,'open-notebook');assert.equal(e.ctx.syncFrameForTest(),false);
    e.child.document.readyState='complete';e.child.NPWebsiteHome=()=>e.actions.push('rules');e.child.NPWebsiteTool=action=>e.actions.push(action);
    assert.equal(e.ctx.syncFrameForTest(),true);assert.deepEqual(e.actions,['open-notebook']);assert.equal(e.ctx.practiceStatus,'ready');
  });
  await check('an already loaded notebook runs each pending tool only once',async()=>{
    const e=environment();await e.ctx.openPractice('open-guide');assert.equal(e.ctx.practiceStatus,'ready');
    e.ctx.syncFrameForTest();e.ctx.syncFrameForTest();assert.deepEqual(e.actions,['open-guide']);assert.equal(e.ctx.pendingTool.current,null);
    assert.deepEqual(e.themes,['blue']);assert.deepEqual(e.languages,['en']);assert.deepEqual(e.readings,[[true,false]]);
  });
  await check('document readiness is required even when notebook globals exist',()=>{
    const e=environment({state:'loading'});e.ctx.pendingTool.current='rules';assert.equal(e.ctx.syncFrameForTest(),false);
    assert.deepEqual(e.actions,[]);assert.equal(e.ctx.practiceStatus,'loading');e.child.document.readyState='interactive';
    assert.equal(e.ctx.syncFrameForTest(),true);assert.deepEqual(e.actions,['rules']);
  });
  await check('Shirupure remains loading until its actual document has arrived',async()=>{
    const e=environment();await e.ctx.openPractice('open-shirupure');
    assert.deepEqual(e.actions,['open-shirupure']);assert.equal(e.ctx.expectedDocument.current,'/notebook/shirupure.html');assert.equal(e.ctx.practiceStatus,'loading');
    assert.equal(e.ctx.syncFrameForTest(),false);assert.deepEqual(e.actions,['open-shirupure']);
    e.child.location.pathname='/notebook/shirupure.html';e.child.document.readyState='loading';delete e.child.NPWebsiteHome;delete e.child.NPWebsiteTool;
    assert.equal(e.ctx.syncFrameForTest(),false);e.child.document.readyState='complete';assert.equal(e.ctx.syncFrameForTest(),true);assert.equal(e.ctx.practiceStatus,'ready');
  });
  await check('returning from another document pauses it before loading index',async()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false});await e.ctx.openPractice('open-guide');
    assert.equal(e.pauseCalls,1);assert.deepEqual(e.navigation,['/notebook/index.html']);assert.equal(e.ctx.practiceStatus,'loading');assert.equal(e.ctx.pendingTool.current,'open-guide');
  });
  await check('pause failure does not strand the user in the old document',async()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false});e.child.appPause=async()=>{throw Error('unavailable')};
    await e.ctx.openPractice();assert.deepEqual(e.navigation,['/notebook/index.html']);
  });
  await check('a storage error exposes the recovery screen instead of a permanent spinner',()=>{
    const e=environment({app:false,error:true});e.ctx.pendingTool.current='open-guide';
    assert.equal(e.ctx.syncFrameForTest(),true);assert.equal(e.ctx.practiceStatus,'ready');assert.equal(e.ctx.pendingTool.current,null);assert.deepEqual(e.actions,[]);
  });
  await check('theme and locale still synchronize while a different document is expected',()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false});e.ctx.locale='de';
    assert.equal(e.ctx.syncFrameForTest(),false);assert.deepEqual(e.themes,['blue']);assert.deepEqual(e.languages,['de']);assert.equal(e.ctx.practiceStatus,'loading');
  });
  await check('deployed base paths match the expected notebook document',()=>{
    const e=environment({path:'/nanpure/releases/test/notebook/index.html'});e.ctx.pendingTool.current='rules';
    assert.equal(e.ctx.syncFrameForTest(),true);assert.deepEqual(e.actions,['rules']);
  });
  await check('polling is absent before demand and removed when readiness changes',()=>{
    const e=environment({app:false,state:'loading'});assert.equal(e.pollingEffect(),undefined);assert.equal(e.timers.size,0);
    e.ctx.practiceLoaded=true;const cleanup=e.pollingEffect();assert.equal(typeof cleanup,'function');assert.equal(e.timers.size,2);
    const timeout=[...e.timers.values()].find(timer=>timer.type==='timeout');timeout.fn();assert.equal(e.ctx.practiceStatus,'slow');
    e.ctx.PS('ready');timeout.fn();assert.equal(e.ctx.practiceStatus,'ready');cleanup();assert.equal(e.timers.size,0);
    assert.equal(e.pollingEffect(),undefined);assert.equal(e.timers.size,0);
  });
  await check('a fresh-home data panel starts only the primary lazy iframe',()=>{
    const e=environment({frame:false});e.ctx.panel='personal';e.panelEffect();
    assert.equal(e.ctx.practiceLoaded,true);assert.equal(e.ctx.dataFrameLoaded,false);assert.equal(e.ctx.notebookHasData(null),false);
  });
  await check('a loading index never triggers a duplicate data iframe',()=>{
    const e=environment({app:false,state:'loading'});e.ctx.panel='personal';e.panelEffect();
    assert.equal(e.ctx.dataFrameLoaded,false);assert.equal(e.ctx.notebookHasData(e.child),false);
  });
  await check('data panels keep an active separate tool open and request the auxiliary notebook',()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false});e.ctx.panel='personal';e.panelEffect();
    assert.equal(e.ctx.dataFrameLoaded,true);assert.equal(e.ctx.frameRef.current.contentWindow,e.child);assert.deepEqual(e.navigation,[]);assert.equal(e.pauseCalls,0);
    e.ctx.panel='personal';e.panelEffect();assert.equal(e.ctx.dataFrameLoaded,true);assert.deepEqual(e.navigation,[]);
  });
  await check('partial recovery APIs do not expose incomplete backup or record panels',()=>{
    const e=environment({path:'/notebook/crossword.html',app:false});e.child.NPRecovery={capture(){},validate(){}};
    assert.equal(e.ctx.notebookHasData(e.child),false);assert.equal(e.ctx.notebookNeedsDataFrame(),true);
    const ready=environment().child;e.ctx.dataFrameRef.current={contentWindow:ready};assert.equal(e.ctx.syncDataFrameForTest(),true);assert.equal(e.ctx.dataFrameStatus,'ready');
    assert.equal(e.ctx.notebookForData().NPRecovery.capture,ready.NPRecovery.capture);assert.equal(e.ctx.notebookForData().NPVideo,ready.NPVideo);
  });
  await check('backup preparation saves the active tool before capturing auxiliary notebook data',async()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false}),ready=environment().child,order=[];
    e.child.appPause=async()=>{order.push('active-save');return true};e.child.NPStorage={flush:async()=>order.push('active-flush')};ready.NPBeforeBackup=async()=>order.push('notebook-prepare');
    e.ctx.dataFrameRef.current={contentWindow:ready};await e.ctx.notebookForData().NPBeforeBackup();
    assert.deepEqual(order,['active-save','active-flush','notebook-prepare']);assert.deepEqual(e.navigation,[]);
  });
  await check('an explicit tool backup hook takes priority over its pause hook',async()=>{
    const e=environment({path:'/notebook/tenbin.html',app:false}),ready=environment().child,order=[];
    e.child.NPBeforeBackup=async()=>{order.push('active-prepare')};ready.NPBeforeBackup=async()=>order.push('notebook-prepare');e.ctx.dataFrameRef.current={contentWindow:ready};
    await e.ctx.notebookForData().NPBeforeBackup();assert.deepEqual(order,['active-prepare','notebook-prepare']);assert.equal(e.pauseCalls,0);
  });
  await check('a failed active-tool save prevents a misleading successful backup',async()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false}),ready=environment().child;let prepared=false;
    e.child.appPause=async()=>false;ready.NPBeforeBackup=async()=>{prepared=true};e.ctx.dataFrameRef.current={contentWindow:ready};
    await assert.rejects(e.ctx.notebookForData().NPBeforeBackup(),/保存できませんでした/);assert.equal(prepared,false);assert.deepEqual(e.navigation,[]);
  });
  await check('auxiliary storage failure shows a retry state and retries only that document',()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false}),broken=environment({app:false,error:true}).child;let retries=0;
    broken.location.reload=()=>{retries++};e.ctx.dataFrameRef.current={contentWindow:broken};e.ctx.dataFrameLoaded=true;
    assert.equal(e.ctx.syncDataFrameForTest(),false);assert.equal(e.ctx.dataFrameStatus,'failed');e.ctx.retryNotebookData();
    assert.equal(retries,1);assert.equal(e.ctx.dataFrameStatus,'loading');assert.deepEqual(e.navigation,[]);
  });
  await check('closing a data panel releases its auxiliary iframe and readiness state',()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false});e.ctx.panel='personal';e.panelEffect();e.ctx.dataFrameStatus='ready';
    e.ctx.panel=null;e.panelEffect();assert.equal(e.ctx.dataFrameLoaded,false);assert.equal(e.ctx.dataFrameStatus,'loading');
  });
  await check('auxiliary polling stops on failure and restarts for an explicit retry',()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false}),broken=environment({app:false,error:true}).child;
    e.ctx.dataFrameRef.current={contentWindow:broken};e.ctx.dataFrameLoaded=true;const cleanup=e.dataPollingEffect();
    assert.equal(e.ctx.dataFrameStatus,'failed');cleanup();assert.equal(e.timers.size,0);assert.equal(e.dataPollingEffect(),undefined);
    broken.document.getElementById=()=>null;e.ctx.dataFrameStatus='loading';const retryCleanup=e.dataPollingEffect();assert.equal(e.timers.size,2);retryCleanup();
  });
  await check('auxiliary restore honors the active tool generation guard',async()=>{
    const e=environment({path:'/notebook/crossword.html',app:false}),ready=environment().child;let restored=false;
    e.child.NPRecoveryCanRestore=()=>false;ready.NPRecovery.restore=async()=>{restored=true};e.ctx.dataFrameRef.current={contentWindow:ready};
    const facade=e.ctx.notebookForData();assert.equal(facade.NPRecoveryCanRestore(),false);
    await assert.rejects(facade.NPRecovery.restore({}),/問題生成を停止/);assert.equal(restored,false);assert.equal(e.pauseCalls,0);assert.deepEqual(e.navigation,[]);
    await facade.NPBeforeBackup();assert.equal(e.pauseCalls,1);assert.deepEqual(e.navigation,[]);
  });
  await check('restore rechecks the active guard after asynchronous preparation',async()=>{
    const e=environment({path:'/notebook/crossword.html',app:false}),ready=environment().child;let allowed=true,restored=false;
    e.child.NPRecoveryCanRestore=()=>allowed;e.child.appPause=async()=>{allowed=false;return true};ready.NPRecovery.restore=async()=>{restored=true};e.ctx.dataFrameRef.current={contentWindow:ready};
    await assert.rejects(e.ctx.notebookForData().NPRecovery.restore({}),/問題生成を停止/);assert.equal(restored,false);assert.deepEqual(e.navigation,[]);
  });
  await check('restore waits for old tool unload before replacing shared data',async()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false}),ready=environment().child,order=[];
    e.child.appPause=async()=>{order.push('save');return true};ready.NPRecovery.restore=async()=>{order.push('restore');return 'done'};e.ctx.dataFrameRef.current={contentWindow:ready};
    const restoring=e.ctx.notebookForData().NPRecovery.restore({});await new Promise(setImmediate);
    assert.deepEqual(e.navigation,['about:blank']);assert.deepEqual(order,['save']);
    e.frameLoad();assert.deepEqual(order,['save']);e.child.location.href='about:blank';e.frameLoad();
    assert.equal(await restoring,'done');assert.deepEqual(order,['save','restore']);assert.equal(e.timers.size,0);
  });
  await check('failed restore reopens the previously saved tool document',async()=>{
    const e=environment({path:'/notebook/tenbin.html',app:false}),ready=environment().child,previous=e.child.location.href;
    ready.NPRecovery.restore=async()=>{throw Error('restore failed')};e.ctx.dataFrameRef.current={contentWindow:ready};
    const restoring=e.ctx.notebookForData().NPRecovery.restore({});await new Promise(setImmediate);e.child.location.href='about:blank';e.frameLoad();
    await assert.rejects(restoring,/restore failed/);assert.deepEqual(e.navigation,['about:blank',previous]);assert.equal(e.ctx.expectedDocument.current,'/notebook/tenbin.html');assert.equal(e.ctx.practiceStatus,'loading');
  });
  await check('an unload timeout leaves imported storage untouched and restores the old route',async()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false}),ready=environment().child,previous=e.child.location.href;let restored=false;
    ready.NPRecovery.restore=async()=>{restored=true};e.ctx.dataFrameRef.current={contentWindow:ready};
    const restoring=e.ctx.notebookForData().NPRecovery.restore({});await new Promise(setImmediate);[...e.timers.values()].find(timer=>timer.type==='timeout').fn();
    await assert.rejects(restoring,/読み込みに時間/);assert.equal(restored,false);assert.deepEqual(e.navigation,['about:blank',previous]);assert.equal(e.timers.size,0);
  });
          await check('Escape, backdrop and close cannot dismiss the panel while a restore is in progress',()=>{
    const e=environment();let prevented=0;const surface={};e.ctx.restoreInProgress.current=true;
    e.ctx.cancelDialogForTest({preventDefault:()=>prevented++});e.ctx.backdropForTest({target:surface,currentTarget:surface});e.ctx.dismissPanel();
    assert.equal(prevented,1);assert.deepEqual(e.panels,[]);
    e.ctx.restoreInProgress.current=false;e.ctx.cancelDialogForTest({preventDefault:()=>prevented++});assert.deepEqual(e.panels,[null]);assert.equal(prevented,2);
  });
  await check('an in-flight restore retains the auxiliary iframe even if the panel changes',()=>{
    const e=environment({path:'/notebook/shirupure.html',app:false});e.ctx.panel='personal';e.panelEffect();assert.equal(e.ctx.dataFrameLoaded,true);
    e.ctx.restoreInProgress.current=true;e.ctx.panel=null;e.panelEffect();assert.equal(e.ctx.dataFrameLoaded,true);
    e.ctx.restoreInProgress.current=false;e.panelEffect();assert.equal(e.ctx.dataFrameLoaded,false);
  });
        console.log(JSON.stringify({passed,failed:0}));
})().catch(error=>{console.error(error);process.exitCode=1});
