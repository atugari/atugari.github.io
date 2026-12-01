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
