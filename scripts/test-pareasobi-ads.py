"""Protect the production boundary between editorial ads and playable pages."""
from pathlib import Path
from html import unescape
import json
import re
import runpy
import unittest


site = runpy.run_path(Path(__file__).with_name("apply-pareasobi-ui.py"))
update_page = site["update_page"]
configured_slots = site["configured_slots"]
PUBLISHER = site["ADS_CLIENT"]
SLOT = "0000000001"
DOC = (
    f'<!doctype html><html><head><meta name="google-adsense-account" content="{PUBLISHER}">'
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>'
    '</head><body data-game="sample"><p>Existing text</p><footer>Navigation</footer>'
    '<script defer src="/assets/pare-analytics.js"></script></body></html>'
)


class AdsPlacementTest(unittest.TestCase):
    def test_verification_and_analytics_stay_when_delivery_disabled(self):
        for page in ("index.html", "about.html", "maze-books/square/index.html"):
            with self.subTest(page=page):
                result, removed = update_page(DOC, Path(page))
                self.assertEqual(removed, 1)
                self.assertNotIn("googlesyndication.com", result)
                self.assertNotIn("pare-advertising", result)
                self.assertIn(PUBLISHER, result)
                self.assertIn('data-game="sample"', result)
                self.assertIn('/assets/pare-analytics.js', result)

    def test_only_configured_article_gets_a_manual_slot(self):
        result, _ = update_page(DOC, Path("guide.html"), SLOT)
        self.assertIn(f'data-ad-slot="{SLOT}"', result)
        self.assertLess(result.index("Existing text"), result.index('<aside class="pare-advertising"'))
        self.assertLess(result.index('<aside class="pare-advertising"'), result.index("<footer>"))
        self.assertEqual(update_page(result, Path("guide.html"), SLOT)[0], result)
        self.assertNotIn("pare-advertising", update_page(result, Path("guide.html"))[0])
        with self.assertRaises(ValueError):
            update_page(DOC, Path("index.html"), SLOT)

    def test_only_quiz_keeps_shared_visual_overrides(self):
        for path in ("index.html", "about.html", "maze-books/square/index.html",
                     "puzzle-books/title/index.html", "nanpure/index.html"):
            with self.subTest(path=path):
                result, _ = update_page(DOC, Path(path))
                self.assertNotIn("/assets/pare-ui.css", result)
                self.assertNotIn("/assets/pare-game.css", result)
        result, _ = update_page(DOC, Path("game-quiz/index.html"))
        self.assertIn("/assets/pare-ui.css", result)
        self.assertIn("/assets/pare-game.css", result)
        self.assertNotIn("pare-advertising", result)
        result, _ = update_page(DOC, Path("guide.html"), SLOT)
        self.assertIn("/assets/pare-advertising.css", result)
        self.assertNotIn("/assets/pare-ui.css", result)

    def test_game_navigation(self):
        root = Path(__file__).resolve().parents[1]
        for name in ("tile-atelier/index.html", "game-quiz/index.html",
                     "puzzles/crossword/index.html", "maze-books/warp/index.html",
                     "snake/index.html", "puzzle-books/kakuro/index.html",
                     "nanpure/index.html", "four/index.html", "en/reversi/index.html"):
            page = Path(name)
            html, _ = update_page((root / page).read_text(encoding="utf8"), page)
            repeated, _ = update_page(html, page)
            for key in ("LINK_JS", "LINK_CSS"):
                self.assertEqual(repeated.count(site[key]), 1, name)
                self.assertTrue((root / site[key][1:]).is_file())
            if name == "maze-books/warp/index.html":
                self.assertIn("style-src 'unsafe-inline' 'self'", html)
        for name in ("contact.html", "privacy.html", "paledrop/privacy/index.html"):
            self.assertNotIn("pare-links", update_page(DOC, Path(name))[0])

    def test_game_banner_scope(self):
        banner = site["game_guide_banner"]
        for name in ("tile-atelier/guide/index.html", "paledrop/guide/index.html", "slitherlink/guide.html"):
            html = (Path(__file__).resolve().parents[1] / name).read_text(encoding="utf-8")
            clean = update_page(html, Path(name))[0]
            self.assertEqual(banner(clean, name, None), clean)
            enabled = banner(clean, name, SLOT)
            self.assertEqual(enabled.count('data-guide-banner="'), 1)
            self.assertIn('data-ad-format="horizontal"', enabled)
            self.assertIn('data-ad-slot="' + SLOT + '"', enabled)
            disabled = update_page(enabled, Path(name))[0]
            self.assertNotIn("data-guide-banner=", disabled)
            self.assertNotIn("/assets/pare-advertising.js", disabled)
        for name in ("index.html", "tile-atelier/index.html", "paledrop/index.html", "paledrop/privacy/index.html", "slitherlink/index.html", "game-quiz/index.html", "kuuki/ranking/index.html", "nanpure/learn/index.html"):
            self.assertEqual(banner(DOC, name, SLOT), DOC)

    def test_hanabi_play_entry_and_interactive_lesson(self):
        root = Path(__file__).resolve().parents[1]
        for name in ("hanabi-fever/game.html", "hanabi-fever/index.html",
                     "strategy/hanabi-fever/index.html"):
            with self.subTest(page=name):
                raw = (root / name).read_text(encoding="utf-8")
                self.assertNotIn(name, site["ADSENSE_ARTICLES"])
                clean = update_page(raw, Path(name))[0]
                # A configured guide slot must not appear next to these controls.
                rendered = site["game_guide_banner"](clean, name, SLOT)
                self.assertEqual(rendered, clean)
                self.assertNotIn(site["ADS_JS"], rendered)
                self.assertNotIn("adsbygoogle", rendered)
                page = site["PageMarkup"](rendered)
                if not name.endswith("game.html"):
                    self.assertTrue(page.privacy_link)
                    self.assertFalse(page.noindex)
                    self.assertTrue(any(link.endswith("game.html") for link in page.links))

    def test_legacy_loader_is_removed_from_public_html(self):
        legacy = '<script defer src="/nanpure/assets/guide-banner.js"></script>'
        original = DOC.replace("</head>", legacy + "</head>")
        for path, slot in [("about.html", SLOT), ("tile-atelier/index.html", None),
                           ("nanpure/guide/index.html", None)]:
            html, _ = update_page(original, Path(path), slot)
            self.assertNotIn("guide-banner.js", html)
            self.assertNotIn("adsbygoogle.js", html)
            self.assertEqual(html.count("pare-advertising.js"), int(bool(slot)))

    def test_listing_units(self):
        banner = site["game_guide_banner"]
        for name, (kind, end) in site["GAME_GUIDES"].items():
            if kind in ("title", "guide", "slither"):
                continue
            sample = '<html><head></head><body><main><p id="noHit"></p><footer></footer></main></body></html>'
            self.assertEqual(banner(sample, name, None), sample)
            self.assertEqual(banner(sample, name, SLOT).count('data-guide-banner='), 1)

    def test_all_banner_locations_with_actual_pages(self):
        root = Path(__file__).resolve().parents[1]
        paths = set(site["ADSENSE_ARTICLES"]) | set(site["GAME_GUIDES"])
        for path in paths:
            with self.subTest(path=path):
                raw = (root / path).read_text(encoding="utf-8")
                clean = update_page(raw, Path(path))[0]
                def render(text):
                    slot = SLOT if path in site["ADSENSE_ARTICLES"] else None
                    return site["game_guide_banner"](update_page(text, Path(path), slot)[0], path, SLOT)
                for page in (render(clean), render(render(clean))):
                    parsed = site["PageMarkup"](page)
                    self.assertEqual(parsed.publishers, [PUBLISHER])
                    self.assertEqual(page.count('class="adsbygoogle"'), 1)
                    self.assertEqual(page.count('data-ad-format="horizontal"'), 1)
                    self.assertEqual(page.count('id="pare-ad-privacy"'), 1)
                    self.assertEqual(page.count(site["ADS_JS"]), 1)
                    self.assertEqual(page.count(site["ADS_CSS"]), 1)
                    self.assertNotIn("adsbygoogle.js", page)
                    disabled = update_page(page, Path(path))[0]
                    self.assertNotIn("adsbygoogle", disabled)
                    self.assertNotIn(site["ADS_JS"], disabled)

    def test_noindex_and_redirect_cannot_carry_ads(self):
        for meta in ('<meta name="robots" content="follow, NOINDEX">',
                     '<meta name="googlebot" content="none">',
                     '<meta http-equiv="refresh" content="0;url=/">'):
            with self.assertRaises(ValueError):
                update_page(DOC.replace("</head>", meta + "</head>"), Path("faq.html"), SLOT)

            with self.assertRaises(ValueError):
                site["game_guide_banner"](DOC.replace("</head>", meta + "</head>"),
                                          "first-move/index.html", SLOT)

    def test_notebook_shortcut_preserves_navigation(self):
        path = Path("nanpure.html")
        raw = (Path(__file__).resolve().parents[1] / path).read_text(encoding="utf-8")
        result = update_page(raw, path)[0]
        markup = site["PageMarkup"](result)
        self.assertTrue(markup.noindex and markup.redirect)
        self.assertEqual(markup.canonicals, ["https://pareasobi.com/nanpure/"])
        self.assertIn("location.search+location.hash", result)
        self.assertEqual(update_page(result, path)[0], result)

    def test_puzzle_catalog_matches_print_and_play_controls(self):
        html = (Path(__file__).resolve().parents[1] / "puzzle-books/index.html").read_text(encoding="utf-8")
        data = json.loads(re.search(r"var DATA=(.+);", html)[1])
        shelves = re.findall(r'<section id="[^"]+">(.+?)</section>', html, re.S)
        self.assertEqual(len(shelves), len(data))
        for section, group in zip(shelves, data):
            links = re.findall(r'<a class="work-name" href="([^"]+)">([^<]+)</a>', section)
            self.assertEqual([(href, unescape(name)) for href, name in links],
                             [(work.get("link") or work["slug"] + "/", work["name"])
                              for work in group["works"]])
            self.assertIn(group["name"], section)

    def test_ready_flag_and_slot_validation(self):
        self.assertEqual(configured_slots({"PARE_ADSENSE_GUIDE_SLOT": SLOT}), {})
        self.assertEqual(configured_slots({
            "PARE_ADSENSE_READY": "true", "PARE_ADSENSE_GUIDE_SLOT": SLOT,
        }), {"guide.html": SLOT})
        for env in (
            {"PARE_ADSENSE_READY": "true"},
            {"PARE_ADSENSE_READY": "true", "PARE_ADSENSE_GUIDE_SLOT": "invalid"},
        ):
            with self.assertRaises(ValueError):
                configured_slots(env)


