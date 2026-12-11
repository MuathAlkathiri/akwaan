#!/usr/bin/env python3
"""
Akwaan — Animals World: live check of open audio sources (READ-ONLY).

What it does: for each Scope's animals, asks Wikimedia Commons and Openverse (and, for birds,
Xeno-canto) which audio clips exist, with licence and duration, then writes a report.
It only sends GET requests, waits between requests, and writes two files next to the script:
  audio-source-check.json   (every hit: title, url, licence, duration, provider)
  audio-source-check.md     (summary table per Scope/animal)

Run on your own computer (it needs normal internet access):
    python3 check_audio_sources.py
Optional: set CONTACT to your email so Wikimedia can reach you (their API etiquette):
    CONTACT=you@example.com python3 check_audio_sources.py
Python 3.8+, standard library only. Takes about 5-8 minutes.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

CONTACT = os.environ.get("CONTACT", "no-contact-set")
UA = f"AkwaanContentCheck/1.0 (audio source research script; {CONTACT})"
PAUSE = 1.2  # seconds between requests

# Scope -> list of (Arabic name, English search term, scientific name for birds)
SCOPES = {
    "savanna": [
        ("الأسد", "lion", None), ("الفيل الأفريقي", "elephant", None),
        ("الضبع المرقط", "spotted hyena", None), ("الحمار الوحشي", "zebra", None),
        ("فرس النهر", "hippopotamus", None), ("النو الأزرق", "wildebeest", None),
        ("الزرافة", "giraffe", None), ("الجاموس الأفريقي", "buffalo", None),
    ],
    "jungle": [
        ("النمر", "tiger", None), ("الغوريلا", "gorilla", None),
        ("الأورانجوتان", "orangutan", None), ("الدب", "bear", None),
        ("الباندا", "giant panda", None), ("الشمبانزي", "chimpanzee", None),
    ],
    "marine": [
        ("الحوت الأحدب", "humpback whale", None), ("الحوت الأزرق", "blue whale", None),
        ("الدلفين", "dolphin", None), ("الأوركا", "orca", None),
        ("أسد البحر", "sea lion", None), ("الفقمة", "seal", None),
    ],
    "birds": [
        ("الصقر", "falcon", "Falco peregrinus"), ("النسر", "eagle", "Haliaeetus leucocephalus"),
        ("البطريق", "penguin", None), ("النعامة", "ostrich", "Struthio camelus"),
        ("البومة", "owl", "Strix aluco"), ("الببغاء", "parrot", None),
        ("الديك", "rooster", None), ("البجع", "swan", "Cygnus olor"),
    ],
    "desert": [
        ("الجمل", "camel", None), ("الذئب", "wolf", None),
        ("ثعلب الفنك", "fennec fox", None), ("الحمار", "donkey", None),
        ("المها العربي", "oryx", None), ("الثعلب الأحمر", "red fox", None),
    ],
    "venomous": [
        ("الأفعى ذات الجرس", "rattlesnake", None), ("الكوبرا", "cobra", None),
        ("التمساح", "crocodile", None), ("العقرب", "scorpion", None),
        ("تنين كومودو", "komodo dragon", None), ("العنكبوت", "tarantula", None),
    ],
}


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def classify_licence(text):
    t = (text or "").lower().replace("_", " ").replace("-", " ")
    if not t:
        return "unknown"
    if re.search(r"\bnc\b|non ?commercial", t):
        return "excluded-NC"
    if re.search(r"\bnd\b|no ?derivs", t):
        return "excluded-ND"
    if "cc0" in t or "public domain" in t or t.startswith("pd") or "pdm" in t:
        return "pd/cc0"
    if "by sa" in t or "bysa" in t:
        return "cc-by-sa"
    if re.search(r"\bby\b|cc by|attribution", t):
        return "cc-by"
    return "unknown"


def commons(term):
    hits = []
    q = urllib.parse.urlencode({
        "action": "query", "list": "search", "srsearch": f"{term} sound filetype:audio",
        "srnamespace": "6", "srlimit": "20", "format": "json"})
    data = get_json("https://commons.wikimedia.org/w/api.php?" + q)
    titles = [h["title"] for h in data.get("query", {}).get("search", [])]
    time.sleep(PAUSE)
    if not titles:
        return hits
    q = urllib.parse.urlencode({
        "action": "query", "titles": "|".join(titles[:20]), "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata",
        "iiextmetadatafilter": "LicenseShortName|UsageTerms|Artist|AttributionRequired",
        "format": "json"})
    data = get_json("https://commons.wikimedia.org/w/api.php?" + q)
    for page in data.get("query", {}).get("pages", {}).values():
        ii = (page.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata", {})
        lic = (meta.get("LicenseShortName") or {}).get("value") or (meta.get("UsageTerms") or {}).get("value")
        hits.append({
            "provider": "commons", "title": page.get("title"), "url": ii.get("descriptionurl") or ii.get("url"),
            "file": ii.get("url"), "mime": ii.get("mime"), "duration_s": ii.get("duration"),
            "licence": lic, "licenceClass": classify_licence(lic),
            "attributionRequired": (meta.get("AttributionRequired") or {}).get("value")})
    time.sleep(PAUSE)
    return hits


def openverse(term):
    hits = []
    q = urllib.parse.urlencode({"q": f"{term} sound", "license_type": "commercial", "page_size": "20"})
    data = get_json("https://api.openverse.org/v1/audio/?" + q)
    for r in data.get("results", []):
        lic = f"{r.get('license', '')} {r.get('license_version', '')}".strip()
        dur = r.get("duration")
        hits.append({
            "provider": "openverse/" + str(r.get("provider")), "title": r.get("title"),
            "url": r.get("foreign_landing_url"), "file": r.get("url"), "mime": r.get("filetype"),
            "duration_s": (dur / 1000.0) if isinstance(dur, (int, float)) else None,
            "licence": lic, "licenceClass": classify_licence("cc " + lic if lic else ""),
            "attributionRequired": None})
    time.sleep(PAUSE)
    return hits


def xeno_canto(sci):
    hits = []
    q = urllib.parse.urlencode({"query": sci + " len:3-8 q:A"})
    data = get_json("https://xeno-canto.org/api/2/recordings?" + q)
    for r in data.get("recordings", [])[:20]:
        lic = r.get("lic", "")
        ln = r.get("length", "")
        secs = None
        m = re.match(r"(\d+):(\d+)", ln or "")
        if m:
            secs = int(m.group(1)) * 60 + int(m.group(2))
        hits.append({
            "provider": "xeno-canto", "title": f"{r.get('en')} ({r.get('gen')} {r.get('sp')}) XC{r.get('id')}",
            "url": "https:" + r["url"] if str(r.get("url", "")).startswith("//") else r.get("url"),
            "file": r.get("file"), "mime": None, "duration_s": secs,
            "licence": lic, "licenceClass": classify_licence(lic.replace("//creativecommons.org/licenses/", "cc ").replace("/", " ")),
            "attributionRequired": "yes"})
    time.sleep(PAUSE)
    return hits


def safe(fn, *a):
    try:
        return fn(*a), None
    except Exception as e:  # keep going; report the failure
        return [], f"{type(e).__name__}: {e}"


def main():
    result = {"ranAt": time.strftime("%Y-%m-%d %H:%M:%S"), "scopes": {}, "errors": []}
    for scope, animals in SCOPES.items():
        result["scopes"][scope] = []
        for ar, en, sci in animals:
            print(f"[{scope}] {en} ...", flush=True)
            entry = {"ar": ar, "en": en, "hits": []}
            for name, fn, arg in (("commons", commons, en), ("openverse", openverse, en),
                                  ("xeno-canto", xeno_canto, sci) if sci else (None, None, None)):
                if fn is None:
                    continue
                hits, err = safe(fn, arg)
                if err:
                    result["errors"].append(f"{scope}/{en}/{name}: {err}")
                entry["hits"].extend(hits)
            result["scopes"][scope].append(entry)

    with open("audio-source-check.json", "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)

    usable = ("pd/cc0", "cc-by", "cc-by-sa")
    lines = ["# Audio source check", f"ran at {result['ranAt']}", "",
             "Usable = licence class pd/cc0, cc-by or cc-by-sa (NC/ND and unknown excluded). "
             "Short = duration known and 3-8 s. Trimmable = known duration up to 120 s.", ""]
    for scope, animals in result["scopes"].items():
        lines += [f"## {scope}", "", "| animal | provider | hits | usable | short 3-8s | trimmable <=120s | unknown duration |",
                  "|---|---|---|---|---|---|---|"]
        for a in animals:
            by = {}
            for h in a["hits"]:
                by.setdefault(h["provider"].split("/")[0], []).append(h)
            if not by:
                lines.append(f"| {a['ar']} ({a['en']}) | - | 0 | 0 | 0 | 0 | 0 |")
            for prov, hs in by.items():
                us = [h for h in hs if h["licenceClass"] in usable]
                short = [h for h in us if h["duration_s"] and 3 <= h["duration_s"] <= 8]
                trim = [h for h in us if h["duration_s"] and 3 <= h["duration_s"] <= 120]
                nod = [h for h in us if not h["duration_s"]]
                lines.append(f"| {a['ar']} ({a['en']}) | {prov} | {len(hs)} | {len(us)} | {len(short)} | {len(trim)} | {len(nod)} |")
        lines.append("")
    if result["errors"]:
        lines += ["## Errors (requests that failed)", ""] + [f"- {e}" for e in result["errors"][:60]]
    with open("audio-source-check.md", "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print("\nDone. Files: audio-source-check.md, audio-source-check.json")
    if result["errors"]:
        print(f"{len(result['errors'])} request(s) failed, see the end of the .md file.")


if __name__ == "__main__":
    sys.exit(main())
