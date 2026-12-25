#!/usr/bin/env python3
"""Real songs for «من أول نغمة», from the Saudi listening chart.

    python3 ai/scripts/find_chart_songs.py \\
        --singers ai/scripts/data/chart-singers/iraqi-music.json \\
        --known known.json --out ai/workbench/artifacts/<run>

Reads the Saudi Spotify daily chart history (kworb.net), keeps the songs of a
checked singer list, and ties each to a track of the Saudi store with a
preview. Titles come from the chart or the store, never from a guess. The
answers of every site are cached under `<out>/cache`; rerun after deleting
`cache/chart.html` to pick up new hits.

`--known` is a JSON list of songs not to offer again:
`{"trackId": 1}` or `{"titles": ["…"], "singerAr": "…"}`. `checkedTitles` in the
singers file gives the Arabic title a person read on a page naming the singer.

Writes `songs.json`: `kept`, and what was `dropped`, `notFound` in the store,
or `notChecked` because a site refused. A refusal is never "not found". And
`proposals.json`: the kept songs as the song library stores them. Nothing here
writes to a database; `backend/src/scripts/apply-song-library.ts` does, on ask.
"""

import argparse
import difflib
import hashlib
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import namedtuple
from pathlib import Path

CHART_URL = "https://kworb.net/spotify/country/sa_daily_totals.html"
STORE_SEARCH_URL = "https://music.apple.com/sa/search"
STORE_LOOKUP_URL = "https://itunes.apple.com/lookup"
DEEZER_URL = "https://api.deezer.com"
USER_AGENT = "Mozilla/5.0 (compatible; song-finder/1.0)"
MIN_DAYS = 30
MAX_TITLE_WORDS = 6
LOOKUP_BATCH = 50

ChartRow = namedtuple("ChartRow", "artist title days peak track")

ARABIC = re.compile(r"[\u0600-\u06ff]")
VERSION = re.compile(
    r"\b(?:remix|mix|mashup|live|cover|karaoke|instrumental|acoustic|sped|slowed|slow|reverb|8d|dj)\b"
    r"|ريمكس|رمكس|ميكس|مباشر|حفل|كاريوكي|موسيقى فقط|توزيع جديد|مسرع|بطي|جلس[ةه]|جلسات",
    re.I,
)
# Religious, war and political songs, and the no-Israel rule. Whole words.
SUBJECT = re.compile(
    r"(?<![\u0600-\u06ff])(?:و|ال|يا ?)?"
    r"(?:وطن|وطني|عراق|العراق|حسين|الحسين|كربلاء|زينب|لطمي[ةه]|لطميات|جيش|الجيش|جندي|الجندي|حرب|الحرب"
    r"|شهيد|الشهيد|شهداء|الشهداء|حشد|الحشد|داعش|رئيس|الرئيس|صدام|موصل|الموصل|بغداد|قدس|القدس|غز[ةه]"
    r"|[إا]سرائيل|تل ?[أا]بيب|دعاء|موال|مواويل)(?![\u0600-\u06ff])"
    r"|\b(?:israel|tel aviv|iraq|watan|shaheed|hussein ya)\b",
    re.I,
)

# --- pure parts -------------------------------------------------------------


def parse_chart(page):
    rows = re.findall(
        r'<td class="text mp"><div>(.*?)</div></td>\s*<td>([\d,]+)</td>'
        r"\s*<td>[^<]*</td>\s*<td>([\d,]+)</td>",
        page,
        re.S,
    )
    out = []
    for cell, days, peak in rows:
        artist = re.search(r'/artist/[^"]*">(.*?)</a>', cell, re.S)
        track = re.search(r'/track/(\w+)\.html">(.*?)</a>', cell, re.S)
        if artist and track:
            out.append(
                ChartRow(
                    html.unescape(artist[1]).strip(),
                    html.unescape(track[2]).strip(),
                    int(days.replace(",", "")),
                    int(peak.replace(",", "")),
                    track[1],
                )
            )
    return out


def title_key(text):
    """A title as spelling variants share it: folded letters, no marks."""
    text = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", text.lower())
    text = re.sub(r"\s-\s(?:original|single)\b.*", " ", text)
    text = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", text)
    text = text.translate(str.maketrans("أإآٱىةؤئگڤچپ", "اااايهويكفجب"))
    return re.sub(r"[^\w]+|_", "", text)