class AtelierLinksTest(unittest.TestCase):
    """Run on each Pages build, including subsequent releases."""

    def test_worked_examples_and_complete_routes(self):
        root = Path(__file__).resolve().parents[1]
        index = json.loads((root / "nanpure/learn/data/index.json").read_text(encoding="utf8"))
        records = {record["id"]: record for record in index["records"]}
        examples = site["GUIDE_EXAMPLES"]
        self.assertTrue((root / "assets/pare-examples.css").is_file())
        ids = set()
        for path in sorted(examples["TARGETS"]):
            with self.subTest(path=path):
                if path.startswith("strategy/"):
                    game = "nanpure" if path == examples["NUMBERS"] else "puzzles/crossword"
                    source = f'<html><head></head><body><a class="play" href="/{game}/">遊ぶ</a></body></html>'
                else:
                    source = (root / path).read_text(encoding="utf8")
                rendered, _ = update_page(source, Path(path))
                self.assertIn('data-pare-example', rendered)
                self.assertEqual(rendered, update_page(rendered, Path(path))[0])
                for problem, count in re.findall(
                        r'href="/nanpure/learn/\?p=(P-\d+)&amp;mode=explain">[^<]*<span>全(\d+)手', rendered):
                    ids.add(problem)
                    self.assertTrue(records[problem]["solved"])
                    self.assertEqual(records[problem]["steps"][0], int(count))
        self.assertEqual(len(ids), 4)

    def test_public_links_and_files(self):
        from html.parser import HTMLParser
        from urllib.parse import urljoin, urlsplit, unquote
        import re

        root = Path(__file__).resolve().parents[1]
        base = "https://pareasobi.com/"

        class Links(HTMLParser):
            def __init__(self, html):
                super().__init__()
                self.refs = []
                self.feed(html)

            def handle_starttag(self, tag, attrs):
                self.refs.extend(value for key, value in attrs
                                 if key in {"src", "href"} and value)

        for page in ("index.html", "guide.html", "faq.html", "privacy.html",
                     "tile-atelier/index.html", "tile-atelier/guide/index.html"):
            refs = Links((root / page).read_text(encoding="utf8")).refs
            if not page.startswith("tile-atelier/"):
                refs = [ref for ref in refs if ref.startswith("/tile-atelier/")]
                self.assertTrue(refs, page)
            if page == "tile-atelier/index.html":
                worker = (root / "tile-atelier/offline-worker.js").read_text()
                refs.extend(re.findall(r"'([^']+)'", worker.split("const assets=[")[1].split("].map")[0]))
            for ref in refs:
                url = urlsplit(urljoin(base + page, ref))
                if url.hostname != "pareasobi.com":
                    continue
                target = root / unquote(url.path).lstrip("/")
                if target.is_dir():
                    target /= "index.html"
                self.assertTrue(target.is_file(), f"{page} → {ref}")
                if url.fragment:
                    self.assertIn(f'id="{url.fragment}"', target.read_text(), ref)


if __name__ == "__main__":
    unittest.main()
