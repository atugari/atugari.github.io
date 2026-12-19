"""Build static practice chapters and mount a matching exercise inside each game's help."""
from html import escape as esc
import json
import re
from pathlib import Path

SCRIPT = '<script defer src="/strategy/field-notes.js"></script>'
chapters = {}
games = {}
# Chapter: #slug | filter | label | headline | summary | cover symbol
# Game: path | title | help anchor | board | prompt | options (@ = cells) |
#       one-based answer sequence | hint | explanation
for line in Path(__file__).with_suffix('.txt').read_text(encoding='utf-8').splitlines():
    if line.startswith('#'):
        key, cat, tag, title, lead, symbol = line[1:].split('|')
        entries = []
        chapters[key] = (cat, tag, title, lead, symbol, entries)
        continue
    path, name, anchor, board, prompt, options, seq, hint, why = line.split('|')
    rows = board.split('/')
    cells = ''.join(rows)
    answer = list(map(int, seq.split('.')))
    choices = [] if options == '@' else options.split(',')
    if (len(set(map(len, rows))) != 1 or min(answer) < 1
            or max(answer) > len(choices or cells) or path in games):
        raise ValueError(line)
    slug = path.strip('/').replace('/', '-')
    link = '/strategy/' + key + '/#' + slug
    data = dict(rows=rows, prompt=prompt, choices=choices, answer=answer, hint=hint, why=why)
    payload = esc(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    host = f'<div data-field-note="{payload}"'
    games[path] = (anchor, host, link, name)
    steps = [choices[i-1] if choices else f'{(i-1)//len(rows[0])+1}行{(i-1)%len(rows[0])+1}列（{cells[i-1]}）' for i in answer]
    diagram = '<br>'.join(esc('　'.join(row)) for row in rows)
    fallback = (f'<p>{esc(prompt)}</p><figure>{diagram}</figure>{esc("　／　".join(choices))}'
                f'<details><summary>答えと考え方</summary>{esc(" → ".join(steps))}<p>{esc(why)}</p></details>')
    entries.append((slug, name, path, host + '>' + fallback + '</div>'))


def embed(html, path):
    if not path.endswith('/index.html') or 'data-field-note=' in html:
        return html
    game = path.removesuffix('index.html')
    item = games.get('nanpure/' if game == 'nanpure/play/' else game)
    if not item:
        return html
    anchor, host, link, name = item
    if game == 'nanpure/play/':
        anchor = '<h2>遊び方</h2>'
    if html.count(anchor) != 1:
        return html
    offset = html.index(anchor)
    if game == 'game-quiz/':
        offset += len('</ul>')
    elif game != 'puzzles/lee-frage/':
        offset += len(anchor)
    block = (host + ' data-compact></div>'
             f'<a href="{link}" target="_blank" rel="noopener" style="display:inline-block;'
             f'padding:8px 0;color:inherit;text-decoration:underline;font-size:14px">別タブで例題と解説を読む ↗</a>' + SCRIPT)
    # Both apps rebuild their initial HTML. Keep their examples outside the
    # managed root, with no extra controls alongside the game/editor canvas.
    if game == 'tile-atelier/':
        offset = html.index('</main>') + len('</main>')
        block = ('<style>main:not(:has(.landing,.help)) ~ .tile-practice{display:none}</style>'
                 '<aside class="tile-practice" style="width:min(92%,660px);margin:0 auto 24px">'
                 '<h2>小さな宝探しの例題</h2>' + block + '</aside>')
    if game == 'nanpure/':
        # home-layout.js moves this footer into the scrollable home screen.
        # A sibling would introduce a second vertical scroll on phones.
        offset = html.index('>', html.index('<footer class="nanpure-site-footer"')) + 1
        block = ('<style>@media print{.np-practice{display:none}}'
                 'body:has(.site-shell:not(.mode-home)) .np-practice{display:none}</style>'
                 '<aside class="np-practice" style="width:min(92%,660px);margin:18px auto">'
                 '<h2 style="font-size:18px">ナンプレの最初の一手</h2>' + block + '</aside>')
    return html[:offset] + block + html[offset:]


def cover(i, symbol):
    main, accent = [('493cb9','a99aff'),('104c64','76ddcc'),('7e384a','ffb39a'),
                    ('2f4379','89beff'),('4f365a','edb9ee')][i%5]
    tiles = ''
    for j in range(15):
        x, y = (j%5)*55+68, (j//5)*55+17
        fill = '#fff' if j==7 else '#'+accent if (j*7+i*3)%11 < 4 else '#ffffff24'
        tiles += f'<rect x="{x}" y="{y}" width="48" height="48" rx="11" fill="{fill}"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 192">'
            f'<rect width="400" height="192" fill="#{main}"/><g transform="rotate({-6 if i%2 else 6} 200 96)">'
            f'{tiles}<text x="202" y="106" text-anchor="middle" fill="#{main}" '
            f'font-family="sans-serif" font-size="30" font-weight="bold">{symbol}</text></g></svg>')


TOPICS = {
    'read-cross': 'クロスワード・シルプレ・和同開珎',
    'table-reads': 'ナイン・メンズ・モリスと五目オセ碁',
    'quick-play': 'ブロック崩しとポンの打ち返し方',
    'hand-memory': 'ソリティアの遊び方と神経衰弱のコツ',
    'move-order': '倉庫番と駐車場脱出の動かし方',
    'play-design': 'タイルアトリエとゲームクイズ',
    'number-gaps': 'ナンプレ・波及効果・Kropki',
    'sum-window': 'ジャパニーズサム・数式クロス・カクラス',
    'near-cells': 'スターバトル・テントと木・バトルシップ',
    'maze-turns': 'あみだ迷路と氷の迷路',
    'maze-items': '鍵と扉・ワープ・宝集め迷路',
    'loop-lines': 'スリザーリンク・ましゅ・ミッドループ',
    'route-marks': 'ナンバーリンク・アイスバーン・スラローム',
    'black-count': 'ヤジリン・クリーク・Tapa',
    'shade-patterns': 'へやわけ・のりのり・ノースリー',
    'area-shapes': '四角に切れ・フィルオミノ・ダブルチョコ',
    'pieces-fit': 'LITS・ペントミナス・ヘテロミノ',
    'corners': 'ごきげんななめ・さしがね・ペンシルズ',
}


def publish(root):
    catalog = root / 'strategy/index.html'
    index = catalog.read_text(encoding='utf-8')
    sitemap = root / 'sitemap.xml'
    xml = sitemap.read_text(encoding='utf-8')
    header = index[index.index('</head>'):index.index('<main')]
    footer = index[index.index('</main>'):]
    marker = '</article></div></div><div id="empty"'
    if marker not in index:
        raise ValueError('Strategy catalog end missing')
    cards = []
    for i, (key, (cat, tag, title, lead, symbol, entries)) in enumerate(chapters.items()):
        if key == 'read-cross':
            lead = 'クロスワードは縦と横の交点、和同開珎は中央の漢字に注目。シルプレでは印を一つずつ含む部屋を作ります。短い例題で最初の一手を試せます。'
        url = f'/strategy/{key}/'
        canonical = 'https://pareasobi.com' + url
        directory = root / url.strip('/')
        directory.mkdir(exist_ok=True)
        (directory / 'cover.svg').write_text(cover(i, symbol), encoding='utf-8')
        tags = ' '.join(item[1] for item in entries)
        links = ''.join(f'<a href="{url}#{slug}">{esc(name)}</a>'
                        for slug, name, _, _ in entries)
        count = len(entries)
        if f'data-key="{key}"' not in index:
            cards.append(f"""<article data-cat="{cat}" data-tags="{esc(tags)} 例題 練習" id="{key}">
<a class="story" href="{url}"><div class="art"><img src="{url}cover.svg" width="400" height="192" alt="" loading="lazy"></div>
<div class="copy"><b>{tag}　{count}問</b><h3>{title}</h3><p>{lead}</p></div></a>
<button hidden type="button" class="save" data-key="{key}" aria-pressed="false" aria-label="しおり　{title}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17 6 21Z"/></svg></button>
<div class="actions practice-actions"><a href="{url}" tabindex="-1">全{count}問を見る →</a>
<details class="by-game"><summary>ゲーム別に選ぶ</summary><div>{links}</div></details></div></article>""")
        nav, content = [], []
        for n, (slug, name, path, drill) in enumerate(entries, 1):
            nav.append(f'<a href="#{slug}">{name}</a>')
            content.append(f'<article id="{slug}"><b>{n:02} / {count:02}</b><h2>{name}</h2>{drill}'
                           f'<a class="play" href="/{path}">{name}を開く →</a>　<a href="#menu">目次へ</a></article>')
        topic = TOPICS.get(key, title)
        full = f'{topic}｜{tag}の練習問題｜パレあそび'
        page = f"""<!doctype html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{full}</title><meta name="description" content="{lead}">
<link rel="canonical" href="{canonical}"><meta property="og:url" content="{canonical}">
<meta property="og:type" content="article"><meta property="og:title" content="{full}">
<meta property="og:description" content="{lead}"><link rel="stylesheet" href="/strategy/style.css">
<style>#menu{{display:flex;flex-wrap:wrap;gap:8px}}#menu a{{background:white;border:1px solid var(--line);border-radius:14px;padding:10px;color:var(--accent);font-size:14px;font-weight:bold}}.read article:target{{border-color:var(--accent)}}.read article>a{{display:inline-flex;align-items:center;min-height:44px}}</style>
{SCRIPT}{header}<main class="wrap read lesson"><div class="jump"><a href="/strategy/#{key}">← 攻略・解説</a></div>
<b>{topic}　全{count}問</b><h1>{title}</h1><p>{lead}</p>
<div id="menu">{''.join(nav)}</div>{''.join(content)}
<div class="jump"><a href="/strategy/#{key}">攻略・解説の一覧に戻る</a></div>{footer}"""
        (directory / 'index.html').write_text(page, encoding='utf-8')
        if f'<loc>{canonical}</loc>' not in xml:
            xml = xml.replace('</urlset>', f'<url><loc>{canonical}</loc></url>\n</urlset>')
    if cards:
        index = index.replace(marker, '</article>' + ''.join(cards) + marker[len('</article>'):])
        index = re.sub(r'id="total">[0-9]+件', 'id="total">%d件' % (index.count('data-key="') - 1), index, count=1)
        catalog.write_text(index, encoding='utf-8')
    sitemap.write_text(xml, encoding='utf-8')
