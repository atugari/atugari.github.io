"""Short, visible worked examples. Keep gameplay, help and printed sheets separate."""
import re
from html import escape
from first_moves import MOVES
from pick_lessons import LESSONS

NOTES = {
    'pudding': (
        'あと一つ抜くか、今のおやつを持ち帰るか',
        'おやつの塔を崩さずに、鍵のないおやつを押して抜いてみよう。プリンが落ちたり倒れたりすると、その回の取り分は0個。「おやつを確保」を押すまで、手元の数は仮の記録だ。',
        'まずは同じ塔で抜く順番を変えてみよう。一度目は外側から、二度目は一段上から。おやつが動いた直後に、プリンの真下の板がどちらへ傾くか見比べる。右に傾いたときに右の支えを抜くと、さらに沈むことがある。',
        '一つ取るたびに次の足場が変わる。今なら持ち帰れる数と、もう一つ抜けそうな形の両方が見えるから、同じ塔でも引き際を自分で決められる。',
        'プリンを支えるのはどこ？','上段右の青いペア、中段左寄りの鍵、最下段左の赤い稲妻がある塔',
        'first-pudding.jpg',420,410,[
            (85,42,'上の段の右端','青い印を挟む二つは一緒に抜ける。右の一つだけを狙ったつもりでも、右のプリンの下に広い隙間ができる。'),
            (37,62,'真ん中の段の鍵','左から2番目の鍵つきは直接抜けない。左端のピンクの一つを抜いたら、鍵の上の板がどう動くか見よう。'),
            (27,83,'土台の赤い稲妻','ここを抜くと、最下段に残る支えは三つから二つになる。上の段を先に軽くしたときと揺れを比べよう。')]),
    'dig-together': (
        '鉱石を集めるか、次の階への道を作るか',
        '上の列の岩を長押しして掘ろう。岩が割れると、その上下左右に接する岩にも手が届く。仲間が先に開けた穴から横へ掘り進めることもできる。',
        '普通の階で16マス掘ったのに進めないときは、いちばん下の段を見よう。上の方ばかり掘っていると、必要な数に届いても道は開かない。最下段の岩を少なくとも一つ割ろう。金枠のある階では金枠の取り残しも確認しよう。',
        'みんなが通れる道と、自分で強くする道具がある。先に下まで道を開ける人と、横に広げて鉱石を集める人が別々の場所を掘っても、同じ階の開通に近づく。',
        '二段目の青い鉱石までの道','上段中央に黄色、二段目の中央に青、上段右寄りに緑の鉱石がある岩盤',
        'screens/dig-together.webp',668,440,[
            (43,52,'まずは真上の岩','上段の左から4番目に黄色い鉱石がある。真下の青が目当てなら、この岩を割って入口を作る。'),
            (43,74,'真下の青へ','黄色の跡が空いたら、その下の青い岩を掘れる。横から仲間が先に道をつないだ場合は、そこからでも届く。'),
            (85,53,'右の緑を選ぶと','緑も最初から掘れるが、ここだけを割っても中央の青には届かない。割った場所と次の岩が辺で接しているか確かめよう。')]),
    'koguma-atelier': (
        '時計の裏ぶたから始まる四つの手しごと',
        '初級の棚で「めざまし時計」を選ぼう。最初の依頼は「パン屋さんの朝」。裏ぶたを外し、歯車を戻し、針を合わせて、最後に調律をする。次に触る場所に迷ったら、作業台の下にある「ヒント」を開こう。',
        'ねじは押し続けるほか、同じねじを3回タップしても外せる。一つずつ外し、下の表示が「1 / 3」に変わるのを見てから次へ進むと、どのねじが残っているか見失いにくい。',
        '裏ぶたを開けるところから時計が動くまでを手でたどれる。ねじでは同じ場所に指を置き、次は歯車の形を見て場所を選ぶ。直すものは同じでも、工程ごとに手の使い方が変わる。',
        '裏ぶたを外す三つの目印','パン屋さんの朝を選んだ時計の裏側。上の工程表示と、三角形に並ぶねじ',
        'first-koguma-atelier.jpg',420,540,[
            (60,8,'依頼の番号','右上の1が「パン屋さんの朝」。時計を仕上げる時刻は依頼ごとに違う。ここでは1を選んでおく。'),
            (14,25,'いまの工程','上の帯で「裏ぶた」が明るい間は、まだ針を合わせる段階ではない。時計の背中にある三つの十字を探そう。'),
            (61,51,'上のねじ','十字の真ん中を長押しする。上が外れたら左下と右下も同じように。三つとも外せば次の歯車に進める。')])
}

