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


def edit(html, path, exercises):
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
            description = f'{name}は、{goal}パズルです。{question}　例題と解き方のコツを読んで、日替わりの問題をブラウザで遊べます。'
            html = re.sub(r'<meta name="description" content="[^"]+">', f'<meta name="description" content="{description}">', html, count=1)
        else:
            html = re.sub(r'<h2>楽しみ方</h2><p>[^<]+</p>', tip, html, count=1)
            # Keep the live control instructions on the board.
            html = html.replace('<p>なぞる・スワイプ・隣のマスを押す・矢印キーで操作。斜めの候補は Shift＋矢印で切り替えられます。</p>',
                                '<p>指で道をなぞるか、隣のマスを押して進みます。キーボードでは矢印キーを使い、斜めの候補が複数ある場合はShiftを押しながら矢印キーで切り替えます。</p>')
        html = html.replace('<p>最初は小さい盤面で遊び方に慣れて、慣れてきたら大きな盤面に挑戦するのがおすすめです。</p>', '')
        html = re.sub(r'<h2>楽しみ方</h2><p>今日の問題を[^<]+</p>', '', html)
    if html.count('data-playing-tip') != 1:
        raise ValueError('Unexpected help section in '+path)
    return html
