import json
import os
import sys
import unittest
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import post_pare as pp

JST = timezone(timedelta(hours=9))
HERE = os.path.dirname(os.path.abspath(__file__))

EXPECTED = {
    "nanpure": ("01-nanpure.jpg", "2026-12-01T15:00:00+09:00", "https://pareasobi.com/nanpure/"),
    "shirupure": ("02-shirupure.jpg", "2026-12-02T15:00:00+09:00", "https://pareasobi.com/puzzles/shirupure/"),
    "wado": ("03-wado.jpg", "2026-12-03T15:00:00+09:00", "https://pareasobi.com/puzzles/wado/"),
    "crossword": ("04-crossword.jpg", "2026-12-04T15:00:00+09:00", "https://pareasobi.com/puzzles/crossword/"),
    "lee-frage": ("05-lee-frage.jpg", "2026-12-05T15:00:00+09:00", "https://pareasobi.com/puzzles/lee-frage/"),
    "othello": ("06-othello.jpg", "2026-12-06T15:00:00+09:00", "https://osero.puzzle-hub-4826.workers.dev/"),
    "morris": ("07-morris.jpg", "2026-12-07T15:00:00+09:00", "https://pareasobi.com/morris/"),
    "mahjong": ("08-mahjong.jpg", "2026-12-08T15:00:00+09:00", "https://pareasobi.com/mahjong/"),
    "gomoku-osego": ("09-gomoku-osego.jpg", "2026-12-09T15:00:00+09:00", "https://pareasobi.com/gomoku-osego/"),
}


def entry(**kw):
    e = {
        "game_id": "testgame",
        "title": "t",
        "image": "01-nanpure.jpg",
        "url": "https://pareasobi.com/nanpure/",
        "x_time_jst": "2026-12-01T15:00:00+09:00",
        "text": "テスト\nhttps://pareasobi.com/nanpure/",
    }
    e.update(kw)
    return e


def queue_of(*entries):
    return {"account": "parade166", "entries": list(entries)}


class ValidateTests(unittest.TestCase):
    def test_real_queue_is_valid_and_exact(self):
        with open(os.path.join(HERE, "queue.json"), encoding="utf-8") as f:
            queue = json.load(f)
        out = pp.validate_queue(queue, {"posted": []})
        self.assertEqual(out["entries"], 9)
        self.assertEqual({e["game_id"] for e in queue["entries"]}, set(EXPECTED))
        for e in queue["entries"]:
            img, xt, url = EXPECTED[e["game_id"]]
            self.assertEqual(e["image"], img)
            self.assertEqual(e["x_time_jst"], xt)
            self.assertEqual(e["url"], url)
            self.assertTrue(e["text"].endswith(url))

    def test_duplicate_id_rejected(self):
        q = queue_of(entry(), entry(image="02-shirupure.jpg",
                                    x_time_jst="2026-12-02T15:00:00+09:00"))
        with self.assertRaises(ValueError):
            pp.validate_queue(q, {"posted": []})

    def test_same_time_rejected(self):
        q = queue_of(entry(), entry(game_id="other", image="02-shirupure.jpg"))
        with self.assertRaises(ValueError):
            pp.validate_queue(q, {"posted": []})

    def test_forbidden_slot_rejected(self):
        q = queue_of(entry(x_time_jst="2026-12-01T12:00:00+09:00"))
        with self.assertRaises(ValueError):
            pp.validate_queue(q, {"posted": []})

    def test_link_must_be_at_end(self):
        q = queue_of(entry(text="https://pareasobi.com/nanpure/\nテスト"))
        with self.assertRaises(ValueError):
            pp.validate_queue(q, {"posted": []})

    def test_missing_image_rejected(self):
        q = queue_of(entry(image="99-nope.jpg"))
        with self.assertRaises(ValueError):
            pp.validate_queue(q, {"posted": []})

    def test_wrong_account_rejected(self):
        q = queue_of(entry())
        q["account"] = "someoneelse"
        with self.assertRaises(ValueError):
            pp.validate_queue(q, {"posted": []})


class DueTests(unittest.TestCase):
    def test_due_window_and_history_guard(self):
        q = queue_of(entry())
        now = datetime(2026, 12, 1, 15, 10, tzinfo=JST)
        self.assertEqual(len(pp.due_entries(q, {"posted": []}, now)), 1)
        hist = {"posted": [{"game_id": "testgame"}]}
        self.assertEqual(pp.due_entries(q, hist, now), [])
        hist = {"uncertain": [{"game_id": "testgame"}]}
        self.assertEqual(pp.due_entries(q, hist, now), [])

    def test_not_due_outside_window(self):
        q = queue_of(entry())
        now = datetime(2026, 12, 1, 15, 35, tzinfo=JST)
        self.assertEqual(pp.due_entries(q, {"posted": []}, now), [])
        now = datetime(2026, 12, 1, 14, 59, tzinfo=JST)
        self.assertEqual(pp.due_entries(q, {"posted": []}, now), [])


if __name__ == "__main__":
    unittest.main()
