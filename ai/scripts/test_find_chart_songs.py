import unittest

from find_chart_songs import (
    ChartRow,
    arabic_title,
    drop_reason,
    group_rows,
    is_known,
    parse_chart,
    pick_store_track,
    proposal,
    same_title,
    singer_of,
    title_key,
    years,
)

ROW = """<tr>
<td class="text mp"><div><a href="../artist/a1.html">{artist}</a> - <a href="../track/{track}.html">{title}</a></div></td>
<td>{days}</td>
<td>618</td>
<td>{peak}</td><td class="np mini text">(x216)</td>
<td>23,612</td>
<td>10,550,160</td></tr>"""

SINGERS = [
    {"nameAr": "صباح محمود", "chartNames": ["Sabah Mahmod"]},
    {"nameAr": "رعد وميثاق", "chartNames": ["Raad And Methaq", "رعد وميثاق"]},
]


def row(artist="Sabah Mahmod", title="عفتني", days=100, peak=1, track="t1"):
    return ChartRow(artist=artist, title=title, days=days, peak=peak, track=track)


class ChartTest(unittest.TestCase):
    def test_reads_rows_with_entities_and_thousands(self):
        page = ROW.format(artist="A &amp; B", title="It&#39;s", days="1,248", peak="3", track="x9")
        self.assertEqual(parse_chart(page), [ChartRow("A & B", "It's", 1248, 3, "x9")])

    def test_singer_is_an_exact_listed_name_never_a_part_of_one(self):
        self.assertEqual(singer_of("sabah  mahmod", SINGERS)["nameAr"], "صباح محمود")
        self.assertIsNone(singer_of("Sabah Mahmod FM", SINGERS))
        self.assertIsNone(singer_of("Mahmod", SINGERS))


class TitleTest(unittest.TestCase):
    def test_key_folds_arabic_spelling(self):
        self.assertEqual(title_key("أعوف الدنيا"), title_key("اعوف الدنيا"))
        self.assertEqual(title_key("شلون بية"), title_key("شلون بيه"))

    def test_same_song_across_scripts_and_spellings(self):
        self.assertTrue(same_title("El Omr Rah", "العمر راح"))
        self.assertTrue(same_title("Almahzala", "المهزلة"))
        self.assertTrue(same_title("Nsany", "نساني"))
        self.assertTrue(same_title("Haram Aliek", "حرام عليك"))
        self.assertTrue(same_title("El Thorouf", "الظروف"))
        self.assertTrue(same_title("Yeshbahak Galbi", "يشبهك قلبي"))

    def test_different_songs_stay_apart(self):
        self.assertFalse(same_title("Mukhtanak", "مخنوق"))
        self.assertFalse(same_title("Momken", "Aam Jen"))
        self.assertFalse(same_title("ويلي", "لو"))
        self.assertFalse(same_title("Wely", "وعد مني"))
        self.assertFalse(same_title("Haram", "حرام عليك"))
        self.assertFalse(same_title("Bye Bye", "اعوف الدنيا"))
        self.assertFalse(same_title("", ""))


class GroupTest(unittest.TestCase):
    def test_one_song_under_several_spellings_is_one_with_the_longest_run(self):
        rows = [
            row("Raad And Methaq", "Makhnouk", 119, 15, "a"),
            row("رعد وميثاق", "مخنوق", 41, 105, "b"),
            row("Raad And Methaq", "مهموم", 833, 5, "c"),
        ]
        groups = group_rows(rows, SINGERS)
        self.assertEqual([(len(g["rows"]), g["days"], g["peak"]) for g in groups], [(1, 833, 5), (2, 119, 15)])
        self.assertEqual(groups[1]["chartTitleAr"], "مخنوق")


class FilterTest(unittest.TestCase):
    def test_drops_versions_and_mixes(self):
        for title in ("Shaf Rohha (remix Dj Knare )", "Mini Mix", "Kalby - Live", "ترك الروح - بطيئ", "نساني مسرع", "Taal Sped Up"):
            self.assertEqual(drop_reason(title), "version", title)

    def test_drops_religious_war_and_political(self):
        for title in ("يا وطن طاهر ترابك", "لطمية يا حسين", "انا الجندي", "العب الك يا عراق"):
            self.assertEqual(drop_reason(title), "subject", title)

    def test_drops_long_titles_and_keeps_ordinary_ones(self):
        self.assertEqual(drop_reason("اغنية طويلة جدا ما احد يقدر يكتبها كلها"), "hard")
        for title in ("El Omr Rah - Original", "عفتني", "حرام عليك", "Mix Feelings"[4:]):
            self.assertIsNone(drop_reason(title), title)


