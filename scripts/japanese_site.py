"""Prepare the Japanese public edition of the assembled site.

Source translations stay in the repository. Only the Pages artifact changes.
Retired language pages are absent from the artifact and use the shared 404.
"""
from pathlib import Path
import json
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from urllib.robotparser import RobotFileParser
from pick_lessons import publish, LESSONS, DAY, BASE

NS='http://www.sitemaps.org/schemas/sitemap/0.9'
ET.register_namespace('',NS)
LOCALES=set(json.loads(Path(__file__).with_name('locale-labels.json').read_text(encoding='utf-8')))-{'ja'}

def target(path):
    items=path.strip('/').split('/')
    if items[0] in LOCALES and (len(items)==1 or items[1:] in (['reversi'],['morris'])):
        return '/' if len(items)==1 else '/'+items[1]+'/'
    if len(items)==2 and items[0]=='nanpure' and items[1] in LOCALES:
        return '/nanpure/'

def single(html,old,new):
    if html.count(old)!=1: raise ValueError(f'Expected one {old[:60]}')
    return html.replace(old,new,1)

def prepare(path,s):
    s=re.sub(r'<link\b(?=[^>]*\bhreflang=)[^>]*>', '', s,flags=re.I)
    s=re.sub(r'"inLanguage"\s*:\s*\[[^\]]*\]', '"inLanguage":"ja"', s)
    s=re.sub(r'<nav class="language-directory".*?</nav>', '',s,flags=re.S)
    if path=='index.html':
        s=re.sub(r'<a href="#languages"[^>]*>.*?</a>|<details id="languages".*?</details>', '',s,flags=re.S)
        s=s.replace("if (location.hash === '#languages') document.getElementById('languages').open = true;","")
    if path in ('morris/index.html','mahjong/index.html'):
        s=s.replace('src="/assets/pare-board-language.js"','src="/assets/pare-board-language.js?v=jp1"')
        s=s.replace('<head>', '<head><script>try{const u=new URL(location.href);if(u.searchParams.has("lang")){u.searchParams.delete("lang");history.replaceState(history.state,"",u)}}catch{}</script>',1)
    if path=='mahjong/index.html':
        s=single(s,'画面の文字は100の言語に切り替えられ、ふりがな表示もできます。','設定でふりがなを表示できます。')
        s=single(s,'var b=(navigator.language||"ja").toLowerCase();','var b="ja";')
        s=s.replace('curLang=d.lang;', 'curLang="ja";')
        s=re.sub(r'<span class="lab" data-i="lang">.*?</select>','<span class="lab">読み方</span><select id="langSel2" hidden disabled style="display:none"></select>',s, count=1,flags=re.S)
        s=re.sub(r'<button [^>]*id="btnToSettings"[^>]*>.*?</button>','<button id="btnToSettings" hidden style="display:none" type="button">設定</button>',s,count=1,flags=re.S)
        s=re.sub(r'var LANGS=\[\[.*?\]\];','var LANGS=[["ja","日本語"]];',s,count=1,flags=re.S)
        s=s.replace('/assets/pare-tables.js"', '/assets/pare-tables.js?v=jp1"')
    if path=='morris/index.html':
        s=single(s,'var langCur=LANG_LIST.includes(savedSettings.lang) ? savedSettings.lang : detectLang();','var langCur="ja";')
        s=re.sub('<label class="lang-label">.*?</label>', '',s,flags=re.S)
        s=re.sub('<div class="setup-card" style="margin-bottom:22px">\\s*<div class="field"[^>]*><span data-i18n="language">.*?</select>\\s*</div>\\s*</div>', '',s,count=1,flags=re.S)
        s=s.replace('20言語、お問い合わせ','お問い合わせ')
    if path=='reversi/index.html':
        s=re.sub(r'<details class="game-languages".*?</details>','',s,flags=re.S)
        s=s.replace('ゲーム内では、画面上部の「言語」から日本語を含む20言語を選べます。対戦中は設定から切り替えられます。','')
        s=s.replace('41種類から選べるパズル帳','85作品から選べるパズル帳')
    if path.startswith('nanpure/') or 'notebook/i18n.js' in s or 'reading-tools.js' in s:
        s=re.sub(r'<label class="language-picker".*?</label>', '',s,flags=re.S)
        # Keep furigana and screen-layout options. The Japanese shell also reads the URL on startup.
        s=re.sub(r'<head(\b[^>]*)>',lambda m:m[0]+NP_HEAD,s,count=1,flags=re.I)
    if re.fullmatch(r'(maze-books|puzzles|puzzle-books)/[^/]+/index.html',path) and 'id="undo"' in s:
        if path.startswith('maze-books/'):
            s=single(s,"bindButton('retry',()=>{reset();svg.focus({preventScroll:true});});",
                     "bindButton('retry',()=>{const go=()=>{reset();svg.focus({preventScroll:true})};if(window.pareConfirmMaze)window.pareConfirmMaze(go);else go()});")
        s=single(s,'</body>',PRACTICE+'</body>')
    if path=='koguma-atelier/index.html':
        s=s.replace('game.js?v=20261228g','game.js?v=20261230ja')
        s=single(s,'</body>',WORKSHOP+'<script defer src="/assets/pare-practice.js?v=2"></script></body>')
    if path=='dig-together/index.html':
        s=s.replace('game.js?v=depth1','game.js?v=depth1jp')
        s=s.replace('</head>','<style>dialog .data-info a{display:inline-flex;align-items:center;min-height:40px}header #help{min-width:40px;min-height:40px}</style></head>')
    if path in SHORT_GAMES:
        s=single(s,'src="player.js"','src="player.js?v=jp1"')
    if path=='pudding/index.html':
        s=single(s,'</body>','<script defer src="/assets/pare-practice.js?v=2"></script></body>')
        s=single(s,'</head>',PUDDING+'</head>')
    if path=='hanabi-fever/game.html':
        s=single(s,'</head>',HANABI+'</head>')
    if path=='paledrop/index.html':
        s=single(s,'</head>','<style>button.square{min-width:40px;min-height:40px}</style></head>')
    if path=='index.html':
        s=grades(s)
    return s

