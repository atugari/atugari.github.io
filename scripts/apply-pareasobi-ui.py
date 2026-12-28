"""Apply display and ad placement changes to the assembled GitHub Pages tree."""
from html import escape, unescape
from html.parser import HTMLParser
import json
import runpy
from pathlib import Path
import os
import re
import shutil
import sys
from urllib.parse import unquote, urljoin, urlsplit
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET


LOCALE_PAGES = runpy.run_path(str(Path(__file__).with_name("locale-pages.py")))
FIELD_NOTES = runpy.run_path(str(Path(__file__).with_name("field-notes.py")))
GUIDE_EXAMPLES = runpy.run_path(str(Path(__file__).with_name("guide-examples.py")))
PLAYING_TIPS = runpy.run_path(str(Path(__file__).with_name("playing-tips.py")))

UI_CSS = "/assets/pare-ui.css"
GAME_CSS = "/assets/pare-game.css"
GAME_JS = "/assets/pare-game.js"
INPUT_JS = "/assets/pare-input.js"
LINK_CSS = "/assets/pare-links.css"
LINK_JS = "/assets/pare-links.js"
GAME_ROOTS = set("""
    15puzzle 2048 breakout dodge game-quiz gomoku-osego kuuki lightsout mahjong
    mahjong-solitaire memory merge-catch minesweeper mole morris nanpure ochimono
    paledrop pong reversi samegame simon slitherlink snake sokoban solitaire
    tile-atelier tube-sort four puzzles puzzle-books maze-books
""".split())


def game_navigation(path):
    parts = path.parts
    if len(parts) == 2:
        return ((parts[0] in GAME_ROOTS and parts[1] == "index.html")
                or path.as_posix() in {"four/pb-play.html", "nanpure/share.html"})
    if len(parts) != 3 or parts[-1] != "index.html":
        return False
    root, section, _ = parts
    if section in {"morris", "reversi"}:
        return True
    if root in {"puzzles", "puzzle-books", "maze-books"}:
        return True
    if root == "kuuki":
        return section == "ranking"
    return root == "nanpure" and section in {
        "play", "learn", "guide", "daily-sudoku", "killer-sudoku", "large-sudoku",
        "shirupure", "print", "sudoku-types",
    }


ADS_CSS = "/assets/pare-advertising.css"
ADS_JS = "/assets/pare-advertising.js"
ADS_CLIENT = "ca-pub-5560584474086870"
ADSENSE_ARTICLES = {
    "about.html": "PARE_ADSENSE_ABOUT_SLOT",
    "faq.html": "PARE_ADSENSE_FAQ_SLOT",
    "guide.html": "PARE_ADSENSE_GUIDE_SLOT",
}
# Reuse the approved responsive guide display unit. Never apply this to all games.
GAME_GUIDES = {
    "tile-atelier/guide/index.html": ("atelier-guide", "</main>"),
    "first-move/index.html": ("first-move", "</main>"),
    "puzzle-books/index.html": ("books", "<footer"),
    "kuuki/index.html": ("casual", "<footer"),
    "game-quiz/library.html": ("quiz", "</main>"),
    "game-quiz/about.html": ("sources", "</main>"),
    "nanpure/guide/index.html": ("sudoku-guide", "</main>"),
    "nanpure/sudoku-types/index.html": ("sudoku-sudoku-types", "</main>"),
    "nanpure/print/index.html": ("sudoku-print", "</main>"),
    "nanpure/killer-sudoku/index.html": ("sudoku-killer-sudoku", "<footer"),
    "nanpure/large-sudoku/index.html": ("sudoku-large-sudoku", "<footer"),
    "nanpure/daily-sudoku/index.html": ("sudoku-daily-sudoku", "</main>"),
    "nanpure/shirupure/index.html": ("sudoku-shirupure", "</main>"),

    "paledrop/guide/index.html": ("guide", '</main>'),
    "slitherlink/guide.html": ("slither", '</main>'),
}
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
CLOSED_PAGES = {"/puzzles/studio/"}
SITE_INFORMATION = {
    "404.html", "about.html", "contact.html", "faq.html",
    "guide.html", "privacy.html", "terms.html",
}
NON_SITE_DIRS = {"scripts", "docs", "node_modules", "owner-app", "nanpure-api"}


