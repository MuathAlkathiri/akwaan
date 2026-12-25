import json
import re
import unittest

from build_song_review_page import build

SONG = {"titleAr": "عفتني", "titleStore": "Eftny", "singerAr": "صباح محمود", "year": 2024, "yearConfirmed": True,
        "days": 783, "peak": 1, "trackId": 9, "previewUrl": "https://audio-ssl.itunes.apple.com/a.m4a", "deezerYear": 2024}


class PageTest(unittest.TestCase):
    def data(self, page):
        return json.loads(re.search(r'id="data">(.*?)</script>', page, re.S)[1])

    def test_holds_what_the_page_shows(self):
        page = build([SONG], "أغاني عراقية")
        self.assertIn("<title>أغاني عراقية</title>", page)
        self.assertEqual(self.data(page)[0]["trackId"], 9)
        self.assertNotIn("deezerYear", self.data(page)[0])
        self.assertNotRegex(page, r"__(TITLE|KEY|DATA)__")

    def test_a_title_cannot_break_out_of_the_page(self):
        nasty = "</script><img src=x onerror=alert(1)>"
        page = build([{**SONG, "titleAr": nasty}], "<b>x</b>")
        self.assertNotIn("<img", page)
        self.assertNotIn("<b>x", page)
        self.assertEqual(self.data(page)[0]["titleAr"], nasty)


if __name__ == "__main__":
    unittest.main()
