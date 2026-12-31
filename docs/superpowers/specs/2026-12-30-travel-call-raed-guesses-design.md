# «رسالة من المسافر» one against one: رائد guesses

Status: built on a branch for staging, for «أكوان المصغّر» only. A Match with a TV is unchanged.

## Rounds

1. **describe**: both players see the same photo and each writes to رائد.
2. **character**: the existing form. رائد gives three clues, an earlier right pin pays more.
3. **describe** again.

The form is chosen at launch, once: the session is on phones only and each team has one player.

## A describe round

`briefing` (photo loads, at most 10 s) → `playing` (45 s, 5 messages of 60 characters) → `reading` (at most 10 s) →
`revealed` (14 s).

- A player ends their own writing with «خلصت» or with the fifth message. Both done, or time up, starts the reading.
- Each description is one player's own messages, joined. رائد pins the map once for each.
- Points are the traveller form's own bands (3/2/1/0 by distance), less one for each forbidden word.
- Nothing written: no call, no pin, no points. Nobody wrote: straight to the reveal.

## How رائد reads

`PlaceGuessService` takes a description, a region and «country or landmark», and gives back a pin or «does not know».
It knows nothing of rounds or players, so another game can use it later.

- It is never given the answer, the photo, the forbidden words or the other player's text.
- The description goes in as quoted data, apart from the instructions. The answer must be a country of the region, and
  for a landmark a position on that region's land. Anything else counts as «does not know».
- A country is pinned at one fixed point well inside it, so two readings of the same country are the same pin.
- Temperature 0, one provider, one reading. A provider that answers 5xx (too busy, nothing read, nothing charged) is asked once more inside the same 7.5 seconds. Identical descriptions share one call.
- Logged: model, time, tokens, cost, outcome. Never the text.

## One call, whatever happens

The server first commits a claim on the round, then calls, then commits the outcome. A reload, a second server or a
restart finds the claim and never calls again.

If either reading fails, or 10 seconds pass, the round **turns**: رائد describes the same place to both, with three
clues and the map. Both players saw the same photo and neither learns whether their own text was read, so the turn
favours nobody. Forbidden words written before the turn cost nothing.

## What a player may not write

- The place's forbidden words: stopped, and one point, as today.
- New, only for this form, stopped **without** a cost because a machine is reading and the check is stricter:
  the place or country in another language or in Latin letters, letters pulled apart, reversed or split over messages, a
  spelling one letter off, flags and landmark emoji, links, map codes, coordinates, country and dialling codes, and
  spelling by «حرف».

Known gap: a city's name in a third language («Londra»). It is one more word for رائد to read, not a crash.

## Secrecy

Before the reveal a phone receives the photo, the forbidden labels, its own messages and whether the other player is
done. The place, the other description and both pins come only with the reveal, together.

## Content

Every valid place already has a photo, forbidden words and three clues, so every place serves both kinds of round. A game
needs three places from three countries, which the launch and the Scope draw already require.
The code's lists hold 108 places in 73 countries: 35 full games with every Scope in play.