class StoreTest(unittest.TestCase):
    singer = {"nameAr": "صباح محمود", "chartNames": ["Sabah Mahmod"], "artistIds": [7]}

    def track(self, **over):
        return {"trackId": 1, "artistId": 7, "artistName": "Sabah Mahmod", "trackName": "Eftny", "titleAr": "عفتني",
                "previewUrl": "https://audio-ssl.itunes.apple.com/a.m4a", "releaseYear": 2024, **over}

    def test_takes_the_singers_own_original_with_a_preview(self):
        pool = [
            self.track(trackId=1, titleAr="عفتني (ريمكس)"),
            self.track(trackId=2, artistId=8, artistName="Someone Else"),
            self.track(trackId=3, previewUrl=None),
            self.track(trackId=4, releaseYear=2025),
            self.track(trackId=5, releaseYear=2023),
        ]
        self.assertEqual(pick_store_track(["عفتني"], self.singer, pool)["trackId"], 5)

    def test_accepts_the_singer_by_name_under_another_store_id(self):
        pool = [self.track(artistId=99, artistName="صباح محمود")]
        self.assertEqual(pick_store_track(["عفتني"], self.singer, pool)["trackId"], 1)

    def test_accepts_a_duet_and_another_listed_spelling_of_the_singer(self):
        singer = {**self.singer, "storeNames": ["Sabah Mahmoud"]}
        for name in ("Someone & Sabah Mahmod", "Sabah Mahmoud, Someone & Other"):
            pool = [self.track(artistId=99, artistName=name)]
            self.assertIsNotNone(pick_store_track(["عفتني"], singer, pool), name)
        self.assertIsNone(pick_store_track(["عفتني"], singer, [self.track(artistId=99, artistName="Mahmoud Sabah")]))

    def test_prefers_the_same_spelling_over_an_earlier_lookalike(self):
        pool = [self.track(trackId=1, trackName="Eftani", titleAr=None, releaseYear=2010), self.track(trackId=2)]
        self.assertEqual(pick_store_track(["Eftny"], self.singer, pool)["trackId"], 2)

    def test_nothing_when_the_title_is_another_song(self):
        self.assertIsNone(pick_store_track(["زعلان"], self.singer, [self.track()]))

    def test_the_year_is_the_earliest_and_confirmed_by_two_sources(self):
        self.assertEqual(years([2024, 2021], 2021), (2021, True))
        self.assertEqual(years([2024], 2023), (2023, True))
        self.assertEqual(years([2024], 2015), (2015, False))
        self.assertEqual(years([2024], None), (2024, False))


class ArabicTitleTest(unittest.TestCase):
    def test_the_chart_title_wins_over_a_store_typo(self):
        self.assertEqual(arabic_title(["اعوف الدنيا"], "Aaouf El Denia", "اعوف الدبيا", []), ("اعوف الدنيا", "chart"))

    def test_reads_the_arabic_half_of_a_title_in_two_scripts(self):
        self.assertEqual(arabic_title(["3en B 3en- عين بعين"], "3en B 3en", None, []), ("عين بعين", "chart"))

    def test_a_store_title_that_names_another_song_is_not_trusted(self):
        self.assertEqual(arabic_title(["TQBL Kol"], "TQBL Kol", "تدللين", []), (None, None))
        self.assertEqual(arabic_title(["Ween Serti"], "Ween Serti", "وين صرتي (نسخة)", []), ("وين صرتي", "store"))

    def test_a_second_site_confirms_only_one_clear_match(self):
        self.assertEqual(arabic_title(["Habibi Howa"], "Habibi Howa", None, ["قلبي", "حبيبي هوه"]), ("حبيبي هوه", "songs site"))
        self.assertEqual(arabic_title(["Taal"], "Taal", None, ["تعال", "طول"]), (None, None))


class ProposalTest(unittest.TestCase):
    song = {"singerAr": "صباح محمود", "singerNames": ["صباح محمود", "Sabah Mahmod"], "days": 783, "peak": 1, "titleAr": "عفتني",
            "titleSource": "chart", "titleStore": "Eftny", "year": 2014, "yearConfirmed": True, "trackId": 9, "artistId": 7,
            "artistStore": "Sabah Mahmod", "previewUrl": "https://audio-ssl.itunes.apple.com/a.m4a"}

    def test_has_the_library_shape_and_waits_for_the_owner(self):
        self.assertEqual(proposal(self.song, "iraqi-music"), {
            "scopeKey": "iraqi-music", "trackId": 9, "artistId": 7, "titleAr": "عفتني", "titleSource": "chart",
            "titleStore": "Eftny", "alternates": [], "singerAr": "صباح محمود", "singerLatin": "Sabah Mahmod",
            "year": 2014, "yearSource": "store and deezer", "fame": {"source": "saudi-chart", "days": 783, "peak": 1},
            "status": "proposed", "flags": [], "lyric": None, "previewUrl": "https://audio-ssl.itunes.apple.com/a.m4a"})

    def test_leaves_an_unconfirmed_year_empty(self):
        made = proposal({**self.song, "yearConfirmed": False}, "iraqi-music")
        self.assertEqual((made["year"], made["yearSource"]), (None, None))

    def test_flags_a_song_with_another_singer_but_not_a_duo(self):
        flags = lambda **over: proposal({**self.song, **over}, "x")["flags"]
        self.assertEqual(flags(artistStore="Sabah Mahmod & Someone"), ["more-than-one-singer"])
        self.assertEqual(flags(titleStore="Eftny (feat. Someone)"), ["more-than-one-singer"])
        self.assertEqual(flags(artistStore="Ra'ad & Methaq", singerNames=["رعد وميثاق", "Ra'ad & Methaq"]), [])


class KnownTest(unittest.TestCase):
    known = [{"trackId": 5}, {"titles": ["ورقة", "Warqa"], "singerAr": "سيف عامر"}, {"titles": ["تعال"]}]

    def test_by_track_or_by_singer_and_title(self):
        self.assertTrue(is_known(5, ["x"], "سيف عامر", self.known))
        self.assertTrue(is_known(6, ["ورقه"], "سيف عامر", self.known))
        self.assertFalse(is_known(6, ["ورقة"], "علي حاتم", self.known))

    def test_a_question_that_names_no_singer_counts_for_any(self):
        self.assertTrue(is_known(6, ["تعال"], "علي جاسم", self.known))


if __name__ == "__main__":
    unittest.main()