LATIN_SOUNDS = [("sh", "ش"), ("ch", "ش"), ("kh", "خ"), ("gh", "غ"), ("th", "ث"), ("dh", "ذ"), ("ph", "ف")]
# One letter per sound both scripts write, however a label romanised it.
ARABIC_SOUNDS = {
    **dict(zip("بتجدرزسشفكلمنه", "btjdrzs$fklmnh")),
    **{"ث": "d", "ط": "t", "ظ": "d", "ض": "d", "ذ": "d", "ص": "s", "ح": "h", "خ": "x", "غ": "g", "ق": "k", "گ": "k", "چ": "$", "ڤ": "f", "پ": "b"},
}


def word_sounds(word):
    """The consonants of one word, in either script; vowels are unreliable."""
    word = word.lower()
    if ARABIC.search(word):
        word = title_key(re.sub(r"^(?:و?ال)(?=..)", "", word)) if word.startswith(("ال", "وال")) else title_key(word)
        word = re.sub(r"(?<=.)[هح]$", "", word)
        sounds = "".join(ARABIC_SOUNDS.get(char, "") for char in word)
    else:
        for latin, arabic in LATIN_SOUNDS:
            word = word.replace(latin, arabic)
        word = re.sub(r"[^a-z0-9\u0600-\u06ff]", "", word)
        word = re.sub(r"(?<=.)h$", "", word)
        table = {**ARABIC_SOUNDS, **{c: c for c in "bdfhjklmnrstz"}, "g": "k", "q": "k", "c": "k", "p": "b", "v": "f", "x": "ks", "5": "x", "7": "h", "8": "g"}
        sounds = "".join(table.get(char, "") for char in word)
    return re.sub(r"(.)\1+", r"\1", sounds)


def sounds(title):
    title = re.sub(r"\([^)]*\)|\[[^\]]*\]|\s-\s(?:original|single)\b.*", " ", title, flags=re.I)
    if not ARABIC.search(title):
        title = re.sub(r"\b(?:al|el|il)[ -]+(?=\w)", "", title, flags=re.I)
        title = re.sub(r"\b(?:al|el)(?=[bcdfghjkmnpqrstvwxz]\w{2})", "", title, flags=re.I)
    return re.sub(r"(.)\1+", r"\1", "".join(word_sounds(word) for word in title.split()))


def spoken(title):
    return sounds(title).replace("g", "k")


def same_title(one, other):
    """Whether two titles of ONE singer are the same song, across scripts."""
    if title_key(one) and title_key(one) == title_key(other):
        return True
    arabic = bool(ARABIC.search(one)), bool(ARABIC.search(other))
    if all(arabic):
        return False
    a, b = spoken(one), spoken(other)
    return a == b and len(a) > (1 if any(arabic) else 2)


def close_title(one, other):
    """Loosely the same words: enough to trust that two fields agree."""
    return same_title(one, other) or difflib.SequenceMatcher(None, spoken(one), spoken(other)).ratio() >= 0.6


def bare_title(title):
    return re.sub(r"\s*(?:\([^)]*\)|\[[^\]]*\])", "", title).strip()


def arabic_part(title):
    """The Arabic of a title: all of it, or its half when it is in two scripts."""
    title = bare_title(title)
    if not ARABIC.search(title):
        return None
    return " ".join(re.findall(r"[\u0600-\u06ff\u06af]+", title)) if re.search(r"[a-z]", title, re.I) else title


def arabic_title(chart, latin, store, listed):
    """The Arabic title and who gave it; (None, None) when nobody confirms one."""
    for title in map(arabic_part, chart):
        if title:
            return title, "chart"
    store = arabic_part(store) if store else None
    if store and (not latin or ARABIC.search(latin) or close_title(latin, store)):
        return store, "store"
    fits = {title_key(title): title for title in listed if ARABIC.search(title) and any(same_title(title, t) for t in (*chart, latin or "") if t)}
    return (next(iter(fits.values())), "songs site") if len(fits) == 1 and not store else (None, None)


def name_key(name):
    return title_key(name)


def singer_of(artist, singers):
    key = name_key(artist)
    for singer in singers:
        if key in {name_key(name) for name in (singer["nameAr"], *singer["chartNames"])}:
            return singer
    return None


def drop_reason(title):
    if VERSION.search(title):
        return "version"
    if SUBJECT.search(title):
        return "subject"
    if len(re.sub(r"\([^)]*\)", " ", title).split()) > MAX_TITLE_WORDS:
        return "hard"
    return None


