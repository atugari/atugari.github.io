"""Static diagrams and contextual links in the Japanese beginner guides."""
from html import escape
import re

SUDOKU = 'nanpure/guide/index.html'
ROOMS = 'nanpure/shirupure/index.html'
WORDS = 'strategy/read-cross/index.html'
NUMBERS = 'strategy/number-gaps/index.html'
ROOM_LINK = '/nanpure/shirupure/#first-room'
CROSS_LINK = '/strategy/read-cross/#puzzles-crossword'
LINKS = {
    '/puzzles/crossword/': (CROSS_LINK, '交差する文字の絞り方'),
    '/puzzles/shirupure/': (ROOM_LINK, '図解で分かる部屋の仕切り方'),
    '/nanpure/': ('/nanpure/guide/#section-4', '候補を消す練習問題'),
}
TARGETS = {SUDOKU, ROOMS, WORDS, NUMBERS, 'guide.html', 'puzzles/crossword/index.html', 'puzzles/shirupure/index.html'}


def diagram(rows, label, prompt, why, *, rooms=None, focus=(), answer=None, kind=''):
    width = len(rows[0])
    cells = []
    for i, c in enumerate(''.join(rows)):
        y, x = divmod(i, width)
        classes = []
        if i in focus:
            classes.append('clue')
        if rooms:
            if i in rooms:
                classes.append('room')
            if x and (i in rooms) != (i-1 in rooms):
                classes.append('left')
            if y and (i in rooms) != (i-width in rooms):
                classes.append('top')
        elif kind == 'number':
            block = 3 if width == 9 else 2
            if x and x % block == 0:
                classes.append('left')
            if y and y % block == 0:
                classes.append('top')
        if c == '■':
            classes.append('wall')
        value = '' if c in '.■' else escape(c)
        if answer and i in answer:
            classes.append('ask')
            value = f'<span>{value}</span><span>{answer[i]}</span>'
        cells.append(f'<span class="{" ".join(classes)}">{value}</span>')
    text = '、'.join(f'{i}行目 ' + ' '.join(row.replace('.', '空').replace('■', '黒'))
                     for i, row in enumerate(rows, 1))
    return f"""<div class="pare-diagram {kind}" style="--size:{width}">
<div class="pd-title">{label}</div><p>{prompt}</p>
<div class="pd-grid" role="img" aria-label="{escape(text)}">{''.join(cells)}</div>
<details><summary>答えと考え方</summary>{why}</details></div>"""


def room_guide(html):
    example = diagram(['○○..', '△△□.', '□...'], '3行 × 4列　部屋は2つ',
        'ひと部屋は6マス。○・△・□を一つずつ入れ、上下左右につながる形にします。左上の○と同じ部屋に入るのは、どちらの□でしょう？',
        '<p><strong>左下の□です。</strong> まず、並んだ○と○の間に線を引きます。左上の○は右へ進めないので、真下の△と同じ部屋になります。</p>'
        '<p>その△の右も△です。同じ印を二つ入れることはできないので、ここも仕切ります。まだ2マスしかないので、下の□へ進むしかありません。</p>'
        '<p>ここから下の段を右へたどります。上に曲がると、すでに入っている△か□が重なります。左端の縦3マスと、左下から右に続く3マスでちょうど6マス。残った右上の6マスにも、○・△・□が一つずつあります。</p>',
        rooms={0, 4, 8, 9, 10, 11}, kind='rooms')
    heading = '同じ印が並んだら、どこを仕切る？'
    html = html.replace('<li><a href="#section-2">', f'<li><a href="#first-room">{heading}</a></li><li><a href="#section-2">', 1)
    return html.replace('<section id="section-2">',
        f'<section id="first-room"><h2>{heading}</h2>{example}'
        '<p><a href="/puzzles/shirupure/">シルプレの練習問題で線を引く →</a></p></section><section id="section-2">', 1)


def route_link(number, steps, text):
    return (f'<a class="pd-route" href="/nanpure/learn/?p=P-{number}&amp;mode=explain">'
            f'{text}<span>全{steps}手の解説 →</span></a>')


def number_guide(html):
    pair = diagram(['8.1..54..', '..24....1', '.9.....68', '.....92..', '...871...',
                    '..62.....', '53.....9.', '7....61..', '..95..3.7'], '応用　裸のペアの見つけ方',
        '左から3列目の、上から7行目と8行目に注目。この2マスには、どちらにも同じ二つの候補が残ります。何と何でしょう？',
        '<p><strong>4と8です。</strong> 3列目には1・2・6・9があるので、残りは3・4・5・7・8。左下の枠には3・5・7があるため、注目した2マスには4と8しか入れられません。どちらの行にも4と8はまだありません。</p>'
        '<p>順番が決まらなくても、この2マスで4と8を使い切ります。だから3列目のほかのマスから4と8を消せます。たとえば4行3列は、行と枠だけでは4も8も消せない場所です。このペアを見つけると、両方を一度に消せます。</p>',
        kind='number', focus=[56,65])
    marker = '<a class="play" href="/nanpure/">'
    return html.replace(marker, pair + route_link('069550', 65, 'ペアから始まる実戦問題') + marker, 1)


