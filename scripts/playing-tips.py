"""Edit the published Japanese help sections, leaving the game controls intact."""
from html import escape
from pathlib import Path
import re


def read_notes():
    result = {}
    for line in Path(__file__).with_suffix('.txt').read_text(encoding='utf-8').splitlines():
        if line.startswith('['):
            family = line[1:-1]
            continue
        slug, goal, question, answer = line.split('|')
        path = f'{family}/{slug}/index.html'
        if path in result or not all([goal, question, answer]):
            raise ValueError(path)
        result[path] = tuple(map(escape, (goal, question, answer)))
    return result


NOTES = read_notes()
RELATED = {}
for line in Path(__file__).with_name('related-games.txt').read_text(encoding='utf-8').splitlines():
    slug, theme, href, label = line.split('|')
    if slug in RELATED or not href.startswith(('/puzzles/', '/maze-books/', '/puzzle-books/')):
        raise ValueError(line)
    RELATED[slug] = f'<p data-related-game>{escape(theme)}なら、<a href="{escape(href)}">{escape(label)}</a>も遊べます。</p>'


def puzzle_help(html, note):
    # Older editions put the same intro and rules in two expandable sections.
    # Remove only text found above. Keep live paragraphs filled in by the player.
    start = html.index('<section class="about"')
    end = html.index('</section>', start)
    intro, help_text = html[:start], html[start:end]
    heading = re.search(r'<h2>「[^<]+」について</h2>(.*?)<h2>遊び方</h2>', help_text, re.S)
    if heading:
        extra = re.sub(r'<p>([^<]+)</p>', lambda m: '' if '>'+m[1]+'</p>' in intro else m[0], heading[1])
        help_text = help_text.replace(heading[0], note + extra + '<h2>遊び方</h2>', 1)
    help_text = re.sub(r'<h2>ルール</h2><p>([^<]+)</p>',
                       lambda m: '' if '>'+m[1]+'</p>' in intro else m[0], help_text)
    first = re.search(r'<p class="intro">([^<]+)</p>', intro)
    if first and ('<p class="kind-desc">'+first[1]+'</p>') in intro:
        intro = intro.replace('<p class="kind-desc">'+first[1]+'</p>', '', 1)
    # The original text alongside the difficulty buttons already explains saving.
    help_text = help_text.replace('タイトル画面で大きさと難易度を選んでください。問題の画面に移ります。',
                                  '遊びたい問題のボタンを押して始めます。')
    help_text = help_text.replace('間違えたときは「一つ戻す」で1手前に戻れます。「答え合わせ」を押すと、全部合っているかどうかが分かります。「全てリセット」を押すと、問題の最初の状態に戻ります。',
                                  '「一つ戻す」は直前の操作だけを取り消します。最初から解き直すときは「全てリセット」を押します。')
    help_text = help_text.replace('更新担当から受け取った公開用JSONを読み込めます。',
                                  '別の問題データを読み込む場合だけ、対応するJSONファイルを選びます。通常のプレイには不要です。')
    return intro + help_text + html[end:]


def maze_catalog(html, exercises):
    if 'data-maze-practice' in html:
        return html
    note = ('<p class="kind-desc">大きさは、とても小さい（10×10基準）から、とても大きい（40×40基準）まで5段階あります。'
            '形は12種類から選べます。組み合わせは300通りで、毎日30,000問が出ます。</p>')
    html = html.replace(note, '')
    html = html.replace('11種では、正方形・星・ハートなど12の形も選べます。',
                        '四角迷路と進み方に工夫がある10種は、10×10から40×40を基準にした5段階の大きさで、正方形・星・ハートなど12の形から選べます。1種類につき12の形×5段階の大きさ×5段階の難易度で300通り、毎日30,000問です。')
    def add_link(match):
        slug = 'maze-books/' + match[1]
        _, _, href, name = exercises[slug]
        return (match[0] + f'<a data-maze-practice href="{href}" style="display:inline-block;padding:12px;'
                f'color:inherit;text-decoration:underline">{name}の例題を試す</a>')
    return re.sub(r'<a class="lv-print" href="([a-z-]+/)">[^<]+</a>', add_link, html)


