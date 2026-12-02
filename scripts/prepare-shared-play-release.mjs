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
import {publicReleases,announcementVersion} from './public-release-policy.mjs';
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
