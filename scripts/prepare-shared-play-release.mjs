// Prepare the release that lets a share link or the daily-four page hand its
// puzzle to the notebook: the share model accepts one-board layouts,
// shared-puzzle.js grows a "この問題で遊ぶ" button, and the notebook gains the
// shared-play.js intake module. Modeled on prepare-board-comfort-release.mjs.
// NOT run while staging this feature. Before running: prepend the new entry
// to scripts/release-notes.json and set `version` below to it (the guard
// stops the script until the note exists); set `previous` to the release the
// new one is copied from.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {publicReleases,announcementVersion} from './public-release-policy.mjs';
import {buildTranslationAssets} from './i18n/build-assets.mjs';
import {patchNotebookApp} from './i18n/patch-notebook.mjs';
import {appendNotebookSharedStyles} from './notebook-shared-styles.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const previous='2026.11.14.103',version='2026.12.01.104';
const oldBase=`/nanpure/releases/${previous}/`,base=`/nanpure/releases/${version}/`;
const out=path.join(root,base),prior=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
const notes=JSON.parse(fs.readFileSync(path.join(root,'scripts/release-notes.json')));
if(![previous,version].includes(prior.version)||notes[0].version!==version)throw Error('Unexpected release');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
fs.cpSync(path.join(root,oldBase),out,{recursive:true});
for(const file of walk(out).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase))fs.writeFileSync(file,text.replaceAll(oldBase,base));}
const source=path.join(root,'scripts/client-overrides/public/notebook');
const indexFile=path.join(out,'notebook/index.html');let html=fs.readFileSync(indexFile,'utf8');
if(!html.includes('shared-play.js')){html=html.replace('</body>','<script src="shared-play.js"></script></body>');fs.writeFileSync(indexFile,html);}
if(!fs.readFileSync(indexFile,'utf8').includes('shared-play.js'))throw Error('Could not add shared-play.js to notebook/index.html');
const shellFile=path.join(out,'shell/main.js');let shell=fs.readFileSync(shellFile,'utf8');
const oldMarker=`var ka="${previous}",wS=`,marker=`var ka="${version}",wS=`;
if(shell.split(oldMarker).length!==2)throw Error('Shell version anchor changed');
shell=shell.replace(oldMarker,marker);const start=shell.indexOf(marker)+marker.length,end=shell.indexOf(';',start);
shell=shell.slice(0,start)+JSON.stringify(publicReleases(notes))+shell.slice(end);
shell=shell.replace(`let p="${previous}"`,`let p="${announcementVersion(notes)}"`);
fs.writeFileSync(shellFile,shell);
for(const file of walk(out).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8'),mapped=text.replace(/(["'(])\/(notebook|audio|themes)\//g,(_,q,kind)=>q+base+kind+'/').replace(/(["'(])\/(site-theme|site-audio|tap-aid|furigana|ui-text)\.(js|css)/g,(_,q,name,ext)=>q+base+name+'.'+ext);if(mapped!==text)fs.writeFileSync(file,mapped);}
// Copy the three notebook sources only AFTER the path remap above: they are
// authored with final URLs (shared-puzzle.js builds the notebook URL from
// version.json at runtime), and the remap would rewrite its '/notebook/'
// literal into a doubled release path. No patchNotebookApp either: the copied
// .103 notebook was already patched by prepare-grouped-home-release.mjs (that
// patch targets the unpatched client-overrides app.js and must match exactly
// once), and this release does not replace app.js.
for(const name of ['pattern-share-model.js','shared-puzzle.js','shared-play.js'])fs.copyFileSync(path.join(source,name),path.join(out,'notebook',name));
const home=path.join(root,'nanpure/index.html');fs.writeFileSync(home,fs.readFileSync(home,'utf8').replaceAll(oldBase,base).replaceAll(previous,version));
// Every Nanpure page outside releases/ points at the current release (the
// grouped-home step rewrites the same set from its own previous version).
// share.html in particular must load the new shared-puzzle.js, so rewrite the
// whole set from the previous base to the new one and re-pin what changed.
const changedRootPages=[];
for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
 const s=fs.readFileSync(f,'utf8');
 const v=s.replaceAll(oldBase,base).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base+'site-theme.js');
 if(v!==s){fs.writeFileSync(f,v);changedRootPages.push(path.relative(root,f));}
}
const overrides=path.join(root,'scripts/client-overrides');
const digest=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
const info={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest,baseRelease:previous};
fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version}));
fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
const audio=path.join(root,'nanpure-audio',version);fs.cpSync(path.join(root,'nanpure-audio',previous),audio,{recursive:true});
const ai=JSON.parse(fs.readFileSync(path.join(audio,'index.json')));ai.version=version;fs.writeFileSync(path.join(audio,'index.json'),JSON.stringify(ai,null,2)+'\n');
// Carry the prior pins forward like prepare-grouped-home-release.mjs does:
// historical audio assets are only unpacked into _site later (enhance-nanpure.py),
// so untouched entries must not be re-read here. Only files this release
// creates or replaces get fresh hashes.
const touchedFiles=[...walk(out).map(f=>path.relative(root,f)),...changedRootPages,
 // Root files this script rewrites above (home page base, version, releases
 // feed) also need fresh pins; grouped-home rehashes its equivalents too.
 'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
const files={...prior.files};
for(const f of touchedFiles)files[f]=hash(fs.readFileSync(path.join(root,f)));
const manifest={...prior,...info,base,files};
for(const file of Object.keys(manifest.pareasobiNavigation?.sources||{}))manifest.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Prepared shared-play release',version,Object.keys(files).length,'verified files');
// Chain the four-playable release on top of the shared-play one: the daily
// four page now plays all four questions in place, the old daily page is
// retired, and the top/puzzles links to /four/ changed, which also re-pins
// sitemap.xml and puzzles/index.html below. Modeled on the shared-play step
// above and runs only when the four-playable note is present; it consumes
// the release this script has just prepared (previous2 must equal version).
const nextVersion='2026.12.01.111';
if(notes.some(n=>n.version===nextVersion)){
 const previous2=version,oldBase2=`/nanpure/releases/${previous2}/`,base2=`/nanpure/releases/${nextVersion}/`;
 const out2=path.join(root,base2),prior2=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior2.version!==previous2)throw Error('Unexpected release before four-playable');
 fs.cpSync(path.join(root,oldBase2),out2,{recursive:true});
 for(const file of walk(out2).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase2))fs.writeFileSync(file,text.replaceAll(oldBase2,base2));}
 const shellFile2=path.join(out2,'shell/main.js');let shell2=fs.readFileSync(shellFile2,'utf8');
 const oldMarker2=`var ka="${previous2}",wS=`,marker2=`var ka="${nextVersion}",wS=`;
 if(shell2.split(oldMarker2).length!==2)throw Error('Shell version anchor changed (four-playable)');
 shell2=shell2.replace(oldMarker2,marker2);const start2=shell2.indexOf(marker2)+marker2.length,end2=shell2.indexOf(';',start2);
 shell2=shell2.slice(0,start2)+JSON.stringify(publicReleases(notes))+shell2.slice(end2);
 shell2=shell2.replace(`let p="${previous2}"`,`let p="${announcementVersion(notes)}"`);
 fs.writeFileSync(shellFile2,shell2);
 const home2=path.join(root,'nanpure/index.html');fs.writeFileSync(home2,fs.readFileSync(home2,'utf8').replaceAll(oldBase2,base2).replaceAll(previous2,nextVersion));
 const changedRootPages2=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase2,base2).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base2+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages2.push(path.relative(root,f));}
 }
 const digest2=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info2={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:nextVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest2,baseRelease:previous2};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info2));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:nextVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:nextVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio2=path.join(root,'nanpure-audio',nextVersion);fs.cpSync(path.join(root,'nanpure-audio',previous2),audio2,{recursive:true});
 const ai2=JSON.parse(fs.readFileSync(path.join(audio2,'index.json')));ai2.version=nextVersion;fs.writeFileSync(path.join(audio2,'index.json'),JSON.stringify(ai2,null,2)+'\n');
 // sitemap.xml and puzzles/index.html are re-pinned here: the page merge
 // changed their contents (daily.html entry dropped, links now /four/).
 const touchedFiles2=[...walk(out2).map(f=>path.relative(root,f)),...changedRootPages2,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json','sitemap.xml','puzzles/index.html'];
 const files2={...prior2.files};
 for(const f of touchedFiles2)files2[f]=hash(fs.readFileSync(path.join(root,f)));
 // Keep the manifest consistent with the pruned Pages artifact (see
 // prune-old-nanpure-releases.cjs): only the 10 newest releases plus the
 // pinned ones are published, so drop the file pins of releases that fall
 // out of that window — with this release that is 2026.11.04.93, whose
 // pins would otherwise point at files the artifact no longer contains.
 const pinned2=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV2=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions2=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV2);
 const keep2=new Set([...versions2.slice(-10),...pinned2]);
 for(const f of Object.keys(files2)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep2.has(mm[1]))delete files2[f];}
 const manifest2={...prior2,...info2,base:base2,files:files2};
 for(const file of Object.keys(manifest2.pareasobiNavigation?.sources||{}))manifest2.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest2,null,2)+'\n');
 console.log('Prepared four-playable release',nextVersion,Object.keys(files2).length,'verified files');
}
// Chain the four-button release on top of the four-playable one: the
// Nanpure home gains a button that leads to the daily-four page. The
// client-side change is only the grouped-home component and
// home-layout.css, which the grouped-home preparation above already
// compiles/copies into the pending releases, so this step just carries
// the release forward like the four-playable step. Runs only when the
// four-button note is present; it consumes the release the chain above
// has just prepared (previous3 must equal nextVersion).
const nextVersion3='2026.12.02.112';
if(notes.some(n=>n.version===nextVersion3)){
 const previous3=nextVersion,oldBase3=`/nanpure/releases/${previous3}/`,base3=`/nanpure/releases/${nextVersion3}/`;
 const out3=path.join(root,base3),prior3=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior3.version!==previous3)throw Error('Unexpected release before four-button');
 fs.cpSync(path.join(root,oldBase3),out3,{recursive:true});
 for(const file of walk(out3).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase3))fs.writeFileSync(file,text.replaceAll(oldBase3,base3));}
 const shellFile3=path.join(out3,'shell/main.js');let shell3=fs.readFileSync(shellFile3,'utf8');
 const oldMarker3=`var ka="${previous3}",wS=`,marker3=`var ka="${nextVersion3}",wS=`;
 if(shell3.split(oldMarker3).length!==2)throw Error('Shell version anchor changed (four-button)');
 shell3=shell3.replace(oldMarker3,marker3);const start3=shell3.indexOf(marker3)+marker3.length,end3=shell3.indexOf(';',start3);
 shell3=shell3.slice(0,start3)+JSON.stringify(publicReleases(notes))+shell3.slice(end3);
 if(shell3.split('let p="').length!==2)throw Error('Shell announcement anchor changed (four-button)');
 shell3=shell3.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile3,shell3);
 const home3=path.join(root,'nanpure/index.html');fs.writeFileSync(home3,fs.readFileSync(home3,'utf8').replaceAll(oldBase3,base3).replaceAll(previous3,nextVersion3));
 const changedRootPages3=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase3,base3).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base3+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages3.push(path.relative(root,f));}
 }
 const digest3=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info3={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:nextVersion3,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest3,baseRelease:previous3};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info3));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:nextVersion3}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:nextVersion3,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio3=path.join(root,'nanpure-audio',nextVersion3);fs.cpSync(path.join(root,'nanpure-audio',previous3),audio3,{recursive:true});
 const ai3=JSON.parse(fs.readFileSync(path.join(audio3,'index.json')));ai3.version=nextVersion3;fs.writeFileSync(path.join(audio3,'index.json'),JSON.stringify(ai3,null,2)+'\n');
 const touchedFiles3=[...walk(out3).map(f=>path.relative(root,f)),...changedRootPages3,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files3={...prior3.files};
 for(const f of touchedFiles3)files3[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the four-playable step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned3=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV3=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions3=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV3);
 const keep3=new Set([...versions3.slice(-10),...pinned3]);
 for(const f of Object.keys(files3)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep3.has(mm[1]))delete files3[f];}
 const manifest3={...prior3,...info3,base:base3,files:files3};
 for(const file of Object.keys(manifest3.pareasobiNavigation?.sources||{}))manifest3.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest3,null,2)+'\n');
 console.log('Prepared four-button release',nextVersion3,Object.keys(files3).length,'verified files');
}
// Chain the pattern-fit release on top of the four-button one: on small
// landscape screens the pattern editor's footer actions overflowed their
// row (the ready-state primary button label wrapped and pushed the footer
// past its fit workspace, which check-nanpure-pattern-browser.cjs rejects).
// The fix lives in the notebook pattern stylesheet, so this step copies
// pattern.css from the client overrides into the new release; everything
// else is carried forward unchanged. Internal release (no public note, no
// announcement). Runs only when the pattern-fit note is present; it
// consumes the release the four-button chain has just prepared
// (previous4 must equal nextVersion3).
const patternVersion='2026.12.02.113';
if(notes.some(n=>n.version===patternVersion)){
 const previous4=nextVersion3,oldBase4=`/nanpure/releases/${previous4}/`,base4=`/nanpure/releases/${patternVersion}/`;
 const out4=path.join(root,base4),prior4=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior4.version!==previous4)throw Error('Unexpected release before pattern-fit');
 fs.cpSync(path.join(root,oldBase4),out4,{recursive:true});
 fs.copyFileSync(path.join(root,'scripts/client-overrides/public/notebook/pattern.css'),path.join(out4,'notebook/pattern.css'));
 for(const file of walk(out4).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase4))fs.writeFileSync(file,text.replaceAll(oldBase4,base4));}
 const shellFile4=path.join(out4,'shell/main.js');let shell4=fs.readFileSync(shellFile4,'utf8');
 const oldMarker4=`var ka="${previous4}",wS=`,marker4=`var ka="${patternVersion}",wS=`;
 if(shell4.split(oldMarker4).length!==2)throw Error('Shell version anchor changed (pattern-fit)');
 shell4=shell4.replace(oldMarker4,marker4);const start4=shell4.indexOf(marker4)+marker4.length,end4=shell4.indexOf(';',start4);
 shell4=shell4.slice(0,start4)+JSON.stringify(publicReleases(notes))+shell4.slice(end4);
 if(shell4.split('let p="').length!==2)throw Error('Shell announcement anchor changed (pattern-fit)');
 shell4=shell4.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile4,shell4);
 const home4=path.join(root,'nanpure/index.html');fs.writeFileSync(home4,fs.readFileSync(home4,'utf8').replaceAll(oldBase4,base4).replaceAll(previous4,patternVersion));
 const changedRootPages4=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase4,base4).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base4+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages4.push(path.relative(root,f));}
 }
 const digest4=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info4={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:patternVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest4,baseRelease:previous4};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info4));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:patternVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:patternVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio4=path.join(root,'nanpure-audio',patternVersion);fs.cpSync(path.join(root,'nanpure-audio',previous4),audio4,{recursive:true});
 const ai4=JSON.parse(fs.readFileSync(path.join(audio4,'index.json')));ai4.version=patternVersion;fs.writeFileSync(path.join(audio4,'index.json'),JSON.stringify(ai4,null,2)+'\n');
 const touchedFiles4=[...walk(out4).map(f=>path.relative(root,f)),...changedRootPages4,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files4={...prior4.files};
 for(const f of touchedFiles4)files4[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the four-button step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned4=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV4=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions4=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV4);
 const keep4=new Set([...versions4.slice(-10),...pinned4]);
 for(const f of Object.keys(files4)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep4.has(mm[1]))delete files4[f];}
 const manifest4={...prior4,...info4,base:base4,files:files4};
 for(const file of Object.keys(manifest4.pareasobiNavigation?.sources||{}))manifest4.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest4,null,2)+'\n');
 console.log('Prepared pattern-fit release',patternVersion,Object.keys(files4).length,'verified files');
}
// Chain the AdSense-audit alignment release on top of the pattern-fit one:
// the app privacy view is synced with its reviewed source (the cloud-save
// section now states the service has ended, and the advertising section is
// added), the menu and privacy links point at pareasobi.com instead of the
// retired plaza address, and the visitor counter script is refreshed from
// the client overrides so its production origin matches the current
// domain. Runs only when the 2026-12-03 alignment note is present.
const auditVersion='2026.12.03.114';
if(notes.some(n=>n.version===auditVersion)){
 const previous5=patternVersion,oldBase5=`/nanpure/releases/${previous5}/`,base5=`/nanpure/releases/${auditVersion}/`;
 const out5=path.join(root,base5),prior5=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior5.version!==previous5)throw Error('Unexpected release before audit alignment');
 fs.cpSync(path.join(root,oldBase5),out5,{recursive:true});
 fs.copyFileSync(path.join(root,'scripts/client-overrides/public/visit-stats.js'),path.join(out5,'visit-stats.js'));
 for(const file of walk(out5).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase5))fs.writeFileSync(file,text.replaceAll(oldBase5,base5));}
 const shellFile5=path.join(out5,'shell/main.js');let shell5=fs.readFileSync(shellFile5,'utf8');
 const oldMarker5=`var ka="${previous5}",wS=`,marker5=`var ka="${auditVersion}",wS=`;
 if(shell5.split(oldMarker5).length!==2)throw Error('Shell version anchor changed (audit alignment)');
 shell5=shell5.replace(oldMarker5,marker5);const start5=shell5.indexOf(marker5)+marker5.length,end5=shell5.indexOf(';',start5);
 shell5=shell5.slice(0,start5)+JSON.stringify(publicReleases(notes))+shell5.slice(end5);
 if(shell5.split('let p="').length!==2)throw Error('Shell announcement anchor changed (audit alignment)');
 shell5=shell5.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 // Menu and privacy links leave the retired plaza address for pareasobi.com.
 if(shell5.split('https://atugari.github.io/plaza.html').length!==3)throw Error('Plaza link count changed (audit alignment)');
 shell5=shell5.replaceAll('https://atugari.github.io/plaza.html','https://pareasobi.com/');
 // Sync the privacy view with scripts/client-overrides/app/privacy/page.tsx:
 // the carried-forward shell still describes the retired cloud service as
 // running, and the advertising section is missing.
 const esc5=text=>text.replace(/[^\x00-\x7F]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0'));
 const oldCloud5='クラウド保存は引き継ぎコードで保護します。コードを知っている人は、問題・途中経過・設定・個人記録を読み書きできます。コードは公開しないでください。保存先はCloudflareです。保存・読み込みを押したときだけ更新し、ChatGPTへのログインは必要ありません。';
 const newCloud5='クラウド保存・同期は2026年11月9日0時（日本時間）に終了しました。終了時に、クラウドへ保存されていたデータは削除しました。現在は、このブラウザへの保存と、引き継ぎファイルによるバックアップ・移行を利用できます。';
 if(shell5.split(esc5(oldCloud5)).length!==2)throw Error('Privacy cloud anchor changed (audit alignment)');
 shell5=shell5.replace(esc5(oldCloud5),()=>newCloud5);
 const visit5='サイトの改善と運営状況の確認のため、日ごとに変わるランダムな識別子で訪問数を集計します。氏名、メールアドレス、閲覧内容は送信しません。ブラウザの追跡拒否設定が有効な場合は集計しません。';
 const adSection5=',(0,Ae.jsx)("section",{id:"advertising",children:[(0,Ae.jsx)("h2",{children:e("広告とCookie")}),(0,Ae.jsx)("p",{children:e("Google AdSenseで広告を配信する場合、Googleや提携する第三者の広告配信事業者はCookieを利用します。このサイトやほかのサイトへの過去のアクセスに基づいて、興味に合った広告を表示することがあります。")}),(0,Ae.jsx)("p",{children:e("広告タグが読み込まれると、閲覧ページのURLやIPアドレスなどがGoogleや提携先に送信されることがあります。これらの事業者はCookieの保存・読み取りやウェブビーコン（計測用の小さな画像など）を使い、端末やブラウザの識別子などを収集することがあります。この情報は広告の配信、効果測定、不正防止のために利用され、提携先と共有されることがあります。")}),(0,Ae.jsx)("ul",{children:[(0,Ae.jsx)("li",{children:(0,Ae.jsx)("a",{href:"https://adssettings.google.com/",children:e("Googleの広告設定でパーソナライズド広告を無効にする")})}),(0,Ae.jsx)("li",{children:(0,Ae.jsx)("a",{href:"https://optout.aboutads.info/",children:e("WebChoicesで参加企業の広告のパーソナライズを無効にする")})}),(0,Ae.jsx)("li",{children:(0,Ae.jsx)("a",{href:"https://policies.google.com/technologies/partner-sites",children:e("Googleによるデータの利用について")})})]})]})';
 const adAnchor5=esc5(visit5)+'")}),(0,Ae.jsx)("h2",{children:e("'+esc5('お問い合わせ')+'")})';
 if(shell5.split(adAnchor5).length!==2)throw Error('Privacy advertising anchor changed (audit alignment)');
 shell5=shell5.replace(adAnchor5,()=>esc5(visit5)+'")})'+adSection5+',(0,Ae.jsx)("h2",{children:e("'+esc5('お問い合わせ')+'")})');
 fs.writeFileSync(shellFile5,shell5);
 const home5=path.join(root,'nanpure/index.html');fs.writeFileSync(home5,fs.readFileSync(home5,'utf8').replaceAll(oldBase5,base5).replaceAll(previous5,auditVersion));
 const changedRootPages5=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase5,base5).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base5+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages5.push(path.relative(root,f));}
 }
 const digest5=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info5={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:auditVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest5,baseRelease:previous5};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info5));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:auditVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:auditVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio5=path.join(root,'nanpure-audio',auditVersion);fs.cpSync(path.join(root,'nanpure-audio',previous5),audio5,{recursive:true});
 const ai5=JSON.parse(fs.readFileSync(path.join(audio5,'index.json')));ai5.version=auditVersion;fs.writeFileSync(path.join(audio5,'index.json'),JSON.stringify(ai5,null,2)+'\n');
 const touchedFiles5=[...walk(out5).map(f=>path.relative(root,f)),...changedRootPages5,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files5={...prior5.files};
 for(const f of touchedFiles5)files5[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the pattern-fit step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned5=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV5=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions5=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV5);
 const keep5=new Set([...versions5.slice(-10),...pinned5]);
 for(const f of Object.keys(files5)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep5.has(mm[1]))delete files5[f];}
 const manifest5={...prior5,...info5,base:base5,files:files5};
 for(const file of Object.keys(manifest5.pareasobiNavigation?.sources||{}))manifest5.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest5,null,2)+'\n');
 console.log('Prepared audit alignment release',auditVersion,Object.keys(files5).length,'verified files');
}
// Chain the AdSense re-audit alignment release on top of the audit one:
// the notebook itself is unchanged; the release carries the corrected
// static pages whose pins were refreshed beforehand (the shirupure worked
// example rebuilt to a solvable board, the puzzles index wording for the
// daily four aligned with the real sets, and the daily-3,060 page gaining
// footer links plus the same-day-only resume note). Runs only when the
// 2026-12-03 re-audit note is present.
const recheckVersion='2026.12.03.115';
if(notes.some(n=>n.version===recheckVersion)){
 const previous6=auditVersion,oldBase6=`/nanpure/releases/${previous6}/`,base6=`/nanpure/releases/${recheckVersion}/`;
 const out6=path.join(root,base6),prior6=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior6.version!==previous6)throw Error('Unexpected release before re-audit alignment');
 fs.cpSync(path.join(root,oldBase6),out6,{recursive:true});
 for(const file of walk(out6).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase6))fs.writeFileSync(file,text.replaceAll(oldBase6,base6));}
 const shellFile6=path.join(out6,'shell/main.js');let shell6=fs.readFileSync(shellFile6,'utf8');
 const oldMarker6=`var ka="${previous6}",wS=`,marker6=`var ka="${recheckVersion}",wS=`;
 if(shell6.split(oldMarker6).length!==2)throw Error('Shell version anchor changed (re-audit alignment)');
 shell6=shell6.replace(oldMarker6,marker6);const start6=shell6.indexOf(marker6)+marker6.length,end6=shell6.indexOf(';',start6);
 shell6=shell6.slice(0,start6)+JSON.stringify(publicReleases(notes))+shell6.slice(end6);
 if(shell6.split('let p="').length!==2)throw Error('Shell announcement anchor changed (re-audit alignment)');
 shell6=shell6.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile6,shell6);
 const home6=path.join(root,'nanpure/index.html');fs.writeFileSync(home6,fs.readFileSync(home6,'utf8').replaceAll(oldBase6,base6).replaceAll(previous6,recheckVersion));
 const changedRootPages6=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase6,base6).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base6+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages6.push(path.relative(root,f));}
 }
 const digest6=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info6={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:recheckVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest6,baseRelease:previous6};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info6));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:recheckVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:recheckVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio6=path.join(root,'nanpure-audio',recheckVersion);fs.cpSync(path.join(root,'nanpure-audio',previous6),audio6,{recursive:true});
 const ai6=JSON.parse(fs.readFileSync(path.join(audio6,'index.json')));ai6.version=recheckVersion;fs.writeFileSync(path.join(audio6,'index.json'),JSON.stringify(ai6,null,2)+'\n');
 const touchedFiles6=[...walk(out6).map(f=>path.relative(root,f)),...changedRootPages6,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files6={...prior6.files};
 for(const f of touchedFiles6)files6[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the audit-alignment step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned6=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV6=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions6=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV6);
 const keep6=new Set([...versions6.slice(-10),...pinned6]);
 for(const f of Object.keys(files6)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep6.has(mm[1]))delete files6[f];}
 const manifest6={...prior6,...info6,base:base6,files:files6};
 for(const file of Object.keys(manifest6.pareasobiNavigation?.sources||{}))manifest6.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest6,null,2)+'\n');
 console.log('Prepared re-audit alignment release',recheckVersion,Object.keys(files6).length,'verified files');
}
// Chain the puzzlebook four release on top of the re-audit one: the
// daily-four page gains an embedded puzzle-books player (four/pb-play.html),
// so a set can include one puzzle-book question that plays in place on
// /four/. The notebook itself is unchanged; this step just carries the
// release forward like the re-audit step. Runs only when the puzzlebook
// four note is present; it consumes the release the chain above has just
// prepared (previous7 must equal recheckVersion).
const puzzlebookVersion='2026.12.04.116';
if(notes.some(n=>n.version===puzzlebookVersion)){
 const previous7=recheckVersion,oldBase7=`/nanpure/releases/${previous7}/`,base7=`/nanpure/releases/${puzzlebookVersion}/`;
 const out7=path.join(root,base7),prior7=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior7.version!==previous7)throw Error('Unexpected release before puzzlebook four');
 fs.cpSync(path.join(root,oldBase7),out7,{recursive:true});
 for(const file of walk(out7).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase7))fs.writeFileSync(file,text.replaceAll(oldBase7,base7));}
 const shellFile7=path.join(out7,'shell/main.js');let shell7=fs.readFileSync(shellFile7,'utf8');
 const oldMarker7=`var ka="${previous7}",wS=`,marker7=`var ka="${puzzlebookVersion}",wS=`;
 if(shell7.split(oldMarker7).length!==2)throw Error('Shell version anchor changed (puzzlebook four)');
 shell7=shell7.replace(oldMarker7,marker7);const start7=shell7.indexOf(marker7)+marker7.length,end7=shell7.indexOf(';',start7);
 shell7=shell7.slice(0,start7)+JSON.stringify(publicReleases(notes))+shell7.slice(end7);
 if(shell7.split('let p="').length!==2)throw Error('Shell announcement anchor changed (puzzlebook four)');
 shell7=shell7.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile7,shell7);
 const home7=path.join(root,'nanpure/index.html');fs.writeFileSync(home7,fs.readFileSync(home7,'utf8').replaceAll(oldBase7,base7).replaceAll(previous7,puzzlebookVersion));
 const changedRootPages7=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase7,base7).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base7+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages7.push(path.relative(root,f));}
 }
 const digest7=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info7={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:puzzlebookVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest7,baseRelease:previous7};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info7));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:puzzlebookVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:puzzlebookVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio7=path.join(root,'nanpure-audio',puzzlebookVersion);fs.cpSync(path.join(root,'nanpure-audio',previous7),audio7,{recursive:true});
 const ai7=JSON.parse(fs.readFileSync(path.join(audio7,'index.json')));ai7.version=puzzlebookVersion;fs.writeFileSync(path.join(audio7,'index.json'),JSON.stringify(ai7,null,2)+'\n');
 const touchedFiles7=[...walk(out7).map(f=>path.relative(root,f)),...changedRootPages7,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files7={...prior7.files};
 for(const f of touchedFiles7)files7[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the re-audit alignment step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned7=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV7=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions7=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV7);
 const keep7=new Set([...versions7.slice(-10),...pinned7]);
 for(const f of Object.keys(files7)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep7.has(mm[1]))delete files7[f];}
 const manifest7={...prior7,...info7,base:base7,files:files7};
 for(const file of Object.keys(manifest7.pareasobiNavigation?.sources||{}))manifest7.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest7,null,2)+'\n');
 console.log('Prepared puzzlebook four release',puzzlebookVersion,Object.keys(files7).length,'verified files');
}
// Chain the AdSense re-audit v2 alignment release on top of the puzzlebook
// four one: the notebook itself is unchanged; the release carries the
// corrected static pages pushed with this step (the shirupure studio intro
// and the puzzles index studio wording aligned with the real feature, and
// the cross-tenbin guide rewritten as notebook steps). Their pins in the
// repository manifest were refreshed beforehand for the two puzzles pages;
// the sudoku-types page is re-pinned by the root-page remap below. Runs
// only when the re-audit v2 note is present; it consumes the release the
// chain above has just prepared (previous8 must equal puzzlebookVersion).
const recheck2Version='2026.12.07.117';
if(notes.some(n=>n.version===recheck2Version)){
 const previous8=puzzlebookVersion,oldBase8=`/nanpure/releases/${previous8}/`,base8=`/nanpure/releases/${recheck2Version}/`;
 const out8=path.join(root,base8),prior8=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior8.version!==previous8)throw Error('Unexpected release before re-audit v2 alignment');
 fs.cpSync(path.join(root,oldBase8),out8,{recursive:true});
 for(const file of walk(out8).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase8))fs.writeFileSync(file,text.replaceAll(oldBase8,base8));}
 const shellFile8=path.join(out8,'shell/main.js');let shell8=fs.readFileSync(shellFile8,'utf8');
 const oldMarker8=`var ka="${previous8}",wS=`,marker8=`var ka="${recheck2Version}",wS=`;
 if(shell8.split(oldMarker8).length!==2)throw Error('Shell version anchor changed (re-audit v2 alignment)');
 shell8=shell8.replace(oldMarker8,marker8);const start8=shell8.indexOf(marker8)+marker8.length,end8=shell8.indexOf(';',start8);
 shell8=shell8.slice(0,start8)+JSON.stringify(publicReleases(notes))+shell8.slice(end8);
 if(shell8.split('let p="').length!==2)throw Error('Shell announcement anchor changed (re-audit v2 alignment)');
 shell8=shell8.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile8,shell8);
 const home8=path.join(root,'nanpure/index.html');fs.writeFileSync(home8,fs.readFileSync(home8,'utf8').replaceAll(oldBase8,base8).replaceAll(previous8,recheck2Version));
 const changedRootPages8=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase8,base8).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base8+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages8.push(path.relative(root,f));}
 }
 const digest8=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info8={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:recheck2Version,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest8,baseRelease:previous8};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info8));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:recheck2Version}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:recheck2Version,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio8=path.join(root,'nanpure-audio',recheck2Version);fs.cpSync(path.join(root,'nanpure-audio',previous8),audio8,{recursive:true});
 const ai8=JSON.parse(fs.readFileSync(path.join(audio8,'index.json')));ai8.version=recheck2Version;fs.writeFileSync(path.join(audio8,'index.json'),JSON.stringify(ai8,null,2)+'\n');
 const touchedFiles8=[...walk(out8).map(f=>path.relative(root,f)),...changedRootPages8,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files8={...prior8.files};
 for(const f of touchedFiles8)files8[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the puzzlebook four step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned8=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV8=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions8=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV8);
 const keep8=new Set([...versions8.slice(-10),...pinned8]);
 for(const f of Object.keys(files8)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep8.has(mm[1]))delete files8[f];}
 const manifest8={...prior8,...info8,base:base8,files:files8};
 for(const file of Object.keys(manifest8.pareasobiNavigation?.sources||{}))manifest8.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest8,null,2)+'\n');
 console.log('Prepared re-audit v2 alignment release',recheck2Version,Object.keys(files8).length,'verified files');
}
// Chain the shirupure studio rules-table release on top of the re-audit v2
// alignment one: the notebook itself is unchanged; the release carries the
// updated studio page pushed with this step (the foldable "2つの版のルール表"
// added to puzzles/studio/index.html). Its pin in the repository manifest
// was refreshed beforehand. Runs only when the rules-table note is present;
// it consumes the release the chain above has just prepared (previous9 must
// equal recheck2Version).
const rulesTableVersion='2026.12.07.118';
if(notes.some(n=>n.version===rulesTableVersion)){
 const previous9=recheck2Version,oldBase9=`/nanpure/releases/${previous9}/`,base9=`/nanpure/releases/${rulesTableVersion}/`;
 const out9=path.join(root,base9),prior9=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior9.version!==previous9)throw Error('Unexpected release before studio rules table');
 fs.cpSync(path.join(root,oldBase9),out9,{recursive:true});
 for(const file of walk(out9).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase9))fs.writeFileSync(file,text.replaceAll(oldBase9,base9));}
 const shellFile9=path.join(out9,'shell/main.js');let shell9=fs.readFileSync(shellFile9,'utf8');
 const oldMarker9=`var ka="${previous9}",wS=`,marker9=`var ka="${rulesTableVersion}",wS=`;
 if(shell9.split(oldMarker9).length!==2)throw Error('Shell version anchor changed (studio rules table)');
 shell9=shell9.replace(oldMarker9,marker9);const start9=shell9.indexOf(marker9)+marker9.length,end9=shell9.indexOf(';',start9);
 shell9=shell9.slice(0,start9)+JSON.stringify(publicReleases(notes))+shell9.slice(end9);
 if(shell9.split('let p="').length!==2)throw Error('Shell announcement anchor changed (studio rules table)');
 shell9=shell9.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile9,shell9);
 const home9=path.join(root,'nanpure/index.html');fs.writeFileSync(home9,fs.readFileSync(home9,'utf8').replaceAll(oldBase9,base9).replaceAll(previous9,rulesTableVersion));
 const changedRootPages9=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase9,base9).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base9+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages9.push(path.relative(root,f));}
 }
 const digest9=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info9={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:rulesTableVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest9,baseRelease:previous9};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info9));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:rulesTableVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:rulesTableVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio9=path.join(root,'nanpure-audio',rulesTableVersion);fs.cpSync(path.join(root,'nanpure-audio',previous9),audio9,{recursive:true});
 const ai9=JSON.parse(fs.readFileSync(path.join(audio9,'index.json')));ai9.version=rulesTableVersion;fs.writeFileSync(path.join(audio9,'index.json'),JSON.stringify(ai9,null,2)+'\n');
 const touchedFiles9=[...walk(out9).map(f=>path.relative(root,f)),...changedRootPages9,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files9={...prior9.files};
 for(const f of touchedFiles9)files9[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the re-audit v2 step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned9=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV9=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions9=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV9);
 const keep9=new Set([...versions9.slice(-10),...pinned9]);
 for(const f of Object.keys(files9)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep9.has(mm[1]))delete files9[f];}
 const manifest9={...prior9,...info9,base:base9,files:files9};
 for(const file of Object.keys(manifest9.pareasobiNavigation?.sources||{}))manifest9.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest9,null,2)+'\n');
 console.log('Prepared studio rules-table release',rulesTableVersion,Object.keys(files9).length,'verified files');
}

