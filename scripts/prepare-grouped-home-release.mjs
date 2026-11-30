import {appendNotebookSharedStyles} from './notebook-shared-styles.mjs';
// Reuse the published game engine; compile only the real home navigation view.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{fileURLToPath}from'node:url';import{createRequire}from'node:module';
import{patchNotebookApp}from'./i18n/patch-notebook.mjs';import{buildTranslationAssets}from'./i18n/build-assets.mjs';import{publicReleases,announcementVersion}from'./public-release-policy.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),require=createRequire(import.meta.url),{parse}=require('../nanpure-api/node_modules/acorn'),{transformSync}=require('../nanpure-api/node_modules/esbuild');
const previous='2026.11.05.100',version='2026.11.14.103',oldBase=`/nanpure/releases/${previous}/`,base=`/nanpure/releases/${version}/`,out=path.join(root,base),pub=path.join(root,'scripts/client-overrides/public');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=v=>crypto.createHash('sha256').update(v).digest('hex'),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const prior=JSON.parse(read('nanpure/release-manifest.json')),notes=JSON.parse(read('scripts/release-notes.json'));if(prior.version!==previous||notes[0].version!==version||fs.existsSync(out))throw Error('Unexpected release state');
for(const f of walk(path.join(root,oldBase)))if(hash(fs.readFileSync(f))!==prior.files[path.relative(root,f)])throw Error('Published asset changed '+f);
fs.cpSync(path.join(root,oldBase),out,{recursive:true});for(const name of ['home-layout.js','home-layout.css','site-layout.js','site-layout.css','achievements-hooks.js'])fs.copyFileSync(path.join(pub,name),path.join(out,name));
for(const name of ['app.js','app.css','compact-play.js','recovery.js','recovery-pack-worker.js'])fs.copyFileSync(path.join(pub,'notebook',name),path.join(out,'notebook',name));patchNotebookApp(path.join(out,'notebook'));appendNotebookSharedStyles(root,path.join(out,'notebook'));
for(const f of walk(out).filter(f=>/\.(html|js|css)$/.test(f))){let s=fs.readFileSync(f,'utf8'),v=s.replaceAll(oldBase,base).replace(/(["'(])\/(notebook|audio|themes)\//g,(_,q,k)=>q+base+k+'/');if(v!==s)fs.writeFileSync(f,v)}
buildTranslationAssets(path.join(out,'notebook'),version,{previousDirectory:path.join(root,oldBase,'notebook')});
const theme=path.join(out,'site-theme.js');fs.appendFileSync(theme,'\n(()=>{const base=document.currentScript?.src;if(!base||window.NPSiteLayout)return;const s=document.createElement("script");s.src=new URL("site-layout.js",base).href;document.head.append(s)})();\n');
let component=read('scripts/client-overrides/app/grouped-home.tsx').replace("'use client';",'').replace('export default function GroupedHome','function NPGroupedHome');
if(!component.includes('home-updates-entry')||!component.includes('markRead?.()'))throw Error('Grouped home is missing the optional updates entry.');
component=transformSync(component,{loader:'tsx',jsx:'transform',jsxFactory:'NPHomeJSX',target:'es2022'}).code;
const shellFile=path.join(out,'shell/main.js');let shell=fs.readFileSync(shellFile,'utf8'),patches=[],homeFound=0,versionFound=0;
function visit(n){if(!n||typeof n!=='object')return;
 if(n.type==='ConditionalExpression'&&n.consequent?.type==='CallExpression'&&n.consequent.arguments?.[0]?.name==='NPGroupedHome'&&n.consequent.arguments?.[1]?.type==='ObjectExpression'){const props=n.consequent.arguments[1],keys=new Set(props.properties.map(p=>p.key?.name));const additions=[['markRead','vt.markRead'],['unread','vt.unread||vt.latest!==ka'],['version','ka'],['showRanking','ee.showRanking']].filter(([k])=>!keys.has(k));if(additions.length){const at=props.end-1;patches.push({start:at,end:at,text:(props.properties.length?',':'')+additions.map(([k,v])=>k+':'+v).join(',')});}homeFound++;}
 if(n.type==='VariableDeclarator'&&n.id?.name==='ka'&&n.init?.value===previous){patches.push({start:n.init.start,end:n.init.end,text:JSON.stringify(version)});versionFound++}
 if(n.type==='VariableDeclarator'&&n.id?.name==='wS'&&n.init?.type==='ArrayExpression')patches.push({start:n.init.start,end:n.init.end,text:JSON.stringify(publicReleases(notes))});
 for(const v of Object.values(n))if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);
}visit(parse(shell,{ecmaVersion:'latest',sourceType:'module'}));if(homeFound!==1||versionFound!==1)throw Error('Shell anchors changed');for(const p of patches.sort((a,b)=>b.start-a.start))shell=shell.slice(0,p.start)+p.text+shell.slice(p.end);
shell=shell.replace(/function BS\(\)\{let p="[^"]+"/,'function BS(){let p="'+announcementVersion(notes)+'"');if(!shell.includes('function NPThemeEntry(')){shell+='\\nfunction NPThemeEntry({onOpen,compact=false}){return (0,m.jsxs)("button",{type:"button",className:compact?"theme-entry compact":"secondary-action theme-entry",onClick:onOpen,children:[(0,m.jsx)("svg",{viewBox:"0 0 24 24",width:18,height:18,fill:"none",stroke:"currentColor",strokeWidth:2,children:(0,m.jsx)("path",{d:"M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.7-3.1 1.8 1.8 0 0 1 1.5-2.9H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"})}),(0,m.jsxs)("span",{children:["背景とボタンを変更",(0,m.jsx)("small",{children:"A"})]})]})}\\n';}shell=shell.replaceAll('\"np-site-theme-v1\",\"np-audio-v1\"','\"np-site-theme-v1\",\"np-site-layout-v1\",\"np-audio-v1\"');const existingHome=parse(shell,{ecmaVersion:'latest',sourceType:'module'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id?.name==='NPGroupedHome');if(existingHome){shell=shell.slice(0,existingHome.start)+component+shell.slice(existingHome.end);}else shell+='\nfunction NPHomeJSX(type,props,...children){return m.jsxs(type,{...props,...(children.length?{children:children.length===1?children[0]:children}:{})})}\n'+component;parse(shell,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(shellFile,shell);
// 2026-12-01 header/design/about patch: simplify the shared shell header (drop the
// small screen-name, keep the settings menu as a text button next to the back
// button, restyle the back button and rename it), drop the quick-help audio and
// contact buttons, give the daily ranking room a festive gold design, and add a
// visitor-facing explanation section at the bottom of the daily screen.
{
const aboutDaily=`(0,m.jsxs)("section",{className:"daily-about",children:[(0,m.jsx)("h2",{children:t("日替わり問題帳について")}),(0,m.jsx)("p",{children:t("日替わり問題帳は、毎日新しいナンプレの問題に挑戦できるページです。問題は日本時間の午前0時に、その日の問題へ切り替わります。会員登録やアプリのインストールは要らず、このページを開くだけで、誰でも無料で遊べます。")}),(0,m.jsx)("h3",{children:t("遊び方")}),(0,m.jsx)("p",{children:t("まず、画面に並んだ難易度から、好きなものを選んでください。難易度ごとに、問題の種類と盤面の大きさが表示されています。問題が開いたら、空いているマスを選んで数字を入れていき、盤面を完成させればクリアです。途中でやめても、同じ問題をもう一度開けば続きから遊べます。")}),(0,m.jsx)("h3",{children:t("ランキングについて")}),(0,m.jsx)("p",{children:t("クリアすると、かかった時間が自動でランキングに記録されます。同じ問題で記録できるのは1人1回までです。「今日のランキング」では、その日の記録と順位を確認できます。ランキングの計測は、途中で画面を離れても止まらずに続きます。順位を気にせず自分のペースで解きたいときは、練習プレイもできます。練習プレイの結果は、ランキングには集計されません。")}),(0,m.jsx)("h3",{children:t("自分の記録とカレンダー")}),(0,m.jsx)("p",{children:t("「自分の記録」では、これまでにクリアした問題の記録や、自分のベストタイムを見られます。「カレンダー」では、日付ごとに過去の問題と記録を振り返ることができ、過去の問題は練習として遊ぶこともできます。毎日少しずつ記録が積み重なっていくので、続ける楽しみにもなります。")}),(0,m.jsx)("h3",{children:t("楽しみ方いろいろ")}),(0,m.jsx)("p",{children:t("初めての方は、まず一番やさしい難易度から始めるのがおすすめです。慣れてきたら、上の難易度や速さに挑戦してみてください。家族や友だちとその日の順位を競い合ったり、毎日1問ずつ解く習慣にしたりと、遊び方は自由です。新しい問題は毎日0時に届くので、ぜひ日々の楽しみにしてください。")})]})`;
const dailyCss=`
/* ==== 2026-12-01: simpler shell header + festive daily ranking room ==== */
.header{justify-content:flex-start}
.header-actions{margin-left:auto}
.header .back-button{background:#fff;border:1px solid #d3dacf;border-radius:8px;min-height:38px;padding:8px 14px;text-align:center;box-shadow:0 1px 2px rgba(23,45,33,.10)}
.header .menu-button{font-size:max(var(--ui-min-font,0px),15px);font-weight:700;padding:6px 12px;white-space:nowrap}
.difficulty-screen{background:linear-gradient(180deg,#fff6da 0%,#fffdf7 42%,#eef7ec 100%)}
.difficulty-screen .start-title h1{color:#7a5205}
@supports ((-webkit-background-clip:text) or (background-clip:text)){
.difficulty-screen .start-title h1{background:linear-gradient(92deg,#8a5a13 10%,#d99a17 50%,#8a5a13 90%);-webkit-background-clip:text;background-clip:text;color:transparent}
}
.daily-ranking-link{background:linear-gradient(135deg,#ffe9a8,#ffc93c 55%,#ffb020);border:2px solid #b77b36;color:#4a3205;box-shadow:0 3px 0 #b77b36,0 10px 20px rgba(255,176,32,.35);font-size:max(var(--ui-min-font,0px),16px)}
.difficulty-screen .difficulty-choice{border-width:2px}
.difficulty-screen .start-choices .difficulty-choice:nth-child(6n+1){background:linear-gradient(135deg,#e9f9ef,#c9f2d8);border-color:#2ec4a6;box-shadow:0 3px 0 #2ec4a6}
.difficulty-screen .start-choices .difficulty-choice:nth-child(6n+2){background:linear-gradient(135deg,#e8f3ff,#cfe6ff);border-color:#4da3ff;box-shadow:0 3px 0 #4da3ff}
.difficulty-screen .start-choices .difficulty-choice:nth-child(6n+3){background:linear-gradient(135deg,#fff4d6,#ffe3a1);border-color:#f0a020;box-shadow:0 3px 0 #f0a020}
.difficulty-screen .start-choices .difficulty-choice:nth-child(6n+4){background:linear-gradient(135deg,#ffe9f0,#ffd3e0);border-color:#ff5a76;box-shadow:0 3px 0 #ff5a76}
.difficulty-screen .start-choices .difficulty-choice:nth-child(6n+5){background:linear-gradient(135deg,#f1eaff,#ddd0ff);border-color:#8a6cff;box-shadow:0 3px 0 #8a6cff}
.difficulty-screen .start-choices .difficulty-choice:nth-child(6n+6){background:linear-gradient(135deg,#e6fffa,#c2f5ea);border-color:#14b8a6;box-shadow:0 3px 0 #14b8a6}
.difficulty-screen .context-shortcuts button{background:linear-gradient(135deg,#ffffff,#fdf0cd);border:2px solid #dfae3e;color:#5a430a;font-weight:700}
.daily-about{margin-top:32px;background:#fffdf7;border:1.5px solid #e7cf8f;border-radius:16px;padding:22px 20px;text-align:left;box-shadow:0 2px 10px rgba(183,123,54,.10)}
.daily-about h2{font-size:max(var(--ui-min-font,0px),20px);font-weight:800;line-height:1.5;margin:0 0 12px;padding-bottom:9px;border-bottom:3px solid #ffc93c;color:#4a3205}
.daily-about h3{font-size:max(var(--ui-min-font,0px),16px);font-weight:800;line-height:1.6;margin:20px 0 6px;color:#245a43}
.daily-about p{font-size:max(var(--ui-min-font,0px),15px);font-weight:600;line-height:1.9;color:#33463a;margin:0 0 8px}
`;
let sh2=fs.readFileSync(shellFile,'utf8');
const swap2=(from,to)=>{if(!sh2.includes(from))throw Error('Shell header patch anchor missing: '+from.slice(0,90));sh2=sh2.replace(from,()=>to)};
swap2('(0,m.jsxs)("button",{className:"back-button",onClick:um,"aria-label":t("\\u524D\\u306E\\u753B\\u9762\\u306B\\u623B\\u308B"),children:["\\u2039 ",t("\\u623B\\u308B")]})','(0,m.jsx)("button",{className:"back-button",onClick:um,"aria-label":t("ナンプレ帳のトップへ戻る"),children:t("ナンプレ帳のトップへ戻る")})');
swap2('(0,m.jsxs)("button",{type:"button",className:B==="home"?"menu-button home-settings-button":"menu-button",onClick:()=>V("menu"),"aria-label":t(B==="home"?"設定":vt.latest!==ka?"\\u65B0\\u3057\\u3044\\u7248\\u304C\\u3042\\u308A\\u307E\\u3059":"\\u30E1\\u30CB\\u30E5\\u30FC"),children:[B==="home"?t("設定"):"\\u2630",(vt.unread||vt.latest!==ka||es&&ad>0)&&(0,m.jsx)("span",{className:"news-dot","aria-hidden":"true",children:"\\u25CF"})]})','B==="home"&&(0,m.jsxs)("button",{type:"button",className:"menu-button home-settings-button",onClick:()=>V("menu"),"aria-label":t(vt.latest!==ka?"\\u65B0\\u3057\\u3044\\u7248\\u304C\\u3042\\u308A\\u307E\\u3059":"設定"),children:[t("設定"),(vt.unread||vt.latest!==ka||es&&ad>0)&&(0,m.jsx)("span",{className:"news-dot","aria-hidden":"true",children:"\\u25CF"})]})');
swap2('B!=="home"&&(0,m.jsx)("span",{className:"screen-name",children:t(B==="practice"?"\\u81EA\\u7531\\u306B\\u904A\\u3076":"\\u65E5\\u66FF\\u308F\\u308A\\u554F\\u984C\\u5E33")})','B!=="home"&&(0,m.jsxs)("button",{type:"button",className:"menu-button",onClick:()=>V("menu"),"aria-label":t(vt.latest!==ka?"\\u65B0\\u3057\\u3044\\u7248\\u304C\\u3042\\u308A\\u307E\\u3059":"設定"),children:[t("設定"),(vt.unread||vt.latest!==ka||es&&ad>0)&&(0,m.jsx)("span",{className:"news-dot","aria-hidden":"true",children:"\\u25CF"})]})');
swap2('rel:"noopener noreferrer",children:"OFUSE \\u2197"}),(0,m.jsx)(Vo,{})]})','rel:"noopener noreferrer",children:"OFUSE \\u2197"})]})');
swap2('!es&&(0,m.jsxs)("nav",{className:"quick-help"','!es&&(B==="practice"||ad>0)&&(0,m.jsxs)("nav",{className:"quick-help"');
swap2(',B!=="home"&&(0,m.jsxs)("button",{onClick:()=>V("audio"),"aria-label":t("BGM\\u30FB\\u52B9\\u679C\\u97F3"),children:["\\u266B ",t("\\u97F3")]})','');
swap2(',(0,m.jsxs)("button",{onClick:()=>V("contact"),children:[(0,m.jsx)(zu,{size:22,"aria-hidden":"true",strokeWidth:2}),(0,m.jsx)("span",{children:t("\\u304A\\u554F\\u3044\\u5408\\u308F\\u305B")})]})','');
swap2('(0,m.jsx)("p",{role:"status",className:"message",children:t(Me?"\\u8AAD\\u307F\\u8FBC\\u307F\\u4E2D\\u2026":be)})]})','(0,m.jsx)("p",{role:"status",className:"message",children:t(Me?"\\u8AAD\\u307F\\u8FBC\\u307F\\u4E2D\\u2026":be)}),'+aboutDaily+']})');
parse(sh2,{ecmaVersion:'latest',sourceType:'module'});
fs.writeFileSync(shellFile,sh2);
fs.appendFileSync(path.join(out,'shell.css'),dailyCss);
}
const changed=['nanpure/index.html'];
for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){const s=fs.readFileSync(f,'utf8');let v=s.replaceAll(oldBase,base).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base+'site-theme.js');if(v!==s){fs.writeFileSync(f,v);changed.push(path.relative(root,f))}}
const overrides=path.join(root,'scripts/client-overrides'),digest=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
const info={...JSON.parse(read('nanpure/version.json')),version,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest,baseRelease:previous};fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version}));fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
const audio=path.join(root,'nanpure-audio',version);fs.cpSync(path.join(root,'nanpure-audio',previous),audio,{recursive:true});const ai=JSON.parse(fs.readFileSync(path.join(audio,'index.json')));ai.version=version;fs.writeFileSync(path.join(audio,'index.json'),JSON.stringify(ai,null,2)+'\n');
const pins={...prior.files};for(const f of [...walk(out),...new Set([...changed,'nanpure/version.json','nanpure/releases.json'])].map(f=>path.isAbsolute(f)?f:path.join(root,f)))pins[path.relative(root,f)]=hash(fs.readFileSync(f));
const sources=['scripts/notebook-shared-styles.mjs','scripts/prepare-grouped-home-release.mjs','scripts/client-overrides/app/grouped-home.tsx','scripts/client-overrides/app/game.tsx',...['home-layout.js','home-layout.css','site-layout.js','site-layout.css','achievements-hooks.js','notebook/app.js','notebook/compact-play.js'].map(f=>'scripts/client-overrides/public/'+f)];
const manifest={...prior,...info,base,groupedHome:{sources:Object.fromEntries(sources.map(f=>[f,hash(read(f))]))},files:pins};for(const v of Object.values(manifest))if(v?.sources)for(const f of Object.keys(v.sources))if(fs.existsSync(path.join(root,f)))v.sources[f]=hash(read(f));fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('Prepared grouped home',version);
