"""Assemble localized game directories and instructions before static publication."""
from html import escape, unescape
from pathlib import Path
import re
import json

LABELS = json.loads(Path(__file__).with_name('locale-labels.json').read_text(encoding="utf-8"))
# Names and order in the public Reversi game's language selector.
REVERSI = {
    "ja": "日本語", "en": "English", "zh-Hans": "简体中文", "zh-Hant": "繁體中文",
    "ko": "한국어", "es": "Español", "fr": "Français", "de": "Deutsch",
    "pt": "Português", "it": "Italiano", "nl": "Nederlands", "sv": "Svenska",
    "pl": "Polski", "cs": "Čeština", "ru": "Русский", "id": "Bahasa Indonesia",
    "vi": "Tiếng Việt", "th": "ไทย", "hi": "हिन्दी", "ar": "العربية",
}
SENTENCE = re.compile(r'(?<=[。.!?։။።۔។।])\s*')
MARK = 'data-pare-locale="2"'


def once(s, old, new):
    if s.count(old) != 1:
        raise ValueError(f"Expected one occurrence of {old[:85]}")
    return s.replace(old, new, 1)


def share_description(s):
    desc = re.search(r'<meta name="description" content="([^"]*)"', s)[1]
    return re.sub(r'(<meta (?:property="og|name="twitter):description" content=")[^"]*(")',
                  lambda m: m[1] + desc + m[2], s)


def game_languages(s, lang):
    label = "ゲーム内の言語" if lang == "ja" else escape(LABELS[lang]["lang"])
    items = ' · '.join(f'<bdi lang="{key}">{name}</bdi>' for key, name in REVERSI.items())
    picker = ('<details class="game-languages"><summary>🌐 ' + label +
              f' ({len(REVERSI)})</summary><div>{items}</div></details>')
    s = re.sub(r'(<a class="hero-cta" [^>]*>.*?</a>)', lambda m: m[1] + picker, s, count=1)
    return re.sub(r'<p>[^\n]*?(?<!\d)100(?!\d)[^\n]*?</p>',
                  lambda m: m[0].replace("100", str(len(REVERSI))), s)


def crosswords(desc, lang):
    # Keep the localized solving instruction and the Japanese-only notice.
    notice = re.search(r'[(（][^()（）]*[)）]\s*$', desc)
    clue = SENTENCE.split(desc, 1)[0] if lang != "th" else "เติมตารางจากคำใบ้"
    if not notice or clue == desc:
        raise ValueError(f"Crossword instructions changed in {lang}")
    return clue + ' ' + notice[0], notice[0]