def group_rows(rows, singers):
    """One entry per song: its chart rows under any spelling, longest first."""
    groups = []
    for row in rows:
        singer = singer_of(row.artist, singers)
        if not singer:
            continue
        home = next(
            (g for g in groups if g["singer"] is singer and any(same_title(row.title, r.title) for r in g["rows"])),
            None,
        )
        if home:
            home["rows"].append(row)
        else:
            groups.append({"singer": singer, "rows": [row]})
    for group in groups:
        group["rows"].sort(key=lambda r: -r.days)
        group["days"] = group["rows"][0].days
        group["peak"] = min(r.peak for r in group["rows"])
        group["chartTitleAr"] = next((r.title for r in group["rows"] if ARABIC.search(r.title)), None)
    return sorted(groups, key=lambda g: -g["days"])


def by_singer(track, singer):
    names = {name_key(name) for name in (singer["nameAr"], *singer["chartNames"], *singer.get("storeNames", []))}
    credited = [track["artistName"], *re.split(r"\s*(?:&|,|،|\bfeat\.?)\s*", track["artistName"])]
    return track["artistId"] in singer.get("artistIds", []) or any(name_key(name) in names for name in credited)


def pick_store_track(titles, singer, pool):
    """The singer's own first recording of the song, with a preview."""
    fits = [
        track
        for track in pool
        if track.get("previewUrl")
        and by_singer(track, singer)
        and not VERSION.search(f"{track['trackName']} {track.get('titleAr') or ''} {track.get('albumName') or ''}")
        and any(same_title(title, name) for title in titles for name in (track["trackName"], track.get("titleAr") or "") if name)
    ]
    exact = {title_key(title) for title in titles}
    return min(
        fits,
        key=lambda t: (
            not {title_key(t["trackName"]), title_key(t.get("titleAr") or "")} & exact,
            t.get("releaseYear") or 9999,
            t["trackId"],
        ),
        default=None,
    )


def years(store_years, other_year):
    """The earliest year known, and whether a second source agrees (±1)."""
    store = min((y for y in store_years if y), default=None)
    known = [y for y in (store, other_year) if y]
    if not known:
        return None, False
    return min(known), bool(store and other_year and abs(store - other_year) <= 1)


def is_known(track_id, titles, singer_ar, known):
    for song in known:
        if song.get("trackId") == track_id:
            return True
        if song.get("singerAr") and name_key(song["singerAr"]) != name_key(singer_ar):
            continue
        if any(same_title(a, b) for a in titles if a for b in song.get("titles", [])):
            return True
    return False


def proposal(song, scope):
    """A kept song as the song library stores it, waiting for the owner."""
    names = song["singerNames"]
    credits = re.split(r"\s*(?:&|,|،|\bfeat\.?)\s*", song["artistStore"])
    alone = len(credits) == 1 or name_key(song["artistStore"]) in {name_key(name) for name in names}
    together = not alone or re.search(r"\bfeat\b|\bft\b", song["titleStore"], re.I)
    return {
        "scopeKey": scope,
        "trackId": song["trackId"],
        "artistId": song["artistId"],
        "titleAr": song["titleAr"],
        "titleSource": song["titleSource"],
        "titleStore": song["titleStore"],
        "alternates": [],
        "singerAr": song["singerAr"],
        "singerLatin": next((name for name in names if not ARABIC.search(name)), song["artistStore"]),
        "year": song["year"] if song["yearConfirmed"] else None,
        "yearSource": "store and deezer" if song["yearConfirmed"] else None,
        "fame": {"source": "saudi-chart", "days": song["days"], "peak": song["peak"]},
        "status": "proposed",
        "flags": ["more-than-one-singer"] if together else [],
        "lyric": None,
        "previewUrl": song["previewUrl"],
    }


# --- the sites --------------------------------------------------------------


class Refused(Exception):
    """The site did not answer: nothing is known about the song."""


class Web:
    def __init__(self, cache, pause, tries=4):
        self.cache, self.pause, self.tries, self.last = cache, pause, tries, 0
        cache.mkdir(parents=True, exist_ok=True)

    def get(self, url, params=None, name=None):
        if params:
            url += "?" + urllib.parse.urlencode(params)
        path = self.cache / (name or hashlib.sha1(url.encode()).hexdigest()[:20])
        if path.exists():
            return path.read_text(encoding="utf-8")
        for attempt in range(self.tries):
            wait = self.pause * (6**attempt if attempt else 1) - (time.time() - self.last)
            time.sleep(max(0, min(wait, 60)))
            try:
                request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
                with urllib.request.urlopen(request, timeout=25) as response:
                    text = response.read().decode("utf-8", "replace")
                path.write_text(text, encoding="utf-8")
                return text
            except urllib.error.HTTPError as error:
                if error.code == 404:
                    return ""
                reason = f"HTTP {error.code}"
            except OSError as error:
                reason = str(error)
            finally:
                self.last = time.time()
        raise Refused(reason)