# Titles describe what the player can actually choose on the landing screen.
LANDINGS = {
    'puzzles/shirupure/index.html': (
        'シルプレ｜無料で遊べる部屋分けパズル全660問',
        '○・△・□を一つずつ入れて、同じ広さの部屋に仕切るオリジナルパズル。3つの練習問題で線の引き方を覚え、全660問に挑戦できます。途中の線やメモはブラウザに保存されます。'),
    'puzzles/crossword/index.html': (
        '無料クロスワードパズル｜7×7から11×11まで・印刷対応',
        '身近な言葉と具体的なヒントで始められる日本語のクロスワード。7×7・9×9・11×11から大きさを選び、スマホやパソコンで解いたり、10問ずつ印刷したりできます。'),
    'slitherlink/index.html': (
        'スリザーリンク｜簡単な4×4から遊べる無料パズル',
        '点をつないで一つの輪を作るスリザーリンク。4×4から12×12まで、やさしい問題から超難問までの4段階。初めてなら、線の引き方を試せる3×3の例題もあります。'),
    'solitaire/index.html': (
        'ソリティアの遊び方と無料ゲーム｜1枚めくり・3枚めくり',
        'トランプのソリティアをブラウザで遊べます。場札に置ける色と数字、空いた列や組札の使い方を例題で解説。初めてなら何度でも山札をめくり直せる「やさしい」から。'),
}


def landing(html, path):
    if path not in LANDINGS or '<title>' not in html:
        return html
    title, desc = LANDINGS[path]
    title += '｜パレあそび'
    html = re.sub(r'<title>[^<]*</title>', f'<title>{title}</title>', html, count=1)
    for key, value in [('name="description"', desc), ('property="og:title"', title),
                       ('property="og:description"', desc)]:
        html = re.sub(r'(<meta ' + key + r' content=")[^"]*"', lambda m: m[1] + value + '"', html)
    if path == 'puzzles/shirupure/index.html':
        # Keep all three videos accessible without pushing the player below them.
        if 'id="lesson-videos"' not in html:
            html = re.sub(r'<div class="explain-video"[^>]*>.*?</div>(?=<details class="shirupure-help")',
                          lambda m: '<details id="lesson-videos" class="shirupure-help"><summary>動画で見る（ルール・解き方・コツ）</summary>'
                          + '<div class="shirupure-help-body">' + m[0].replace('preload="metadata"', 'preload="none"')
                          + '</div></details><script>document.getElementById("lesson-videos").addEventListener("toggle",function(){'
                          + 'if(!this.open)this.querySelectorAll("video").forEach(v=>v.pause())})</script>', html, count=1, flags=re.S)
        html = html.replace('遊び方・解き方の実例・サイト情報', '遊び方・図解と練習問題・サイト情報')
        html = html.replace('盤面にある記号を手がかりに、ルールに沿って部屋を区切るパズルです。まずは用意された問題で遊んでみてください。',
                            '初めてなら「練習からはじめる」を押します。たとえば○の隣にもう一つ○があれば、その間をタップして線を引きます。同じ部屋に○を二つ入れられないからです。')
    elif path == 'puzzles/crossword/index.html' and 'id="small-crossword"' not in html:
        html = re.sub(r'<p class="subtitle">[^<]+</p>', """<p class="subtitle">タテとヨコの言葉が交わるマスには同じ文字が入ります。まずは小さめの7×7で、身近な言葉を具体的なヒントから当ててみましょう。</p>
<button id="small-crossword" type="button" class="btn btn-main" style="display:flex;margin:12px auto;padding:10px 16px;min-height:46px" disabled>7×7のやさしい問題を解く →</button>""", html, count=1)
    elif path == 'slitherlink/index.html' and 'href="guide.html#lesson"' not in html:
        html = re.sub(r'<p class="intro">[^<]+</p>', """<p class="intro">初めてなら「4×4」を開いて「やさしい」を選びましょう。途中の線はこの端末に残ります。</p>
<a class="guide-link" href="guide.html#lesson">簡単な3×3の例題で線の引き方を試す →</a>""", html, count=1)
    elif path == 'solitaire/index.html':
        if 'たとえば黒の8の上に' not in html:
            html = html.replace('空の列にはKだけ置けます。', '空の列にはKか、Kから始まる並びを移せます。')
            html = html.replace('山札を押してカードをめくり、',
                                'たとえば黒の8の上に赤の7を移せます。7のすぐ下に裏向きの札があれば、移したあとで表になります。山札を押してカードをめくり、', 1)
    return html


