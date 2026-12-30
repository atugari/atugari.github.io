"""Japanese practice pages. The answers and sources of the examples are available without JS."""
from pathlib import Path
from html import escape
import re
from datetime import date

BASE = "https://pareasobi.com"
DAY = '2026-12-30'
# Each question has three independent answers, one with a worked solution.
LESSONS = [
 ('pudding','プリンだけは落とすな！',3,'青いペアを抜く前に、どこを見る？',
  'おやつを一つ抜くと塔が傾く。青いペア、鍵、赤い稲妻の違いを覚えて、プリンを守りながら欲しい数を持ち帰ろう。',
  'おやつを抜いても、プリンが倒れたり落ちたりするとその回の取り分は0個。抜く前に、プリンの真下からお皿まで目でたどってみよう。どこで重さを受けているかが見えてくる。',
  [('塔の右端に青いペア。片方はプリンの真下、もう片方は外側。外側だけを押すと？',
    [('外側だけ抜ける','青い印で結ばれた二つは一組。片方だけを残すことはできない。'),('両方抜ける','外側を押してもプリンの足元まで空く。端から抜く作戦が危ないのはこのとき。'),('どちらも残る','直接抜けないのは鍵の印。青い印は二つが同時に動く合図。')],1),
   ('下から順に、普通のケーキ、赤い稲妻のおやつ。練習で割れる様子を見るには？',
    [('下のケーキを抜く','支えをなくすと上のおやつが落ちる。勢いよく落ちて割れれば、抜いたケーキと合わせて2個になる。'),('鍵の印を押す','鍵つきのおやつは直接抜けない。下に空間を作れるものを探そう。'),('そのまま確保する','確保は今の取り分を残す操作。落下の練習はその前に。')],0),
   ('「3個を持ち帰る」と決めて遊び、今ちょうど3個。プリンが片側に寄った。目標を達成するには？',
    [('下からもう一つ抜く','残りの支えが減ると傾きやすい。あと1個を狙う必要があるか考えよう。'),('同じ塔でやり直す','次に同じ塔に挑む前に、まず今の取り分を残そう。'),('おやつを確保する','黄色のボタンで今の3個を確保。次は同じ塔で抜く順を変え、4個を目指してみよう。')],2)],
  [('まずはプリンの下を残す','ドーナツは転がりやすく、マカロンは滑りやすい。支えの下に丸いおやつがあると、真上が広くても土台が動く。最初はプリンから離れた端を一つ抜き、揺れが収まってから次の支えを探そう。'),
   ('印だけを試す','上の「あそびかた」から「鍵・稲妻・ペアを試す」を開くと、印ごとの動きを試せる。実際の塔で同じ印を見つけたら、抜いた後の隙間まで思い浮かべよう。')]),
 ('dig-together','みんなで採掘',3,'最初の43 G、何に使う？',
  'つるはしを強くするか、ドリルに任せるか。最初の買い物を試して、手で掘る時間と自動で進めたい時間に合う道具を選ぼう。',
  '最初は上の列の岩から掘ろう。押し続けると続けて掘れる。ここではまだ道具を買っていない状態で、値引きもないとする。工房で最初のつるはし強化は16 G、自動ドリルは27 Gだ。',
  [('手元に16 G。指で掘り続けるつもりで、今すぐ一打を強くしたい。どれを選ぶ？',
    [('自動ドリルを買う','最初のドリルは27 G。あと11 G必要だ。'),('つるはしを強化','16 Gで一打の威力が上がる。つるはしの威力はほかの道具の基礎にもなる。'),('選鉱機を買う','選鉱機は売値を上げる道具。岩を割るための一打とは役割が違う。')],1),
   ('買い物前に戻って43 G。つるはしを一度強化して自動ドリルも買ったら、残りはいくら？',
    [('0 G','43 − 16 ＝ 27。ちょうどドリルを買える。先にドリルを買った場合は16 G残る。'),('11 G','11 Gは二つの値段の差。両方買うときは二つの値段を足そう。'),('27 G','27 Gはつるはしを強化した直後の残高。そこからドリル代を引く。')],0),
   ('今は27 Gで未購入。すぐに指を離しても掘り続けたいときは？',
    [('つるはしだけ強化','一打は強くなるが、最初の自動ドリルを買うには残りの11 Gでは足りない。'),('岩を仲間に知らせる','狙いを伝える操作。自分の道具で自動採掘を始めたいときは工房へ。'),('自動ドリルを買う','指を離しても掘れる。操作を続けられないときは、こちらを先に買う理由がある。')],2)],
  [('仲間と同じ岩を狙う','大きな岩に手間取ったら、岩を選んで仲間に知らせよう。別々の岩を掘るときと、同じ岩に力を集めるときで、どこから先へ進めるか見比べられる。'),
   ('次の買い物を決める','道具のレベルが上がると次の値段も変わる。工房で今の価格を見よう。収入を増やすなら選鉱機、横に並んだ岩には横掘りノミ、上下には縦掘りランスという選び方もできる。')]),
 ('koguma-atelier','こぐまの手しごと屋',1,'めざまし時計の針を合わせよう',
  '裏ぶたを外して歯車を戻し、最後に針を合わせる。パン屋さんの朝から夜行列車の出発まで、三つの時刻を練習しよう。',
  'こぐまの棚の「めざまし時計」。同じ品物でも、右上の番号で依頼を変えると仕上げの時刻が変わる。短い針を先に、赤い長い針を後に合わせよう。文字盤の数字を直接押しても動かせる。',
  [('パン屋さんの朝。3時ちょうどにするには、何番をどの順に押す？',
    [('3 → 12','短い針は3。0分の長い針は一番上の12に合わせよう。'),('12 → 3','この順だと短い針が12を指してしまう。先に「時」を合わせよう。'),('3 → 3','長い針の3は15分。ちょうどのときは真上を指す。')],0),
   ('おやつの約束は8時20分。短い針を8にしたら、長い針は？',
    [('2','2は5分の区切りが2つで10分。もう2つ進もう。'),('8','8を指すと40分。長い針は5分ずつ数えよう。'),('4','5、10、15、20と数えて4。20を5で割っても求められる。')],2),
   ('夜行列車の出発は1時45分。短い針を1にした後に押す数字は？',
    [('3','3は15分。45分は次の時刻の15分前だ。'),('9','12から反時計回りに3つ戻れば9。5分ずつ9つ進んでも45分になる。'),('5','5が示すのは25分。分の一の位と文字盤の数字を区別しよう。')],1)],
  [('裏ぶたと歯車で困ったら','ねじは長押しで外せる。同じねじを3回押してもいい。歯車は軸と同じ番号を探して運ぼう。指で隠れるときは歯車を押してから置きたい軸を押すと、番号を見ながら合わせられる。'),
   ('もみじの棚を目指す','はんこは依頼ごとに一つ。同じ依頼を繰り返すより「手しごと帳」で空いた番号を探そう。もみじの棚は最初の棚から順に18件、15件、12件、9件を仕上げると開く。')])
]