def sudoku_guide(html):
    # A partial board illustrates a forced move. The first example is not a full puzzle.
    four = diagram(['12？4', '.41.', '2.43', '.3.1'], '01　行を見る',
        '4×4では1〜4を使います。上から1行目の「？」には、どの数字が入りますか？',
        '<p><strong>答えは3。</strong> 行にある1・2・4を消すと、残る数字は3です。同じ列にも右上の2×2の枠にも3はありません。</p>'
        '<p>次は左上の枠を見てください。1・2・4があるので、2行目の左端にも3が入ります。二つの3は行・列・枠がすべて違います。</p>',
        kind='number', focus=range(4), answer={2: 3})
    middle = diagram(['7..5？.6..', '68..7.2..', '52.618.34', '.7536..41', '941...326',
                      '36..9457.', '49.236.57', '..7.4..63', '..6..7..2'], '02　行・列・枠で候補を消す',
        '9×9の上から1行目、左から5列目の「？」を考えます。行と列を調べたら、最後に上の中央の3×3の枠を見てください。',
        '<p><strong>入るのは2です。</strong> 1行目に5・6・7があり、5列目には1・3・4・6・7・9があります。両方にないのは2と8。ここで候補メモに「2、8」と残せます。</p>'
        '<p>上の中央の枠を見ると、3行6列にすでに8があります。候補から8を消すと、2だけが残ります。</p>',
        kind='number', focus=[0,3,6,13,22,23,31,49,58,67], answer={4: 2})
    column = diagram(['..8.71.4.', '.2...59..', '7..2....3', '.1.73....', '..9...5..',
                     '....58.9.', '6....7..9', '..15...2.', '.8.94.3..'], '03　数字を決めて場所を探す',
        '左端の列のどこかに1が入ります。すでに盤面にある三つの1を手がかりに、置けない場所を消してみましょう。',
        '<p><strong>2行目の左端です。</strong> 1行目は6列目に1があります。3行目と7行目の左端には、すでに7と6が入っています。</p>'
        '<p>左側の真ん中の枠には4行2列に1があるので、4〜6行目には置けません。左下の枠も8行3列に1があります。残った場所は2行1列だけです。</p>',
        kind='number', focus=[*range(0,81,9),5,28,65], answer={9: 1})
    four += route_link('063359', 35, '9×9でも空きが一つの行を探す')
    middle += route_link('063354', 35, 'この盤面の続きを見る')
    column += route_link('063785', 58, 'この盤面の続きを見る')
    intro = ('<h2>候補を消していく実例</h2><p>まだ入る可能性のある数字を「候補」と呼びます。'
             'まずは空きが一つの行から。次の3問では、盤面の一部に注目して一手ずつ考えます。</p>')
    html = re.sub(r'<h2>候補を消していく実例</h2>.*?(?=<h3>手が止まったときの見直し方</h3>)',
                  lambda _: intro + four + middle + column, html, count=1, flags=re.S)
    return html.replace('まずは基本ルールと操作を確かめて、自分のペースで問題を選びましょう。',
                        '初めてなら、<a href="#section-4">4×4から始める3つの例題</a>で、数字の決め方を試せます。', 1)


def word_guide(html):
    example = diagram(['■オ■','カ？ラ','■ン■'], 'もう一歩　候補がいくつも浮かんだら',
        'ヨコは「カ？ラ」。カメラ、カワラ、カケラのどれも入ります。タテのカギは「お祭りで買って顔につけるもの」。真ん中に入る一文字は？',
        '<p><strong>メ</strong>を入れると、タテがオメン（お面）、ヨコがカメラになります。ワやケだとオワンやオケン。オワンは言葉になっても、顔につけるものではありません。</p>'
        '<p>逆にタテのカギが「みそ汁をよそう器」なら、オワンとカワラです。交点が決まったら、ヨコのカギにも合うか確かめましょう。</p>',
        kind='words', answer={4:'メ'})
    html = html.replace('<a class="play" href="/puzzles/crossword/">',
                        example + '<a class="play" href="/puzzles/crossword/">', 1)
    html = html.replace('<h2>クロスワード</h2>', '<h2>クロスワードの解き方</h2><p>一つのカギで答えが決まらないときは、交わる言葉の何文字目に当たるかを数えます。まずは最後の一文字、次に真ん中の一文字を考えましょう。</p>', 1)
    html = html.replace('<h2>シルプレ</h2>', '<h2>シルプレの解き方</h2><p>印の数とマスの数を別々に数えます。印がそろっても、広さが足りないときは空白のマスが必要です。</p>', 1)
    return html.replace('<a class="play" href="/puzzles/shirupure/">',
                        f'<p><a href="{ROOM_LINK}">次は3×4の図で、同じ部屋に入る□を探す →</a></p>'
                        '<a class="play" href="/puzzles/shirupure/">', 1)