def store_search(web, term):
    """Songs the Saudi store's own search page shows, with Arabic titles."""
    page = web.get(STORE_SEARCH_URL, {"l": "ar", "term": term})
    found = re.search(r'id="serialized-server-data"[^>]*>(.*?)</script>', page, re.S)
    if not found:
        raise Refused("search page had no data")
    songs = {}
    for section in json.loads(found[1])["data"][0]["data"].get("sections", []):
        for item in section.get("items") or []:
            about = item.get("contentDescriptor") or {}
            if about.get("kind") == "song":
                songs[int(about["identifiers"]["storeAdamID"])] = html.unescape(item["title"])
    return songs


def store_lookup(web, params):
    data = json.loads(web.get(STORE_LOOKUP_URL, {**params, "country": "sa"}) or '{"results": []}')
    return {
        row["trackId"]: {
            "trackId": row["trackId"],
            "artistId": row["artistId"],
            "artistName": row["artistName"],
            "trackName": row["trackName"],
            "albumName": row.get("collectionName"),
            "previewUrl": row.get("previewUrl"),
            "trackViewUrl": row.get("trackViewUrl"),
            # The store writes 2000-01-01 when it was given no date.
            "releaseYear": int(row["releaseDate"][:4])
            if row.get("releaseDate") and not row["releaseDate"].startswith("2000-01-01")
            else None,
        }
        for row in data["results"]
        if row.get("wrapperType") == "track" and row.get("kind") == "song"
    }


def listed_titles(web, singer):
    """The singer's songs, in Arabic, as albumaty.com lists them."""
    page = web.get(singer["songsPage"]) if singer.get("songsPage") else ""
    return [html.unescape(re.sub(r"<[^>]+>", "", t)).strip() for t in re.findall(r'href="[^"]*/song/\d+\.html"[^>]*>(.*?)</a>', page, re.S)]


def deezer_year(web, singer, titles):
    """The year of the singer's earliest release of the song on Deezer."""
    found = []
    for title in titles:
        for name in (singer["chartNames"][0], singer["nameAr"]):
            data = json.loads(web.get(f"{DEEZER_URL}/search", {"q": f"{name} {title}", "limit": 10}) or "{}")
            for row in data.get("data", []):
                track = {"artistId": 0, "artistName": row["artist"]["name"]}
                if by_singer(track, singer) and any(same_title(row["title"], t) for t in titles) and not VERSION.search(row["title"]):
                    album = json.loads(web.get(f"{DEEZER_URL}/album/{row['album']['id']}") or "{}")
                    if album.get("release_date", "0")[:4] > "1900":
                        found.append(int(album["release_date"][:4]))
    return min(found, default=None)


# --- the run ----------------------------------------------------------------