CSS='<link rel="stylesheet" href="/assets/field-guides.css">'
def add_before(s,marker,extra):
    if s.count(marker)!=1:raise ValueError('Check guide insertion at '+marker)
    return s.replace(marker,extra+marker,1)

def figure(key):
    title,alt,src,w,h,points=NOTES[key][4:]
    badges=''.join(f'<b aria-hidden="true" style="left:{x}%;top:{y}%">{n}</b>'
                    for n,(x,y,*_) in enumerate(points,1))
    rows=''.join(f'<li><strong>{head}</strong>{desc}</li>' for _,_,head,desc in points)
    return f'''<figure id="scene-guide"><h2>{title}</h2>
<div class="scene-pair"><div class="scene-photo"><img src="/assets/{src}" alt="{alt}" width="{w}" height="{h}">{badges}</div>
<figcaption><ol>{rows}</ol></figcaption></div></figure>'''

def game_copy(key,name):
    heading,start,example,aim=NOTES[key][:4]
    return f'''<article id="play-notes" aria-labelledby="note-title">
<strong>{name}の遊び方</strong><h2 id="note-title">{heading}</h2>
<p>{start}</p><h3>試してみよう</h3><p>{example}</p>
<h3>このゲームのねらい</h3><p>{aim}</p>
<a href="/strategy/{key}/" target="_blank" rel="noopener">図解と練習3問（別タブ）</a>
<button type="button" id="return-play" hidden>ゲームに戻る ↑</button>
</article><script defer src="/assets/field-guides.js"></script>'''

def enrich(root):
    updated=set()
    for key,name,*_ in LESSONS:
        if not (root/'assets'/NOTES[key][6]).is_file():raise ValueError(key)
        game=root/key/'index.html'
        s=add_before(game.read_text(encoding='utf-8'),'</head>',CSS)
        s=add_before(s,'<main','<noscript><style>#play-stage{display:none}</style></noscript><div id="play-stage">')
        s=s.replace('</main>','</main></div>',1)
        s=add_before(s,'</body>',game_copy(key,name))
        game.write_text(s,encoding='utf-8')
        article=root/'strategy'/key/'index.html'
        s=add_before(article.read_text(encoding='utf-8'),'</head>',CSS)
        s=s.replace('のプレイ画面"','の紹介画像"')
        s=add_before(s,'<p class="rule">',figure(key))
        s=s.replace('<section class="quiz">','<section id="practice" class="quiz">',1)
        s=s.replace('</h1>','</h1><a href="#practice">練習3問へ進む ↓</a>',1)
        article.write_text(s,encoding='utf-8')
        updated.update({f'/{key}/',f'/strategy/{key}/'})
    guide=root/'guide.html'
    s=guide.read_text(encoding='utf-8')
    marker='<h2 id="first">最初の一手を図で見る</h2>'
    if s.count(marker)!=1:raise ValueError('Missing first move index')
    s=s.replace(marker,marker+'''<p>ゲーム画面に付いた番号をたどって、<a href="/strategy/pudding/">プリンを支える板</a>、<a href="/strategy/dig-together/">青い鉱石までの道</a>、<a href="/strategy/koguma-atelier/">時計の裏ぶたのねじ</a>を探してみましょう。それぞれの図の下に練習問題が3問あります。</p>''')
    guide.write_text(s,encoding='utf-8')
    updated.add('/guide.html')
    used=set()
    for folder in ['puzzle-books','puzzles','maze-books']:
        for file in (root/folder).glob('*/index.html'):
            s=file.read_text(encoding='utf-8')
            if 'id="undo"' not in s:continue
            key=file.parent.name
            if key not in MOVES:continue
            if key in used:raise ValueError('Duplicate game key '+key)
            used.add(key)
            marker=r'<details\b[^>]*id="about-fold"' if folder=='maze-books' else r'<div\b[^>]*id="pare-lessons"'
            hit=re.search(marker,s)
            if not hit:raise ValueError('Check menu on '+key)
            note=f'<div id="first-move"><strong>迷ったときのヒント</strong><p id="first-move-text">{escape(MOVES[key])}</p></div>'
            s=s[:hit.start()]+note+s[hit.start():]
            s=add_before(s,'<title>',CSS)
            file.write_text(s,encoding='utf-8')
            updated.add(f'/{folder}/{key}/')
    if used!=set(MOVES) or len(set(MOVES.values()))!=len(MOVES):
        raise ValueError('Review individual game hints '+str(set(MOVES)-used))
    return updated