PRACTICE='<link rel="stylesheet" href="/assets/pare-practice.css"><script defer src="/assets/pare-practice.js?v=2"></script>'
WORKSHOP="""<style>
.shop>footer{gap:clamp(4px,1.6vw,12px);width:100%;justify-content:center}
.shop>footer pare-controls{margin:0}
@media(max-width:370px){
 .shop>footer button[data-act=album]{font-size:13px;padding-inline:6px;gap:4px}
 .shop>footer [data-icon=album]{display:none}
}
@media(max-height:475px) and (min-aspect-ratio:82/100){
 .shop{width:min(96vw,740px);grid-template-columns:minmax(0,27%) minmax(0,73%);grid-template-rows:61px minmax(0,1fr) 52px}
 .shop .sign{margin:0;position:relative;filter:none;max-width:96%}
 .shop .sign h1{font-size:clamp(12px,2.3vw,17px);padding:6px;gap:3px;line-height:1.12;white-space:normal;text-align:center}
 .shop .sign h1 b{display:block}
 #shelfTabs button{min-height:44px}
 #shelf{--fr:8px}
 #shelfTabs{z-index:2}
 #shelfTabs button{font-size:clamp(9px,1.65vw,12px)}
}
@media(max-width:570px) and (orientation:landscape){.shop #bear{display:none}}
</style>"""
PUDDING="""<style>
main footer{align-items:center;gap:7px}main footer pare-controls{margin:0}main nav button,main .tray button{min-height:40px;touch-action:manipulation}

@media(orientation:portrait){main #scene{height:min(60dvh,113cqw,calc(100dvh - 226px))}}
@media(orientation:landscape) and (max-height:350px){main footer{align-items:center;gap:7px}main footer pare-controls{margin:0}main nav button,main .tray button{min-height:36px}}
dialog .data-info a{display:inline-flex;align-items:center;min-height:40px}
</style>"""
HANABI="""<style>
#sky #tools button.circle,dialog button.circle{min-height:40px;min-width:40px;touch-action:manipulation}
@media(max-width:385px){#sky #brand{font-size:14px;gap:2px}#sky #brand svg{display:none}#sky #tools{gap:3px}}
@media(max-width:350px){#sky #brand{font-size:13px}}
</style>"""
def grades(s):
    for name,ja in [('Easy','初級'),('Normal','中級'),('Hard','上級'),('Expert','達人'),('Master','名人')]:
        s=re.sub(r'(?<![a-zA-Z])'+name+r'(?![a-zA-Z])',ja,s)
    return s.replace('lang="en" class="grade"','lang="ja" class="grade"')

NP_HEAD="""<style>.np-reading-language,.language-picker,#np-language-open,#np-language-dialog,#np-language-bar,[data-workspace-language]{display:none!important}</style>
<script>(()=>{try{let u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.delete('lang');history.replaceState(history.state,'',u)}}catch{}})()</script>"""