def available_levels(html):
    """Remove empty play/print pairs from the day's generated difficulty list."""
    def present(m):
        if re.search(r'class="lv-print"[^>]*>0問を印刷</button>', m[0]):
            return ''
        return m[0]
    html = re.sub(r'<div class="lv-cell">.*?</div>', present, html, flags=re.S)
    html = re.sub(r'<details class="size-fold"[^>]*>.*?</details>',
                  lambda m: m[0] if 'class="lv-btn"' in m[0] else '', html, flags=re.S)
    return html


def edit(html, path, exercises):
    if path == 'game-quiz/library.html' and 'id="quiz-search-count"' not in html:
        total = html.count('class="qrow"')
        html = html.replace('<title>全問と解説 | ゲームクイズ | パレあそび</title>',
                            f'<title>ゲームクイズの答えと解説｜作品名で全{total:,}問を検索｜パレあそび</title>')
        return html.replace('<nav class="jump"', """<div class="quiz-search" hidden>
<label for="searchBox">問題・答え・解説から探す</label>
<div><input id="searchBox" type="search" placeholder="例　ファミコン 1983" autocomplete="off">
<button type="button" id="quiz-reset">全問を表示</button></div>
<span id="quiz-search-count" role="status"></span></div>
<script defer src="./library-search.js"></script><nav class="jump" """.rstrip(), 1)
    if path.startswith('puzzles/') and 'class="lv-cell"' in html:
        html = available_levels(html)
    html = landing(html, path)
    if path == 'maze-books/index.html':
        return maze_catalog(html, exercises)
    if path in ('puzzles/shirupure/index.html', 'puzzles/crossword/index.html'):
        html = html.replace('href="/puzzles/" style="color:inherit"', 'href="/puzzle-books/" style="color:inherit"')
        if path == 'puzzles/crossword/index.html':
            # Leave keyboard and direction instructions beside the actual grid.
            html = html.replace('<p>マスを押すと、そのマスから始まる言葉が選ばれます。もう一度押すとタテとヨコが切り替わります。カギの一覧を押しても選べます。文字はひらがなで入れても大丈夫です。</p>',
                                '<p>たとえば「空に浮かぶ白いもの」の答えを「くも」と考えたら、交点が「も」になるかを縦のカギでも調べます。交点をもう一度押すと、同じマスでタテとヨコを切り替えられます。</p>')
        return html
    if path not in NOTES or 'data-playing-tip' in html:
        return html
    goal, question, answer = NOTES[path]
    family = path.split('/')[0]
    title = re.search(r'<title>([^<]+)</title>', html)
    if not title:
        # Partial HTML may also pass through the ad filter. The full site
        # validator independently requires a title on every sitemap page.
        return html
    name = re.split('[｜|]', title[1])[0].strip()
    html = re.sub(r'<title>[^<]+</title>', f'<title>{name}｜{goal}｜パレあそび</title>', html, count=1)
    level = 'h2' if 'id="about-fold"' in html else 'h3'
    tip = f'<{level} data-playing-tip>{question}</{level}><p>{answer}</p>'
    if family == 'puzzle-books':
        lead = 'お絵かきロジック（イラストロジック）' if path == 'puzzle-books/nonogram/index.html' else name
        description = f'{lead}の無料問題。{goal}パズルです。{question}　解き方の例を読んでブラウザで遊べます。1問ずつの印刷やまとめて印刷にも対応。'
        html = re.sub(r'<meta name="description" content="[^"]+">', f'<meta name="description" content="{description}">', html, count=1)
        html = html.replace('組み合わせのボタンを押すと、すぐに遊べます。', goal + 'パズルです。', 1)
        html = html.replace('<summary>この問題帳について</summary><p>用意された問題から難易度と大きさを選んで遊べます。途中の入力はこのブラウザに保存します。</p>',
                            '<summary>解き方のヒント・難易度・印刷</summary>' + tip, 1)
        html = re.sub(r'<h3>遊び方</h3><p>組み合わせのボタンを押すと、すぐに問題が始まります。[^<]*?印刷できます。</p>',
                      '<h3>操作と印刷</h3><p>大きさと難易度を選んで開始します。「一つ戻す」で直前の操作を取り消せます。入力はこのブラウザに自動保存されます。「この問題を印刷」は今の1問、「まとめて印刷」は同じ条件の問題をまとめて印刷します。</p>', html)
        html = html.replace('この実装はすべての使用可能なマスを線が通る形式です。','空いているマスにもすべて線を通します。')
    elif family == 'puzzles' and 'id="about-fold"' not in html:
        html = re.sub(r'<p>[^<]+は、自分のペースで考えて遊べるパズルです。[^<]*</p>', tip, html, count=1)
        html = html.replace('難易度は問題の探索量や手数などを用いた推定です。途中の入力は、このブラウザ内に保存されます。',
                            '難易度は探索量や手数などから推定した目安です。')
        description = f'{name}は、{goal}パズルです。{question}　具体例で解き方を確かめ、今日の問題に挑戦できます。印刷・PDF保存にも対応。'
        html = re.sub(r'<meta name="description" content="[^"]+">', f'<meta name="description" content="{description}">', html, count=1)
    else:
        if family == 'puzzles':
            html = puzzle_help(html, tip)
            html = html.replace('用意された問題です。大きさと難易度を選ぶと、その組み合わせの問題から1問が出ます。解いている途中の入力は、この端末に残ります。',
                                '大きさを開き、難易度を選んで始めます。途中の入力はこのブラウザに保存されます。')
            html = re.sub(r'問題は今日の(\d+)問です', r'今日の問題は全\1問です', html)
            html = re.sub(r'今日の問題は全(\d+)問（[^＜<]*?組み合わせ）です。', r'今日の問題は全\1問です。出題のある組み合わせだけを表示しています。', html)

            description = f'{name}は、{goal}パズルです。{question}　例題と解き方のコツを読んで、日替わりの問題をブラウザで遊べます。'
            html = re.sub(r'<meta name="description" content="[^"]+">', f'<meta name="description" content="{description}">', html, count=1)
        else:
            route = goal + ('進む' if goal.endswith('へ') else '')
            if path == 'maze-books/timed/index.html':
                route = '最初の一歩から時間を計り、出口を目指す'
            description = f'{name}は、{route}迷路ゲームです。{question}　進み方を例で確認し、大きさと難易度を選んで日替わりの問題に挑戦できます。'
            html = re.sub(r'<meta name="description" content="[^"]+">', f'<meta name="description" content="{description}">', html, count=1)
            html = re.sub(r'<h2>楽しみ方</h2><p>[^<]+</p>', tip, html, count=1)
            # Keep the live control instructions on the board.
            html = html.replace('<p>なぞる・スワイプ・隣のマスを押す・矢印キーで操作。斜めの候補は Shift＋矢印で切り替えられます。</p>',
                                '<p>指で道をなぞるか、隣のマスを押して進みます。キーボードでは矢印キーを使い、斜めの候補が複数ある場合はShiftを押しながら矢印キーで切り替えます。</p>')
        html = html.replace('<p>最初は小さい盤面で遊び方に慣れて、慣れてきたら大きな盤面に挑戦するのがおすすめです。</p>', '')
        html = re.sub(r'<h2>楽しみ方</h2><p>今日の問題を[^<]+</p>', '', html)
    related = RELATED.get(path.split('/')[1])
    if related and 'data-related-game' not in html:
        end = html.index('</p>', html.index('data-playing-tip')) + len('</p>')
        html = html[:end] + related + html[end:]
    if html.count('data-playing-tip') != 1:
        raise ValueError('Unexpected help section in '+path)
    return html
