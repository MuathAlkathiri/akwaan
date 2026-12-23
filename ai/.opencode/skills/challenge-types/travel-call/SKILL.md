---
name: challenge-type-travel-call
description: Signature Countries World mechanic «رسالة من المسافر» — a traveller texts clues about a photo without its forbidden words, and the team pins the place on a map without names.
---

# ChallengeType: رسالة من المسافر (travel-call)

Exclusive Signature of «عالم الدول» (roadmap §16.12). This profile restates the
runtime contract for authoring. The authority is the code:
- shape: `backend/src/modules/world-content/domain/travel-call-content.policy.ts`;
- countries and distances: `backend/src/modules/world-content/domain/travel-call-maps.ts`;
- design: `docs/superpowers/specs/2026-12-22-travel-call-design.md`.

> **Engine status (2026-12-23):** the Content Engine generates this mechanic in the
> three Scopes with a places list (arab-countries, western-europe, east-asia). It
> draws the place, the model writes the clues and forbidden words from the place's
> article, and the photo comes from the library or an open source with a licence.

## Experience Goal
Someone weak in geography wins it for the team by describing well.

## Interaction Pattern
Three rounds, one place each, the same place for both teams at the same time.
- **Traveller form** (both teams have two or more players): one player sees the
  photo and the forbidden words and texts up to five messages of 60 characters in
  45 seconds; the map holder moves one pin. 3, 2, 1 or 0 points by distance.
- **Character form** (a team has one player): «رائد» sends the item's three clues
  to both teams, one every 12 seconds. A pin inside the 2-point distance pays 3
  if locked at the first clue, 2 at the second, 1 at the third.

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
| `placeName`, `country`, `lat`, `lng`, `positionSource` | **the places list**, never a model |
| `forbidden` — 3 to 5 of `{ label, forms[] }` | the place, city and country from the list; the rest a model, then checked |
| `clues` — exactly 3, hard to easy | a model, then checked |
| `clueSources` — at least one address | the fact check |

`media`: one real, licensed photo.

## The place
- `content-sources/world/<scope>/places.json`; `python3 ai/scripts/check_travel_call_places.py`
  must pass on it.
- `telling` holds what gives the place away on its own («خليفة»), and `city` its city with
  its spellings. A clue that says any of them is refused.
- One spot a Saudi family has heard of or seen. Not a country, a river or a wall.
- No two places inside one 3-point ring.
- «برج إيفل» belongs to the how-to-play example and stays out.

## The photo
- Shows what a traveller can describe: a shape, colours, people doing something.
- **No readable text that names the place**, its city or its country, in any
  language: signs, plates, tickets, watermarks, flags with a name on them.
- Never generated, and never a photo with text painted out of it.
- No licence, no item.

## Forbidden words
1. The place, its city and its country, then at most two giveaways: the first
   words anybody would reach for («بيتزا» for Italy).
2. Each with its Arabic and English spellings and the common variants. The server
   already folds أ/إ/آ, ة/ه, ى/ي, tashkeel and attached prefixes; do not list those.
3. The adjective is its own spelling: «إيطالي» beside «إيطاليا».
4. Not so many that nothing is left to say.

## The three clues
Sent by «رائد», in the first person, Saudi dialect, one short message each.
1. **Hard:** a feeling or a scene true of a region, not one place.
2. **Medium:** narrows it to a country or two.
3. **Easy:** most families have it now, without its name.

- None holds a forbidden word in any spelling.
- Facts only from sources; nothing that changes (prices, records still being
  set, who owns it).
- Not a direction on the map («فوق إيطاليا»), and not wordplay on the name.
- Gender-neutral.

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
`TRAVEL_CALL_IMAGE_REQUIRED`, `TRAVEL_CALL_MAP_INVALID`,
`TRAVEL_CALL_PLACE_NAME_REQUIRED`, `TRAVEL_CALL_COUNTRY_REQUIRED`,
`TRAVEL_CALL_POSITION_INVALID`, `TRAVEL_CALL_POSITION_SOURCE_REQUIRED`,
`TRAVEL_CALL_FORBIDDEN_COUNT_INVALID`, `TRAVEL_CALL_FORBIDDEN_WORD_INVALID`,
`TRAVEL_CALL_CLUE_COUNT_INVALID`, `TRAVEL_CALL_CLUE_REQUIRED`,
`TRAVEL_CALL_CLUE_SOURCE_REQUIRED`, `MENTIONS_ISRAEL`.

## Scope Compatibility
«عالم الدول» only (`boundWorld: world`). Never on another World's board.
