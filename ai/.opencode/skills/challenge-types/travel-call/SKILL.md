---
name: challenge-type-travel-call
description: Signature Countries World mechanic «رسالة من المسافر» — a traveller texts clues about a photo without its forbidden words, and the team pins the country or the landmark on a map without names.
---

# ChallengeType: رسالة من المسافر (travel-call)

Exclusive Signature of «عالم الدول» (roadmap §16.12). This profile restates the
runtime contract for authoring. The authority is the code:
- shape: `backend/src/modules/world-content/domain/travel-call-content.policy.ts`;
- countries and distances: `backend/src/modules/world-content/domain/travel-call-maps.ts`;
- borders: `backend/src/modules/world-content/domain/travel-call-borders.ts`;
- design: `docs/superpowers/specs/2026-12-22-travel-call-design.md`, amended by
  `docs/superpowers/specs/2026-12-24-travel-call-countries-design.md`.

> **Engine status (2026-12-24):** the Content Engine generates this mechanic in the
> five Scopes with a places list (arab-countries, western-europe, east-asia,
> central-south-asia, north-america). It draws the place. A record with `clues` is
> ready, as every record of the five lists is: its words are used as they are and no
> model is asked to write. For any other, the model writes the clues and forbidden
> words from the place's article. The photo comes from the library or an open source
> with a licence.

## Experience Goal
Someone weak in geography wins it for the team by describing well.

## What is asked
Owner, 2026-12-24. An item asks for one of two, and every screen says which from the
start. Nothing else about the place is sent before the reveal.
- **A country**, «المسافر في أي دولة؟»: a pin anywhere inside its borders is right.
- **A landmark**, «وين المسافر بالضبط؟», only in a country so famous that naming it is
  no question: السعودية، الإمارات، مصر، بريطانيا، فرنسا، إيطاليا، إسبانيا، ألمانيا،
  اليابان، الصين، تركيا، الهند، أمريكا، كندا.

Never asked, whole or by a landmark: فلسطين and إيران until the owner decides, تايوان
(`TRAVEL_CALL_NOT_ASKED`), and any land whose owner is disputed.

## Interaction Pattern
Three rounds, one place each, the same place for both teams at the same time, and
never one country twice in a play.
- **Traveller form** (both teams have two or more players): one player sees the
  photo and the forbidden words and texts up to five messages of 60 characters in
  45 seconds; the map holder moves one pin.
- **Character form** (a team has one player): «رائد» sends the item's three clues
  to both teams, one every 12 seconds.

| Pin | Traveller form | Character form |
|---|---|---|
| Country | 3 inside; 2 up to the map's first distance from its border; 1 up to the second | inside only: 3 if locked at the first clue, 2 at the second, 1 at the third |
| Landmark | 3, 2, 1 up to the map's first, second and third distance | up to the second distance only: 3, 2, 1 the same way |

A pin in the sea beside the shore, or on a country too small for a finger, counts as
inside. So does disputed land, for both its countries.

Every item is playable in both forms, so it needs every field.

## Input and Resolution
`inputType: phone-choice`. The phone sends a latitude and longitude; only the
server measures and scores. The higher total takes the Match point through
`challenge-win`; a level total is a tie.

## What one item is
`itemStructure: discrete_triple`; `answerPayload.mode: travel_call`. One Content
Item is one place, in the Scope of its country.