// Chain the create-list fix release on top of the studio rules-table one:
// the notebook pattern job list and the multi editor are separated (the
// pattern dock is suppressed while the create flow is open, the multi
// editor gains its own saved-problem list, and both lists can delete
// entries), which lives in the client overrides for pattern-ui.js,
// pattern-jobs.js, pattern.css and multi-editor.css (app.js flows in via
// the grouped-home step). The release also carries the updated static
// pages pushed with this step: the Wado page (per-level problem counts,
// played-problem history, printing), the rebuilt crossword page and its
// stock, the retired puzzles index (now a redirect to the top page), and
// the sitemap aligned with them; their pins are refreshed below. Runs
// only when the create-list note is present; it consumes the release the
// chain above has just prepared (previous10 must equal rulesTableVersion).
const createListVersion='2026.12.08.119';
if(notes.some(n=>n.version===createListVersion)){
 const previous10=rulesTableVersion,oldBase10=`/nanpure/releases/${previous10}/`,base10=`/nanpure/releases/${createListVersion}/`;
 const out10=path.join(root,base10),prior10=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior10.version!==previous10)throw Error('Unexpected release before create-list fix');
 fs.cpSync(path.join(root,oldBase10),out10,{recursive:true});
 for(const file of walk(out10).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase10))fs.writeFileSync(file,text.replaceAll(oldBase10,base10));}
 for(const name of ['pattern-ui.js','pattern-jobs.js','pattern.css','multi-editor.css'])fs.copyFileSync(path.join(root,'scripts/client-overrides/public/notebook',name),path.join(out10,'notebook',name));
 const shellFile10=path.join(out10,'shell/main.js');let shell10=fs.readFileSync(shellFile10,'utf8');
 const oldMarker10=`var ka="${previous10}",wS=`,marker10=`var ka="${createListVersion}",wS=`;
 if(shell10.split(oldMarker10).length!==2)throw Error('Shell version anchor changed (create-list fix)');
 shell10=shell10.replace(oldMarker10,marker10);const start10=shell10.indexOf(marker10)+marker10.length,end10=shell10.indexOf(';',start10);
 shell10=shell10.slice(0,start10)+JSON.stringify(publicReleases(notes))+shell10.slice(end10);
 if(shell10.split('let p="').length!==2)throw Error('Shell announcement anchor changed (create-list fix)');
 shell10=shell10.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile10,shell10);
 const home10=path.join(root,'nanpure/index.html');fs.writeFileSync(home10,fs.readFileSync(home10,'utf8').replaceAll(oldBase10,base10).replaceAll(previous10,createListVersion));
 const changedRootPages10=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase10,base10).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base10+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages10.push(path.relative(root,f));}
 }
 const digest10=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info10={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:createListVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest10,baseRelease:previous10};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info10));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:createListVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:createListVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio10=path.join(root,'nanpure-audio',createListVersion);fs.cpSync(path.join(root,'nanpure-audio',previous10),audio10,{recursive:true});
 const ai10=JSON.parse(fs.readFileSync(path.join(audio10,'index.json')));ai10.version=createListVersion;fs.writeFileSync(path.join(audio10,'index.json'),JSON.stringify(ai10,null,2)+'\n');
 const touchedFiles10=[...walk(out10).map(f=>path.relative(root,f)),...changedRootPages10,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json',
  'puzzles/wado/index.html','puzzles/crossword/index.html','puzzles/index.html','sitemap.xml'];
 const files10={...prior10.files};
 for(const f of touchedFiles10)files10[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the studio rules-table step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned10=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV10=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions10=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV10);
 const keep10=new Set([...versions10.slice(-10),...pinned10]);
 for(const f of Object.keys(files10)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep10.has(mm[1]))delete files10[f];}
 const manifest10={...prior10,...info10,base:base10,files:files10};
 for(const file of Object.keys(manifest10.pareasobiNavigation?.sources||{}))manifest10.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest10,null,2)+'\n');
 console.log('Prepared create-list fix release',createListVersion,Object.keys(files10).length,'verified files');
}
// Chain the kind-description release on top of the create-list fix one:
// the daily page (nanpure/play/index.html) gains a fuller description for
// each of the 23 kinds (what the game is, the rule points, the sizes and
// levels on offer and how many problems a day brings), and the Wado page
// (puzzles/wado/index.html) gains the per-level problem counts, the hint
// and printing notes in its "遊び方・辞書について" section. No notebook
// sources change, so no client overrides are copied; the two static pages
// are re-pinned below. Modeled on the create-list fix step above and runs
// only when the kind-description note is present; it consumes the release
// the chain above has just prepared (previous11 must equal
// createListVersion). Before running: place the two edited static pages
// into the tree (nanpure/play/index.html, puzzles/wado/index.html) and
// prepend the note to scripts/release-notes.json.
const kindDescVersion='2026.12.09.120';
if(notes.some(n=>n.version===kindDescVersion)){
 const previous11=createListVersion,oldBase11=`/nanpure/releases/${previous11}/`,base11=`/nanpure/releases/${kindDescVersion}/`;
 const out11=path.join(root,base11),prior11=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior11.version!==previous11)throw Error('Unexpected release before kind descriptions');
 fs.cpSync(path.join(root,oldBase11),out11,{recursive:true});
 for(const file of walk(out11).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase11))fs.writeFileSync(file,text.replaceAll(oldBase11,base11));}
 const shellFile11=path.join(out11,'shell/main.js');let shell11=fs.readFileSync(shellFile11,'utf8');
 const oldMarker11=`var ka="${previous11}",wS=`,marker11=`var ka="${kindDescVersion}",wS=`;
 if(shell11.split(oldMarker11).length!==2)throw Error('Shell version anchor changed (kind descriptions)');
 shell11=shell11.replace(oldMarker11,marker11);const start11=shell11.indexOf(marker11)+marker11.length,end11=shell11.indexOf(';',start11);
 shell11=shell11.slice(0,start11)+JSON.stringify(publicReleases(notes))+shell11.slice(end11);
 if(shell11.split('let p="').length!==2)throw Error('Shell announcement anchor changed (kind descriptions)');
 shell11=shell11.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile11,shell11);
 const home11=path.join(root,'nanpure/index.html');fs.writeFileSync(home11,fs.readFileSync(home11,'utf8').replaceAll(oldBase11,base11).replaceAll(previous11,kindDescVersion));
 const changedRootPages11=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase11,base11).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base11+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages11.push(path.relative(root,f));}
 }
 const digest11=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info11={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:kindDescVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest11,baseRelease:previous11};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info11));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:kindDescVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:kindDescVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio11=path.join(root,'nanpure-audio',kindDescVersion);fs.cpSync(path.join(root,'nanpure-audio',previous11),audio11,{recursive:true});
 const ai11=JSON.parse(fs.readFileSync(path.join(audio11,'index.json')));ai11.version=kindDescVersion;fs.writeFileSync(path.join(audio11,'index.json'),JSON.stringify(ai11,null,2)+'\n');
 const touchedFiles11=[...walk(out11).map(f=>path.relative(root,f)),...changedRootPages11,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json',
  'nanpure/play/index.html','puzzles/wado/index.html'];
 const files11={...prior11.files};
 for(const f of touchedFiles11)files11[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the create-list fix step: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned11=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV11=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions11=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV11);
 const keep11=new Set([...versions11.slice(-10),...pinned11]);
 for(const f of Object.keys(files11)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep11.has(mm[1]))delete files11[f];}
 const manifest11={...prior11,...info11,base:base11,files:files11};
 for(const file of Object.keys(manifest11.pareasobiNavigation?.sources||{}))manifest11.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest11,null,2)+'\n');
 console.log('Prepared kind-description release',kindDescVersion,Object.keys(files11).length,'verified files');
}
const boothVersion='2026.12.09.121';
if(notes.some(n=>n.version===boothVersion)){
 const previous12=kindDescVersion,oldBase12=`/nanpure/releases/${previous12}/`,base12=`/nanpure/releases/${boothVersion}/`;
 const out12=path.join(root,base12),prior12=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior12.version!==previous12)throw Error('Unexpected release before booth footer');
 fs.cpSync(path.join(root,oldBase12),out12,{recursive:true});
 for(const file of walk(out12).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase12))fs.writeFileSync(file,text.replaceAll(oldBase12,base12));}
 const shellFile12=path.join(out12,'shell/main.js');let shell12=fs.readFileSync(shellFile12,'utf8');
 const oldMarker12=`var ka="${previous12}",wS=`,marker12=`var ka="${boothVersion}",wS=`;
 if(shell12.split(oldMarker12).length!==2)throw Error('Shell version anchor changed (booth footer)');
 shell12=shell12.replace(oldMarker12,marker12);const start12=shell12.indexOf(marker12)+marker12.length,end12=shell12.indexOf(';',start12);
 shell12=shell12.slice(0,start12)+JSON.stringify(publicReleases(notes))+shell12.slice(end12);
 if(shell12.split('let p="').length!==2)throw Error('Shell announcement anchor changed (booth footer)');
 shell12=shell12.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile12,shell12);
 const home12=path.join(root,'nanpure/index.html');fs.writeFileSync(home12,fs.readFileSync(home12,'utf8').replaceAll(oldBase12,base12).replaceAll(previous12,boothVersion));
 const changedRootPages12=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase12,base12).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base12+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages12.push(path.relative(root,f));}
 }
 const digest12=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info12={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:boothVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest12,baseRelease:previous12};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info12));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:boothVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:boothVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio12=path.join(root,'nanpure-audio',boothVersion);fs.cpSync(path.join(root,'nanpure-audio',previous12),audio12,{recursive:true});
 const ai12=JSON.parse(fs.readFileSync(path.join(audio12,'index.json')));ai12.version=boothVersion;fs.writeFileSync(path.join(audio12,'index.json'),JSON.stringify(ai12,null,2)+'\n');
 const touchedFiles12=[...walk(out12).map(f=>path.relative(root,f)),...changedRootPages12,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files12={...prior12.files};
 for(const f of touchedFiles12)files12[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the previous steps: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned12=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV12=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions12=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV12);
 const keep12=new Set([...versions12.slice(-10),...pinned12]);
 for(const f of Object.keys(files12)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep12.has(mm[1]))delete files12[f];}
 const manifest12={...prior12,...info12,base:base12,files:files12};
 for(const file of Object.keys(manifest12.pareasobiNavigation?.sources||{}))manifest12.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest12,null,2)+'\n');
 console.log('Prepared booth footer release',boothVersion,Object.keys(files12).length,'verified files');
}
const noteFixVersion='2026.12.09.122';
if(notes.some(n=>n.version===noteFixVersion)){
 const previous13=boothVersion,oldBase13=`/nanpure/releases/${previous13}/`,base13=`/nanpure/releases/${noteFixVersion}/`;
 const out13=path.join(root,base13),prior13=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior13.version!==previous13)throw Error('Unexpected release before note text fix');
 fs.cpSync(path.join(root,oldBase13),out13,{recursive:true});
 for(const file of walk(out13).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase13))fs.writeFileSync(file,text.replaceAll(oldBase13,base13));}
 const shellFile13=path.join(out13,'shell/main.js');let shell13=fs.readFileSync(shellFile13,'utf8');
 const oldMarker13=`var ka="${previous13}",wS=`,marker13=`var ka="${noteFixVersion}",wS=`;
 if(shell13.split(oldMarker13).length!==2)throw Error('Shell version anchor changed (note text fix)');
 shell13=shell13.replace(oldMarker13,marker13);const start13=shell13.indexOf(marker13)+marker13.length,end13=shell13.indexOf(';',start13);
 shell13=shell13.slice(0,start13)+JSON.stringify(publicReleases(notes))+shell13.slice(end13);
 if(shell13.split('let p="').length!==2)throw Error('Shell announcement anchor changed (note text fix)');
 shell13=shell13.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile13,shell13);
 const home13=path.join(root,'nanpure/index.html');fs.writeFileSync(home13,fs.readFileSync(home13,'utf8').replaceAll(oldBase13,base13).replaceAll(previous13,noteFixVersion));
 const changedRootPages13=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase13,base13).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base13+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages13.push(path.relative(root,f));}
 }
 const digest13=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info13={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:noteFixVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest13,baseRelease:previous13};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info13));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:noteFixVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:noteFixVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio13=path.join(root,'nanpure-audio',noteFixVersion);fs.cpSync(path.join(root,'nanpure-audio',previous13),audio13,{recursive:true});
 const ai13=JSON.parse(fs.readFileSync(path.join(audio13,'index.json')));ai13.version=noteFixVersion;fs.writeFileSync(path.join(audio13,'index.json'),JSON.stringify(ai13,null,2)+'\n');
 const touchedFiles13=[...walk(out13).map(f=>path.relative(root,f)),...changedRootPages13,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json'];
 const files13={...prior13.files};
 for(const f of touchedFiles13)files13[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the previous steps: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned13=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV13=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions13=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV13);
 const keep13=new Set([...versions13.slice(-10),...pinned13]);
 for(const f of Object.keys(files13)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep13.has(mm[1]))delete files13[f];}
 const manifest13={...prior13,...info13,base:base13,files:files13};
 for(const file of Object.keys(manifest13.pareasobiNavigation?.sources||{}))manifest13.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest13,null,2)+'\n');
 console.log('Prepared note-text-fix release',noteFixVersion,Object.keys(files13).length,'verified files');
}
const sitemapVersion='2026.12.09.123';
if(notes.some(n=>n.version===sitemapVersion)){
 const previous14=noteFixVersion,oldBase14=`/nanpure/releases/${previous14}/`,base14=`/nanpure/releases/${sitemapVersion}/`;
 const out14=path.join(root,base14),prior14=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior14.version!==previous14)throw Error('Unexpected release before sitemap additions');
 fs.cpSync(path.join(root,oldBase14),out14,{recursive:true});
 for(const file of walk(out14).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase14))fs.writeFileSync(file,text.replaceAll(oldBase14,base14));}
 const shellFile14=path.join(out14,'shell/main.js');let shell14=fs.readFileSync(shellFile14,'utf8');
 const oldMarker14=`var ka="${previous14}",wS=`,marker14=`var ka="${sitemapVersion}",wS=`;
 if(shell14.split(oldMarker14).length!==2)throw Error('Shell version anchor changed (sitemap additions)');
 shell14=shell14.replace(oldMarker14,marker14);const start14=shell14.indexOf(marker14)+marker14.length,end14=shell14.indexOf(';',start14);
 shell14=shell14.slice(0,start14)+JSON.stringify(publicReleases(notes))+shell14.slice(end14);
 if(shell14.split('let p="').length!==2)throw Error('Shell announcement anchor changed (sitemap additions)');
 shell14=shell14.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile14,shell14);
 const home14=path.join(root,'nanpure/index.html');fs.writeFileSync(home14,fs.readFileSync(home14,'utf8').replaceAll(oldBase14,base14).replaceAll(previous14,sitemapVersion));
 const changedRootPages14=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase14,base14).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base14+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages14.push(path.relative(root,f));}
 }
 const digest14=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info14={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:sitemapVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest14,baseRelease:previous14};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info14));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:sitemapVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:sitemapVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio14=path.join(root,'nanpure-audio',sitemapVersion);fs.cpSync(path.join(root,'nanpure-audio',previous14),audio14,{recursive:true});
 const ai14=JSON.parse(fs.readFileSync(path.join(audio14,'index.json')));ai14.version=sitemapVersion;fs.writeFileSync(path.join(audio14,'index.json'),JSON.stringify(ai14,null,2)+'\n');
 const touchedFiles14=[...walk(out14).map(f=>path.relative(root,f)),...changedRootPages14,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json','sitemap.xml'];
 const files14={...prior14.files};
 for(const f of touchedFiles14)files14[f]=hash(fs.readFileSync(path.join(root,f)));
 // Same pruning window as the previous steps: only the 10 newest
 // releases plus the pinned ones stay in the manifest.
 const pinned14=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV14=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions14=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV14);
 const keep14=new Set([...versions14.slice(-10),...pinned14]);
 for(const f of Object.keys(files14)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep14.has(mm[1]))delete files14[f];}
 const manifest14={...prior14,...info14,base:base14,files:files14};
 for(const file of Object.keys(manifest14.pareasobiNavigation?.sources||{}))manifest14.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest14,null,2)+'\n');
 console.log('Prepared sitemap additions release',sitemapVersion,Object.keys(files14).length,'verified files');
}
const crosswordUiVersion='2026.12.09.124';
if(notes.some(n=>n.version===crosswordUiVersion)){
 const previous15=sitemapVersion,oldBase15=`/nanpure/releases/${previous15}/`,base15=`/nanpure/releases/${crosswordUiVersion}/`;
 const out15=path.join(root,base15),prior15=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior15.version!==previous15)throw Error('Unexpected release before crossword UI rework');
 fs.cpSync(path.join(root,oldBase15),out15,{recursive:true});
 for(const file of walk(out15).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase15))fs.writeFileSync(file,text.replaceAll(oldBase15,base15));}
 const shellFile15=path.join(out15,'shell/main.js');let shell15=fs.readFileSync(shellFile15,'utf8');
 const oldMarker15=`var ka="${previous15}",wS=`,marker15=`var ka="${crosswordUiVersion}",wS=`;
 if(shell15.split(oldMarker15).length!==2)throw Error('Shell version anchor changed (crossword UI rework)');
 shell15=shell15.replace(oldMarker15,marker15);const start15=shell15.indexOf(marker15)+marker15.length,end15=shell15.indexOf(';',start15);
 shell15=shell15.slice(0,start15)+JSON.stringify(publicReleases(notes))+shell15.slice(end15);
 if(shell15.split('let p="').length!==2)throw Error('Shell announcement anchor changed (crossword UI rework)');
 shell15=shell15.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile15,shell15);
 const home15=path.join(root,'nanpure/index.html');fs.writeFileSync(home15,fs.readFileSync(home15,'utf8').replaceAll(oldBase15,base15).replaceAll(previous15,crosswordUiVersion));
 const changedRootPages15=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase15,base15).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base15+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages15.push(path.relative(root,f));}
 }
 const digest15=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info15={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:crosswordUiVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest15,baseRelease:previous15};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info15));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:crosswordUiVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:crosswordUiVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio15=path.join(root,'nanpure-audio',crosswordUiVersion);fs.cpSync(path.join(root,'nanpure-audio',previous15),audio15,{recursive:true});
 const ai15=JSON.parse(fs.readFileSync(path.join(audio15,'index.json')));ai15.version=crosswordUiVersion;fs.writeFileSync(path.join(audio15,'index.json'),JSON.stringify(ai15,null,2)+'\n');
 const touchedFiles15=[...walk(out15).map(f=>path.relative(root,f)),...changedRootPages15,
  'nanpure/index.html','nanpure/version.json','nanpure/releases.json','sitemap.xml',
  'puzzles/crossword/index.html','puzzles/wado/index.html','puzzles/shirupure/index.html'];
 const files15={...prior15.files};
 for(const f of touchedFiles15)files15[f]=hash(fs.readFileSync(path.join(root,f)));
 delete files15['puzzles/studio/index.html']; // シルプレ工房は閉鎖したため、ピンを外す
 const pinned15=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV15=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions15=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV15);
 const keep15=new Set([...versions15.slice(-10),...pinned15]);
 for(const f of Object.keys(files15)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep15.has(mm[1]))delete files15[f];}
 const manifest15={...prior15,...info15,base:base15,files:files15};
 for(const file of Object.keys(manifest15.pareasobiNavigation?.sources||{}))manifest15.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest15,null,2)+'\n');
 console.log('Prepared crossword UI rework release',crosswordUiVersion,Object.keys(files15).length,'verified files');
}
const hardDailyVersion='2026.12.10.125';
if(notes.some(n=>n.version===hardDailyVersion)){
 const previous='2026.12.09.124',version=hardDailyVersion;
 const oldBase=`/nanpure/releases/${previous}/`,base=`/nanpure/releases/${version}/`;
 const out=path.join(root,'nanpure/releases',version);
 const read=file=>fs.readFileSync(path.join(root,file),'utf8');
 const require16=createRequire(path.join(root,'nanpure-api','resolver.js'));
 const {transformSync}=require16('esbuild');
 const {parse}=require16('acorn');
 const manifest=JSON.parse(read('nanpure/release-manifest.json'));
 if(manifest.version!==previous)throw Error(`Expected the pending base release to be ${previous}, got ${manifest.version}`);
 if(fs.existsSync(out))throw Error(`Release ${version} already exists`);
// 1. Copy the previous release tree and rebase its asset paths.
fs.cpSync(path.join(root, 'nanpure/releases', previous), out, { recursive: true });
const textFile = /\.(?:js|mjs|cjs|html|css|json|txt|svg|xml)$/;
for (const file of walk(out)) {
  if (!textFile.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  if (text.includes(oldBase) || text.includes(previous)) fs.writeFileSync(file, text.replaceAll(oldBase, base).replaceAll(previous, version));
}
// Root pages outside the release tree point at the current release base.
const nanpureRoot = path.join(root, 'nanpure');
const touchedPages = [];
for (const file of walk(nanpureRoot)) {
  if (file.startsWith(path.join(nanpureRoot, 'releases'))) continue;
  if (!/\.html$/.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  if (text.includes(oldBase)) { fs.writeFileSync(file, text.replaceAll(oldBase, base).replaceAll(previous, version)); touchedPages.push(file); }
}

// 2. Patch the compiled shell.
const shellFile = path.join(out, 'shell/main.js');
let shell = fs.readFileSync(shellFile, 'utf8').replaceAll(previous, version);
const wSAt = shell.indexOf(',wS=[');
if (wSAt < 0) throw Error('Missing the embedded release list in the shell');
const wSEnd = shell.indexOf('];', wSAt);
shell = shell.slice(0, wSAt) + ',wS=' + JSON.stringify(publicReleases(notes)) + shell.slice(wSEnd + 1);

const groupedSource = read('scripts/client-overrides/app/grouped-home.tsx')
  .replace("'use client';", '')
  .replace('export default function GroupedHome', 'function NPGroupedHome');
const compiledHome = transformSync(groupedSource, { loader: 'tsx', jsx: 'transform', jsxFactory: 'NPHomeJSX', target: 'es2022' }).code.replace(/^"use strict";\n?/, '');

const rankingSource = read('scripts/client-overrides/app/ranking-panel.tsx');
const rankingSourceSha256 = hash(rankingSource);
const hook = ' const React=gl,useEffect=gl.useEffect,useState=gl.useState,useLocale=Y,Trophy=Dt,ChartNoAxesColumn=_a,RefreshCw=Uu,dailyTitle=$l,levelLabel=Gt,formatTime=yt,fetch=Oe;\n const {locale,t}=useLocale();';
const rpSource = rankingSource
  .replace("'use client';", '')
  .replace(/^import[^;]+;\s*/gm, '')
  .replace('export default function RankingPanel', 'function rp')
  .replace('const {locale,t}=useLocale();', hook);
const compiledRp = `/* ranking-source:${rankingSourceSha256} */\n` + transformSync(rpSource, { loader: 'tsx', jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment', target: 'es2022' }).code.replace(/^"use strict";\n?/, '');

const textSwaps = new Map([
  ['別の難易度で遊ぶ', '日替わり問題帳に戻る'],
  ['まず、画面に並んだ難易度から、好きなものを選んでください。難易度ごとに、問題の種類と盤面の大きさが表示されています。問題が開いたら、空いているマスを選んで数字を入れていき、盤面を完成させればクリアです。途中でやめても、同じ問題をもう一度開けば続きから遊べます。',
   'その日の問題は簡単・普通・難問の3問です。問題の種類と盤面の大きさは日替わりで替わります。問題が開いたら、空いているマスを選んで数字を入れていき、盤面を完成させればクリアです。途中でやめても、同じ問題をもう一度開けば続きから遊べます。'],
  ['初めての方は、まず一番やさしい難易度から始めるのがおすすめです。慣れてきたら、上の難易度や速さに挑戦してみてください。家族や友だちとその日の順位を競い合ったり、毎日1問ずつ解く習慣にしたりと、遊び方は自由です。新しい問題は毎日0時に届くので、ぜひ日々の楽しみにしてください。',
   '簡単・普通・難問の3問が出ます。家族や友だちとその日の順位を競い合ったり、毎日3問ずつ解く習慣にしたりと、遊び方は自由です。新しい問題は毎日0時に届くので、ぜひ日々の楽しみにしてください。'],
]);
const ast = parse(shell, { ecmaVersion: 'latest', sourceType: 'module' });
const edits = [];
const seen = new Set();
const visit = node => {
  if (!node || typeof node.type !== 'string') return;
  if (node.type === 'FunctionDeclaration' && (node.id?.name === 'NPGroupedHome' || node.id?.name === 'rp')) {
    let start = node.start;
    // The previous release's rp carries a leading ranking-source comment
    // outside the function span; absorb it so only the new one remains.
    if (node.id.name === 'rp') {
      const before = shell.slice(Math.max(0, node.start - 120), node.start);
      const stale = before.match(/\/\* ranking-source:[0-9a-f]{64} \*\/\s*$/);
      if (stale) start = node.start - stale[0].length;
    }
    edits.push({ start, end: node.end, text: node.id.name === 'rp' ? compiledRp : compiledHome });
    seen.add(node.id.name);
    return;
  }
  if (node.type === 'Literal' && typeof node.value === 'string' && textSwaps.has(node.value)) {
    edits.push({ start: node.start, end: node.end, text: JSON.stringify(textSwaps.get(node.value)) });
    seen.add(node.value);
  }
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') visit(value);
  }
};
visit(ast);
for (const key of ['NPGroupedHome', 'rp', ...textSwaps.keys()]) if (!seen.has(key)) throw Error(`Shell patch target not found: ${key.slice(0, 40)}`);
for (const edit of edits.sort((a, b) => b.start - a.start)) shell = shell.slice(0, edit.start) + edit.text + shell.slice(edit.end);
parse(shell, { ecmaVersion: 'latest', sourceType: 'module' });
for (const expected of ['日替わり問題帳に戻る', 'その日の問題は簡単・普通・難問の3問です']) if (!shell.includes(expected)) throw Error(`Patched shell is missing: ${expected}`);
{ const esc=s=>[...s].map(c=>c.charCodeAt(0)>127?'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'):c).join('');
  const heading='日替わり問題帳に挑戦!!';
  if (!shell.includes(heading) && !shell.includes(esc(heading)) && !shell.includes(esc(heading).toUpperCase().replace(/\\U/g,'\\u')))
    throw Error('Patched shell is missing heading; daily-choice at '+shell.indexOf('daily-choice')+' snippet: '+shell.slice(Math.max(0,shell.indexOf('daily-choice')-50),shell.indexOf('daily-choice')+300)); }
// The old card name may still appear inside the new release note itself,
// which explains the change to users; it must be gone from the UI strings.
if (shell.includes('別の難易度で遊ぶ')) throw Error('Patched shell still contains the retired difficulty button');
if (groupedSource.includes('ランキング問題に挑戦！')) throw Error('Grouped home source still contains the retired title');
fs.writeFileSync(shellFile, shell);

// 3. Mirror the same card text in the server-rendered home (first paint).
// The current home markup carries extra static sections the grouped-home
// component does not produce, so the changed cards are edited in place,
// keeping the exact <strong> + <small> structure the client renders.
const homeFile = path.join(root, 'nanpure/index.html');
let home = fs.readFileSync(homeFile, 'utf8');
const ssrSwaps = [
  ['<strong>ランキング問題に挑戦！</strong>', '<strong>日替わり問題帳に挑戦!!</strong><small>毎日、簡単・普通・難問の3問に挑戦できます。ルールと大きさは日替わりで替わります。クリアすると、かかった時間がランキングに記録されます。</small>'],
  ['<strong>今日の4問</strong>', '<strong>今日の4問</strong><small>毎日替わる4問の問題に挑戦できます。ナンプレの他に、シルプレや和同開珎、クロスワード、パズル帳の問題も出ます。</small>'],
  ['<strong>模様を描いて作る</strong>', '<strong>模様を描いて作る</strong><small>数字を置く場所の模様を自分で描いて、その模様のナンプレを作れます。難易度も選べます。</small>'],
  ['<strong>ナンプレを学ぶ</strong>', '<strong>ナンプレを学ぶ</strong><small>ナンプレの解き方を学べます。候補を一つに絞る考え方など、次の数字の見つけ方を順番に読めます。</small>'],
];
for (const [before, after] of ssrSwaps) {
  // The CI build re-renders the home from grouped-home.tsx before this step
  // (refresh-grouped-home-release.mjs), so the new card text may already be
  // in place; the local tree route still carries the previous home. Either
  // way the home must end with the new text.
  if (home.includes(after)) continue;
  if (!home.includes(before)) throw Error(`Server-rendered home is missing: ${before}`);
  home = home.replace(before, after);
}
for (const [, after] of ssrSwaps) if (!home.includes(after)) throw Error(`Server-rendered home is missing the new card text: ${after.slice(0, 40)}`);
fs.writeFileSync(homeFile, home);
if (!touchedPages.includes(homeFile)) touchedPages.push(homeFile);

// 4. Regenerate the translation packs so the new strings ship in every
// language (buildTranslationAssets fails if any catalog key is untranslated).
buildTranslationAssets(path.join(out, 'notebook'), version, { previousDirectory: path.join(root, 'nanpure/releases', previous, 'notebook') });

// 5. Version metadata, release list and audio assets.
const overrideRoot = path.join(root, 'scripts/client-overrides');
const digest = hash(walk(overrideRoot).sort().map(file => path.relative(overrideRoot, file) + '\0' + fs.readFileSync(file)).join('\0'));
const info = { ...JSON.parse(read('nanpure/version.json')), version, announcementVersion: announcementVersion(notes), clientOverridesSha256: digest, baseRelease: previous, rankingSourceSha256 };
fs.writeFileSync(path.join(root, 'nanpure/version.json'), JSON.stringify(info));
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify(info));
fs.writeFileSync(path.join(root, 'nanpure-version.json'), JSON.stringify({ version }));
fs.writeFileSync(path.join(root, 'nanpure/releases.json'), JSON.stringify({ version, announcementVersion: announcementVersion(notes), releases: publicReleases(notes) }, null, 2) + '\n');
const audio = path.join(root, 'nanpure-audio', version);
fs.cpSync(path.join(root, 'nanpure-audio', previous), audio, { recursive: true });
const audioIndex = JSON.parse(fs.readFileSync(path.join(audio, 'index.json'), 'utf8'));
audioIndex.version = version;
fs.writeFileSync(path.join(audio, 'index.json'), JSON.stringify(audioIndex, null, 2) + '\n');

// 6. Recompute the manifest from the final bytes; hashes are never edited by hand.
const pins = { ...manifest.files };
for (const [file, fileHash] of Object.entries(manifest.files)) if (file.startsWith(oldBase.slice(1))) pins[file.replace(oldBase.slice(1), base.slice(1))] = fileHash;
for (const file of [...walk(out), ...touchedPages, ...['nanpure/version.json', 'nanpure/releases.json', 'nanpure-version.json'].map(file => path.join(root, file))]) pins[path.relative(root, file)] = hash(fs.readFileSync(file));
const versions = [...new Set(Object.keys(pins).map(file => file.match(/^nanpure\/releases\/([^/]+)\//)?.[1]).filter(Boolean))].sort();
const keep = new Set([...versions.slice(-10), '2026.10.23.43', '2026.10.23.44', '2026.10.27.62', '2026.10.27.65', '2026.11.01.72', '2026.11.02.83', '2026.11.03.85']);
for (const file of Object.keys(pins)) {
  const found = file.match(/^nanpure\/releases\/([^/]+)\//)?.[1];
  if (found && !keep.has(found)) delete pins[file];
}
const next = { ...manifest, ...info, base, files: pins };
for (const record of Object.values(next)) if (record?.sources) for (const file of Object.keys(record.sources)) if (fs.existsSync(path.join(root, file))) record.sources[file] = hash(read(file));
fs.writeFileSync(path.join(root, 'nanpure/release-manifest.json'), JSON.stringify(next, null, 2) + '\n');
console.log('Prepared release', version, 'from', previous);
}

const transferRemovalVersion='2026.12.10.126';
if(notes.some(n=>n.version===transferRemovalVersion)){
 const previous='2026.12.10.125',version=transferRemovalVersion;
 const prior=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json'),'utf8'));
 if(prior.version!==previous)throw Error('Unexpected release before transfer removal: '+prior.version);
// バンドル内の日本語は \uXXXX（大文字）で書かれている。
const E = (str) => str.replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
function patchOnce(text, from, to, label) {
  const n = text.split(from).length - 1;
  if (n !== 1) throw Error(`Bundle patch anchor mismatch (${label}): expected 1, found ${n}`);
  return text.replace(from, to);
}
function patchEither(text, forms, to, label) {
  // escaped / raw のどちらか一方で1回だけ一致する形を受ける。
  const hits = forms.map((f) => text.split(f).length - 1);
  const total = hits.reduce((a, b) => a + b, 0);
  if (total !== 1) throw Error(`Bundle patch anchor mismatch (${label}): expected 1, found ${total}`);
  return text.replace(forms[hits.indexOf(1)], to);
}

const oldBase = `/nanpure/releases/${previous}/`, base = `/nanpure/releases/${version}/`;
const out = path.join(root, 'nanpure/releases', version);
fs.cpSync(path.join(root, 'nanpure/releases', previous), out, {recursive: true});
for (const file of walk(out).filter((f) => /\.(html|js|css)$/.test(f))) {
  const text = fs.readFileSync(file, 'utf8');
  if (text.includes(oldBase)) fs.writeFileSync(file, text.replaceAll(oldBase, base));
}

// --- ノートブックの上書き元を版側へ写す（元のファイルは送信でリポジトリへ入っている） ---
for (const name of ['app.js', 'access-tools.js']) fs.copyFileSync(path.join(root, 'scripts/client-overrides/public/notebook', name), path.join(out, 'notebook', name));

// --- 写した2ファイルに、通常の公開手順と同じ整え直しをかける ---
// 上書き元の app.js は「/notebook/…」の向きで書かれているため、版のパスへ書き換える
// （このまま出すと enhance-nanpure.py の Unmapped asset URL で止まる）。
// patchNotebookApp と access-tools の翻訳止めも、他の版と同じに戻す。
// access-tools の学びリンク先は、公開中の版（2026.12.09.124）と同じ向きに戻す
// （上書き元には古い向きが残っていたため）。
for (const name of ['app.js', 'access-tools.js']) {
  const file = path.join(out, 'notebook', name);
  const text = fs.readFileSync(file, 'utf8').replace(/(["'(])\/(notebook|audio|themes)\//g, (_, q, kind) => q + base + kind + '/');
  fs.writeFileSync(file, text);
}
patchNotebookApp(path.join(out, 'notebook'));
{
  const atFile = path.join(out, 'notebook/access-tools.js');
  let at = fs.readFileSync(atFile, 'utf8');
  const atPairs = [
    ['const t=s=>window.NPI18n?.t(s)||s;', 'const t=s=>s;'],
    ["host='https://nanpure-chou-online.pokemondaisukiyuu7.chatgpt.site'", "host='https://atugari.github.io/nanpure'"],
    ["host+'/learn?lang='", "host+'/?view=tutorial&lang='"],
  ];
  for (const [from, to] of atPairs) {
    const n = at.split(from).length - 1;
    if (n !== 1) throw Error('access-tools.js normalization anchor mismatch: ' + from.slice(0, 40) + ' found ' + n);
    at = at.replace(from, to);
  }
  fs.writeFileSync(atFile, at);
}


// --- シェル（shell/main.js）のパッチ ---
const shellFile = path.join(out, 'shell/main.js');
let shell = fs.readFileSync(shellFile, 'utf8');
const B = E('保存・引き継ぎ');
shell = patchOnce(shell, `, item("backup", "${B}", "${E('ファイル・クラウドに保存')}", hr, "blue")`, '', 'menu item');
shell = patchOnce(shell, `group("records", "${E('記録・データ')}", "${E('自分の記録・カレンダー・保存')}"`, `group("records", "${E('記録・データ')}", "${E('自分の記録・カレンダー')}"`, 'records group description');
shell = patchOnce(shell, '$==="backup"?sm?(0,m.jsx)(Cp,{notebook:w,onImported:fx,onRestoreState:i=>{o.current=i},onBusyChange:f}):im:$==="contact"?', '$==="contact"?', 'panel branch');
shell = patchOnce(shell, '["ranking","backup","calendar","personal","updates","contact","replies","tutorial"]', '["ranking","calendar","personal","updates","contact","replies","tutorial"]', 'initial view list');
shell = patchOnce(shell, '["personal","backup","ranking","calendar","settings","audio","theme"]', '["personal","ranking","calendar","settings","audio","theme"]', 'np-site-open list');
shell = patchOnce(shell, 'if($!=="backup"&&$!=="personal")', 'if($!=="personal")', 'data frame condition');
shell = patchOnce(shell, `,xl&&(0,m.jsx)("button",{className:"secondary-action",onClick:()=>V("backup"),children:t("${B}")})`, '', 'done screen button');
shell = patchOnce(shell, `(0,m.jsx)("p",{role:"alert",children:t(xl)}),(0,m.jsx)("button",{className:"secondary-action",onClick:()=>V("backup"),children:t("${B}")})`, '(0,m.jsx)("p",{role:"alert",children:t(xl)})', 'play settings button');
shell = patchOnce(shell,
  `xl?(0,m.jsx)("button",{type:"button",onClick:()=>V("backup"),children:t("${B}")}):(0,m.jsx)("button",{type:"button",className:"notice-close",onClick:()=>od(be),"aria-label":t("${E('閉じる')}"),children:"\\xD7"})`,
  `(0,m.jsx)("button",{type:"button",className:"notice-close",onClick:()=>od(be),"aria-label":t("${E('閉じる')}"),children:"\\xD7"})`, 'play notice button');
shell = patchOnce(shell, E('途中経過を保存できませんでした。閉じる前に引き継ぎファイルを保存してください。'), E('途中経過を保存できませんでした。'), 'save error text');
shell = patchOnce(shell, `title:t("${B}")`, `title:t("${E('自分の記録')}")`, 'data frame title');
// 利用案内（プライバシー）の文。
const PRIV1_OLD = '下書き、練習の進行状況、設定と個人記録はこのブラウザに保存します。引き継ぎファイルは自分で管理してください。ランキングの挑戦資格やお問い合わせの確認リンクは引き継ぎファイルに含めません。';
const PRIV1_NEW = '下書き、練習の進行状況、設定と個人記録はこのブラウザに保存します。これらを別の端末へ移すことはできません。自由に遊ぶの問題と途中経過は、自由に遊ぶの「データ管理」からバックアップファイルを保存できます。ランキングの挑戦資格・記録と、お問い合わせの内容はバックアップファイルに含めません。お問い合わせは、秘密の確認リンクで別の端末からも確認できます。';
shell = patchEither(shell, [E(PRIV1_OLD), PRIV1_OLD], E(PRIV1_NEW), 'privacy saving text');
const PRIV2_OLD = 'クラウド保存・同期は2026年11月9日0時（日本時間）に終了しました。終了時に、クラウドへ保存されていたデータは削除しました。現在は、このブラウザへの保存と、引き継ぎファイルによるバックアップ・移行を利用できます。';
const PRIV2_NEW = 'クラウド保存・同期は2026年11月9日0時（日本時間）に終了しました。終了時に、クラウドへ保存されていたデータは削除しました。現在は、このブラウザへの保存と、自由に遊ぶの「データ管理」でのバックアップを利用できます。';
shell = patchEither(shell, [E(PRIV2_OLD), PRIV2_OLD], E(PRIV2_NEW), 'privacy cloud text');
shell = patchOnce(shell, `(0,Ae.jsx)("h2",{children:e("${B}")})`, `(0,Ae.jsx)("h2",{children:e("${E('保存について')}")})`, 'privacy heading');
shell = patchOnce(shell, E('基本ルール・始め方・引き継ぎ'), E('基本ルール・始め方・バックアップ'), 'guide link text');
// 版の目印とお知らせ（run-prepare-124 と同じ）。
const oldMarker = `var ka="${previous}",wS=`, marker = `var ka="${version}",wS=`;
if (shell.split(oldMarker).length !== 2) throw Error('Shell version anchor changed (transfer removal)');
shell = shell.replace(oldMarker, marker);
const start = shell.indexOf(marker) + marker.length, end = shell.indexOf(';', start);
shell = shell.slice(0, start) + JSON.stringify(publicReleases(notes)) + shell.slice(end);
if (shell.split('let p="').length !== 2) throw Error('Shell announcement anchor changed (transfer removal)');
shell = shell.replace(/let p="[^"]+"/, 'let p="' + announcementVersion(notes) + '"');
fs.writeFileSync(shellFile, shell);

// --- ノートブック側の保存失敗メッセージ（completion-status.js は元の上書きが無いため版側を直す） ---
const csFile = path.join(out, 'notebook/completion-status.js');
let cs = fs.readFileSync(csFile, 'utf8');
const csPairs = [
  ['"正解です。保存できませんでした。引き継ぎファイルを保存してください。":{"en":"Your answer is correct, but saving failed. Please download a backup."}',
   '"正解です。保存できませんでした。":{"en":"Your answer is correct, but saving failed."}'],
  ['"正解ですが、記録は未保存です。引き継ぎファイルを保存してください。":{"en":"Your answer is correct, but the record was not saved. Please download a backup."}',
   '"正解ですが、記録は未保存です。":{"en":"Your answer is correct, but the record was not saved."}'],
  ["t('正解です。保存できませんでした。引き継ぎファイルを保存してください。')", "t('正解です。保存できませんでした。')"],
];
for (const [from, to] of csPairs) {
  const n = cs.split(from).length - 1;
  if (n < 1) throw Error('completion-status.js anchor missing: ' + from.slice(0, 50));
  cs = cs.replaceAll(from, to);
  console.log('completion-status.js:', n, 'x', from.slice(0, 30));
}
fs.writeFileSync(csFile, cs);

// --- ノートブック側の入口ボタン（context-entry.js も元の上書きが無いため版側を直す） ---
// 保存の警告欄に出る「保存・引き継ぎ」ボタン（押すとシェルの画面を開く）を外す。
const ceFile = path.join(out, 'notebook/context-entry.js');
let ce = fs.readFileSync(ceFile, 'utf8');
const ceAnchor = `const warning=document.getElementById('storage-warning');if(warning&&!warning.querySelector('[data-site-backup]')){const b=document.createElement('button');b.dataset.siteBackup='';b.textContent=t('保存・引き継ぎ');b.onclick=()=>send('backup');warning.append(b)}`;
if (ce.split(ceAnchor).length - 1 !== 1) throw Error('context-entry.js anchor mismatch');
ce = ce.replace(ceAnchor, '');
fs.writeFileSync(ceFile, ce);
console.log('context-entry.js: removed the storage-warning backup button');

// --- 多言語辞書について ---
// 画面の文はコード側で差し替える。辞書の土台パックは公開済みの物と
// バイト単位で同じに保つ決まり（check-nanpure-i18n-delta）のため、
// 辞書からは文を外さない。新しい文は catalog-transfer-removal-126.json で足す。

// --- ホームと各ページの版差し替え（run-prepare-124 と同じ） ---
const home = path.join(root, 'nanpure/index.html');
let homeText = fs.readFileSync(home, 'utf8').replaceAll(oldBase, base).replaceAll(previous, version);
if (homeText.split('基本ルール・始め方・引き継ぎ').length - 1 !== 1) throw Error('Home guide link text anchor changed');
homeText = homeText.replace('基本ルール・始め方・引き継ぎ', '基本ルール・始め方・バックアップ');
fs.writeFileSync(home, homeText);
const changedRootPages = [];
for (const f of walk(path.join(root, 'nanpure')).filter((x) => x.endsWith('.html') && !x.includes('/releases/'))) {
  const s = fs.readFileSync(f, 'utf8');
  const v = s.replaceAll(oldBase, base).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g, base + 'site-theme.js');
  if (v !== s) { fs.writeFileSync(f, v); changedRootPages.push(path.relative(root, f)); }
}
const digest = hash(walk(overrides).sort().map((f) => path.relative(overrides, f) + '\0' + fs.readFileSync(f)).join('\0'));
const info = {...JSON.parse(fs.readFileSync(path.join(root, 'nanpure/version.json'), 'utf8')), version, announcementVersion: announcementVersion(notes), clientOverridesSha256: digest, baseRelease: previous};
fs.writeFileSync(path.join(root, 'nanpure/version.json'), JSON.stringify(info));
fs.writeFileSync(path.join(root, 'nanpure-version.json'), JSON.stringify({version}));
fs.writeFileSync(path.join(root, 'nanpure/releases.json'), JSON.stringify({version, announcementVersion: announcementVersion(notes), releases: publicReleases(notes)}, null, 2) + '\n');
const audio = path.join(root, 'nanpure-audio', version);
fs.cpSync(path.join(root, 'nanpure-audio', previous), audio, {recursive: true});
const ai = JSON.parse(fs.readFileSync(path.join(audio, 'index.json'), 'utf8'));
ai.version = version;
fs.writeFileSync(path.join(audio, 'index.json'), JSON.stringify(ai, null, 2) + '\n');
const touchedFiles = [...walk(out).map((f) => path.relative(root, f)), ...changedRootPages, 'nanpure/index.html', 'nanpure/version.json', 'nanpure-version.json', 'nanpure/releases.json', 'nanpure/guide/index.html'];
const files = {...prior.files};
for (const f of touchedFiles) files[f] = hash(fs.readFileSync(path.join(root, f)));
const pinned = new Set(['2026.10.23.43', '2026.10.23.44', '2026.10.27.62', '2026.10.27.65', '2026.11.01.72', '2026.11.02.83', '2026.11.03.85']);
const cmpV = (a, b) => { const pa = a.split('.').map(Number), pb = b.split('.').map(Number); for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; } return 0; };
const versions = fs.readdirSync(path.join(root, 'nanpure/releases'), {withFileTypes: true}).filter((e) => e.isDirectory() && /^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map((e) => e.name).sort(cmpV);
const keep = new Set([...versions.slice(-10), ...pinned]);
for (const f of Object.keys(files)) { const mm = f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//); if (mm && !keep.has(mm[1])) delete files[f]; }
const manifest = {...prior, ...info, base, files};
for (const file of Object.keys(manifest.pareasobiNavigation?.sources || {})) manifest.pareasobiNavigation.sources[file] = hash(fs.readFileSync(path.join(root, file)));
fs.writeFileSync(path.join(root, 'nanpure/release-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Prepared transfer-removal release', version, Object.keys(files).length, 'verified files');
console.log('Changed root pages:', changedRootPages.join(', '));
console.log('次に: scripts/check-release-integrity.cjs と check-public-release-policy.cjs を通し、check-nanpure-cloud.cjs の扱い（README参照）を決めてから送ること。');
}

const notebookFixVersion='2026.12.10.127';
if(notes.some(n=>n.version===notebookFixVersion)){
 const previous='2026.12.10.126',version=notebookFixVersion;
 const prior=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json'),'utf8'));
 if(prior.version!==previous)throw Error('Unexpected release before notebook fix: '+prior.version);
 const oldBase=`/nanpure/releases/${previous}/`,base=`/nanpure/releases/${version}/`;
 const out=path.join(root,'nanpure/releases',version);
 fs.cpSync(path.join(root,'nanpure/releases',previous),out,{recursive:true});
 for(const file of walk(out).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase))fs.writeFileSync(file,text.replaceAll(oldBase,base));}
 // ノートブックの4ファイルを上書き元から入れ直す。app.js と app.css は通常の
 // 公開手順と同じ整え直し（版のパスへの書き換え・patchNotebookApp・共通スタイル）をかける。
 const nbSource=path.join(root,'scripts/client-overrides/public/notebook');
 const remap=text=>text.replace(/(["'(])\/(notebook|audio|themes)\//g,(_,q,kind)=>q+base+kind+'/');
 fs.writeFileSync(path.join(out,'notebook/app.js'),remap(fs.readFileSync(path.join(nbSource,'app.js'),'utf8')));
 patchNotebookApp(path.join(out,'notebook'));
 fs.writeFileSync(path.join(out,'notebook/app.css'),remap(fs.readFileSync(path.join(nbSource,'app.css'),'utf8')));
 appendNotebookSharedStyles(root,path.join(out,'notebook'));
 for(const name of ['common.js','mixed-multi.js'])fs.copyFileSync(path.join(nbSource,name),path.join(out,'notebook',name));
 // 生成は index.html に埋め込まれた common / mixed-multi で動くため、埋め込み側も差し替える。
 const indexFile=path.join(out,'notebook/index.html');
 let html=fs.readFileSync(indexFile,'utf8');
 const swapInline=(text,id,content)=>{
   const re=new RegExp('(<script id="'+id+'">)[\\s\\S]*?(</script>)');
   if(!re.test(text))throw Error('Notebook inline anchor missing: '+id);
   return text.replace(re,(_,open,close)=>open+content+close);
 };
 html=swapInline(html,'common-source',fs.readFileSync(path.join(nbSource,'common.js'),'utf8'));
 html=swapInline(html,'core-mixed-multi',fs.readFileSync(path.join(nbSource,'mixed-multi.js'),'utf8'));
 fs.writeFileSync(indexFile,html);
 // シェルの版目印とお知らせ。
 const shellFile=path.join(out,'shell/main.js');
 let shell=fs.readFileSync(shellFile,'utf8');
 const oldMarker=`var ka="${previous}",wS=`,marker=`var ka="${version}",wS=`;
 if(shell.split(oldMarker).length!==2)throw Error('Shell version anchor changed (notebook fix)');
 shell=shell.replace(oldMarker,marker);
 const start=shell.indexOf(marker)+marker.length,end=shell.indexOf(';',start);
 shell=shell.slice(0,start)+JSON.stringify(publicReleases(notes))+shell.slice(end);
 if(shell.split('let p="').length!==2)throw Error('Shell announcement anchor changed (notebook fix)');
 shell=shell.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile,shell);
 // 辞書の作り直しは、直前の .126 と比べる（土台パックはそのまま引き継ぐ）。
 buildTranslationAssets(path.join(out,'notebook'),version,{previousDirectory:path.join(root,'nanpure/releases','2026.12.10.126','notebook')});
 // ホームと各ページの版差し替え。
 const home=path.join(root,'nanpure/index.html');
 fs.writeFileSync(home,fs.readFileSync(home,'utf8').replaceAll(oldBase,base).replaceAll(previous,version));
 const changedRootPages=[];
 for(const f of walk(path.join(root,'nanpure')).filter(x=>x.endsWith('.html')&&!x.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase,base).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages.push(path.relative(root,f));}
 }
 const digest=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'),'utf8')),version,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest,baseRelease:previous};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info));
 fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio=path.join(root,'nanpure-audio',version);
 fs.cpSync(path.join(root,'nanpure-audio',previous),audio,{recursive:true});
 const ai=JSON.parse(fs.readFileSync(path.join(audio,'index.json'),'utf8'));
 ai.version=version;
 fs.writeFileSync(path.join(audio,'index.json'),JSON.stringify(ai,null,2)+'\n');
 const touchedFiles=[...walk(out).map(f=>path.relative(root,f)),...changedRootPages,'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files={...prior.files};
 for(const f of touchedFiles)files[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV);
 const keep=new Set([...versions.slice(-10),...pinned]);
 for(const f of Object.keys(files)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep.has(mm[1]))delete files[f];}
 const manifest={...prior,...info,base,files};
 for(const file of Object.keys(manifest.pareasobiNavigation?.sources||{}))manifest.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log('Prepared notebook-fix release',version,Object.keys(files).length,'verified files');
 console.log('Changed root pages:',changedRootPages.join(', '));
}
const dailyUpdateVersion='2026.12.20.128';
if(notes.some(n=>n.version===dailyUpdateVersion)){
 const previous20=notebookFixVersion,oldBase20=`/nanpure/releases/${previous20}/`,base20=`/nanpure/releases/${dailyUpdateVersion}/`;
 const out20=path.join(root,base20),prior20=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior20.version!==previous20)throw Error('Unexpected release before daily update announcement');
 fs.cpSync(path.join(root,oldBase20),out20,{recursive:true});
 for(const file of walk(out20).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase20))fs.writeFileSync(file,text.replaceAll(oldBase20,base20));}
 const shellFile20=path.join(out20,'shell/main.js');let shell20=fs.readFileSync(shellFile20,'utf8');
 const oldMarker20=`var ka="${previous20}",wS=`,marker20=`var ka="${dailyUpdateVersion}",wS=`;
 if(shell20.split(oldMarker20).length!==2)throw Error('Shell version anchor changed (daily update announcement)');
 shell20=shell20.replace(oldMarker20,marker20);const start20=shell20.indexOf(marker20)+marker20.length,end20=shell20.indexOf(';',start20);
 shell20=shell20.slice(0,start20)+JSON.stringify(publicReleases(notes))+shell20.slice(end20);
 if(shell20.split('let p="').length!==2)throw Error('Shell announcement anchor changed (daily update announcement)');
 shell20=shell20.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile20,shell20);
 const home20=path.join(root,'nanpure/index.html');fs.writeFileSync(home20,fs.readFileSync(home20,'utf8').replaceAll(oldBase20,base20).replaceAll(previous20,dailyUpdateVersion));
 const changedRootPages20=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase20,base20).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base20+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages20.push(path.relative(root,f));}
 }
 const digest20=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info20={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest20,baseRelease:previous20};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info20));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio20=path.join(root,'nanpure-audio',dailyUpdateVersion);fs.cpSync(path.join(root,'nanpure-audio',previous20),audio20,{recursive:true});
 const ai20=JSON.parse(fs.readFileSync(path.join(audio20,'index.json')));ai20.version=dailyUpdateVersion;fs.writeFileSync(path.join(audio20,'index.json'),JSON.stringify(ai20,null,2)+'\n');
 const touchedFiles20=[...walk(out20).map(f=>path.relative(root,f)),...changedRootPages20,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files20={...prior20.files};
 for(const f of touchedFiles20)files20[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned20=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV20=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions20=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV20);
 const keep20=new Set([...versions20.slice(-10),...pinned20]);
 for(const f of Object.keys(files20)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep20.has(mm[1]))delete files20[f];}
 const manifest20={...prior20,...info20,base:base20,files:files20};
 for(const file of Object.keys(manifest20.pareasobiNavigation?.sources||{}))manifest20.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest20,null,2)+'\n');
 console.log('Prepared daily update announcement release',dailyUpdateVersion,Object.keys(files20).length,'verified files');
 console.log('Changed root pages:',changedRootPages20.join(', '));
}
const dailyUpdateVersion21='2026.12.21.129';
if(notes.some(n=>n.version===dailyUpdateVersion21)){
 const previous21=dailyUpdateVersion,oldBase21=`/nanpure/releases/${previous21}/`,base21=`/nanpure/releases/${dailyUpdateVersion21}/`;
 const out21=path.join(root,base21),prior21=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior21.version!==previous21)throw Error('Unexpected release before 2026-12-21 daily update announcement');
 fs.cpSync(path.join(root,oldBase21),out21,{recursive:true});
 for(const file of walk(out21).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase21))fs.writeFileSync(file,text.replaceAll(oldBase21,base21));}
 const shellFile21=path.join(out21,'shell/main.js');let shell21=fs.readFileSync(shellFile21,'utf8');
 const oldMarker21=`var ka="${previous21}",wS=`,marker21=`var ka="${dailyUpdateVersion21}",wS=`;
 if(shell21.split(oldMarker21).length!==2)throw Error('Shell version anchor changed (2026-12-21 daily update announcement)');
 shell21=shell21.replace(oldMarker21,marker21);const start21=shell21.indexOf(marker21)+marker21.length,end21=shell21.indexOf(';',start21);
 shell21=shell21.slice(0,start21)+JSON.stringify(publicReleases(notes))+shell21.slice(end21);
 if(shell21.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2026-12-21 daily update announcement)');
 shell21=shell21.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile21,shell21);
 const home21=path.join(root,'nanpure/index.html');fs.writeFileSync(home21,fs.readFileSync(home21,'utf8').replaceAll(oldBase21,base21).replaceAll(previous21,dailyUpdateVersion21));
 const changedRootPages21=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase21,base21).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base21+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages21.push(path.relative(root,f));}
 }
 const digest21=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info21={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion21,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest21,baseRelease:previous21};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info21));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion21}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion21,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio21=path.join(root,'nanpure-audio',dailyUpdateVersion21);fs.cpSync(path.join(root,'nanpure-audio',previous21),audio21,{recursive:true});
 const ai21=JSON.parse(fs.readFileSync(path.join(audio21,'index.json')));ai21.version=dailyUpdateVersion21;fs.writeFileSync(path.join(audio21,'index.json'),JSON.stringify(ai21,null,2)+'\n');
 const touchedFiles21=[...walk(out21).map(f=>path.relative(root,f)),...changedRootPages21,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files21={...prior21.files};
 for(const f of touchedFiles21)files21[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned21=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV21=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions21=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV21);
 const keep21=new Set([...versions21.slice(-10),...pinned21]);
 for(const f of Object.keys(files21)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep21.has(mm[1]))delete files21[f];}
 const manifest21={...prior21,...info21,base:base21,files:files21};
 for(const file of Object.keys(manifest21.pareasobiNavigation?.sources||{}))manifest21.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest21,null,2)+'\n');
 console.log('Prepared 2026-12-21 daily update announcement release',dailyUpdateVersion21,Object.keys(files21).length,'verified files');
 console.log('Changed root pages:',changedRootPages21.join(', '));
}
const dailyUpdateVersion22a='2026.12.22.130';
if(notes.some(n=>n.version===dailyUpdateVersion22a)){
 const previous22a=dailyUpdateVersion21,oldBase22a=`/nanpure/releases/${previous22a}/`,base22a=`/nanpure/releases/${dailyUpdateVersion22a}/`;
 const out22a=path.join(root,base22a),prior22a=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior22a.version!==previous22a)throw Error('Unexpected release before 2026-12-22 08:00 daily update announcement');
 fs.cpSync(path.join(root,oldBase22a),out22a,{recursive:true});
 for(const file of walk(out22a).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase22a))fs.writeFileSync(file,text.replaceAll(oldBase22a,base22a));}
 const shellFile22a=path.join(out22a,'shell/main.js');let shell22a=fs.readFileSync(shellFile22a,'utf8');
 const oldMarker22a=`var ka="${previous22a}",wS=`,marker22a=`var ka="${dailyUpdateVersion22a}",wS=`;
 if(shell22a.split(oldMarker22a).length!==2)throw Error('Shell version anchor changed (2026-12-22 08:00 daily update announcement)');
 shell22a=shell22a.replace(oldMarker22a,marker22a);const start22a=shell22a.indexOf(marker22a)+marker22a.length,end22a=shell22a.indexOf(';',start22a);
 shell22a=shell22a.slice(0,start22a)+JSON.stringify(publicReleases(notes))+shell22a.slice(end22a);
 if(shell22a.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2026-12-22 08:00 daily update announcement)');
 shell22a=shell22a.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile22a,shell22a);
 const home22a=path.join(root,'nanpure/index.html');fs.writeFileSync(home22a,fs.readFileSync(home22a,'utf8').replaceAll(oldBase22a,base22a).replaceAll(previous22a,dailyUpdateVersion22a));
 const changedRootPages22a=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase22a,base22a).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base22a+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages22a.push(path.relative(root,f));}
 }
 const digest22a=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info22a={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion22a,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest22a,baseRelease:previous22a};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info22a));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion22a}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion22a,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio22a=path.join(root,'nanpure-audio',dailyUpdateVersion22a);fs.cpSync(path.join(root,'nanpure-audio',previous22a),audio22a,{recursive:true});
 const ai22a=JSON.parse(fs.readFileSync(path.join(audio22a,'index.json')));ai22a.version=dailyUpdateVersion22a;fs.writeFileSync(path.join(audio22a,'index.json'),JSON.stringify(ai22a,null,2)+'\n');
 const touchedFiles22a=[...walk(out22a).map(f=>path.relative(root,f)),...changedRootPages22a,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files22a={...prior22a.files};
 for(const f of touchedFiles22a)files22a[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned22a=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV22a=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions22a=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV22a);
 const keep22a=new Set([...versions22a.slice(-10),...pinned22a]);
 for(const f of Object.keys(files22a)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep22a.has(mm[1]))delete files22a[f];}
 const manifest22a={...prior22a,...info22a,base:base22a,files:files22a};
 for(const file of Object.keys(manifest22a.pareasobiNavigation?.sources||{}))manifest22a.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest22a,null,2)+'\n');
 console.log('Prepared 2026-12-22 08:00 daily update announcement release',dailyUpdateVersion22a,Object.keys(files22a).length,'verified files');
 console.log('Changed root pages:',changedRootPages22a.join(', '));
}
const dailyUpdateVersion22b='2026.12.22.131';
if(notes.some(n=>n.version===dailyUpdateVersion22b)){
 const previous22b=dailyUpdateVersion22a,oldBase22b=`/nanpure/releases/${previous22b}/`,base22b=`/nanpure/releases/${dailyUpdateVersion22b}/`;
 const out22b=path.join(root,base22b),prior22b=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior22b.version!==previous22b)throw Error('Unexpected release before 2026-12-22 18:00 daily update announcement');
 fs.cpSync(path.join(root,oldBase22b),out22b,{recursive:true});
 for(const file of walk(out22b).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase22b))fs.writeFileSync(file,text.replaceAll(oldBase22b,base22b));}
 const shellFile22b=path.join(out22b,'shell/main.js');let shell22b=fs.readFileSync(shellFile22b,'utf8');
 const oldMarker22b=`var ka="${previous22b}",wS=`,marker22b=`var ka="${dailyUpdateVersion22b}",wS=`;
 if(shell22b.split(oldMarker22b).length!==2)throw Error('Shell version anchor changed (2026-12-22 18:00 daily update announcement)');
 shell22b=shell22b.replace(oldMarker22b,marker22b);const start22b=shell22b.indexOf(marker22b)+marker22b.length,end22b=shell22b.indexOf(';',start22b);
 shell22b=shell22b.slice(0,start22b)+JSON.stringify(publicReleases(notes))+shell22b.slice(end22b);
 if(shell22b.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2026-12-22 18:00 daily update announcement)');
 shell22b=shell22b.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile22b,shell22b);
 const home22b=path.join(root,'nanpure/index.html');fs.writeFileSync(home22b,fs.readFileSync(home22b,'utf8').replaceAll(oldBase22b,base22b).replaceAll(previous22b,dailyUpdateVersion22b));
 const changedRootPages22b=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase22b,base22b).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base22b+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages22b.push(path.relative(root,f));}
 }
 const digest22b=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info22b={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion22b,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest22b,baseRelease:previous22b};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info22b));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion22b}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion22b,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio22b=path.join(root,'nanpure-audio',dailyUpdateVersion22b);fs.cpSync(path.join(root,'nanpure-audio',previous22b),audio22b,{recursive:true});
 const ai22b=JSON.parse(fs.readFileSync(path.join(audio22b,'index.json')));ai22b.version=dailyUpdateVersion22b;fs.writeFileSync(path.join(audio22b,'index.json'),JSON.stringify(ai22b,null,2)+'\n');
 const touchedFiles22b=[...walk(out22b).map(f=>path.relative(root,f)),...changedRootPages22b,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files22b={...prior22b.files};
 for(const f of touchedFiles22b)files22b[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned22b=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV22b=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions22b=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV22b);
 const keep22b=new Set([...versions22b.slice(-10),...pinned22b]);
 for(const f of Object.keys(files22b)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep22b.has(mm[1]))delete files22b[f];}
 const manifest22b={...prior22b,...info22b,base:base22b,files:files22b};
 for(const file of Object.keys(manifest22b.pareasobiNavigation?.sources||{}))manifest22b.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest22b,null,2)+'\n');
 console.log('Prepared 2026-12-22 18:00 daily update announcement release',dailyUpdateVersion22b,Object.keys(files22b).length,'verified files');
 console.log('Changed root pages:',changedRootPages22b.join(', '));
}
const dailyUpdateVersion22c='2026.12.22.132';
if(notes.some(n=>n.version===dailyUpdateVersion22c)){
 const previous22c=dailyUpdateVersion22b,oldBase22c=`/nanpure/releases/${previous22c}/`,base22c=`/nanpure/releases/${dailyUpdateVersion22c}/`;
 const out22c=path.join(root,base22c),prior22c=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior22c.version!==previous22c)throw Error('Unexpected release before 2026-12-22 21:00 daily update announcement');
 fs.cpSync(path.join(root,oldBase22c),out22c,{recursive:true});
 for(const file of walk(out22c).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase22c))fs.writeFileSync(file,text.replaceAll(oldBase22c,base22c));}
 const shellFile22c=path.join(out22c,'shell/main.js');let shell22c=fs.readFileSync(shellFile22c,'utf8');
 const oldMarker22c=`var ka="${previous22c}",wS=`,marker22c=`var ka="${dailyUpdateVersion22c}",wS=`;
 if(shell22c.split(oldMarker22c).length!==2)throw Error('Shell version anchor changed (2026-12-22 21:00 daily update announcement)');
 shell22c=shell22c.replace(oldMarker22c,marker22c);const start22c=shell22c.indexOf(marker22c)+marker22c.length,end22c=shell22c.indexOf(';',start22c);
 shell22c=shell22c.slice(0,start22c)+JSON.stringify(publicReleases(notes))+shell22c.slice(end22c);
 if(shell22c.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2026-12-22 21:00 daily update announcement)');
 shell22c=shell22c.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile22c,shell22c);
 const home22c=path.join(root,'nanpure/index.html');fs.writeFileSync(home22c,fs.readFileSync(home22c,'utf8').replaceAll(oldBase22c,base22c).replaceAll(previous22c,dailyUpdateVersion22c));
 const changedRootPages22c=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase22c,base22c).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base22c+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages22c.push(path.relative(root,f));}
 }
 const digest22c=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info22c={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion22c,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest22c,baseRelease:previous22c};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info22c));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion22c}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion22c,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio22c=path.join(root,'nanpure-audio',dailyUpdateVersion22c);fs.cpSync(path.join(root,'nanpure-audio',previous22c),audio22c,{recursive:true});
 const ai22c=JSON.parse(fs.readFileSync(path.join(audio22c,'index.json')));ai22c.version=dailyUpdateVersion22c;fs.writeFileSync(path.join(audio22c,'index.json'),JSON.stringify(ai22c,null,2)+'\n');
 const touchedFiles22c=[...walk(out22c).map(f=>path.relative(root,f)),...changedRootPages22c,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files22c={...prior22c.files};
 for(const f of touchedFiles22c)files22c[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned22c=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV22c=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions22c=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV22c);
 const keep22c=new Set([...versions22c.slice(-10),...pinned22c]);
 for(const f of Object.keys(files22c)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep22c.has(mm[1]))delete files22c[f];}
 const manifest22c={...prior22c,...info22c,base:base22c,files:files22c};
 for(const file of Object.keys(manifest22c.pareasobiNavigation?.sources||{}))manifest22c.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest22c,null,2)+'\n');
 console.log('Prepared 2026-12-22 21:00 daily update announcement release',dailyUpdateVersion22c,Object.keys(files22c).length,'verified files');
 console.log('Changed root pages:',changedRootPages22c.join(', '));
}
const dailyUpdateVersion23a='2026.12.23.133';
if(notes.some(n=>n.version===dailyUpdateVersion23a)){
 const previous23a=dailyUpdateVersion22c,oldBase23a=`/nanpure/releases/${previous23a}/`,base23a=`/nanpure/releases/${dailyUpdateVersion23a}/`;
 const out23a=path.join(root,base23a),prior23a=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior23a.version!==previous23a)throw Error('Unexpected release before 2026-12-23 12:00 daily update announcement');
 fs.cpSync(path.join(root,oldBase23a),out23a,{recursive:true});
 for(const file of walk(out23a).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase23a))fs.writeFileSync(file,text.replaceAll(oldBase23a,base23a));}
 const shellFile23a=path.join(out23a,'shell/main.js');let shell23a=fs.readFileSync(shellFile23a,'utf8');
 const oldMarker23a=`var ka="${previous23a}",wS=`,marker23a=`var ka="${dailyUpdateVersion23a}",wS=`;
 if(shell23a.split(oldMarker23a).length!==2)throw Error('Shell version anchor changed (2026-12-23 12:00 daily update announcement)');
 shell23a=shell23a.replace(oldMarker23a,marker23a);const start23a=shell23a.indexOf(marker23a)+marker23a.length,end23a=shell23a.indexOf(';',start23a);
 shell23a=shell23a.slice(0,start23a)+JSON.stringify(publicReleases(notes))+shell23a.slice(end23a);
 if(shell23a.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2026-12-23 12:00 daily update announcement)');
 shell23a=shell23a.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile23a,shell23a);
 const home23a=path.join(root,'nanpure/index.html');fs.writeFileSync(home23a,fs.readFileSync(home23a,'utf8').replaceAll(oldBase23a,base23a).replaceAll(previous23a,dailyUpdateVersion23a));
 const changedRootPages23a=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase23a,base23a).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base23a+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages23a.push(path.relative(root,f));}
 }
 const digest23a=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info23a={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion23a,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest23a,baseRelease:previous23a};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info23a));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion23a}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion23a,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio23a=path.join(root,'nanpure-audio',dailyUpdateVersion23a);fs.cpSync(path.join(root,'nanpure-audio',previous23a),audio23a,{recursive:true});
 const ai23a=JSON.parse(fs.readFileSync(path.join(audio23a,'index.json')));ai23a.version=dailyUpdateVersion23a;fs.writeFileSync(path.join(audio23a,'index.json'),JSON.stringify(ai23a,null,2)+'\n');
 const touchedFiles23a=[...walk(out23a).map(f=>path.relative(root,f)),...changedRootPages23a,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files23a={...prior23a.files};
 for(const f of touchedFiles23a)files23a[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned23a=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV23a=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions23a=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV23a);
 const keep23a=new Set([...versions23a.slice(-10),...pinned23a]);
 for(const f of Object.keys(files23a)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep23a.has(mm[1]))delete files23a[f];}
 const manifest23a={...prior23a,...info23a,base:base23a,files:files23a};
 for(const file of Object.keys(manifest23a.pareasobiNavigation?.sources||{}))manifest23a.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest23a,null,2)+'\n');
 console.log('Prepared 2026-12-23 12:00 daily update announcement release',dailyUpdateVersion23a,Object.keys(files23a).length,'verified files');
 console.log('Changed root pages:',changedRootPages23a.join(', '));
}
const dailyUpdateVersion31a='2026.12.31.134';
if(notes.some(n=>n.version===dailyUpdateVersion31a)){
 const previous31a=dailyUpdateVersion23a,oldBase31a=`/nanpure/releases/${previous31a}/`,base31a=`/nanpure/releases/${dailyUpdateVersion31a}/`;
 const out31a=path.join(root,base31a),prior31a=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior31a.version!==previous31a)throw Error('Unexpected release before 2026-12-31 daily update announcement');
 fs.cpSync(path.join(root,oldBase31a),out31a,{recursive:true});
 for(const file of walk(out31a).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase31a))fs.writeFileSync(file,text.replaceAll(oldBase31a,base31a));}
 const shellFile31a=path.join(out31a,'shell/main.js');let shell31a=fs.readFileSync(shellFile31a,'utf8');
 const oldMarker31a=`var ka="${previous31a}",wS=`,marker31a=`var ka="${dailyUpdateVersion31a}",wS=`;
 if(shell31a.split(oldMarker31a).length!==2)throw Error('Shell version anchor changed (2026-12-31 daily update announcement)');
 shell31a=shell31a.replace(oldMarker31a,marker31a);const start31a=shell31a.indexOf(marker31a)+marker31a.length,end31a=shell31a.indexOf(';',start31a);
 shell31a=shell31a.slice(0,start31a)+JSON.stringify(publicReleases(notes))+shell31a.slice(end31a);
 if(shell31a.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2026-12-31 daily update announcement)');
 shell31a=shell31a.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile31a,shell31a);
 const home31a=path.join(root,'nanpure/index.html');fs.writeFileSync(home31a,fs.readFileSync(home31a,'utf8').replaceAll(oldBase31a,base31a).replaceAll(previous31a,dailyUpdateVersion31a));
 const changedRootPages31a=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase31a,base31a).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base31a+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages31a.push(path.relative(root,f));}
 }
 const digest31a=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info31a={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion31a,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest31a,baseRelease:previous31a};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info31a));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion31a}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion31a,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio31a=path.join(root,'nanpure-audio',dailyUpdateVersion31a);fs.cpSync(path.join(root,'nanpure-audio',previous31a),audio31a,{recursive:true});
 const ai31a=JSON.parse(fs.readFileSync(path.join(audio31a,'index.json')));ai31a.version=dailyUpdateVersion31a;fs.writeFileSync(path.join(audio31a,'index.json'),JSON.stringify(ai31a,null,2)+'\n');
 const touchedFiles31a=[...walk(out31a).map(f=>path.relative(root,f)),...changedRootPages31a,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files31a={...prior31a.files};
 for(const f of touchedFiles31a)files31a[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned31a=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV31a=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions31a=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV31a);
 const keep31a=new Set([...versions31a.slice(-10),...pinned31a]);
 for(const f of Object.keys(files31a)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep31a.has(mm[1]))delete files31a[f];}
 const manifest31a={...prior31a,...info31a,base:base31a,files:files31a};
 for(const file of Object.keys(manifest31a.pareasobiNavigation?.sources||{}))manifest31a.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest31a,null,2)+'\n');
 console.log('Prepared 2026-12-31 daily update announcement release',dailyUpdateVersion31a,Object.keys(files31a).length,'verified files');
 console.log('Changed root pages:',changedRootPages31a.join(', '));
}
const dailyUpdateVersion27a='2027.01.01.135';
if(notes.some(n=>n.version===dailyUpdateVersion27a)){
 const previous27a=dailyUpdateVersion31a,oldBase27a=`/nanpure/releases/${previous27a}/`,base27a=`/nanpure/releases/${dailyUpdateVersion27a}/`;
 const out27a=path.join(root,base27a),prior27a=JSON.parse(fs.readFileSync(path.join(root,'nanpure/release-manifest.json')));
 if(prior27a.version!==previous27a)throw Error('Unexpected release before 2027-01-01 daily update announcement');
 fs.cpSync(path.join(root,oldBase27a),out27a,{recursive:true});
 for(const file of walk(out27a).filter(f=>/\.(html|js|css)$/.test(f))){const text=fs.readFileSync(file,'utf8');if(text.includes(oldBase27a))fs.writeFileSync(file,text.replaceAll(oldBase27a,base27a));}
 const shellFile27a=path.join(out27a,'shell/main.js');let shell27a=fs.readFileSync(shellFile27a,'utf8');
 const oldMarker27a=`var ka="${previous27a}",wS=`,marker27a=`var ka="${dailyUpdateVersion27a}",wS=`;
 if(shell27a.split(oldMarker27a).length!==2)throw Error('Shell version anchor changed (2027-01-01 daily update announcement)');
 shell27a=shell27a.replace(oldMarker27a,marker27a);const start27a=shell27a.indexOf(marker27a)+marker27a.length,end27a=shell27a.indexOf(';',start27a);
 shell27a=shell27a.slice(0,start27a)+JSON.stringify(publicReleases(notes))+shell27a.slice(end27a);
 if(shell27a.split('let p="').length!==2)throw Error('Shell announcement anchor changed (2027-01-01 daily update announcement)');
 shell27a=shell27a.replace(/let p="[^"]+"/,'let p="'+announcementVersion(notes)+'"');
 fs.writeFileSync(shellFile27a,shell27a);
 const home27a=path.join(root,'nanpure/index.html');fs.writeFileSync(home27a,fs.readFileSync(home27a,'utf8').replaceAll(oldBase27a,base27a).replaceAll(previous27a,dailyUpdateVersion27a));
 const changedRootPages27a=[];
 for(const f of walk(path.join(root,'nanpure')).filter(f=>f.endsWith('.html')&&!f.includes('/releases/'))){
  const s=fs.readFileSync(f,'utf8');
  const v=s.replaceAll(oldBase27a,base27a).replace(/\/nanpure\/releases\/\d{4}\.\d{2}\.\d{2}\.\d+\/site-theme\.js/g,base27a+'site-theme.js');
  if(v!==s){fs.writeFileSync(f,v);changedRootPages27a.push(path.relative(root,f));}
 }
 const digest27a=hash(walk(overrides).sort().map(f=>path.relative(overrides,f)+'\0'+fs.readFileSync(f)).join('\0'));
 const info27a={...JSON.parse(fs.readFileSync(path.join(root,'nanpure/version.json'))),version:dailyUpdateVersion27a,announcementVersion:announcementVersion(notes),clientOverridesSha256:digest27a,baseRelease:previous27a};
 fs.writeFileSync(path.join(root,'nanpure/version.json'),JSON.stringify(info27a));fs.writeFileSync(path.join(root,'nanpure-version.json'),JSON.stringify({version:dailyUpdateVersion27a}));
 fs.writeFileSync(path.join(root,'nanpure/releases.json'),JSON.stringify({version:dailyUpdateVersion27a,announcementVersion:announcementVersion(notes),releases:publicReleases(notes)},null,2)+'\n');
 const audio27a=path.join(root,'nanpure-audio',dailyUpdateVersion27a);fs.cpSync(path.join(root,'nanpure-audio',previous27a),audio27a,{recursive:true});
 const ai27a=JSON.parse(fs.readFileSync(path.join(audio27a,'index.json')));ai27a.version=dailyUpdateVersion27a;fs.writeFileSync(path.join(audio27a,'index.json'),JSON.stringify(ai27a,null,2)+'\n');
 const touchedFiles27a=[...walk(out27a).map(f=>path.relative(root,f)),...changedRootPages27a,
  'nanpure/index.html','nanpure/version.json','nanpure-version.json','nanpure/releases.json','nanpure/guide/index.html'];
 const files27a={...prior27a.files};
 for(const f of touchedFiles27a)files27a[f]=hash(fs.readFileSync(path.join(root,f)));
 const pinned27a=new Set(['2026.10.23.43','2026.10.23.44','2026.10.27.62','2026.10.27.65','2026.11.01.72','2026.11.02.83','2026.11.03.85']);
 const cmpV27a=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return d;}return 0;};
 const versions27a=fs.readdirSync(path.join(root,'nanpure/releases'),{withFileTypes:true}).filter(e=>e.isDirectory()&&/^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(e.name)).map(e=>e.name).sort(cmpV27a);
 const keep27a=new Set([...versions27a.slice(-10),...pinned27a]);
 for(const f of Object.keys(files27a)){const mm=f.match(/^nanpure\/releases\/(\d{4}\.\d{2}\.\d{2}\.\d+)\//);if(mm&&!keep27a.has(mm[1]))delete files27a[f];}
 const manifest27a={...prior27a,...info27a,base:base27a,files:files27a};
 for(const file of Object.keys(manifest27a.pareasobiNavigation?.sources||{}))manifest27a.pareasobiNavigation.sources[file]=hash(fs.readFileSync(path.join(root,file)));
 fs.writeFileSync(path.join(root,'nanpure/release-manifest.json'),JSON.stringify(manifest27a,null,2)+'\n');
 console.log('Prepared 2027-01-01 daily update announcement release',dailyUpdateVersion27a,Object.keys(files27a).length,'verified files');
 console.log('Changed root pages:',changedRootPages27a.join(', '));
}