def article(row, i):
    key,name,cat,title,desc,intro,questions,tips=row
    url=f'{BASE}/strategy/{key}/'
    thumb=f'/assets/screens/{key}.webp'
    def problem(n, q):
        prompt,answers,correct=q
        choices=''.join(f'<details name="q{n}" data-good="{int(j==correct)}"><summary>{a}</summary><p><b>{"正解！" if j==correct else "もう一度考えよう"}</b>　{answer}</p></details>' for j,(a,answer) in enumerate(answers))
        return f'<section class="quiz"><small>問 {n} / 3</small><h2>{prompt}</h2>{choices}</section>'
    quiz=''.join(problem(n,q) for n,q in enumerate(questions,1))
    hints=''.join(f'<h3>{h}</h3><p>{v}</p>' for h,v in tips)
    other=LESSONS[(i+1)%len(LESSONS)]
    return f"""<!doctype html><html lang="ja"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name}の攻略｜{title}｜パレあそび</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}"><link rel="icon" href="/assets/pareasobi-64.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="パレあそび">
<meta property="og:title" content="{name}｜{title}"><meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}{thumb}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/three-tips.css">
<script defer src="/assets/three-tips.js"></script><script defer src="/assets/pare-input.js"></script>
<script defer src="/assets/pare-analytics.js"></script></head>
<body class="tip-{key}"><header><a href="/">パレあそび</a><a href="/strategy/">攻略・解説一覧</a></header>
<main><div class="intro"><div><a href="/{key}/">{name}</a>
<h1>{title}</h1></div><img src="{thumb}" alt="{name}のプレイ画面"></div>
<p>{intro}</p><p class="rule">答えを選ぶと理由が読めます。何度でも試せます。</p>
{quiz}<p id="result" hidden role="status"></p>
<a class="play" href="/{key}/">{name}で遊ぶ　→</a>
<section class="notes"><h2>遊ぶときのコツ</h2>{hints}</section>
<div class="share"><button type="button" id="copy" hidden>問題のリンクをコピー</button><span role="status" id="copied"></span></div>
<aside>次の3問　<a href="/strategy/{other[0]}/">{other[1]}の攻略へ</a></aside></main>
<footer><a href="/games/">ゲーム一覧</a><a href="/privacy.html">プライバシー</a><a href="/contact.html">お問い合わせ</a></footer>
</body></html>"""