def nanpure(root):
    for directory in (root/'nanpure/releases').iterdir():
        runtime=directory/'notebook/i18n.js'
        if not runtime.exists():continue
        s=runtime.read_text(encoding='utf-8')
        # Prevent browser settings and imported language preferences from overriding ja.
        s,n=re.subn(r'const language = value => \{.*?\n  \};', "const language = () => 'ja';",s, count=1,flags=re.S)
        if not n: raise ValueError('Review translation runtime '+str(runtime))
        runtime.write_text(s,encoding='utf-8')
        shell=directory/'shell/main.js'
        if shell.exists():
            original=shell.read_text(encoding='utf-8')
            # Keep the original preference available for backups. Read only the Japanese UI.
            shell.write_text(original.replace('Ei="nanpure-language-v1"', 'Ei="np-ja-display-v1"').replace('var Jc=aS,tS=', 'var Jc={ja:aS.ja},tS='),encoding='utf-8')

SHORT_GAMES=['puzzles/'+k+'/index.html' for k in ('battleship','word-search','peg-solitaire','parking-escape','pipes','tents-and-trees')]

def actions(root):
    # The original shared player had undo but no way to reset just this puzzle.
    for path in SHORT_GAMES:
        file=(root/path).with_name('player.js')
        s=file.read_text(encoding='utf-8')
        m=re.search(r"n=p.size;state=(g.game==='pipes'.*?);found=\[\];history=",s)
        if not m:raise ValueError('Review initial board in '+path)
        s=s.replace(m[0],"n=p.size;state=startingBoard();found=[];history=",1)
        s+="\nfunction startingBoard(){return "+m[1]+"}\n"
        s+="""{
 const retry=document.createElement('button');
 retry.type='button';retry.id='reset';retry.textContent='やり直す';
 $('check').after(retry);
 retry.onclick=()=>{
   if(!g || answerView)return;
   remember();state=startingBoard();selected=null;found=[];save();draw();
   $('status').textContent='最初の状態に戻しました';
 };
}"""
        file.write_text(s,encoding='utf-8')
    file=root/'dig-together/game.js'
    s=file.read_text(encoding='utf-8')
    s=single(s,"!state&&!e.target.closest('a,#link')","!state&&!e.target.closest('a,#link,#help')")
    s=single(s,"$('#help').onclick=()=>{if(state)help()}", """$('#help').onclick=()=>{
 if(state)return help();
 modal('あそびかた','<p>鉱山に接続したら、上の列の岩を押して掘り始めます。押し続けると連続で掘れます。</p><p>集めたお金で工房のつるはしを強くしたり、自動ドリルを買ったりできます。</p><p>接続が切れたときは、この画面を閉じて右上の「再接続」を押してください。</p>');
}""")
    file.write_text(s,encoding='utf-8')