# Keep board-game terminology distinct from postal mail and from rank.
COPY = {
    "fr": {
        "Aussi en ligne et par correspondance": "Jouez en ligne avec jusqu’à 24 heures par coup",
        "un côté noirs, l'autre blancs": "neuf noirs pour l’un, neuf blancs pour l’autre",
        "Avec classement, classements et mode spectateur": "Consultez le classement ou regardez une partie",
        "avec classement, rangs, classements et titres": "avec des points, des rangs et des titres",
        "Les parties classées utilisent le classement, les rangs, les classements et les titres, pour que vous puissiez voir votre classement monter à mesure que vous gagnez.":
            "En partie classée, suivez vos points, votre rang et les titres que vous obtenez.",
        "Le jeu en ligne propose un classement, des classements et un mode spectateur, et trois vitesses":
            "Vous pouvez consulter le classement, regarder une partie ou jouer à trois cadences",
    },
    "de": {"Auch online und per Brief": "Online spielen, auch mit 24 Stunden pro Zug",
           "und Brief (24 Stunden pro Zug)": "und Fernpartie (24 Stunden pro Zug)",
           "Mit Wertung, Ranglisten und Zuschauen": "Mit Rangliste und Zuschauermodus"},
    "es": {"También en línea y por correo": "En línea, con hasta 24 horas por jugada",
           "y por correo (24 horas por jugada)": "y por correspondencia (24 horas por jugada)"},
    "ko": {"온라인 대결과 우편 대결도 가능합니다": "온라인에서는 한 수에 최대 24시간까지 쓸 수 있어요",
           "우편(한 수 24시간)": "장기 대국(한 수 24시간)"},
    "nl": {"Ook online en per post": "Ook online, met maximaal 24 uur per zet",
           "en per post (24 uur per zet)": "en correspondentiespel (24 uur per zet)"},
    "id": {"Juga online dan lewat surat": "Main online dengan waktu hingga 24 jam untuk setiap langkah",
           "lewat surat (24 jam per langkah)": "korespondensi (24 jam per langkah)"},
    "en": {"Online and correspondence play too": "Play online with up to 24 hours per move",
           "Rated games use ratings, ranks, rankings, and titles, so you can watch your rating climb as you win.":
               "In rated games, track your rating and rank, earn titles and see where you stand on the leaderboard."},
    "zh-hans": {"也可在线对战和慢棋对战": "支持在线对战，每步最长可用 24 小时",
                "和慢棋对战（每步 24 小时）": "和通信对弈（每步 24 小时）"},
    "zh-hant": {
        "也可線上對戰和慢棋對戰": "支援線上對戰，每步最多可用 24 小時",
        "和慢棋對戰（每步 24 小時）": "和通信對弈（每步 24 小時）",
        "无需": "無須", "无棋": "無棋", "无幾": "無幾", "无法": "無法", "无子": "無子",
        "注冊": "註冊", "關于": "關於", "限于": "限於", "聯系我們": "聯絡我們",
        "輕松": "輕鬆", "屏幕": "螢幕", "安裝應用": "安裝應用程式", "支持多語言": "支援多種語言",
        "支持 100 種語言": "支援 100 種語言", "支持 20 種語言": "支援 20 種語言",
    },
    "vi": {"Cũng trực tuyến và qua thư": "Chơi trực tuyến với tối đa 24 giờ cho mỗi nước đi",
           "qua thư (24 giờ mỗi nước đi)": "chơi theo lượt (24 giờ mỗi nước đi)"},
    "sv": {"Också online och per post": "Spela online med upp till 24 timmar per drag",
           "per post (24 timmar per drag)": "korrespondensspel (24 timmar per drag)"},
    "tr": {"Çevrimiçi ve mektupla oyun da var": "Çevrimiçi oyunda hamle başına 24 saate kadar süre",
           "mektupla (hamle başına 24 saat)": "sıra tabanlı (hamle başına 24 saat)"},
    "ms": {"Permainan dalam talian dan surat juga": "Main dalam talian sehingga 24 jam setiap giliran",
           "surat (24 jam setiap gerakan)": "ikut giliran (24 jam setiap gerakan)"},
    "sw": {"Mchezo wa mtandaoni na wa barua pia": "Cheza mtandaoni kwa hadi saa 24 kwa kila hatua",
           "barua (saa 24 kwa hatua)": "kwa zamu (saa 24 kwa hatua)"},
    "fil": {"Online at sulat na paglalaro din": "Maglaro online nang may hanggang 24 na oras bawat galaw",
            "sulat (24 oras bawat galaw)": "salitan (24 oras bawat galaw)"},
    "hi": {"ऑनलाइन और पत्राचार से भी खेलें": "ऑनलाइन खेलें, हर चाल के लिए 24 घंटे तक का समय पाएँ",
           "पत्राचार (प्रति चाल 24 घंटे)": "बारी-बारी से खेलना (प्रति चाल 24 घंटे)"},
    "yo": {"ìṣẹ́jú mẹ́tàlélọ́gbọ̀n fún ìgbésẹ̀ kan": "ìṣẹ́jú àáyá 30 fún ìgbésẹ̀ kan"},
}


def shortcuts(s, labels):
    # Use the translated card names and destinations to avoid separate link lists.
    buttons = []
    for num in ("13", "23", "24"):
        card = re.search(r'<a class="game-card[^"]*" href="([^"]+)" id="card-'+num+r'".*?<div class="card-title">([^<]+)</div>', s, re.S)
        if not card:
            raise ValueError("No matching game card: " + num)
        buttons.append(f'<a href="{card[1]}">{card[2]}</a>')
    language = labels["lang"].split(" / ")[0]
    buttons.append(f'<a href="/#languages" hreflang="ja">🌐 {language}</a>')
    nav = '<nav class="quick-games">' + ''.join(buttons) + '</nav>'
    return once(s, '<section class="hero"', nav + '\n  <section class="hero"')