def publish(root):
    index=root/'strategy/index.html'
    catalog=index.read_text(encoding='utf-8')
    template=re.search(r'<article data-cat="3" [^>]*id="hanabi-fever">.*?</article>',catalog,re.S)[0]
    tiles=[]
    for n,row in enumerate(LESSONS):
        key,name,cat,title,desc,intro,_,tips=row
        dest=root/'strategy'/key/'index.html'
        dest.parent.mkdir(exist_ok=True)
        dest.write_text(article(row,n),encoding='utf-8')
        tile=template.replace('hanabi-fever',key).replace('花火フィーバー',name).replace('data-cat="3"',f'data-cat="{cat}"')
        tile=re.sub('data-tags="[^"]+"', f'data-tags="攻略 練習 3問 {tips[0][0]} {tips[1][0]}"',tile)
        tile=re.sub(r'<img [^>]+>',f'<img src="/assets/screens/{key}.webp" width="400" height="192" style="width:100%;height:100%;object-fit:cover" alt="" loading="lazy">',tile)
        tile=re.sub('<h3>.*?</p>',f'<h3>{title}</h3><p>{desc}</p>',tile)
        tile=tile.replace('火薬玉と自動点火、どちらが先？',title).replace('/'+key+'/game.html','/'+key+'/')
        tiles.append(tile)
        # The help panel is outside the play field. No new element over the game.
        game=root/key/'index.html'
        html=game.read_text(encoding='utf-8')
        tag='<nav class="siteLinks">' if key=='koguma-atelier' else '<div class="data-info">'
        assert html.count(tag)==1
        html=html.replace(tag,tag+f'<a href="/strategy/{key}/" target="_blank" rel="noopener">攻略3問</a>')
        about=f'<aside class="p-first"><h2>{title}</h2><p>{intro}</p><p>{tips[0][1]}</p><a href="/strategy/{key}/">3問で遊び方を練習する</a></aside>'
        html=html.replace('</body>',f'<noscript><style>body{{display:block!important;overflow:auto!important}}main,#awning,#vista,.bg{{display:none!important}}.p-first{{position:relative;background:white;color:#253735;margin:1rem;padding:1rem;max-width:40rem}}</style><p>ゲームにはJavaScriptが必要です。下の練習はこのまま読めます。</p>{about}</noscript></body>')
        html=html.replace('</head>','<style>.data-info,.siteLinks{flex-wrap:wrap;row-gap:5px}.data-info a,.siteLinks a{white-space:nowrap}</style></head>')
        game.write_text(html,encoding='utf-8')
    catalog=catalog.replace(template,''.join(tiles)+template)
    catalog=re.sub(r'id="total">[0-9]+件','id="total">%d件'%(catalog.count('data-key="')-1),catalog)
    index.write_text(catalog,encoding='utf-8')
    home=root/'index.html'
    s=home.read_text(encoding='utf-8')
    for key,*_ in LESSONS:
        s=s.replace(f'href="/strategy/#{key}"', f'href="/strategy/{key}/"')
    links=''.join(f'<a href="/strategy/{key}/"><img alt="" width="64" height="64" loading="lazy" src="/assets/screens/{key}.webp"><span>{name}<b>{title}</b></span></a>' for key,name,_,title,*_ in LESSONS)
    css="""<style>
    .start-three{margin:18px 0 22px;text-align:left}.start-three h2{font-size:1.1rem;margin:0 0 9px;color:#20374a}.start-three div{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .start-three a{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid #d5dfdf;background:#fff;border-radius:16px;color:#365464;font-size:.83rem;text-decoration:none;line-height:1.55}.start-three b{display:block;font-size:.98rem;color:#243653}.start-three img{border-radius:11px;object-fit:cover;flex:none}.start-three a:hover,.start-three a:focus-visible{outline:3px solid #276c86}
    @media(max-width:860px){.start-three div{grid-template-columns:1fr}.start-three img{width:52px;height:52px}}
    main:has(#hub-today[hidden]) .start-three{display:none}
    </style>"""
    s=s.replace('</head>',css+'</head>',1)
    s=s.replace('<nav class="hub-more"',f'<section class="start-three"><h2>3問でつかむ遊び方</h2><div>{links}</div></section><nav class="hub-more"',1)
    home.write_text(s,encoding='utf-8')