| Field of `mechanicPayload` | Written by |
|---|---|
| `variant: 'travel-call'`, `mapKey` (the Scope's key) | the engine |
| `answer` (`country` or `landmark`), `placeName`, `country`, `countryIso3` | **the places list**, never a model |
| `lat`, `lng`, `positionSource` — a landmark only | **the places list**, never a model |
| `sight` — a country only: what the photo is of, told at the reveal | the record's `photo` |
| `forbidden` — 3 to 5 of `{ label, forms[] }` | a ready record; else the place, city and country from the list and the rest a model, then checked |
| `clues` — exactly 3, hard to easy | a ready record; else a model, then checked |
| `clueSources` — at least one address | a ready record's page for each clue; else the article |

`media`: one real, licensed photo.

## The place
- `content-sources/world/<scope>/places.json`; `python3 ai/scripts/check_travel_call_places.py`
  must pass on it.
- A **ready record** (version 2, design of 2026-12-24 §4) holds its own `forbidden`,
  three `clues`, each with the `source` page and the `quote` that proves it, and the
  `photo` to look for. A country is always ready; a landmark may be.
- A landmark keeps its position, read from two sources. Its `telling` holds what gives it
  away on its own («خليفة»), and `city` its city with its spellings. A clue that says any
  of them is refused.
- `kind` (optional) names what sort of thing it is when the name does not start with it:
  «منارة» for ملوية سامراء. It is one of the words of `travel-call-words.ts`.
- A place the engine refused over its clues or photo is drawn again, after the fresh ones.
- A landmark is one spot a Saudi family has heard of or seen. Not a region, a river or a wall.
- No two landmarks inside one 3-point ring, and no country both whole and by a landmark.
- «برج إيفل» belongs to the how-to-play example and stays out.

## The photo
- Shows what a traveller can describe: a shape, colours, people doing something.
- For a country, one famous sight in it. Its name is forbidden with the others.
- `photo.mustShow` and `photo.mustNotShow` reach whoever looks at a photo before it is
  attached: write there the side that is wanted, and the look-alike it is confused with.
- A found file is attached only when its title holds every word of `photo.nameEn` or
  `photo.nameAr`, or when it is the picture the article's own Wikidata entry names. So keep the
  name short, and add a city only when the name alone means another place.
- **The place is what the photo is obviously of**, and clear at phone size. A skyline with
  it small in the distance is refused, and the next photo is tried.
- **No readable text that names the place**, its city or its country, in any
  language: signs, plates, tickets, watermarks, flags with a name on them.
- Never generated, and never a photo with text painted out of it.
- No licence, no item.

## Forbidden words
1. A ready record lists them all: the country first, then its capital (or the landmark and
   its city), then the first word out of a Saudi's mouth. For a country, the sight in its
   photo is one of them. The engine adds the spellings it knows (`travel-call-words.ts`).
2. For any other, the engine writes these itself: the place, its city, its country with its
   people («مغربي»، «مغاربة»), and what sort of thing it is («برج»، «أبراج»). The model
   fills what is left up to five with giveaways: the first words out of anybody's mouth at
   the photo («كرة» and «خزان» for أبراج الكويت).
3. The match is by whole words, so each has its singular, dual and plural (broken plurals
   above all: «سوق»، «أسواق»), its Saudi spelling («كورة»، «كور»), its everyday synonym
   and its English. The server already folds أ/إ/آ, ة/ه, ى/ي, tashkeel and attached
   prefixes; do not list those.
4. Nothing so general that nothing is left to say: «مكان»، «كبير», a colour.

## The three clues
Sent by «رائد», in the first person, Saudi dialect, one short message each.
1. **Hard:** a scene true of a region, not one place.
2. **Medium:** narrows it to a country or two.
3. **Easy:** most families have it now, without its name.

For a country, the first fits a few countries and the second leaves two or three.

- None holds a forbidden word in any spelling.
- One quoted fact each. Ordinary description beside it is fine (people taking photos,
  sand in a desert); an added name, number, location, use, event, superlative or
  particular colour or shape is refused unless the quote says it.
- Natural Saudi speech, and no filler: «أحس إني في بلد بعيد» helps nobody.
- Facts only from sources; nothing that changes (prices, records still being
  set, who owns it).
- Not a direction on the map («فوق إيطاليا»), and not wordplay on the name.
- Gender-neutral, for رائد too: «قدامي» and «وصلت», never «أنا واقف».

Example, برج بيزا المائل. Forbidden: بيزا، إيطاليا، برج، مائل، بيتزا.
«كل اللي حولي يسوون نفس الحركة بيدينهم قدام الكاميرا» ← «المبنى وراي كأن أساسه تعبان
من مئات السنين» ← «الكل يتصور كأنه يسنده عشان ما يطيح».

## Anti-patterns
- A first clue that already gives it away, or a last clue that still needs a
  geography fan.
- An encyclopedia line («بُني عام ١١٧٣»).
- A clue that says what the photo shows and nothing about where it is.
- Any mention of Israel, anywhere in the item.

## Validation
`validateTravelCallPayload` (Admin and launcher): `TRAVEL_CALL_PAYLOAD_REQUIRED`,
`TRAVEL_CALL_IMAGE_REQUIRED`, `TRAVEL_CALL_MAP_INVALID`, `TRAVEL_CALL_ANSWER_INVALID`,
`TRAVEL_CALL_PLACE_NAME_REQUIRED`, `TRAVEL_CALL_COUNTRY_REQUIRED`,
`TRAVEL_CALL_COUNTRY_CODE_INVALID`, `TRAVEL_CALL_COUNTRY_NOT_ASKED`,
`TRAVEL_CALL_POSITION_INVALID`, `TRAVEL_CALL_POSITION_SOURCE_REQUIRED` (a landmark),
`TRAVEL_CALL_SIGHT_REQUIRED`, `TRAVEL_CALL_SIGHT_NOT_FORBIDDEN` (a country),
`TRAVEL_CALL_FORBIDDEN_COUNT_INVALID`, `TRAVEL_CALL_FORBIDDEN_WORD_INVALID`,
`TRAVEL_CALL_CLUE_COUNT_INVALID`, `TRAVEL_CALL_CLUE_REQUIRED`,
`TRAVEL_CALL_CLUE_SAYS_FORBIDDEN`, `TRAVEL_CALL_CLUE_SOURCE_REQUIRED`, `MENTIONS_ISRAEL`.

## Scope Compatibility
«عالم الدول» only (`boundWorld: world`). Never on another World's board.