class PageMarkup(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.line_starts = [0, *(match.end() for match in re.finditer("\n", html))]
        self.head_end = None
        self.body_start = None
        self.footer_start = None
        self.ad_block = None
        self.ad_block_end = None
        self.ad_button = None
        self.ad_button_end = None
        self.publisher = None
        self.noindex = False
        self.page_title = self.heading = self.description = self.language = False
        self.privacy_link = False
        self.links = set()
        self.images = set()
        self.publishers = []
        self.canonicals = []
        self.redirect = False
        self.styles = set()
        self.scripts = set()
        self.ads = []
        self.ad_start = None
        self.policy_edits = []
        self.ad_resources = []
        self.ad_script_start = None
        self.feed(html)
        self.close()

    def position(self):
        line, column = self.getpos()
        return self.line_starts[line - 1] + column

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        offset = self.position()
        if tag == "html":
            self.language = bool(attrs.get("lang"))
        elif tag == "title":
            self.page_title = True
        elif tag == "h1":
            self.heading = True
        elif tag == "a" and self.body_start is not None and attrs.get("href"):
            href = attrs["href"].strip()
            self.links.add(href)
            if "privacy" in href:
                self.privacy_link = True
        if tag == "img":
            self.images.update(attrs[key] for key in ("src", "data-src") if attrs.get(key))
        if tag == "body" and self.body_start is None:
            self.body_start = offset
        if tag == "footer" and self.footer_start is None:
            self.footer_start = offset
        if tag == "aside" and attrs.get("class") == "pare-advertising":
            self.ad_block = offset
        if tag == "button" and attrs.get("id") == "pare-ad-privacy":
            self.ad_button = offset
        if tag == "link" and attrs.get("href"):
            href = attrs["href"]
            self.styles.add(href)
            if "canonical" in (attrs.get("rel") or "").lower().split():
                self.canonicals.append(href)
            if href == ADS_CSS:
                self.ad_resources.append((offset, offset + len(self.get_starttag_text()), ""))
        if tag == "meta":
            self.read_meta(attrs, offset)
        if tag == "script" and attrs.get("src"):
            src = attrs["src"]
            self.scripts.add(src)
            if src in (ADS_JS, "/nanpure/assets/guide-banner.js"):
                self.ad_script_start = offset
            url = urlsplit(src) if "adsbygoogle.js" in src else None
            if (url and url.hostname == "pagead2.googlesyndication.com"
                    and url.path == "/pagead/js/adsbygoogle.js"):
                self.ad_start = offset

    def read_meta(self, attrs, offset):
        header = (attrs.get("http-equiv") or "").lower()
        name = (attrs.get("name") or "").lower()
        if name == "google-adsense-account":
            self.publisher = attrs.get("content")
            self.publishers.append(self.publisher)
        if name in ("robots", "googlebot"):
            tokens = re.split(r"[,\s]+", (attrs.get("content") or "").lower())
            self.noindex |= "noindex" in tokens or "none" in tokens
        if name == "description":
            self.description = bool((attrs.get("content") or "").strip())
        if header == "refresh":
            self.redirect = True
        if header != "content-security-policy":
            return
        # Keep the rest of the policy byte-for-byte. These maze pages allow
        # inline styles but need permission for the two same-origin stylesheets.
        tag = self.get_starttag_text()
        directive = re.search(r"\bstyle-src 'unsafe-inline'(?=;|[\x22'])", tag)
        if directive:
            endpoint = offset + directive.end()
            self.policy_edits.append((endpoint, endpoint, " 'self'"))

    def handle_endtag(self, tag):
        offset = self.position()
        if tag == "head" and self.head_end is None:
            self.head_end = offset
        if tag == "aside" and self.ad_block is not None and self.ad_block_end is None:
            self.ad_block_end = offset + len("</aside>")
        if tag == "button" and self.ad_button is not None and self.ad_button_end is None:
            self.ad_button_end = offset + len("</button>")
        if tag == "script":
            end = offset + len("</script>")
            if self.ad_start is not None:
                self.ads.append((self.ad_start, end, ""))
                self.ad_start = None
            if self.ad_script_start is not None:
                self.ad_resources.append((self.ad_script_start, end, ""))
                self.ad_script_start = None


def page_kind(path):
    if path.as_posix() in SITE_INFORMATION:
        return "information"
    if path.parts[0] == "puzzle-books":
        return "puzzle-catalog" if len(path.parts) == 2 else "puzzle-book"
    if path.parts[0] in {"maze-books", "puzzles"} or path.as_posix() == "nanpure/play/index.html":
        return "pencil-and-maze"
    if path.parts[0] == "nanpure":
        return "nanpure"
    return "standard"


def configured_slots(environment):
    # The repository flag records an account-side setup: automatic ads off,
    # certified CMP published, and the IDs copied from real display ad units.
    if environment.get("PARE_ADSENSE_READY") != "true":
        return {}
    slots = {}
    for path, name in ADSENSE_ARTICLES.items():
        value = environment.get(name, "").strip()
        if value and not re.fullmatch(r"[0-9]{10}", value):
            raise ValueError(f"{name} must be a ten-digit AdSense display unit ID")
        if value:
            slots[path] = value
    if not slots:
        raise ValueError("An enabled AdSense build needs at least one display unit ID")
    return slots


def ad_markup(slot):
    return (
        '<aside class="pare-advertising" aria-label="広告" hidden>'
        '<p class="pare-ad-label">広告</p>'
        f'<ins class="adsbygoogle" style="display:block" data-ad-client="{ADS_CLIENT}" '
        f'data-ad-slot="{slot}" data-ad-format="horizontal" data-full-width-responsive="false"></ins>'
        '</aside>'
    )


# The maze picker already shows the rules. Use the second copy for a worked tip.
MAZE_TIPS = {
    "square": "右と下の両方が開いていたら、片方を指で押さえてもう一方を目でたどります。行き止まりなら指の所から再開できます。",
    "radial": "中心へ入れる最後の切れ目を見つけ、そこから外へ一輪ずつ戻ってみましょう。同じ輪を半周してから内側へ入る道も見つかります。",
    "hex": "分かれ道では、入ってきた辺から時計回りに残りの5辺を見ます。斜めの道を一つ見落とすだけで、行き止まりに見えることがあります。",
    "triangle": "次のマスは上向きでしょうか、下向きでしょうか。辺を一つ渡るたびに向きが変わります。同じ向きの三角へ直接進む線を引いたら、角をまたいでいます。",
    "amidakuji": "下の「当」から逆に上り、横棒に出会うたびに渡ってみましょう。上に出た位置が入口です。下り直して同じ横棒を逆順に通るか確かめます。",
    "number": "今が7で、隣に8が二つ。どちらにも進めそうなときは、その先に9があるかを見てください。9に届かない方は候補から外せます。",
    "dots": "近くに次の番号が見えても、まず今いる点から出る線を一本ずつ目で追います。途中で別の線と交差しても、そこで乗り換えないようにしましょう。",
    "dark": "行き止まりから戻ったら、明るくなった道の両側を見ます。まだ暗い場所に接する分岐が、次に探す候補です。",
    "key": "扉Aの奥に鍵Bがあるなら、扉Bより先に解くのは扉Aです。鍵を取った帰りにも同じ扉が通れるので、往復する道も候補に残します。",
    "warp": "出口の隣がAなら、遠くのAまでの歩数を先に数えます。入口に乗った一歩で移動が済むので、転送分をもう一歩と数えないのがコツです。",
    "arrow": "右向きの矢印の左隣が壁でも、上や下から入れる場合があります。矢印が制限するのは、そのマスを出る向きです。",
    "break": "ひびの両側を、壁を壊さずに行き来できるか調べましょう。遠回りでも通れるなら、残り1回は別の区画に入るために取っておけます。",
    "ice": "出口を左右に通り過ぎるときは、上下のどちらからなら止まれるかを見ます。次はその列に滑り込んだときに止めてくれる壁を探します。",
    "treasure": "一本道の奥に宝があるなら、分岐に戻る分も数えます。ただし、その先に出口もあるなら最後に回すと、戻る道を省けます。",
    "timed": "動く前に、入口から最初の分かれ道までと、出口に入る直前の道を見ておきます。終盤で見覚えのある曲がり角に出たときに迷いにくくなります。",
}


def maze_tip(html, path):
    if len(path.parts) != 3 or path.parts[0] != "maze-books" or path.name != "index.html":
        return html
    kind = path.parts[1]
    if kind not in MAZE_TIPS:
        return html
    # The picker always opens problem 1. Teach the actual controls and avoid
    # repeating the first sentence of the rules above the difficulty buttons.
    html = re.sub(r'<p class="kind-desc">[^<]+</p>(?=<p class="kind-desc">[^<]+</p><p class="kind-desc">)',
                  '', html, count=1)
    html = html.replace("その日に新しく公開された問題です。", "").replace(
        "その組み合わせの100問から1問が出ます。", "1問目が開きます。問題番号を選ぶと100問の中から好きな問題に移れます。")
    html = html.replace('<label>表示<select id="zoom"', '<label>倍率<select id="zoom"')
    if kind in {"number", "dots"}:
        # Keep both numbers legible even on the largest boards. Always read the
        # current node on redraw, including after undo, restart and print.
        html = html.replace("by('state').textContent=desc;",
                            "by('state').textContent=outcome ? desc : "
                            "'今は'+p.nodes[s.at].num+'。次は'+(p.nodes[s.at].num+1)+'へ。';")
        html = html.replace('<option value="4">拡大 4倍</option></select>',
                            '<option value="4">拡大 4倍</option><option value="6">拡大 6倍</option></select>')
    if kind == "amidakuji":
        start = "最初は全体を見て入口を選びます。拡大したまま別の入口を探すには左右の矢印キーを使います。"
    elif kind in {"number", "dots"}:
        start = "数字が小さいときは「倍率」で拡大します。今いる場所と次に探す数字は盤面の上でも確認できます。"
    else:
        start = "道が細くて進みにくいときは「倍率」で拡大します。出口の場所を見直すときは「全体」に戻します。"
    html = html.replace("<h2>遊び方</h2><p>タイトル画面で大きさと難易度を選んでください。問題の画面に移ります。</p>",
                        "<h2>遊び方</h2><p>" + start + "</p>")
    duplicate = re.search(r'<h2>「[^<]+」について</h2><p>([^<]+)</p><p>([^<]+)</p>(?=<h2>遊び方)', html)
    if not duplicate or not all(t in html[:duplicate.start()] for t in duplicate.groups()):
        return html
    example = "<h2>迷ったときの一手</h2><p>" + MAZE_TIPS[kind] + "</p>"
    if kind in {"square", "ice", "warp", "treasure"}:
        example += '<p><a href="/maze-lab/">同じ地図で4つの迷路を解き比べる</a></p>'
    return html[:duplicate.start()] + example + html[duplicate.end():]


# Keep reading links inside the existing help or after the lesson, outside play controls.
READING_LINKS = {
    'weko/guide/index.html': ('<h2>今の1組と、次の1組</h2>', '/strategy/weko-reply/', '同じ1組でも、次の一手は変わる'),
    'paledrop/index.html': ('<p><a href="guide/#points">得点表とCPU対戦の例を見る</a></p>', '/strategy/paledrop-defense/', 'おじゃま2段を消すなら、3段で足りる？'),
    'psi-clock/index.html': ('<h3>時計盤を操る4枚のカード</h3>', '/strategy/clock-last/', '最終手で同点から勝ち越せる？'),
    'maze-lab/index.html': ('<a href="/maze-books/treasure/">宝集め迷路で遊ぶ</a></article>', '/strategy/maze-design/', '迷路の壁を一つ消すと、なぜ解けない？'),
    'reversi/index.html': ('<h2>勝つためのコツ</h2>', '/strategy/last-two/', '残り2マス。5枚返すと負ける局面'),
    'tube-sort/index.html': ('<summary>遊び方</summary>', '/strategy/pour/', '空の試験管を使わず、2色を仕分ける'),
    'samegame/index.html': ('<summary>遊び方</summary>', '/strategy/join/', '2個の組を残すと何点増える？'),
    '15puzzle/index.html': ('<summary>遊び方</summary>', '/strategy/slide/', '3枚を1手で動かす空きマスの使い方'),
    'snake/index.html': ('<summary>遊び方</summary>', '/strategy/snake-star/', '星を追う前に、戻る道を読む'),
    'puzzle-books/skyscrapers/index.html': ('<h3>最初の一手の例</h3>', '/strategy/towers/', '左右のヒントを足すと、4の場所が決まる'),
    'puzzle-books/kakuro/index.html': ('<h3>最初の一手の例</h3>', '/strategy/pair-sums/', '合計16と合計10、交点の候補は？'),
    'puzzle-books/nonogram/index.html': ('<h3>最初の一手の例</h3>', '/strategy/runs/', '「3・2」の間に白が入る場所'),
    'puzzle-books/hashi/index.html': ('<h3>最初の一手の例</h3>', '/strategy/bridges/', '端の3から橋を何本ずつかける？'),
    'puzzle-books/hitori/index.html': ('<h3>最初の一手の例</h3>', '/strategy/sandwich/', '両側が同じ数なら、真ん中は白'),
    'puzzle-books/nurikabe/index.html': ('<h3>最初の一手の例</h3>', '/strategy/sea/', '斜めに並ぶ二つの島から、海を決める'),
    'puzzles/futoshiki/index.html': ('<h2>遊び方</h2>', '/strategy/inequality/', '不等号が3つ続くと、何が残る？'),
    'puzzles/takuzu/index.html': ('<h2>遊び方</h2>', '/strategy/binary/', '空きが2マス。決め手は別の行'),
    '2048/index.html': ('<summary>遊び方</summary>', '/strategy/mini/#tiles', '4が3枚並んだらどちらに寄せる？'),
    'lightsout/index.html': ('<summary>遊び方</summary>', '/strategy/mini/#lights', '灯りが増えても2手で消せる形'),
    'minesweeper/index.html': ('<summary>遊び方</summary>', '/strategy/mini/#mine', '二つの1から安全な場所を探す'),
    'morris/index.html': ('<h3>9. 勝つためのコツ</h3>', '/guide.html#practice', '一手で二つの狙いを作る'),
    'sokoban/index.html': ('<summary>遊び方</summary>', '/guide.html#practice', '箱を押す前に立ち位置を調べる'),
    'puzzle-books/index.html': ('<p><a href="/first-move/">6つの例題を図で見る</a>と、長さや面積から決める手順も確かめられます。</p>', '/strategy/', 'パズルの攻略記事をゲーム名で探す'),
    'weko/index.html': ('<a href="/weko/guide/" target="_blank" rel="noopener">初手の図解</a>', '/strategy/weko-reply/', '応手の図解'),
}


def reading_link(html, path):
    item = READING_LINKS.get(path.as_posix())
    if item is None:
        return html
    anchor, url, title = item
    if 'data-pare-reading' in html or html.count(anchor) != 1:
        return html
    if path.as_posix() == 'weko/index.html':
        link = f'<a data-pare-reading href="{url}" target="_blank" rel="noopener">応手</a>'
        return html.replace(anchor, anchor.replace("初手の図解", "初手") + link, 1)
    else:
        link = (f'<p data-pare-reading><a href="{url}" style="color:inherit;text-decoration:underline;'
                f'text-underline-offset:.2em;display:inline-block;padding-block:10px">図解　{title}</a></p>')
    # Keep the active game open while a reader tries a separate position.
    if url.startswith("/strategy/") and url not in {"/strategy/", "/strategy/paledrop-defense/"} and path.as_posix() != "weko/index.html":
        activity = url.split("#")[-1] if "#" in url else url.rstrip("/").split("/")[-1]
        link += (f'<div data-drill="{activity}" data-inline></div>'
                 '<script defer src="/strategy/drills.js"></script>')
    return html.replace(anchor, anchor + link, 1)


def lesson_shelf(html, path):
    """Keep video and text guides within reach of the puzzle controls."""
    if ('data-video-slot="explanation"' not in html or 'id="pare-lessons"' in html
            or path == 'puzzles/shirupure/index.html'):
        # Shirupure has a separate collapsible shelf above a full-height iframe.
        return html
    game = FIELD_NOTES['games'].get(path.removesuffix('index.html'))
    article = READING_LINKS.get(path)
    if game:
        href = game[2]
    elif article:
        href = article[1]
    else:
        return html
    group = re.search(r'<div class="explain-video" data-video-slot="explanation"[^>]*>(.*?)</div>', html, re.S)
    if not group or group[1].count('<video ') != 3:
        return html
    # Retain the original file URLs, headings and native controls without JS.
    content = group[1].replace('preload="metadata"', 'preload="none"')
    title_end = content.index('</h2>') + len('</h2>')
    top = ('<div class="lesson-head">' + content[:title_end]
           + f'<a href="{escape(href)}" target="_blank" rel="noopener" aria-label="例題を解く（別タブで開きます）">'
             '例題を解く <span aria-hidden="true">↗</span></a></div>')
    html = (html[:group.start()] + '<div class="explain-video" data-video-slot="explanation" id="pare-lessons">'
            + top + content[title_end:] + '</div>' + html[group.end():])
    return html.replace('<title>', '<link rel="stylesheet" href="/assets/pare-lessons.css"><title>', 1)


def update_page(html, path, slot=None, *, active_release=None):
    # Guides can outlive the version of the notebook they originally linked to.
    if active_release and path.parts[0] == "nanpure" and path.as_posix() in GAME_GUIDES:
        html = re.sub(r'(/nanpure/releases/)\d{4}\.\d{2}\.\d{2}\.\d+(/(?:site-theme\.js|favicon\.svg))',
                      lambda m: m[1] + active_release + m[2], html)
    # PSI CLOCK hides nav text on narrow phones. Give the directory link its
    # own back arrow so it stays distinct from the in-game house button.
    if path.as_posix() == "psi-clock/index.html" and "data-pare-clock-back" not in html:
        html = html.replace(
            '<a class="btn plain" href="/#card-100" style="text-decoration:none">',
            '<a class="btn plain" href="/#card-100" data-pare-clock-back '
            'aria-label="パレあそびへ戻る" title="パレあそびへ戻る" style="text-decoration:none">'
            '<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
            '<path d="M21 12H3m7-7-7 7 7 7"/></svg>', 1)
    html = LOCALE_PAGES["edit"](html, path)
    html = reading_link(html, path)
    html = maze_tip(html, path)
    html = FIELD_NOTES["embed"](html, path.as_posix())
    html = PLAYING_TIPS["edit"](html, path.as_posix(), FIELD_NOTES["games"])
    html = lesson_shelf(html, path.as_posix())
    html = GUIDE_EXAMPLES["edit"](html, path.as_posix())
    markup = PageMarkup(html)
    edits = list(markup.ads)
    keep_quiz_style = path.parts[0] == "game-quiz"
    eligible = markup.body_start is not None and not markup.redirect
    if slot and (markup.noindex or path.as_posix() not in ADSENSE_ARTICLES or not eligible
                 or markup.footer_start is None or markup.publisher != ADS_CLIENT):
        raise ValueError(f"Invalid article structure or publisher for AdSense: {path}")
    if slot:
        # Only the common loader may request an ad, even on a legacy guide.
        edits.extend(edit for edit in markup.ad_resources
                     if "/nanpure/assets/guide-banner.js" in html[edit[0]:edit[1]])
    if not slot:
        edits.extend(markup.ad_resources)
        if markup.ad_block is not None and markup.ad_block_end is not None:
            edits.append((markup.ad_block, markup.ad_block_end, ""))
        if markup.ad_button is not None and markup.ad_button_end is not None:
            edits.append((markup.ad_button, markup.ad_button_end, ""))

    if eligible:
        offset = markup.head_end if markup.head_end is not None else markup.body_start
        kind = page_kind(path)
        resources = []
        # Keep archived releases frozen. The live notebook is assembled before this step.
        live = path.parts[:2] != ("nanpure", "releases") or path.parts[2] == active_release
        if live and INPUT_JS not in markup.scripts:
            resources.append(f'<script defer src="{INPUT_JS}"></script>')
        if live and (path.as_posix() == "puzzles/shirupure/index.html"
                     or path.parts[-2:] == ("notebook", "shirupure.html")):
            layout = "/assets/pare-shirupure.css"
            if layout not in markup.styles:
                resources.append(f'<link rel="stylesheet" href="{layout}" media="screen">')
        if game_navigation(path):
            if LINK_CSS not in markup.styles:
                resources.append(f'<link rel="stylesheet" href="{LINK_CSS}">')
            if LINK_JS not in markup.scripts:
                resources.append(f'<script defer src="{LINK_JS}"></script>')
        if path.as_posix() in {"gomoku-osego/index.html", "mahjong/index.html", "morris/index.html"}:
            if "/assets/pare-tables.css" not in markup.styles:
                resources.append('<link rel="stylesheet" href="/assets/pare-tables.css">')
            if "/assets/pare-tables.js" not in markup.scripts:
                resources.append('<script defer src="/assets/pare-tables.js"></script>')
        if game_navigation(path) and 'data-ux-game="' in html and "/kuuki/compact.css" not in markup.styles:
            resources.append('<link rel="stylesheet" href="/kuuki/compact.css">')
        if keep_quiz_style and UI_CSS not in markup.styles:
            resources.append(
                f'<link rel="stylesheet" href="{UI_CSS}" media="screen" data-pare-ui="{kind}">'
            )
        if keep_quiz_style and GAME_CSS not in markup.styles:
            resources.append(f'<link rel="stylesheet" href="{GAME_CSS}" media="screen">')
        if kind == "puzzle-book" and "/assets/pare-board-view.css" not in markup.styles:
            resources.append('<link rel="stylesheet" href="/assets/pare-board-view.css" media="screen">')
        if (kind == "pencil-and-maze" and 'class="play-head-in"' in html
                and "/assets/pare-play.css" not in markup.styles):
            resources.append('<link rel="stylesheet" href="/assets/pare-play.css" media="screen">')
        if GAME_JS not in markup.scripts and kind in {"puzzle-book", "pencil-and-maze"}:
            resources.append(f'<script defer src="{GAME_JS}"></script>')
        if (path.parts[0] == "maze-books" and path.name == "index.html" and
                'id="kind-list"' in html and "/assets/maze-picker.js" not in markup.scripts):
            resources.append('<link rel="stylesheet" href="/assets/maze-picker.css" media="screen">')
            resources.append('<script defer src="/assets/maze-picker.js"></script>')
        if slot:
            if ADS_CSS not in markup.styles:
                resources.append(f'<link rel="stylesheet" href="{ADS_CSS}">')
            if ADS_JS not in markup.scripts:
                resources.append(f'<script defer src="{ADS_JS}"></script>')
            if markup.ad_button is None:
                footer_tag_end = html.index(">", markup.footer_start) + 1
                edits.append((footer_tag_end, footer_tag_end,
                              '<button type="button" id="pare-ad-privacy" hidden>広告のプライバシー設定</button>'))
            if markup.ad_block is None:
                edits.append((markup.footer_start, markup.footer_start, ad_markup(slot)))
            elif markup.ad_block_end is not None:
                edits.append((markup.ad_block, markup.ad_block_end, ad_markup(slot)))
        if resources:
            edits.append((offset, offset, "".join(resources)))
        if keep_quiz_style or slot or game_navigation(path):
            edits.extend(markup.policy_edits)

    for start, end, replacement in sorted(edits, reverse=True):
        html = html[:start] + replacement + html[end:]
    # The versioned legacy shortcut still names the former GitHub Pages host.
    if path.as_posix() == "nanpure.html" and markup.redirect:
        html = html.replace('href="https://atugari.github.io/nanpure/"',
                            'href="https://pareasobi.com/nanpure/"')
        if not markup.noindex:
            html = html.replace("</head>", '<meta name="robots" content="noindex, follow"></head>', 1)
    # Preserve the notebook's own policy and add the site-wide advertising notice
    # to its editorial footers after the versioned release has passed integrity checks.
    if (path.parts[0] == "nanpure" and path.as_posix() in GAME_GUIDES
            and "/privacy.html#advertising" not in markup.links):
        html = re.sub(r'(<a href="/nanpure/(?:[?]view=privacy|privacy/)">[^<]*</a>)',
                      r'\1　<a href="/privacy.html#advertising">広告とCookie</a>', html, count=1)
    return html, len(markup.ads)


def game_guide_banner(html, path, slot):
    if path not in GAME_GUIDES or not slot:
        return html
    page = PageMarkup(html)
    if (page.redirect or page.noindex or page.body_start is None
            or (page.publishers and page.publishers != [ADS_CLIENT])):
        raise ValueError(f"Invalid guide structure or publisher for AdSense: {path}")
    kind, end = GAME_GUIDES[path]
    marker = {'casual': 'id="noHit"'}.get(kind, '<main')
    if marker not in html or end not in html[html.index(marker):]:
        return html
    start = html.index(marker)
    offset = html.index(end, start)
    markup = ad_markup(slot)
    markup = markup.replace('<aside ', f'<aside data-guide-banner="{kind}" ')
    markup += '<button type="button" id="pare-ad-privacy" hidden>広告のプライバシー設定</button>'
    html = html[:offset] + markup + html[offset:]
    resources = (f'<link rel="stylesheet" href="{ADS_CSS}">'
                 f'<script defer src="{ADS_JS}"></script>')
    if not page.publishers:
        resources += f'<meta name="google-adsense-account" content="{ADS_CLIENT}">'
    if "</head>" not in html:
        return html.replace("<body", resources + "<body", 1)
    return html.replace("</head>", resources + "</head>", 1)


# Only supplement short game names. Preserve individually edited titles.
MINI_GAMES = {
    "snake": ("スネーク", "スネーク", "エサを食べて伸びるヘビゲーム"),
    "breakout": ("ブロック崩し — PRISM BREAK", "ブロック崩し PRISM BREAK", "アイテムを使って全8ステージに挑戦"),
    "pong": ("ポン — RALLY 7", "ポン RALLY 7", "CPUと7点先取のラリー対戦"),
    "mole": ("ぽこぽこ！もぐらたたき", "ぽこぽこ！もぐらたたき", "金色のもぐらを狙う反射神経ゲーム"),
    "dodge": ("そよかぜラン｜タップで避けるゲーム", "そよかぜラン", "タップで2段ジャンプするランゲーム"),
    "ochimono": ("おちもの", "おちもの", "横一列にブロックをそろえる落ち物パズル"),
    "2048": ("2048 — ひとつ先へ", "2048", "同じ数字を重ねるスライドパズル"),
    "merge-catch": ("マージキャッチ｜3つそろえて消す", "マージキャッチ", "落ちる図形を3つそろえて消すパズル"),
    "tube-sort": ("試験管ソート | いろを、ひとつに。", "試験管ソート", "色水を分ける並べ替えパズル"),
    "minesweeper": ("マインスイーパー｜FIELD NOTES", "マインスイーパー FIELD NOTES", "初級から上級まで遊べる地雷探し"),
    "15puzzle": ("15パズル — すっと、そろえる。", "15パズル", "3×3・4×4の数字スライドパズル"),
    "sokoban": ("こもれび倉庫｜倉庫番", "倉庫番 こもれび倉庫", "荷物を押して運ぶ全10面のパズル"),
    "samegame": ("さめがめ｜かたちをつなぐ", "さめがめ", "つながった図形をまとめて消すパズル"),
    "lightsout": ("ライツアウト｜灯りを、ひとつずつ。", "ライツアウト", "すべての灯りを消す反転パズル"),
    "memory": ("いろかたち｜神経衰弱", "神経衰弱 いろかたち", "色と形のペアを探すカードゲーム"),
    "simon": ("サイモン｜ひかりの記憶", "サイモン", "光る順番を覚える記憶ゲーム"),
    "mahjong-solitaire": ("牌の庭 — 麻雀ソリティア", "麻雀ソリティア 牌の庭", "牌をペアで取る一人用パズル"),
    "solitaire": ("ソリティア", "ソリティア", "1枚めくり・3枚めくりのトランプゲーム"),
}


def preview_metadata(html, loc):
    """Use the final published title/description, including localized copy."""
    # Some small games omit both optional head tags and start the body directly.
    boundary = re.search(r'</head\s*>', html, re.I) or re.search(r'<body\b', html, re.I)
    if not boundary:
        return html
    head, body = html[:boundary.start()], html[boundary.start():]
    title = re.search(r"<title>([^<]+)</title>", head, re.I)
    if not title:
        return html
    # Meta tags may be multiline, in either attribute order, or self-closing.
    tags = {}
    for tag in re.finditer(r'<meta\b[^>]*>', head, re.I):
        key = re.search(r'\b(?:name|property)\s*=\s*["\x27]([^"\x27]+)["\x27]', tag[0], re.I)
        value = re.search(r'\bcontent\s*=\s*(["\x27])(.*?)\1', tag[0], re.S | re.I)
        if key and value:
            tags[key[1].lower()] = (tag.start()+value.start(2), tag.start()+value.end(2), unescape(value[2]))
    if 'description' not in tags:
        return html
    name = unescape(title[1]).strip()
    description = tags['description'][2].strip()
    values = {'og:title': name, 'og:description': description, 'og:url': loc,
              'twitter:title': name, 'twitter:description': description}
    if 'og:type' not in tags:
        values['og:type'] = 'article' if '/strategy/' in loc and not loc.endswith('/strategy/') else 'website'
    if 'og:site_name' not in tags:
        values['og:site_name'] = 'パレあそび' if re.search(r'<html\b[^>]*lang="ja(?:-JP)?"', head, re.I) else 'Pare Asobi'
    extras, edits = [], []
    for key, text in values.items():
        encoded = escape(text, quote=True)
        if key in tags:
            a, b, current = tags[key]
            if current != text:
                edits.append((a,b,encoded))
        else:
            attr = 'name' if key.startswith('twitter:') else 'property'
            extras.append(f'<meta {attr}="{key}" content="{encoded}">')
    for a, b, value in sorted(edits, reverse=True):
        head = head[:a] + value + head[b:]
    return head + ''.join(extras) + body


def search_metadata(root, navigation):
    """Describe navigation paths and match link previews to published content."""
    base = "https://pareasobi.com/"
    parents = {"puzzle-books/": "パズル帳", "maze-books/": "迷路帳",
               "kuuki/": "空気ゲーム集", "paledrop/": "パレドロップ",
               "game-quiz/": "ゲームクイズ", "tile-atelier/": "タイルアトリエ",
               "slitherlink/": "スリザーリンク", "strategy/": "攻略・解説"}
    changed = 0
    for loc in navigation:
        path = loc.removeprefix(base)
        file = root / (path + "index.html" if not path or path.endswith("/") else path)
        html = file.read_text(encoding="utf-8")
        if not path or not re.search(r'<html\b[^>]*\slang=["\x27]ja(?:-JP)?["\x27]', html, re.I):
            preview = preview_metadata(html, loc)
            if preview != html:
                file.write_text(preview, encoding="utf-8")
                changed += 1
            continue
        title = re.search(r"<title>([^<]+)</title>", html, re.I)
        if not title:
            continue
        old = html
        name = unescape(title[1]).strip()
        game = MINI_GAMES.get(path.rstrip("/"))
        if game and name == game[0]:
            name = game[1]
            full = f"{name}｜{game[2]}｜パレあそび"
            html = html[:title.start(1)] + full + html[title.end(1):]
        elif path == "kuuki/" and name == "空気ゲーム集｜パレあそび":
            html = html.replace(title[0], "<title>空気ゲーム集｜無料ミニゲーム18本・2048や倉庫番で遊ぶ｜パレあそび</title>", 1)
        if "BreadcrumbList" not in html:
            trail = [("パレあそび", base)]
            for group, label in parents.items():
                parent = base + group
                if (parent in navigation[base] and parent != loc and
                        loc in navigation.get(parent, ()) and
                        (path.startswith(group) or (group == "kuuki/" and game)
                         or (group == "puzzle-books/" and path.startswith("puzzles/")))):
                    trail.append((label, parent))
                    break
            trail.append((name.split("｜")[0].split(" | ")[0].strip(), loc))
            data = {"@context": "https://schema.org", "@type": "BreadcrumbList",
                    "itemListElement": [{"@type": "ListItem", "position": i,
                                         "name": label, "item": url}
                                        for i, (label, url) in enumerate(trail, 1)]}
            payload = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
            tag = f'<script type="application/ld+json">{payload}</script>'
            html = html[:title.start()] + tag + html[title.start():]
        html = preview_metadata(html, loc)
        if old != html:
            file.write_text(html, encoding="utf-8")
            changed += 1
    print(f"Updated search and sharing metadata on {changed} linked pages.")


def mark_revisions(xml):
    # Actual publication date of the new tips, drills and beginner lessons.
    # Do not bump dates on rebuilds or roll a later source revision back.
    changed = {path.removesuffix("index.html") for path in
               (*PLAYING_TIPS["NOTES"], *PLAYING_TIPS["LANDINGS"])}
    changed.update(("maze-books/", "strategy/", "slitherlink/guide.html", "puzzles/wado/", "puzzles/lee-frage/"))
    changed.update(p.removesuffix("index.html") for p in GUIDE_EXAMPLES["TARGETS"])
    changed.update(f"strategy/{key}/" for key in FIELD_NOTES["chapters"])

    revised = {"about.html", "faq.html", "games/", "game-quiz/library.html",
               "puzzles/honey-islands/", "puzzles/slovak-sums/", "puzzles/soulmates/", "puzzles/shugaku/"}
    revised.update(("privacy.html", "nanpure/large-sudoku/"))
    for language in LOCALE_PAGES["LABELS"]:
        revised.update((language + "/", language + "/morris/"))
    revised.update(p for p in changed if p.startswith("puzzle-books/") and p != "puzzle-books/")

    def stamp(match):
        if match[2] in revised and (not match[3] or match[3] < "2026-12-22"):
            return match[1] + "<lastmod>2026-12-22</lastmod>"
        if match[2] not in changed or (match[3] and match[3] >= "2026-12-18"):
            return match[0]
        return match[1] + "<lastmod>2026-12-18</lastmod>"

    return re.sub(r"(<loc>https://pareasobi\.com/([^<]*)</loc>)(?:<lastmod>([^<]*)</lastmod>)?", stamp, xml)


def check_crawl_files(root):
    ads = (root / "ads.txt").read_text(encoding="utf-8")
    seller = ADS_CLIENT.removeprefix("ca-")
    seller_lines = [list(map(str.strip, line.split(","))) for line in ads.splitlines()]
    if ["google.com", seller, "DIRECT", "f08c47fec0942fa0"] not in seller_lines:
        raise ValueError("ads.txt is missing the authorized Google seller")
    home = PageMarkup((root / "index.html").read_text(encoding="utf-8"))
    if home.publisher != ADS_CLIENT:
        raise ValueError("The homepage AdSense verification tag does not match ads.txt")

    robots = RobotFileParser()
    robots.parse((root / "robots.txt").read_text(encoding="utf-8").splitlines())
    for agent in ("Mediapartners-Google", "Google-Display-Ads-Bot", "Googlebot"):
        for path in ("/", "/ads.txt", "/privacy.html", "/assets/pare-advertising.js", *ADSENSE_ARTICLES, *GAME_GUIDES):
            url = "https://pareasobi.com/" + path.lstrip("/")
            if not robots.can_fetch(agent, url):
                raise ValueError(f"{agent} is blocked from {url}")
    if "https://pareasobi.com/sitemap.xml" not in (robots.site_maps() or []):
        raise ValueError("robots.txt does not advertise the site's canonical sitemap")

    sitemap = root / "sitemap.xml"
    xml = sitemap.read_text(encoding="utf-8")
    # Remove only confirmed closed pages from the release-generated sitemap.
    for closed in CLOSED_PAGES:
        pattern = r"^[ \t]*<url><loc>https://pareasobi\.com" + re.escape(closed)
        xml = re.sub(pattern + r"</loc>[^\n]*</url>[ \t]*\r?\n", "", xml, flags=re.M)
    xml = mark_revisions(xml)
    site = ET.fromstring(xml)
    checked = set()
    navigation = {}
    internal_targets = {}
    images = set()
    for entry in site.findall(f"{{{SITEMAP_NS}}}url"):
        loc = entry.findtext(f"{{{SITEMAP_NS}}}loc")
        if not loc or loc in checked:
            raise ValueError(f"Empty or duplicated sitemap URL: {loc}")
        url = urlsplit(loc)
        if url.netloc != "pareasobi.com" or url.scheme != "https" or url.query or url.fragment:
            raise ValueError(f"Unexpected sitemap URL: {loc}")
        target = root / unquote(url.path.lstrip("/"))
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            raise ValueError(f"Missing sitemap target: {loc}")
        if not robots.can_fetch("Googlebot",loc):
            raise ValueError(f"Blocked sitemap page: {loc}")
        if target.suffix == ".html":
            content = target.read_text(encoding="utf-8")
            page = PageMarkup(content)
            if page.redirect or page.noindex:
                raise ValueError(f"Non-indexable sitemap target: {loc}")
            if not (page.page_title and page.heading and page.description and page.language):
                raise ValueError(f"Missing title, heading, description or language: {loc}")
            if not page.privacy_link:
                raise ValueError(f"No privacy link: {loc}")
            if page.canonicals != [loc]:
                raise ValueError(f"Missing or conflicting canonical URL: {loc}")
            navigation[loc] = set()
            for src in page.images:
                image_url = urlsplit(urljoin(loc, src))
                if image_url.hostname != "pareasobi.com" or image_url.path in images:
                    continue
                asset = root / unquote(image_url.path.lstrip("/"))
                if ".." in asset.parts or not asset.is_file() or not asset.stat().st_size:
                    raise ValueError(f"Missing image in {loc}: {image_url.path}")
                images.add(image_url.path)
            for href in page.links:
                linked = urlsplit(urljoin(loc, href))
                if linked.hostname == "pareasobi.com" and linked.scheme in ("http", "https"):
                    # Ignore queries and fragments for file lookup and never log invitation parameters.
                    internal_targets.setdefault(linked.path, loc)
                if linked.hostname == "pareasobi.com" and linked.scheme == "https" and not linked.query:
                    navigation[loc].add("https://pareasobi.com" + linked.path.removesuffix("index.html"))
        checked.add(loc)
    # Follow ordinary links from the home page. Alternate-language metadata
    # on its own does not make a game reachable through the user interface.
    reached = set()
    pending = {"https://pareasobi.com/"}
    while pending:
        url = pending.pop()
        reached.add(url)
        pending.update(navigation.get(url, set()) - reached)
    unreachable = set(navigation) - reached
    if unreachable:
        raise ValueError(f"Sitemap pages unreachable from home: {sorted(unreachable)[:8]}")
    for path in (*ADSENSE_ARTICLES, *GAME_GUIDES):
        loc = "https://pareasobi.com/" + path.removesuffix("index.html")
        if loc not in checked:
            raise ValueError(f"Ad placement missing from the sitemap: {loc}")
        if not navigation[loc].intersection({"https://pareasobi.com/privacy.html",
                                             "https://pareasobi.com/game-quiz/ads-policy.html"}):
            raise ValueError(f"Missing advertising policy link: {loc}")
    missing = []
    for path, source in sorted(internal_targets.items()):
        relative = Path(unquote(path).lstrip("/"))
        if ".." in relative.parts:
            continue
        destination = root / relative
        if destination.is_dir():
            destination /= "index.html"
        if not destination.is_file() and not (root / (str(relative) + ".html")).is_file():
            missing.append((source, path))
    print(f"Checked {len(images)} local image files including deferred slides.")
    print(f"Audited {len(internal_targets)} distinct internal paths, {len(missing)} missing static targets.")
    for source, path in missing[:30]:
        print(f"Review internal link from {source} to {path!r}")
    if missing:
        raise ValueError(f"Found {len(missing)} unresolved internal links.")
    search_metadata(root, navigation)
    sitemap.write_text(xml, encoding="utf-8")
    print(f"Validated the publisher verification and {len(checked)} crawlable sitemap paths.")


def align_wado_answer_spacing(root):
    # wado.css adds a 2 mm gap before each reading only when printing.
    # Use the same line breaks when measuring rows and previewing each A4 sheet.
    version = json.loads((root / "nanpure/release-manifest.json").read_text())["version"]
    page = root / "nanpure/releases" / version / "notebook/wado.html"
    html = page.read_text(encoding="utf-8")
    style = ('<style id="wado-answer-spacing">'
             ':is(.wp-measure,#live-stage,#wado-print-root) .wp-sheet .wp-answers '
             '.wado-word-list b{margin-right:2mm}</style>')
    if style not in html:
        if "</head>" not in html:
            raise ValueError(f"Missing head in {page}")
        page.write_text(html.replace("</head>", style + "</head>", 1), encoding="utf-8")


def main(root):
    slots = configured_slots(os.environ)
    active_release = json.loads((root / "nanpure/release-manifest.json").read_text())["version"]
    for path in slots:
        if not (root / path).is_file():
            raise FileNotFoundError(root / path)
    for resource in (UI_CSS, GAME_CSS, GAME_JS, INPUT_JS, ADS_CSS, ADS_JS, LINK_JS, LINK_CSS):
        file = root / resource.lstrip("/")
        if not file.is_file():
            raise FileNotFoundError(file)

    # Keep attribution available even when a versioned notebook release is retired.
    shutil.copyfile(Path(__file__).parent / "client-overrides/public/notebook/wado-licenses.txt",
                    root / "puzzles/wado/wado-licenses.txt")
    runpy.run_path(str(Path(__file__).with_name("quiz-sources.py")))["publish"](root)
    align_wado_answer_spacing(root)
    FIELD_NOTES["publish"](root)
    pending_practice = {p + "index.html" for p in FIELD_NOTES["games"]} | {"nanpure/play/index.html"}
    changed = ads = enabled = 0
    for page in sorted(root.rglob("*.html")):
        relative = page.relative_to(root)
        if relative.parts[0] in NON_SITE_DIRS:
            continue
        old = page.read_bytes().decode("utf-8")
        updated, removed = update_page(old, relative, slots.get(relative.as_posix()), active_release=active_release)
        updated = game_guide_banner(updated, relative.as_posix(), slots.get("guide.html"))
        public_path = relative.as_posix()
        if "data-field-note=" in updated:
            pending_practice.discard(public_path)
        expected = slots.get("guide.html") if public_path in GAME_GUIDES else slots.get(public_path)
        # Only the common script may contact AdSense. Also catch obsolete inline embeds.
        if re.search(r"pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js|adsbygoogle\s*\)?\s*\.push\s*\(", updated, re.I):
            raise ValueError(f"Direct AdSense request outside the shared loader: {relative}")
        if expected or ADS_JS in updated or 'class="adsbygoogle"' in updated:
            page_markup = PageMarkup(updated)
            enabled += 1
            if (not expected or page_markup.publishers != [ADS_CLIENT]
                    or page_markup.redirect or page_markup.noindex
                    or updated.count(ADS_CSS) != 1 or updated.count(ADS_JS) != 1
                    or updated.count('id="pare-ad-privacy"') != 1
                    or updated.count('class="pare-advertising"') != 1
                    or updated.count('class="adsbygoogle"') != 1
                    or updated.count(f'data-ad-slot="{expected}"') != 1):
                raise ValueError(f"Unexpected advertising resources: {relative}")
        if updated != old:
            page.write_bytes(updated.encode("utf-8"))
            changed += 1
            ads += removed
    if pending_practice:
        raise ValueError(f"Practice missing from game help: {sorted(pending_practice)}")
    check_crawl_files(root)
    print(f"PareAsobi updated {changed} HTML files, replaced {ads} legacy loaders, "
          f"and enabled {enabled} manual banners.")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("_site"))