def defer_slides(s):
    # Retain a normal first image without scripting. Leave it visible while
    # the next image loads, including over a slow or interrupted connection.
    if 'class="card-shot" src=' not in s:
        return s
    s = s.replace('class="card-shot" src=', 'class="card-shot" data-src=')
    s = once(s, 'if (!boxes.length) return;',
             "if (!boxes.length || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;")
    s = once(s, 'if (!list.length) return;', """if (!list.length) return;
      var ix = ((n % list.length) + list.length) % list.length;
      var next = list[ix];
      if (next.dataset.src) {
        if (!next.hasAttribute('src')) {
          next.addEventListener('load', function () {
            delete next.dataset.src;
            if (visible && !document.hidden) show(alive().indexOf(next));
          }, {once:true});
          next.src = next.dataset.src;
        }
        return;
      }""")
    s = once(s, "if (im.complete && im.naturalWidth === 0)", "if (!im.dataset.src && im.complete && im.naturalWidth === 0)")
    s = once(s, 'timer === null && visible', 'timer === null && visible && !document.hidden && alive().length > 1')
    return s


def home(s, lang, labels):
    cards = {m[1]: m[2] for m in re.finditer(
        r'id="card-(\d+)"[^>]*>.*?<div class="card-desc">(.*?)</div>', s, re.S)}
    cross, jp = crosswords(cards["17"], lang)
    kanji = labels["kanji"] + ' ' + jp
    puzzle = '9×9 · 16×16 · 25×25<br>' + cards["13"].split("<br>")[-1]
    modes = (f'CPU · {labels["m3t"]} / {labels["m4t"]}<br>'
             f'{labels["online"]} · {labels["m4t"]} <bdi lang="ja">（日本語）</bdi>')
    texts = {'13': puzzle, '16': kanji, '17': cross}
    if lang == "en":
        texts.update({
            "13": "Choose a Sudoku variant, practise with hints or print a puzzle.",
            "15": "Draw borders to divide the symbols into rooms. Start with practice boards or choose from 660 puzzles. (Japanese only)",
            "17": "Solve Japanese clues across and down. Pick a size, vocabulary level and topic, then play or print a set of ten.",
            "25": "Play three- or four-player riichi mahjong against the CPU. Online games use the standard four-player rules. The online lobby is in Japanese.",
            "29": "Surround stones to capture them or trap them between yours to flip them. Make a line of five to win.",
            "30": "Put one Lee in each row, column and coloured region. Lees cannot touch diagonally. 300 puzzles, in Japanese.",
        })
    for key, value in texts.items():
        s = once(s, '<div class="card-desc">'+cards[key]+'</div>', '<div class="card-desc">'+value+'</div>')
    s = re.sub(r'(<p class="hero-sub">[^<]*)<br>.*?</p>', r'\1</p>', s)
    s = s.replace('aria-label="Welcome to Pare Asobi"', 'aria-labelledby="pare-welcome"')
    s = s.replace('<p class="hero-title">', '<p id="pare-welcome" class="hero-title">')
    s = s.replace(' target="_blank" rel="noopener" id="card-', ' id="card-')
    s = s.replace('href="/mahjong/" id="card-', 'href="/mahjong/?lang='+lang+'" id="card-')
    s = s.replace('lang="en" hreflang="ja">🌐 Languages', 'hreflang="ja">🌐 '+labels["lang"])
    s = re.sub(r'<span style="[^"]*">ver2026\.10\.30</span>', '', s)
    section = re.search(r'<section class="about"[^>]*>.*?</section>', s, re.S)[0]
    intro, old_catalog, reversi, morris, old_puzzles, guides = re.findall(r'<p>(.*?)</p>', section)
    example = '<bdi lang="ja">美□・内□・□疑・□量 → 美容・内容・容疑・容量</bdi>'
    if lang == "en":
        catalog = ('<a href="/puzzle-books/">Puzzle Books</a> brings together 85 types of pencil puzzle, including Kakuro, Yajilin and Nurikabe. '
                   '<a href="/maze-books/">Maze Books</a> has 15 kinds of mazes. For a short game, try one of the 18 titles in the '
                   '<a href="/kuuki/">Kuuki collection</a>. The Japanese home page lists the full collection.')
        detail = ('In Wado Kaichin, read the top and left clues towards the centre, then read from the centre to the right and down. '
                  'One character completes all four words. One possible answer here is <b lang="ja">容</b>.<br>' + example +
                  '<br>In Gomoku Osego, captures and flips change the board. A line of five wins immediately. '
                  'If both players pass in succession, the side with more stones wins. Equal counts mean a draw.')
    else:
        parts = [t for t in SENTENCE.split(old_catalog) if t]
        if len(parts) != (4 if lang == "th" else 5):
            raise ValueError(f"Check game descriptions in {lang}")
        # The original list mixed up capture rules and winning conditions.
        catalog = (parts[1] + '</p><p><a href="/mahjong/?lang=' + lang + '">' + labels["title"] + '</a><br>' +
                   modes + '</p><p><a href="/gomoku-osego/">Gomoku Osego</a> · <bdi>8×8</bdi> ' + jp +
                   '<br><a href="/puzzles/lee-frage/">Lee Frage</a> · ' + parts[-1] + ' ' + jp)
        detail = '<a href="/puzzles/wado/">Wado Kaichin</a> · ' + kanji + '<br>' + example
    if lang == 'en':
        catalog += ('</p><p>In <a href="/hanabi-fever/" hreflang="ja">Hanabi Fever</a>, click or hold to launch fireworks, '
                    'then upgrade the workshop to collect more stars while idle. '
                    '<a href="/games/" hreflang="ja">Browse all games by genre</a>. Both pages are in Japanese.')
    else:
        catalog += ('</p><p><a href="/hanabi-fever/" hreflang="ja"><bdi lang="en">Hanabi Fever</bdi></a> '
                    '· <a lang="ja" href="/games/" hreflang="ja">ゲーム一覧（日本語）</a>')
    catalog += '<br><a href="/" hreflang="ja" lang="ja">パレあそび（日本語）</a>'
    s = once(s, '<p>'+old_catalog+'</p>', '<p>'+catalog+'</p>')
    s = once(s, '<p>'+old_puzzles+'</p>', '<p>'+detail+'</p>')
    # Do not reorder featured cards already above the new-release marker.
    s = s.replace("if (now - d.getTime() > MONTH){",
                  "if (now - d.getTime() > MONTH && (newLabel.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING)){")
    # Use the same spatial navigation as the Japanese directory.
    start = s.index("  // ===== コントローラー操作")
    end = s.index("</script>", start)
    s = s[:start] + '</script>\n<script defer src="/assets/pare-directory.js">' + s[end:]
    return shortcuts(s, labels)