def edit(html, path):
    if path not in TARGETS or 'data-pare-example' in html:
        return html
    if path == 'guide.html':
        for game, (url, label) in LINKS.items():
            marker = f'<div class="step-title"><a href="{game}">'
            if marker in html:
                end = html.index('</div>', html.index('</div>', html.index(marker)) + 6)
                html = html[:end] + f'<br><a data-pare-example href="{url}" style="display:inline-block;padding:10px 0">{label} →</a>' + html[end:]
        return html
    if path == 'puzzles/shirupure/index.html':
        # The embedded player hides the outer header once it is ready.
        return re.sub(r'(<details id="lesson-videos".*?</details>)',
                      lambda m: '<div class="pare-video-links" style="position:relative;flex:none">'
                      + m[1].replace('動画で見る（ルール・解き方・コツ）',
                                     '動画で解説').replace('<summary>', '<summary style="max-width:52%">', 1)
                      + f'<a data-pare-example href="{ROOM_LINK}" target="_blank" rel="noopener" '
                      'style="position:absolute;top:0;right:10px;display:flex;align-items:center;min-height:44px;'
                      'font-size:14px;color:#225742;font-weight:bold" aria-label="6マスの図解を別タブで開く">'
                      '6マスの図解 ↗</a></div>', html, count=1, flags=re.S)
    if path == 'puzzles/crossword/index.html':
        html = re.sub(r'<p class="kind-desc">タテ・ヨコのヒントから[^<]*</p>',
                      '<p class="kind-desc">「ヒントの具体性」で、カギの出し方を変えられます。言葉が浮かばないときは、先に短い答えを入れてから、交わるマスの文字を手がかりに戻ってみましょう。</p>', html, count=1)
        return html.replace('7×7のやさしい問題を解く →</button>',
            '7×7のやさしい問題を解く →</button>'
            f'<a data-pare-example href="{CROSS_LINK}" target="_blank" rel="noopener" '
            'style="display:block;text-align:center;padding:11px 0;color:inherit;font-size:14px;text-decoration:underline">'
            '例題でタテとヨコの解き方を試す ↗</a>', 1)
    result = {ROOMS: room_guide, SUDOKU: sudoku_guide, WORDS: word_guide, NUMBERS: number_guide}[path](html)
    if 'class="pare-diagram ' not in result:
        return html
    if path in (ROOMS, SUDOKU):
        title, desc = {
            SUDOKU: ('ナンプレの遊び方と解き方｜4×4・9×9の例題と候補メモ｜ナンプレ帳',
                     'ナンプレの基本ルールを、4×4と9×9の図で練習。空きが一つの行、二択のマス、1を置ける場所の順に3問を解説。実際の問題を最後まで一手ずつ確認できます。'),
            ROOMS: ('シルプレの遊び方と解き方｜6マスの部屋を作る図解｜パレあそび',
                    'シルプレで同じ印が並んだら、どこに線を引く？ 3行×4列の例題で、○・△・□を一つずつ入れて6マスの部屋を作る手順を図解します。練習問題の始め方や色メモの使い方も紹介。'),
        }[path]
        # The notebook repeats these strings in its social cards and WebPage metadata.
        previous = re.search('<title>([^<]+)</title>', result)
        summary = re.search('<meta name="description" content="([^"]+)"', result)
        if previous and summary:
            result = result.replace(previous[1], title).replace(summary[1], desc)
            result = re.sub(r'("name":")[^"]+(","url":"https://pareasobi.com/nanpure/(?:guide|shirupure)/")',
                            lambda m: m[1] + title + m[2], result, count=1)
        if path == SUDOKU:
            result = result.replace('遊び方と保存', '遊び方と解き方')
        result = result.replace('<time datetime="2026-12-03">2026-12-03</time>', '<time datetime="2026-12-18">2026-12-18</time>')
        result = result.replace('"dateModified":"2026-12-03"', '"dateModified":"2026-12-18"', 1)
    return result.replace('</head>', '<link data-pare-example rel="stylesheet" href="/assets/pare-examples.css"></head>', 1)