def run(singers, known, out, min_days, checked_titles):
    cache = out / "cache"
    apple, itunes, other = Web(cache, 3), Web(cache, 3.5), Web(cache, 0.4)
    rows = parse_chart(other.get(CHART_URL, name="chart.html"))
    if len(rows) < 1000:
        sys.exit(f"the chart page gave {len(rows)} rows: its layout changed")
    long_runs = [row for row in rows if row.days >= min_days]
    listed = [row for row in long_runs if singer_of(row.artist, singers)]
    dropped = [{"row": row._asdict(), "why": drop_reason(row.title)} for row in listed if drop_reason(row.title)]
    groups = group_rows([row for row in listed if not drop_reason(row.title)], singers)
    result = {
        "counts": {"chart": len(rows), "longRuns": len(long_runs), "singerRows": len(listed), "songs": len(groups)},
        "kept": [], "dropped": dropped, "notFound": [], "notChecked": [],
    }

    searches, wanted = {}, set()
    for at, group in enumerate(groups):
        singer, chart = group["singer"], [row.title for row in group["rows"]]
        titles_ar = {}
        try:
            for term in dict.fromkeys([f"{group['rows'][0].artist} {chart[0]}", f"{singer['nameAr']} {group['chartTitleAr'] or chart[0]}"]):
                titles_ar.update(store_search(apple, term))
            searches[at] = titles_ar
            wanted.update(titles_ar)
        except Refused as error:
            searches[at] = error
        print(f"\r{at + 1}/{len(groups)} searched", end="", file=sys.stderr)

    tracks, refused_ids = {}, set()
    ids = sorted(wanted)
    for at in range(0, len(ids), LOOKUP_BATCH):
        batch = ids[at : at + LOOKUP_BATCH]
        try:
            tracks.update(store_lookup(itunes, {"id": ",".join(map(str, batch))}))
        except Refused:
            refused_ids.update(batch)
    # A singer's catalogue, for songs the search did not show.
    catalogues = {}

    def catalogue(singer):
        key = singer["nameAr"]
        if key not in catalogues:
            own = {t["artistId"] for t in tracks.values() if by_singer(t, singer)} | set(singer.get("artistIds", []))
            catalogues[key] = {}
            for artist_id in sorted(own):
                catalogues[key].update(store_lookup(itunes, {"id": artist_id, "entity": "song", "limit": 200}))
        return catalogues[key]

    for at, group in enumerate(groups):
        singer, chart = group["singer"], [row.title for row in group["rows"]]
        song = {"singerAr": singer["nameAr"], "chartTitles": chart, "days": group["days"], "peak": group["peak"]}
        seen = searches[at]
        try:
            if isinstance(seen, Refused):
                raise seen
            pool = [{**tracks[i], "titleAr": title} for i, title in seen.items() if i in tracks]
            track = pick_store_track(chart, singer, pool)
            if not track:
                if refused_ids & set(seen):
                    raise Refused("lookup refused")
                track = pick_store_track(chart, singer, catalogue(singer).values())
            if not track:
                result["notFound"].append(song)
                continue
            title_ar = track.get("titleAr")
            if title_ar is None:
                title_ar = store_search(apple, f"{track['artistName']} {track['trackName']}").get(track["trackId"])
        except Refused as error:
            result["notChecked"].append({**song, "why": str(error)})
            continue
        try:
            listed = listed_titles(other, singer)
        except Refused:
            listed = []
        titles = [t for t in (title_ar, track["trackName"], *chart) if t]
        checked = checked_titles.get(str(track["trackId"]))
        if checked:
            title_ar, source = checked["titleAr"], checked["source"]
        else:
            title_ar, source = arabic_title(chart, track["trackName"], title_ar, listed)
        titles = list(dict.fromkeys([*([title_ar] if title_ar else []), *titles]))
        why = next((r for r in map(drop_reason, titles) if r), None)
        if why or is_known(track["trackId"], titles, singer["nameAr"], known):
            result["dropped"].append({**song, "trackId": track["trackId"], "title": titles[0], "why": why or "known"})
            continue
        copies = [t["releaseYear"] for t in [*tracks.values(), *catalogues.get(singer["nameAr"], {}).values()]
                  if by_singer(t, singer) and same_title(t["trackName"], track["trackName"])]
        try:
            second = deezer_year(other, singer, titles[:2])
        except Refused:
            second = None
        year, confirmed = years(copies or [track["releaseYear"]], second)
        result["kept"].append({
            **song,
            "singerNames": [singer["nameAr"], *singer["chartNames"], *singer.get("storeNames", [])],
            "titleAr": title_ar,
            "titleSource": source,
            "titleStore": track["trackName"],
            "year": year, "yearConfirmed": confirmed,
            "storeYear": track["releaseYear"], "deezerYear": second,
            "trackId": track["trackId"], "artistId": track["artistId"], "artistStore": track["artistName"],
            "previewUrl": track["previewUrl"], "trackViewUrl": track["trackViewUrl"],
        })
    # Two chart spellings can still meet on one store track.
    unique = {}
    for song in result["kept"]:
        unique.setdefault(song["trackId"], song)
    result["kept"] = list(unique.values())
    result["counts"].update(
        kept=len(result["kept"]), notFound=len(result["notFound"]), notChecked=len(result["notChecked"]),
        titlesUnconfirmed=sum(1 for s in result["kept"] if not s["titleAr"]),
        yearsUnconfirmed=sum(1 for s in result["kept"] if not s["yearConfirmed"]),
    )
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--singers", type=Path, required=True)
    parser.add_argument("--known", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--min-days", type=int, default=MIN_DAYS)
    args = parser.parse_args(argv)
    listed = json.loads(args.singers.read_text(encoding="utf-8"))
    known = json.loads(args.known.read_text(encoding="utf-8")) if args.known else []
    result = run(listed["singers"], known, args.out, args.min_days, listed.get("checkedTitles", {}))
    (args.out / "songs.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    proposals = [proposal(song, listed["scope"]) for song in result["kept"]]
    (args.out / "proposals.json").write_text(json.dumps(proposals, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(result["counts"]))


if __name__ == "__main__":
    main()
