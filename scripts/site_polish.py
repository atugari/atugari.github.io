"""Last pass on the Pages build. Leave source archives and player storage untouched."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit, urljoin
from html import escape
from japanese_site import single


def update(file, *pairs):
    text = file.read_text(encoding='utf-8')
    for before, after in pairs:
        text = single(text, before, after)
    file.write_text(text, encoding='utf-8')


def notebook(root):
    folder = root/'nanpure'
    current = json.loads((folder/'version.json').read_text())['version']
    book = folder/'releases'/current/'notebook'
    if not (book/'index.html').exists():
        raise ValueError('Missing current notebook')
    # Shared themes, dictionaries, translations, hint engines etc. are versioned.
    # Retire only the superseded HTML entry points of the notebook.
    old = {f for f in (folder/'releases').glob('*/notebook/*.html')
           if f.parent != book and (book/f.name).is_file()}
    removed = {'/'+f.relative_to(root).as_posix() for f in old}
    for f in old:
        f.unlink()
    # A new dependency must be reviewed before retiring a document.
    for f in [*root.rglob('*.html'), *book.glob('*.js'), *(book.parent/'shell').glob('*.js')]:
        text = f.read_text(encoding='utf-8')
        if 'releases/' in text:
            for path in re.findall(r'/nanpure/releases/[.0-9]+/notebook/[a-z-]+\.html',text):
                if path in removed:
                    raise ValueError(f'{f} still needs {path}')
    for f in book.glob('*.html'):
        if 'name="robots" content="noindex' not in f.read_text(encoding='utf-8'):
            update(f, ('<head>','<head><meta name="robots" content="noindex, follow">'))
    print('Superseded notebook pages removed:',len(removed), 'current:',current)
    notice='問題の生成・保存だけ利用できます。プレイは準備中です。'
    intro='3×3なら1から9を一度ずつ使います。どの列も合計は15。たとえば8と1がある列には、15から9を引いた6が入ります。問題を作って下の一覧から開き、空白を押して解いてみましょう。'
    f=book/'magic-square.html'
    text=f.read_text(encoding='utf-8')
    oldbox=re.search(r'<section class="magic-play"><button[^>]*data-magic-play[^>]*>.*?</section>',text)[0]
    update(f, (oldbox,''), (notice,intro),('src="magic-square-ui.js"','src="magic-square-ui.js?v=solve1"'),
           ('</head>','<link rel="stylesheet" href="/assets/magic-play.css"><script src="/assets/magic-play.js"></script></head>'))
    update(book/'magic-square-ui.js', ('detail.append(preview);','detail.append(preview); w.mountMagicPlay(preview,p);'))
    app=book/'app.js'
    s=app.read_text(encoding='utf-8')
    blocked=re.search(r'<button class="choice" disabled aria-disabled="true"><span class="text"><strong>イラストロジック帳を開く</strong>.*?</button><button class="choice" data-future="magic-square"[^>]*>.*?</button>',s)[0]
    update(app,(notice,'問題を作って保存し、空白を埋めて答え合わせ'),
           (blocked,'''\x27+We("まほうじん帳を開く","3×3・4×4・5×5の問題を作って解く","magic-generator")+\x27'''))
    for name in ('app.js','prototype.js','tenbin-ui.js'):
        path=book/name
        text=path.read_text(encoding='utf-8').replace('試作&製作中','いろいろなパズル').replace('作っている途中のパズルも、ここで遊べます。','漢字、数字、記号から好きな問題を選べます。').replace('試作3問。難易度は未評価です。','練習問題は3問です。').replace('問題を作って保存し、頭の中や紙で考えられます。','空白に数字を入れ、答え合わせまでできます。')
        path.write_text(text,encoding='utf-8')
    update(book/'index.html', ('src="prototype.js"','src="prototype.js?v=solve1"'))
    update(book/'tenbin.html', ('src="tenbin-ui.js"','src="tenbin-ui.js?v=solve1"'))
    update(book/'boot.js',('e.src="app.js"','e.src="app.js?v=solve1"'))
    update(book/'index.html',('src="boot.js"','src="boot.js?v=solve1"'))


def polish(root):
    if root.name!='_site':
        raise ValueError('Only run on assembled Pages')
    notebook(root)
    changed={'/nanpure/'}
    pages(root)
    reports(root)
    changed.update({'/guide.html','/about.html','/faq.html','/terms.html','/privacy.html','/reversi/','/contact.html','/pudding/'})
    version=json.loads((root/'nanpure/version.json').read_text())['version']
    magic=f'/nanpure/releases/{version}/notebook/magic-square.html'
    update(root/'game-quiz/about.html', ('自動アクセスを制限しているサイトでは、点検できなくてもブラウザからは読める場合があります。','点検で応答を確認できない資料は、別途調べた結果に応じてリンクを休止し、資料名と該当箇所を掲載します。外部サイトが点検を制限している場合もあります。リンクを休止した資料には「資料について連絡」から情報をお寄せください。'))
    update(root/'game-quiz/arena.js',('const report=only("a","リンク切れを報告","report-source");','const report=only("a",ref.paused?"資料について連絡":"リンク切れを報告","report-source");'),
           ('report.setAttribute("aria-label",label+"のリンク切れを報告（別タブ）");','if(ref.paused)report.href+="&review=1";report.setAttribute("aria-label",label+(ref.paused?"について連絡（別タブ）":"のリンク切れを報告（別タブ）"));'))
    update(root/'game-quiz/index.html',('src="./arena.js?v=9"','src="./arena.js?v=10"'),('src="./questions.js"','src="./questions.js?v=dec30"'))
    update(root/'contact.html', ("+source+'が開けません。", "+source+(quizRef.get('review')==='1'?'についての情報です。':'が開けません。')+'"))
    changed.update({'/game-quiz/','/game-quiz/about.html','/game-quiz/library.html'})
    old_bookmarks(root,magic)
    changed.update(strategies(root,magic))
    return changed


def reports(root):
    """Reports use the existing user-reviewed contact form. No identifiers in the query string."""
    update(root/'pudding/game.js',
           ('async function rankings(){',"""function reportLink(fields,subject){
 const a=document.createElement('a');
 a.href='/contact.html#'+new URLSearchParams(fields);
 a.target='_blank';a.rel='noopener noreferrer';a.className='pudding-report';
 a.textContent='通報';a.setAttribute('aria-label',subject+'を通報（別タブで内容を確認）');
 return a;
}
async function rankings(){"""),
           ("bind('weeklyRank',weeklyList);", """if(r?.board)dlg.querySelectorAll('.rank').forEach((el,i)=>{
   const name=el.querySelector('b').textContent;
   if(name)el.append(reportLink({report:name,ranking:'pudding',day:today,kind:k,pos:i+1},name+'の表示名'));
 });
 bind('weeklyRank',weeklyList);"""),
           ("e.querySelector('.playWork').onclick=()=>{", """e.querySelector('.actions').append(reportLink({tower:v.id,title:v.title,author:v.author},v.title+'または作者名'));
   e.querySelector('.playWork').onclick=()=>{"""),
           ('♡でお気に入りに追加。遊んだ結果は作品の週間ランキングに集計されます。','♡でお気に入りに追加。遊んだ結果は作品の週間ランキングに集計されます。不適切な作品や作者名は「通報」からお知らせください。'))
    update(root/'pudding/index.html',
           ('src="game.js?v=20261228e"','src="game.js?v=20261230report"'),
           ('</head>','''<style>
a.pudding-report{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;font-size:14px;color:#803b32;text-decoration:underline;text-underline-offset:3px}
.rank:has(.pudding-report){align-items:center;grid-template-columns:25px minmax(0,1fr) auto auto;padding:4px 7px}
.rank:has(.pudding-report) b{overflow-wrap:anywhere;white-space:normal}
#works .actions .pudding-report{padding:0 5px}
</style></head>'''))
    update(root/'contact.html',
           ('<option value="name-report">','<option value="tower-report">プリンの作品・作者名を報告</option>\\n      <option value="name-report">'.replace('\\n','\n')),
           ("'name-report':['bug','ranking','ランキング名の報告'],","'name-report':['bug','ranking','ランキング名の報告'],\n    'tower-report':['bug','other','プリンの作品・作者名の報告'],"),
           ('  let key,previous,requestId;',r"""  const cleanField=(key,n)=>(quizRef.get(key)||'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n);
  const tower=cleanField('tower',32);
  const isRank=reportedName&&quizRef.get('ranking')==='pudding';
  if(isRank||/^[A-Za-z0-9_-]{1,32}$/.test(tower)){
    const details=['プリンだけは落とすな！'];
    if(isRank){
      typeField.value='name-report';
      details.push('今日の塔　'+(quizRef.get('kind')==='best'?'最高記録':'初回挑戦'),
        '日付　'+cleanField('day',10)+'　表示順位　'+cleanField('pos',2)+'位',
        '表示名　'+cleanField('report',10));
    }else{
      typeField.value='tower-report';
      details.push('作品広場　作品番号 '+tower,'塔の名前　'+cleanField('title',18),'作者名　'+cleanField('author',18));
    }
    bodyField.value=details.join('\n')+'\n気になった点　';
    typeField.closest('.card').querySelector('.notice').textContent='まだ送信していません。対象を確認し、気になった点を書いてから「送信する」を押してください。本名や連絡先、招待リンクは書かないでください。';
  }
  let key,previous,requestId;"""))


def pages(root):
    route='オセロは「オンライン」→「対戦ロビーを開く」へ進みます。別タブで「スタート」→「オンラインで対戦」を選び、モードと盤面を決めて「対戦する」を押します。ナイン・メンズ・モリスは「オンラインでプレイ」→「対戦する（クイックマッチ）」で相手を探せます。'
    invite='<a href="/pudding/">プリンだけは落とすな！</a>は招待制で2〜4人。上の「通信対戦」で「リレー対戦」か「リアルタイム対戦」を選び、招待リンクを仲間に渡します。招待された人はリンクを開くか「通信対戦」の入力欄に貼り付けて「部屋に入る」を押します。'
    mine='<a href="/dig-together/">みんなで採掘</a>は同じ鉱山の仲間と協力して深く掘ります。共同鉱山には誰でも参加できます。貸切鉱山のリンクは一緒に遊ぶ人だけに渡してください。'
    bear='<a href="/koguma-atelier/">こぐまの手しごと屋</a>は棚から品物と依頼を選び、部品を直して完成させます。'
    report='プリンの「モード」→「作品広場」では塔の下にある「通報」を押すと、作品番号・塔の名前・作者名が入ったフォームが開きます。「ランキング」では表示名の横から通報できます。内容を確認して「送信する」を押してください。みんなで採掘では発言の「•••」から相手をミュートしたり、理由を選んで通報したりできます。'
    save='ホームの星をもう一度押すとお気に入りから外せます。「履歴を消す」で最近開いたゲームの一覧を消しても、ゲームの記録は残ります。こぐまの手しごと屋の作業途中の記録やスタンプは同じブラウザーで再開できます。'
    update(root/'guide.html',
           ('オセロとナイン・メンズ・モリスは、ゲームの画面から「対戦する」を選ぶと、同じように対戦を待っている人とつながります。',route),
           ('PSI CLOCKはオンライン対戦ができます。</p>', 'PSI CLOCKはオンライン対戦ができます。</p><p>'+invite+'</p><p>'+mine+'</p><p>'+report+'</p>'),
           ('<h2 id="first">最初の一手を図で見る</h2>','<h2 id="first">最初の一手を図で見る</h2><p>'+bear+'時計なら裏ぶたのねじから始めます。</p>'))
    def faq(q,a):
        return f'<details class="faq-item"><summary class="faq-q">{q}</summary><div class="faq-a-inner">{a}</div></details>\n'
    update(root/'faq.html',
           ('オセロとナイン・メンズ・モリスは「対戦する」、麻雀はタイトル画面の「オンライン対戦」を選ぶと、対戦相手を探します。',route+'麻雀はタイトル画面で「オンライン対戦」を選びます。'),
           ('<h2 class="section-label" id="online">オンライン対戦について</h2>','<h2 class="section-label" id="online">オンライン対戦について</h2>\n'+faq('友だちとプリンで対戦するには？',invite)+faq('仲間だけで鉱山を掘れる？',mine)+faq('不適切な作品や発言を見つけたら？',report)),
           ('<h2 class="section-label" id="save">データについて</h2>','<h2 class="section-label" id="save">データについて</h2>\n'+faq('ホームの履歴を消すとゲームの記録も消える？',save)))
    update(root/'about.html', ('<h2>どれから遊ぶ？</h2>', '<h2>どれから遊ぶ？</h2><p>'+bear+'<a href="/strategy/koguma-atelier/">時計を直す練習</a>で短い針と長い針を合わせてみましょう。</p>'),
           ('<h2>オンライン対戦について</h2>','<h2>オンライン対戦と協力プレイについて</h2><p>'+invite+'</p><p>'+mine+'</p>'))
    update(root/'terms.html', ('<h2>オンライン対戦について</h2>', '''<h2>作品の投稿とチャット</h2>
    <p>「プリンだけは落とすな！」の作品広場には塔・作品名・作者名が公開されます。「みんなで採掘」の発言は同じ鉱山の人に見えます。自分や他の人の本名、連絡先などの個人情報は書かないでください。嫌がらせ、なりすまし、無断転載や宣伝の連投はご遠慮ください。貸切鉱山や対戦の招待リンクは参加者だけで共有してください。</p><p>'''+report+'''</p>
    <p>投稿した塔は同じブラウザーの作品広場から「取下げ」を選び、確認して取り下げられます。操作できない場合は<a href="/contact.html">お問い合わせ</a>からご連絡ください。</p>
    </section><section class="section"><h2>オンライン対戦について</h2><p>「プリンだけは落とすな！」の通信対戦は招待制です。2〜4人で一つの塔を交代で遊ぶリレー対戦、同じ配置で各自が遊ぶリアルタイム対戦があります。</p>'''))
    update(root/'privacy.html',
           ('<h2>情報の保存場所</h2>','''<h2>情報の保存場所</h2>
    <p>ホームのお気に入りと最近開いたゲームの一覧はご利用のブラウザーに保存します。'''+save+'''こぐまの音や動きの設定、まほうじん帳で作った問題もブラウザーに保存します。サイトデータを削除すると端末内の記録は消えます。</p>'''),
           ('<h2 id="inquiry">お問い合わせ</h2>','''<h2 id="inquiry">お問い合わせ</h2>
    <p>プリンの作品やランキング名の通報では、作品番号・塔の名前・作者名、または表示名・日付・順位などがフォームに入ります。内容を編集できます。「送信する」を押すと、その本文が運営者に届きます。</p>'''))
    for k in ['privacy','about','terms']:
        file=root/(k+'.html')
        s=file.read_text(encoding='utf-8')
        s=re.sub(r'最終更新：2026年12月(?:16|22|28)日','最終更新：2026年12月30日',s)
        file.write_text(s,encoding='utf-8')
    worker='https://osero.puzzle-hub-4826.workers.dev'
    update(root/'reversi/index.html',
           ('<p>ロビーを開いたら「スタート」を押します。</p>', '''<p>パレあそびの対戦ロビーが別タブで開きます。上の言語欄で「日本語」を選び、「スタート」を押してください。</p>'''),
           ('対戦するなら<b>オンラインで対戦</b>', '対戦は<b>オンラインで対戦</b>から。モードと盤面を選び「対戦する」を押します。'),
           ('<a class="hero-cta" href="'+worker+'">','<a class="hero-cta" target="_blank" rel="noopener noreferrer" href="'+worker+'">'),
           ('<a href="'+worker+'">対戦ロビー</a>', '<a href="'+worker+'" target="_blank" rel="noopener noreferrer">対戦ロビー（別タブ）</a>'))


def old_bookmarks(root,magic):
    """Offer useful choices for old bookmarks. No timer, ad script, or automatic jump."""
    entries={
      'plaza.html':('今日はどう遊ぶ？','/',[
        ('/','広場でゲームを探す','名前を検索したり、好きな作品に星を付けたりできます。'),
        ('/reversi/#today','オセロの今日の一手','残り数マス。最後に多く石を残せる手を、難易度を選んで試せます。'),
        ('/strategy/','図で作戦を考える','時計盤の針やウェコの玉など、動く前と動いた後を比べられます。'),
        ('/games/','名前から作品を探す','題名の一部や読み方から、前に遊んだゲームを探せます。')]),
      'nanpure.html':('ナンプレ帳の使い方を選ぶ','/nanpure/',[
        ('/nanpure/','ナンプレ帳を開く','今日の問題に挑戦したり、このブラウザーで保存した問題を開いたりできます。'),
        ('/nanpure/play/','条件を選んで遊ぶ','大きさやルール、難易度を指定して、今日の問題を選びます。'),
        ('/nanpure/guide/','初めての一問','まずは4×4の例題で、縦と横から数字を絞ってみましょう。'),
        ('/nanpure/learn/','途中で手が止まったら','解き方ごとに問題を探し、一手ずつ理由を確認できます。'),
        (magic,'まほうじん帳','各列の合計が同じになるように数字を配置します。3×3から始めてみましょう。')]),
      'puzzles/index.html':('最初に解くパズルを選ぶ','/puzzle-books/',[
        ('/puzzle-books/','パズル帳を開く','数字・線・塗り分けなど、好きな操作から作品を選べます。'),
        ('/puzzle-books/kakuro/','足し算が好きならカックロ','2マスで合計4を作るには1と3。2を2回使えないところが最初の手掛かりです。'),
        ('/puzzle-books/nurikabe/','島を作るならぬりかべ','1の島はもう完成。上下左右を黒く塗ってから次の島を考えます。'),
        ('/maze-books/','道を探すなら迷路帳','少ないマスで道をたどり、慣れたら曲がり角の多い迷路へ進みましょう。'),
        ('/first-move/','図を見て一手だけ試す','長さや面積を手掛かりに、最初の一手を決める例題です。')])}
    for filename,(title,target,links) in entries.items():
        file=root/filename
        if 'http-equiv="refresh"' not in file.read_text(encoding='utf-8'):
            raise ValueError('Review updated page '+filename)
        cards=''.join(f'<a href="{url}"><strong>{escape(name)} ›</strong><span>{escape(blurb)}</span></a>' for url,name,blurb in links)
        picker='''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, follow"><title>'''+title+'''｜パレあそび</title>
<link rel="canonical" href="https://pareasobi.com'''+target+'''"><style>
*{box-sizing:border-box}body{background:#f7f5ee;color:#213a34;margin:0 auto;padding:28px 18px;max-width:680px;font:16px/1.75 system-ui,sans-serif}h1{font-size:clamp(21px,5vw,30px);line-height:1.45}a{color:#105a4a}main a{display:block;border:1px solid #ccdacf;border-radius:15px;background:white;padding:15px 18px;margin:12px 0;text-decoration:none}main a:first-child{background:#14574c;color:white}a:focus-visible{outline:3px solid #cd7128}main a:hover strong{text-decoration:underline}strong{display:block;font-size:18px}span{display:block;margin-top:5px;font-size:15px;color:#364944}main a:first-child span{color:#edf9f5}footer a{display:inline-flex;align-items:center;margin-right:14px;min-height:44px}
</style></head><body><header><a href="/">パレあそび</a><h1>'''+title+'''</h1></header><main>'''+cards+'''</main>
<footer><a href="/guide.html">使い方</a><a href="/contact.html">お問い合わせ</a><a href="/privacy.html">プライバシー</a></footer>
<script>const start=document.querySelector('main a');const url=new URL(start.href);url.search=location.search;url.searchParams.delete('lang');url.hash=location.hash;start.href=url.href;</script></body></html>'''
        file.write_text(picker,encoding='utf-8')


def strategies(root,magic):
    update(root/'weko/index.html', ('<footer class="directory">','''<style>
.weko-note{position:relative;max-width:650px;margin:0 auto;padding:24px 20px 48px;font:500 16px/1.85 system-ui,sans-serif;color:#f9f4dc}
.weko-note h2{font-size:21px;line-height:1.6;color:#fee2a4}.weko-note p{margin:12px 0}.weko-note a{color:#fce3ad;display:inline-flex;align-items:center;min-height:44px;margin-right:20px}
.weko-note figure{margin:18px 0;text-align:center;padding:14px 9px;border-radius:15px;background:#082e27}
.weko-note figure div{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:10px}.weko-note i{font:700 14px/38px system-ui;width:38px;border-radius:50%;background:#962d29;color:white;border:2px solid #ffc8a4}.weko-note i:nth-child(2){background:#ffcf74;border-color:#ffedc5;color:#5a3817}
.weko-note figcaption{font-size:14px}body.at-title .directory{bottom:auto;top:calc(100svh - 48px)}body:not(.at-title) .weko-note{display:none}
</style>
<article class="weko-note"><h2>赤の初手。おもりを右下に置くと？</h2>
<p>動かすのは玉ではなく、金のおもりです。空いた穴を選ぶと、横と斜めの六方向から一番近い玉が一つずつ寄ってきます。同じ色の玉がおもりを挟むと、その色の人が1組もらえます。先に4組取るか、2人で18手打つと終了。組の多い人が勝ちです。</p>
<figure><div aria-hidden="true"><i>赤</i><i>金</i><i>赤</i></div><figcaption>5段目の左から4番目に金を置いたときの横一列。左右の赤が1組になります。</figcaption></figure>
<p>最初の盤で金のすぐ左上を選ぶと、今度は青が1組。赤の番でも青の得点です。スマホなら穴を一度押して動きを見て、同じ穴をもう一度押すと決まります。パソコンではポインターを合わせてからクリックします。</p>
<p>もう一歩先を読むなら、同じ5段目の左から5番目も比べてみましょう。こちらも赤が1組取れます。違いは次の番に青がおもりを中央へ戻せるかどうかです。</p>
<a href="/weko/guide/">初手を図で比べる</a><a href="/strategy/weko-reply/">青の応手を読む</a></article>
<footer class="directory">'''))
    update(root/'psi-clock/index.html', ('<h3>友だちと遊ぶには</h3>', '''<h3>最終手で1点負け。どの列を選ぶ？</h3>
<p>あなたが後手で、残りは自分の1手だけ。金の針は3時を指し、3時には相手の駒が1個あります。6時には自分の駒が2個と相手の駒が1個、9時には自分の駒だけが2個。前の自分の手で「時間」を使っていないとします。</p>
<p>「時間」で6時に飛ぶと自分に2点、相手に1点。差は1点しか縮まらず引き分けです。9時なら自分だけに2点が入り、1点差で逆転。途中の列は採点しません。</p>
<h3>最終手の一つ前に考えること</h3><p>次の自分の手に「時間」を残したいなら、今は「空間」で一つの輪を回してみましょう。今の針に自分の駒を合わせたとき、1時間先に相手の駒を集めていないかも確認します。「創造」で隣に残した駒は、相手の手で採点されても自分の点になります。</p>
<h3>友だちと遊ぶには</h3>'''))
    update(root/'gomoku-osego/index.html', ('<h3>判定が重なる手の例</h3>', '''<h3>相手の四つを、横から止めるか、縦から返すか</h3>
<p>黒の番で、白が横に四つ並び、両端が空いているとします。右端を黒でふさいでも左端に白を置ければ五つです。ここで白の中央の一石に注目。すぐ上に黒、すぐ下が空きなら、下に黒を打って縦に挟めます。</p>
<p>白の列が囲まれておらず、この手が合法なら、中央の白が黒に変わります。白の並びは二つに分かれ、どちらの端に一石足してもこの列では五つになりません。別の方向に白の四つが残っていないかも確認しましょう。</p>
<p>逆に自分が攻めるとき、横一列が左から「黒・黒・白・白・空き」なら、白に逃げ場がある状態で最後の空きに黒を置くと二石が返り、黒が五つ並びます。「置く前に手の効果を確認する」で緑の輪が二つ付くか試してみてください。×が付いた石は先に取り除かれるため、黒の列には加わりません。</p>
<h3>判定が重なる手の例</h3>'''))
    update(root/'tile-atelier/index.html', ('<h2>小さな宝探しの例題</h2>', '''<h2>作例　村のはずれの門番</h2>
<p>「作り始める」から「見本から作る」を選びます。宝箱の鍵で扉を開ける村に、通り道を守るマモノを1体足してみましょう。</p>
<ol><li>「出来事」でミナのセリフを「みちの したに かぎが あるよ」に変えます。宝箱の中身と、右端の扉を開ける条件を同じ鍵にします。</li>
<li>「マップ」の「＋ 絵を選ぶ」でマモノを選び、宝箱から扉へ向かう一本道に置きます。手前には主人公が立つマスを一つ残します。</li>
<li>「試しに遊ぶ」でマモノの方を向き、Aを押して戦います。勝っても鍵がなければ扉は閉じたままです。宝箱を開けて戻り、今度は通れるか確かめましょう。</li></ol>
<p>鍵を取る前に先へ進めたら、扉の横に通れる草地がないか、主人公を両側に歩かせてみます。扉の設定が正しくても、脇道が抜け道になることがあります。</p>
<h2>小さな宝探しの例題</h2>'''))
    tips={
      'koguma-atelier':'''<h3>ブリキの汽車で線路が途切れたら</h3>
<p>車輪を直したら、左の汽車のすぐ右にある線路を押して、入口を汽車に向けよう。つながった部分は緑に変わる。最後の緑の線路が上を向いていたら、次は真上のマスを回して下から受ける。右の旗に着いても緑でないマスがあれば、そこを通るように一つ前の曲がり角まで戻ろう。</p>
<p>出発の合図は赤い取っ手を下まで引く。途中で指が離れてしまうときは、取っ手を押し続けてもいい。</p>
<h3>レトロラジオの配線と選局</h3>
<p>電池の銀色の端を外側の＋にそろえる。次の配線は左右の高さが同じでも、印が違えばつながらない。まず左にある印を一つ選び、右で同じ印を探して順に押そう。選局の赤い針が行き過ぎたときは、緑の帯を直接押すと受信できる。</p>
<h3>スノードームが水でいっぱいになる前に</h3><p>雪景色ができたら長押しで水を注ぐ。緑の帯の手前で一度離し、短く押して少しずつ足そう。最後はドームを左右に大きく動かす。指を滑らせにくいときは左右の丸を交互に押して初雪を降らせよう。</p>''',
      'dig-together':'''<h3>自分の道具がそろったら、街のどこに寄付する？</h3>
<p>同じ岩を何人で掘ってもなかなか割れないときは「地下鉄」で全員の採掘力を上げる。岩はすぐ割れるのに次の道具までお金が足りないなら「大展望塔」で売値を上げる。所持金か「Gの使い道」から寄付を選び、確定前に金額と効果を見比べよう。</p>
<p>例えば50 Gを寄付できるとき、地下鉄にまとめて使えば採掘力が1％上がる。25 Gずつに分ければ採掘力と売値がそれぞれ0.5％上がる。あと少しで工房の道具を買えるなら、自分で必要な分を先に残しておこう。</p>
<h3>深い階では、何が遅くなったかを見分ける</h3>
<p>普段の岩は速く割れて硬い岩で止まるなら「岩質調査」、長押しで道を作る時間が長いなら「打ち込み」、手を離している間の進みを速めるなら「芯抜き」が候補。追加研究は前の研究と必要なG・ポイントを確認してから選ぼう。</p>
<h3>仲間と二手に分かれるとき</h3><p>普通の階で一人が下へ道を作り、もう一人が脇の鉱石を掘るなら、先に「下へ行くね」とチャットで伝えておく。最後の岩だけ硬いときは二人でそこを狙う。開通すると全員が次の階へ進むので、取りたい鉱石があれば開通前に声をかけよう。</p>''',
      'pudding':'''<h3>第1面と第11面で変わる目標</h3>
<p>「モード」の「ステージ」から第1面へ。おやつ3個で銅、4個で銀、5個で金。最初は3個で確保して、同じ塔で次はどこを抜くか考えよう。最後の支えを抜いてプリンを落とすと、それまでの分も持ち帰れない。</p>
<p>第11面は4個が銅の目安だけれど、ハート付きの1個も取る必要がある。最初にハートの上を見て、抜いたときにどの板が下がるかを予想する。4個取った時点でハートが残っていたら、数を増やす前にハートまでの順番を決め直そう。</p>
<h3>同じ塔でも対戦方法で抜き方が変わる</h3>
<p>「通信対戦」で仲間を招待して2〜4人で遊べる。リレー対戦は一つの塔を交代で使い、20秒以内に抜けなくても負け。前の人の手で支えが変わるので、待っている間に離れた場所を二つ選び、揺れが止まった方から試そう。</p>
<p>リアルタイム対戦ではそれぞれが同じ配置から始め、30秒間の獲得数を競う。相手が抜いても自分の塔は変化しない。こちらは途中で確保できるので、残り数秒でプリンの真下しか残っていなければ、0個になる危険を冒す前に今の数を持ち帰ろう。</p>'''
    }
    for key,html in tips.items():
        h='<h2>遊ぶときのコツ</h2>'
        update(root/'strategy'/key/'index.html',(h,h+html))
    heading='プリン・採掘・こぐまの図解と練習3問。パズルと迷路にヒントを追加'
    before='<div><h3><a href="/strategy/pudding/">プリンだけは落とすな！</a></h3>'
    update(root/'index.html',('どちらも毎日1問ずつ遊べます。','「今日の一手」ではどちらも難易度ごとに1問ずつ、毎日3問に挑戦できます。'),
           (heading,'まほうじん帳で答え合わせ。7作品の遊び方と作戦を追加'),
           (before,'''<div><h3><a href="'''+magic+'''">ナンプレ帳のまほうじん帳</a></h3><p>3×3から5×5まで、作った問題をその場で解けます。数字を入れて「答え合わせ」を押すと、途中まででも合っているか確かめられます。</p>
<h3>ゲーム別の作戦と作例</h3><p><a href="/weko/">ウェコの初手</a>、<a href="/psi-clock/">時計盤での逆転</a>、<a href="/gomoku-osego/">五目オセ碁の四つの止め方</a>、<a href="/tile-atelier/">門番のいる村の作り方</a>を紹介します。</p>
<h3><a href="/strategy/pudding/">プリンだけは落とすな！</a></h3><p>ステージの目標と通信対戦のコツを追加しました。作品広場とランキングから気になる作品や名前を通報できます。</p>'''),
           ('つるはしと自動ドリルのどちらを先に買うか、','街への寄付と研究の使い分けを紹介します。つるはしと自動ドリルのどちらを先に買うか、'),
           ('めざまし時計の3つの依頼で針を合わせる練習ができます。','汽車の線路のつなぎ方やラジオの選局、スノードームの水の入れ方を紹介します。めざまし時計の3つの依頼で針を合わせる練習もできます。'))
    return {'/','/weko/','/psi-clock/','/gomoku-osego/','/tile-atelier/',*('/strategy/'+k+'/' for k in tips)}
