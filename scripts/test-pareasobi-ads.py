"""Protect the production boundary between editorial ads and playable pages."""
from pathlib import Path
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


if __name__ == "__main__":
    unittest.main()
