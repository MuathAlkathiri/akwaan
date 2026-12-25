#!/usr/bin/env python3
"""A page to listen to found songs and choose them, one HTML file.

    python3 ai/scripts/build_song_review_page.py songs.json --title "أغاني عراقية" --out review.html

`songs.json` is what `find_chart_songs.py` writes. The page plays the store's
own preview links; it holds no audio. Choices stay in the browser, and one
button copies them as text, each with its track id.
"""

import argparse
import html
import json
import re
from pathlib import Path

FIELDS = ("titleAr", "titleStore", "singerAr", "year", "yearConfirmed", "days", "peak", "trackId", "previewUrl")

PAGE = """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
<style>
:root { color-scheme: light; --ink: #1d2433; --soft: #5b6475; --line: #d9dde5; --paper: #f5f6f8; --card: #fff; --play: #1f4fa3; --yes: #17693b; --no: #9c2b2b; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 17px/1.6 "Geeza Pro", "Segoe UI", Tahoma, Arial, sans-serif; }
main { max-width: 760px; margin: 0 auto; padding: 24px 16px 120px; }
h1 { margin: 0 0 6px; font-size: 28px; line-height: 1.3; }
.intro { margin: 0 0 18px; color: var(--soft); }
.filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
button { font: inherit; min-height: 44px; padding: 6px 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); color: var(--ink); cursor: pointer; }
button:focus-visible { outline: 3px solid var(--play); outline-offset: 2px; }
.filters button[aria-pressed=true] { background: var(--ink); border-color: var(--ink); color: #fff; }
ol { list-style: none; margin: 0; padding: 0; }
li { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 4px 14px; align-items: center; padding: 14px; margin-bottom: 10px; background: var(--card); border: 1px solid var(--line); border-radius: 14px; }
li[hidden] { display: none; }
.play { width: 52px; height: 52px; padding: 0; border: 0; border-radius: 50%; background: var(--play); display: grid; place-items: center; }
.play svg { width: 22px; height: 22px; fill: #fff; }
.play .stop, .play.on .go { display: none; }
.play.on .stop { display: block; }
h2 { margin: 0; font-size: 20px; line-height: 1.4; overflow-wrap: anywhere; }
.about { margin: 0; color: var(--soft); font-size: 15px; }
.note { margin: 0; color: #7a4a00; font-size: 14px; }
.choose { display: flex; gap: 8px; }
.yes[aria-pressed=true] { background: var(--yes); border-color: var(--yes); color: #fff; }
.no[aria-pressed=true] { background: var(--no); border-color: var(--no); color: #fff; }
.bar { position: fixed; inset: auto 0 0; background: var(--card); border-top: 1px solid var(--line); padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); }
.bar div { max-width: 728px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.bar button { background: var(--ink); color: #fff; border-color: var(--ink); }
textarea { width: 100%; min-height: 180px; margin-top: 12px; font: inherit; }
@media (max-width: 560px) {
  li { grid-template-columns: 52px minmax(0, 1fr); }
  .choose { grid-column: 1 / -1; margin-top: 8px; }
  .choose button { flex: 1; }
}
</style>
</head>
<body>
<main>
<h1>__TITLE__</h1>
<p class="intro">اسمع كل أغنية واختر «حلوة» أو «لا». اختياراتك تنحفظ في هذا المتصفح. إذا خلصت، انسخها وأرسلها.</p>
<div class="filters" role="group" aria-label="وش تعرض">
<button type="button" data-show="all" aria-pressed="true">الكل</button>
<button type="button" data-show="left" aria-pressed="false">الباقي</button>
<button type="button" data-show="yes" aria-pressed="false">حلوة</button>
<button type="button" data-show="no" aria-pressed="false">لا</button>
</div>
<ol id="songs"></ol>
<div id="manual"></div>
</main>
<div class="bar"><div><span id="count" aria-live="polite"></span><button type="button" id="copy">انسخ الاختيارات</button></div></div>
<script type="application/json" id="data">__DATA__</script>
<script>
const songs = JSON.parse(document.getElementById("data").textContent);
const KEY = "song-review:__KEY__";
let choices = {};
try { choices = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(choices)); } catch {} };
const audio = new Audio();
audio.preload = "none";
let playing = null, show = "all";
const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; };
const name = (s) => s.titleAr || s.titleStore;
const rows = songs.map((s) => {
  const li = make("li");
  const play = make("button", "play");
  play.type = "button";
  play.innerHTML = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg><svg class="stop" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
  play.setAttribute("aria-label", "شغّل " + name(s));
  const info = make("div");
  info.append(make("h2", "", name(s)));
  info.append(make("p", "about", [s.singerAr, s.year, s.days + " يوم في القائمة"].filter(Boolean).join("، ")));
  const notes = [];
  if (!s.titleAr) notes.push("الاسم العربي غير مؤكد");
  if (!s.yearConfirmed) notes.push("السنة غير مؤكدة");
  const note = make("p", "note", notes.join("، "));
  if (notes.length) info.append(note);
  const failed = make("p", "note", "المقطع ما اشتغل، جرّب مرة ثانية.");
  failed.hidden = true;
  info.append(failed);
  const choose = make("div", "choose");
  const buttons = [["yes", "حلوة"], ["no", "لا"]].map(([value, label]) => {
    const b = make("button", value, label);
    b.type = "button";
    b.onclick = () => { if (choices[s.trackId] === value) delete choices[s.trackId]; else choices[s.trackId] = value; save(); draw(); };
    choose.append(b);
    return [value, b];
  });
  const row = { s, li, play, buttons, failed };
  play.onclick = () => {
    if (playing === row) { audio.pause(); playing = null; return draw(); }
    playing = row; failed.hidden = true; audio.src = s.previewUrl;
    audio.play().catch((e) => { if (e.name !== "AbortError" && playing === row) { failed.hidden = false; playing = null; draw(); } });
    draw();
  };
  li.append(play, info, choose);
  document.getElementById("songs").append(li);
  return row;
});
audio.onended = () => { playing = null; draw(); };
const count = (value) => songs.filter((s) => choices[s.trackId] === value).length;
function draw() {
  for (const { s, li, play, buttons } of rows) {
    const mine = choices[s.trackId];
    li.hidden = !(show === "all" || (show === "left" ? !mine : mine === show));
    play.classList.toggle("on", playing !== null && playing.s === s);
    for (const [value, b] of buttons) b.setAttribute("aria-pressed", String(mine === value));
  }
  const yes = count("yes"), no = count("no");
  document.getElementById("count").textContent = "حلوة " + yes + "، لا " + no + "، باقي " + (songs.length - yes - no);
}
for (const b of document.querySelectorAll("[data-show]")) b.onclick = () => {
  show = b.dataset.show;
  for (const o of document.querySelectorAll("[data-show]")) o.setAttribute("aria-pressed", String(o === b));
  draw();
};
const text = () => [["yes", "حلوة"], ["no", "لا"], [undefined, "ما اخترت"]].map(([value, label]) => {
  const list = songs.filter((s) => choices[s.trackId] === value);
  return label + " (" + list.length + "):\\n" + list.map((s) => "- " + name(s) + " | " + s.singerAr + " | " + s.trackId).join("\\n");
}).join("\\n\\n");
document.getElementById("copy").onclick = async (event) => {
  const button = event.currentTarget;
  try { await navigator.clipboard.writeText(text()); }
  catch {
    const box = make("textarea"); box.value = text(); box.readOnly = true; box.setAttribute("aria-label", "الاختيارات");
    document.getElementById("manual").replaceChildren(box); box.select();
    if (!document.execCommand("copy")) { box.scrollIntoView(); button.textContent = "انسخ النص من الصندوق"; return; }
  }
  button.textContent = "انسخت";
  setTimeout(() => { button.textContent = "انسخ الاختيارات"; }, 2000);
};
draw();
</script>
</body>
</html>
"""


def build(songs, title):
    data = json.dumps([{key: song.get(key) for key in FIELDS} for song in songs], ensure_ascii=False)
    values = {
        "TITLE": html.escape(title),
        "KEY": re.sub(r"[^\w-]+", "-", title),
        # Inside a <script>: nothing in a title may close it.
        "DATA": data.replace("<", "\\u003c"),
    }
    return re.sub(r"__(TITLE|KEY|DATA)__", lambda match: values[match[1]], PAGE)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("songs", type=Path)
    parser.add_argument("--title", required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args(argv)
    songs = json.loads(args.songs.read_text(encoding="utf-8"))["kept"]
    args.out.write_text(build(songs, args.title), encoding="utf-8")
    print(f"{len(songs)} songs -> {args.out}")


if __name__ == "__main__":
    main()