def guide(s, lang, kind):
    if lang == 'bs':
        name = 'Reversi (Othello)' if kind == 'reversi' else "Mlin (Nine Men's Morris)"
        s = re.sub(r'<title>[^<]*</title>', '<title>' + name + ' | Igrajte besplatno u pregledniku - Pare Asobi</title>', s, count=1)
    link = 'https://pareasobi.com/'+lang+'/'
    # Replace the obsolete nine-game footer with the translated home link.
    last = re.search(r'<p>[^\n]*?(<a href="'+re.escape(link)+r'">.*?</a>).*?</p>', s)
    s = once(s, last[0], '<p>← '+last[1]+'</p>')
    if lang not in {'zh-hant','zh-hans','th','lo','km','my'}:
        s = re.sub(r'</strong>(?=[^\s<.,!?:،])', '</strong> ', s)
    # A quick match still depends on another available player.
    play = re.findall(r'<section class="about"[^>]*>.*?</section>', s, re.S)[-2]
    paragraphs = re.findall(r'<p><strong>.*?</strong>.*?</p>', play)
    online = paragraphs[2 if lang == "en" and kind == "morris" else 0]
    title, text = online[:-4].split('</strong>')
    if lang == "th":
        body = text.strip().removeprefix("เริ่มเกมด่วนและพบกับคู่ต่อสู้ใหม่ทันที ")
    else:
        body = SENTENCE.split(text.strip(), 1)[1]
    if lang == "en":
        body = ("Use quick match to look for an opponent. You may have to wait for another player. " + body)
    s = once(s, online, title + '</strong> ' + body + '</p>')
    if kind == "morris":
        note = re.search(r'<section class="note".*?</section>', s, re.S)[0]
        # The play section already describes all three time controls.
        s = once(s, note, '')
        if lang == "en":
            s = once(s, 'You may have to wait for another player.',
                     'You may have to wait for another player. To play with a friend, create a room and share its code or invitation link.')
    if kind == 'reversi':
        s = game_languages(s, lang)
    else:
        s = once(s, 'class="hero-cta" href="https://pareasobi.com/morris/"',
                 f'class="hero-cta" href="/morris/?lang={lang}"')
    return s