def build(root):
    if root.name!='_site': raise ValueError('Use only the assembled Pages directory')
    publish(root)
    board=root/'assets/pare-board-language.js'
    board.write_text("""function pareInitialLanguage(){return 'ja'}
function pareUpdateLanguage(){}
document.addEventListener('DOMContentLoaded',()=>{
 const el=id=>document.getElementById(id);
 if(el('btnStart')&&el('scr-settings')){
   el('btnStart').textContent='対戦する（ルール設定へ）';
   for(const id of ['btnBackHome','btnBackHome2'])if(el(id))el(id).textContent='← 対戦人数の選択に戻る';
   const note=document.querySelector('.door-note');
   if(note)note.textContent='オンライン対戦は4人打ちの「ふつう」ルールです。空いた席にはCPUが入ります。'
 }
});""",encoding='utf-8')
    tables=root/'assets/pare-tables.js'
    tables.write_text(tables.read_text(encoding='utf-8').replace('言語・ふりがな','ふりがな'),encoding='utf-8')
    workshop=root/'koguma-atelier/game.js'
    workshop.write_text(grades(workshop.read_text(encoding='utf-8')).replace('lang="en"','lang="ja"'),encoding='utf-8')
    actions(root)
    nanpure(root)
    retired={}
    for file in root.rglob('*.html'):
        path=file.relative_to(root).as_posix()
        to=target('/'+path.removesuffix('index.html'))
        if to:
            if not (root/to.strip('/')/'index.html').exists(): raise ValueError(to)
            retired['/'+path.removesuffix('index.html')]=to
            file.unlink()
        else:
            s=file.read_text(encoding='utf-8')
            out=prepare(path,s)
            if out!=s:file.write_text(out,encoding='utf-8')
    from field_guides import enrich
    updated=enrich(root)
    from site_polish import polish
    updated.update(polish(root))
    # Remove only the four discontinued placeholder documents. Keep shared files
    # such as collection/entry.js that are used by the notebook.
    for key in ('collection-test','collection','exhibitions','gallery'):
        file=root/'nanpure'/key/'index.html'
        if file.is_file():
            if 'このページは終了しました' not in file.read_text(encoding='utf-8'):
                raise ValueError('Check for a new notebook page: '+key)
            file.unlink()
        retired['/nanpure/'+key+'/']='/nanpure/'
    for path in sorted(retired,key=len,reverse=True):
        directory=root/path.strip('/')
        if directory.is_dir() and not any(directory.iterdir()):directory.rmdir()
        if (directory/'index.html').exists():raise ValueError(path)
    xml=root/'sitemap.xml'
    doc=ET.parse(xml)
    site=doc.getroot()
    for child in list(site):
        path=urlsplit(child.findtext(f'{{{NS}}}loc')).path
        if path in retired:site.remove(child)
        elif path in updated or path in ('/','/games/','/strategy/','/nanpure/','/mahjong/','/morris/','/reversi/',*['/'+x[0]+'/' for x in LESSONS]):
            stamp=child.find(f'{{{NS}}}lastmod')
            if stamp is not None and (stamp.text or '')<DAY:stamp.text=DAY
    for row in LESSONS:
        node=ET.SubElement(site,f'{{{NS}}}url')
        ET.SubElement(node,f'{{{NS}}}loc').text=BASE+'/strategy/'+row[0]+'/'
        ET.SubElement(node,f'{{{NS}}}lastmod').text=DAY
    robots=RobotFileParser()
    robots.parse((root/'robots.txt').read_text().splitlines())
    seen=set()
    for entry in site:
        url=entry.findtext(f'{{{NS}}}loc')
        path=urlsplit(url).path
        page=root/path[1:]
        if page.is_dir():page=page/'index.html'
        s=page.read_text(encoding='utf-8')
        if url in seen or path in retired or not re.search(r'<html[^>]+lang="ja(?:-JP)?"',s,re.I) or re.search(r'<link\b[^>]*hreflang=',s,re.I) or 'name="robots" content="noindex' in s:raise ValueError('Check Japanese page '+path)
        if not all(robots.can_fetch(ua,url) for ua in ('Google-Display-Ads-Bot','Mediapartners-Google','Googlebot')):raise ValueError(path)
        for link in re.findall(r'<a\b[^>]*\bhref="([^"]*)"',s,flags=re.I):
            p=urlsplit(link)
            if p.netloc in ('','pareasobi.com') and p.path.removesuffix('index.html').rstrip('/')+'/' in retired:raise ValueError(f'Old navigation on {url}: {link}')
        seen.add(url)
    if len(retired)<320:raise ValueError('Incomplete migration')
    ET.indent(doc)
    doc.write(xml,encoding='utf-8',xml_declaration=True)
    print(f'Japanese edition: {len(seen)} pages and {len(retired)} retired paths')
    check_games(root)

def check_games(root):
    """Check catalogue entries, including games added after this release."""
    import os
    import shutil
    import subprocess
    catalogue=(root/'games/index.html').read_text(encoding='utf-8')
    games=re.findall(r'<li\b[^>]*data-alias[^>]*>.*?<a\b[^>]*href="(/[^"]+)"',catalogue,re.S)
    count=re.search(r'(\d+)作品を遊び方で分類',catalogue)
    if not games or (count and int(count[1])!=len(set(games))):
        raise ValueError('Check catalogue count and duplicate games')
    practice=0
    for url in games:
        file=root/urlsplit(url).path[1:]
        if file.is_dir():file=file/'index.html'
        html=file.read_text(encoding='utf-8')
        if not all(item in html for item in ['name="viewport"','name="description"','pare-input.js','lang="ja"']):
            raise ValueError('Check language, description and controls for '+url)
        if url.startswith(('/puzzles/','/maze-books/','/puzzle-books/')) and 'id="undo"' in html:
            if PRACTICE not in html:raise ValueError('Missing play controls on '+url)
            practice+=1
    print(f'Checked {len(games)} game pages, {practice} shared puzzle interfaces')
    if os.getenv('GITHUB_ACTIONS')=='true':
        playwright=Path(os.environ['RUNNER_TEMP'])/'nanpure-browser/node_modules/playwright'
        chrome=shutil.which('google-chrome') or shutil.which('chromium')
        if not chrome or not playwright.exists():raise RuntimeError('Missing browser for Pages checks')
        subprocess.run(['node',str(Path(__file__).with_name('check-game-controls.cjs')),str(root)],
                       env=dict(os.environ,PLAYWRIGHT_MODULE=str(playwright),CHROME_BIN=chrome),check=True)
