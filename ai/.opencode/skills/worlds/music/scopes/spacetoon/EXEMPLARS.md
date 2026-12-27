# Spacetoon Exemplars

Worked examples of «الشارة من أول نغمة» as the engine writes them from the
theme list (`first-note-themes.data.ts`). The model chooses the theme (by its
id in the batch's THEME LIST) and the clue kind; everything below the choice
is the engine's.

## 1 · ICON, the voice as the clue (`icon-artist`)

Model output:

```json
{
  "concept": "شارة القناص من أشهر شارات سبيستون، واللي عاصرها يعرفها من أول ثانيتين",
  "themeId": "T04",
  "clueKind": "artist",
  "factualClaims": ["شارة البداية العربية لـ Hunter x Hunter كما عُرضت على سبيستون"]
}
```

Draft:

```json
{
  "prompt": { "ar": "وش الكرتون؟" },
  "answerPayload": {
    "mode": "match",
    "acceptedAnswers": ["القناص", "هنتر", "هانتر", "هنتر × هنتر", "Hunter x Hunter"]
  },
  "mechanicPayload": {
    "variant": "first-note",
    "contextualClue": { "ar": "رشا رزق" },
    "clueLabel": { "ar": "الفنان" }
  },
  "metadata": { "entityId": "first-note:theme:spacetoon:hunter-x-hunter" }
}
```

The reviewer picks the 1999 series theme on YouTube (not the later
re-recording) and the start second; the clip must not sing «القناص» or
«هنتر».

## 2 · ICON, the genre as the clue (`icon-genre`)

«سلام دانك» has no verified voice, so even when the model asks for the
artist the clue is the genre:

```json
{
  "prompt": { "ar": "وش الكرتون؟" },
  "answerPayload": {
    "mode": "match",
    "acceptedAnswers": ["سلام دانك", "سلام دنك", "سلامدانك", "Slam Dunk"]
  },
  "mechanicPayload": {
    "variant": "first-note",
    "contextualClue": { "ar": "كرتون رياضة" },
    "clueLabel": { "ar": "التلميح" }
  }
}
```

«كرتون رياضة» fits four themes on the list (سلام دانك، الكابتن ماجد، سابق
ولاحق، بي بليد): the clue narrows, the ears decide.

## 3 · KNOWN (`known-genre`)

«أسرار المحيط», clue «كرتون مغامرات»; answers «أسرار المحيط», «اسرار المحيط»,
«تيكو», «Tico of the Seven Seas». A follower of Spacetoon knows it; a casual
player may not, which is what the auction prices.

## 4 · A channel song (2026-12-27)

«يا طيبة»: `prompt` «وش اسم الأغنية؟», clue «أغنية من القناة», answers «يا طيبة»,
«ياطيبة». The clip stops before the name is sung.

## 5 · القنبلة sound (2026-12-27)

`theme-clip`: 3 seconds of a live theme, `prompt` «الشارة من أي كرتون؟», answers
those of the live question. `theme-last-word`: the clip stops before the last
word of a line in the `lyric-missing-word` bank, `prompt` «كمّل الشارة», answer
that word. The engine writes both; no model is asked.

## 6 · اقرأ خصمك from the bank (2026-12-27)

«القناص» على أي كوكب؟ → مغامرات, with أكشن as the trap. Everything, the wrong
options and why each is wrong included, is fixed in the bank.

## Never

- «يا طيبة», «أنا وأخي», «أنا وأختي» asked as cartoons: they are channel songs.
- «لا تبكي يا صغيري»: a song of أبطال الديجيتال, not a cartoon.
- A remake («… الجديدة»), cover, piano version, karaoke or medley as the clip.
- «طارق العربي طرقان» as a clue: he composed many themes others sang, and no
  theme on the list has two sources for his voice yet.
