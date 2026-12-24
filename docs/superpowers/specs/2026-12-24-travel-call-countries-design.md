# «رسالة من المسافر»: the answer is a country — design

Date: 2026-12-24 · Owner: Muath · Status: 🚧 IN PROGRESS — asked for by the owner; built on `claude/travel-call-countries-98016f`, not merged, not released.
Amends `2026-12-22-travel-call-design.md` §5 («A country as a whole is not a place here») and §4 (points).

## The owner's words (2026-12-24, 19:46)

> وبخصوص رسالة من المسافر هل عوائله جاهزه ؟ والاسئلة فيه ابغاها تكون دولة او اذا الدولة مره مشهوره نخلي السؤال يكون معلم داخل الدولة

## 1. What is asked

Every item asks for one of two things:

- **a country**, the whole of it. The pin is right anywhere inside its borders.
- **a landmark**, only in a very famous country. The pin works as it does today.

| Scope | Very famous: ask for a landmark in | Ask for the country itself |
|---|---|---|
| الدول العربية | السعودية، الإمارات، مصر | الكويت، البحرين، قطر، عُمان، اليمن، العراق، سوريا، لبنان، الأردن، السودان، ليبيا، تونس، الجزائر، المغرب، موريتانيا، الصومال، جيبوتي، جزر القمر |
| غرب أوروبا | بريطانيا، فرنسا، إيطاليا، إسبانيا، ألمانيا | سويسرا، النمسا، هولندا، بلجيكا، البرتغال، اليونان، السويد، النرويج، الدنمارك، فنلندا، آيسلندا، أيرلندا، مالطا، قبرص، لوكسمبورغ، موناكو |
| شرق آسيا | اليابان، الصين | كوريا الجنوبية، كوريا الشمالية، منغوليا، فيتنام، كمبوديا، لاوس، تايلند، ميانمار، ماليزيا، سنغافورة، إندونيسيا، بروناي، الفلبين |
| وسط وجنوب آسيا | تركيا، الهند | باكستان، بنغلاديش، سريلانكا، نيبال، بوتان، المالديف، أفغانستان، أذربيجان، جورجيا، أرمينيا، كازاخستان، أوزبكستان، تركمانستان، قيرغيزستان، طاجيكستان |
| أمريكا الشمالية | أمريكا، كندا | المكسيك، كوبا، جامايكا، بنما، كوستاريكا، غواتيمالا، هندوراس، السلفادور، نيكاراغوا، هايتي، الدومينيكان، البهاما |

The split is mine, for the owner to correct. Never items: فلسطين and إيران until the owner decides (players write jokes about the place and the TV shows them), تايوان and any land whose owner is disputed. The other three Scopes (شرق أوروبا، أفريقيا، أمريكا الجنوبية) come later; this rule is what makes them possible.

## 2. In the game

**Which one it is, is said.** All screens open the round with the question: a country «المسافر في أي دولة؟», a landmark «وين المسافر بالضبط؟». Nothing else about the place is sent before the reveal (no code, no name, no outline of it apart).

**Points for a country, traveller form:**

| Pin | Points |
|---|---|
| inside the country | 3 |
| outside, up to the map's first distance from its border | 2 |
| up to the map's second distance | 1 |
| farther, or no pin | 0 |

**A finger is not a wrong answer.** Counts as inside: a pin in the sea within half the first distance (about 4 px on a 360 px phone) of the country's shore; and, for a country too small for a finger (no spot of it 8 px wide on that phone: البحرين، مالطا، سنغافورة…), a pin within that same distance of it, whatever land it is on. A pin inside another country never counts as inside a country of normal size.

**Character form:** the pin must be inside (same allowance). Then 3, 2 or 1 by the message it was locked at. Outside pays 0.

**Disputed land** (Kashmir, Crimea and the rest of §10 there) counts as inside for both countries.

**The reveal** lights the whole country on the map, with its name, and the view holds the country and both pins. The line under a team says «داخل البلد» or «بعيدين 140 كم عن حدوده»; the penalty wording stays.
For a country the photo is captioned with the sight it shows («في الصورة: البتراء»), because the table will ask.

**One play never asks about one country twice**, as a country or by its landmark.

## 3. Where the outlines come from

`frontend/scripts/build-travel-call-maps.mjs` already repairs the topology (GEOSA's line for the Kingdom, Palestine, Morocco, Somalia and Cyprus whole). The same run writes both, so what is drawn and what is scored cannot differ:

- for the server: one file under `backend/src/modules/world-content/` with each country's outline in longitude and latitude, thinned to what a pin can tell apart. Only the server measures.
- for the screens: `countries` in each map file, the outline of each of its countries in the drawing's own units. All of them are in the file, so it gives nothing away.

## 4. The list and the engine

`content-sources/world/<scope>/places.json` becomes version 2. Every record comes ready: the engine draws one, looks for its photo, and pays no model to write it.

```json
{
  "key": "netherlands", "answer": "country",
  "nameAr": "هولندا", "nameEn": "Netherlands", "countryAr": "هولندا", "countryIso3": "NLD",
  "article": "https://en.wikipedia.org/wiki/Netherlands",
  "forbidden": [{ "label": "هولندا", "forms": ["هولندي", "هولندية", "هولنديين", "Netherlands", "Holland", "Dutch"] }],
  "clues": [{ "text": "…", "source": "https://…", "quote": "the page's own words" }],
  "photo": { "nameAr": "…", "nameEn": "…", "article": "https://…", "mustShow": "…", "mustNotShow": "…" }
}
```

- `answer`: `country` or `landmark`. A landmark also keeps `lat`, `lng`, `positionSource`, `secondSource`, `city` and `telling`, as today.
- `forbidden`: 3 to 5, the country first, then its capital (or the landmark and its city), then what a Saudi would say first. For a country the photo's own landmark is one of them.
- `clues`: exactly 3, hard to easy, for the character form.
- `photo`: for a country, one famous sight in it. It is what the traveller looks at while describing the country. `mustNotShow` reaches the picture search; today it is always empty.

Records without `clues` keep today's path (the model writes them).

## 5. What stays

The two forms, 45 seconds, five messages, the forbidden-word check, roles, pause and replay, the drawing of the map during play, and every landmark's points.