def edit(s, path):
    if MARK in s:
        return s
    parts = path.parts
    lang = parts[0]
    if path.as_posix() in ("mahjong/index.html", "morris/index.html"):
        return board(s, path.parts[0])
    if path.as_posix() == 'reversi/index.html':
        s = game_languages(s, 'ja')
    elif lang in LABELS and parts[1:] in (('index.html',), ('reversi','index.html'), ('morris','index.html')):
        labels = {k: escape(v, quote=False) for k,v in LABELS[lang].items()}
        s = home(s, lang, labels) if len(parts) == 2 else guide(s, lang, parts[1])
        for old, new in COPY.get(lang, {}).items():
            s = s.replace(old, new)
        s = share_description(s)
    else:
        return s
    css = """<style data-pare-locale="2">
    .game-languages{font-size:1rem;line-height:1.65;margin:12px auto 0;position:relative;max-width:42rem;overflow-wrap:anywhere}
    .game-languages summary{cursor:pointer;padding:10px}
    .game-languages div{padding:6px 12px 12px}
    .game-languages bdi{display:inline-block}
    .about,.about a,.game-card .card-desc,.quick-games a{overflow-wrap:anywhere}
    .quick-games{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 18px}
    .quick-games a{display:grid;place-items:center;min-height:46px;padding:7px;color:#133955;background:#fff;
      border:1px solid #97ced7;border-radius:14px;box-shadow:0 3px #b3ded9;font:700 1rem/1.35 system-ui,sans-serif;
      text-decoration:none;text-align:center}
    .quick-games a:is(:focus-visible,:hover){background:#e5f7ff;outline:3px solid #1c678d}
    @media(max-width:650px){
      .quick-games{grid-template-columns:repeat(2,minmax(0,1fr))}
      .quick-games + .hero{padding:16px 14px;margin-bottom:14px;background:#d6f0ff}
      .quick-games + .hero .hero-deco{display:none}
      .quick-games + .hero .hero-title{font-size:1.2rem;letter-spacing:normal;color:#963455;text-shadow:none}
      .quick-games + .hero .hero-sub{font-size:1rem;line-height:1.5;margin-top:7px}
    }
    @media(prefers-reduced-motion:reduce){.card-shot,.game-card{animation:none!important;transition:none!important}}
    </style>"""
    s = defer_slides(s)
    return once(s, '</head>', css+'\n</head>')


def board(s, game):
    # Insert the explicit choice after settings load, without discarding
    # existing settings, invite codes, or URL fragments. No values are executed.
    if 'data-pare-board-lang' in s:
        return s
    if game == 'mahjong':
        s = once(s, 'id="btnOnline">', 'id="btnOnline" data-i="online">')
        s = once(s, 'loadSettings();\nvar BGM_SRC=', 'loadSettings();\nif(window.pareInitialLanguage)curLang=pareInitialLanguage(curLang, LANGS.map(function(l){return l[0];}));\nlangSel2.value=curLang;\nvar BGM_SRC=')
        s = once(s, 'function onLangChange(v){curLang=v;', 'function onLangChange(v){if(window.pareUpdateLanguage)pareUpdateLanguage(v);curLang=v;')
    else:
        s = once(s, 'var langCur=(savedSettings.lang&&LANG_LIST.indexOf(savedSettings.lang)>=0)?savedSettings.lang:detectLang();',
                 'var langCur=LANG_LIST.includes(savedSettings.lang) ? savedSettings.lang : detectLang(); if(window.pareInitialLanguage)langCur=pareInitialLanguage(langCur,LANG_LIST);')
        s = once(s, 'langCur=l;saveSettings();applyLang(true);', 'langCur=l;if(window.pareUpdateLanguage)pareUpdateLanguage(l);saveSettings();applyLang(true);')
    return once(s, '</head>', """<style>
      #scr-home .door,#scr-play,#scr-settings { overflow-wrap:anywhere }
      #scr-play .rowbtns button,#scr-play .bigbtn { min-width:0; max-width:100%; overflow-wrap:anywhere; white-space:normal }
      #scr-home .door > * { max-width:100% }
      html:not(:lang(ja)) #scr-home .door h1 { letter-spacing:normal; text-indent:0; font-size:clamp(30px,10vw,58px) }
      .screen-head { flex-wrap:wrap }
      .screen-head h1,.screen-head button,#scr-settings .setrow > * { max-width:100%; overflow-wrap:anywhere }
      #langSel2 { min-height:44px }
      #scr-home .door-tiles { max-width:100%; flex-wrap:nowrap }
      @media(max-width:360px) { #scr-home .door-tiles .t { width:38px; height:54px } }
    </style><script data-pare-board-lang src="/assets/pare-board-language.js"></script></head>""")
