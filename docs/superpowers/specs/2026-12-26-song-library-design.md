# Song library: one approved song, questions in all four Music challenges

Status: approved by the owner on 2026-12-26 («إيه، ابنها»). Not implemented.

## Why

Production on 2026-12-26 has 393 live Music questions: First Note 164, Bomb 85, اقرأ خصمك 82, مين أقرب 62. A Bomb game draws 15. The catalogs declare 100 to 150 questions a family, but the verified material behind them is small: 10 to 12 lyric cards per family and Scope, 3 to 6 timeline entries, 23 to 45 song-to-singer entries, 2 to 4 voice clips. Songs the model named were approved 0 times in 23; songs tied to a store track 118 times in 144.

The missing thing is verified songs, not families. Today one song is entered by hand up to six times, in separate banks.

## Goal

The owner approves a song once. Every family that can use it then draws from it, with no release and no model-invented fact.

Not goals: playing full songs, storing copies of audio, a public song page, new challenge types.

## The record

Collection `engine_song_library`, one record per song and Scope, following the pattern of `engine_media_library`. Songs are added often, and a list in code needs a release that restarts live rooms, so new songs live in the database. The pins in `first-note-songs.data.ts` seed it and stay as the fallback.

| Field | Rule |
|---|---|
| Scope, store track id | Unique together. The identity stays `itunes:track:<id>`, so a song already asked is still recognised |
| Title and accepted spellings | Arabic title confirmed by the store, the chart or a second source |
| Singer, with Arabic and Latin names | From the checked singer list. Latin is shown for foreign songs |
| Original year and its source | Empty when unconfirmed. The store's year alone does not confirm it |
| Fame evidence | Days and peak in the Saudi chart, or "owner's list" |
| Status | `proposed`, `approved`, `rejected`. Rejected songs are kept, so they are never proposed again |
| Lyric line and hidden word | Optional; two readable sources, limits of D-140 and D-141 |
| Flags | `opening-gives-title`, `cover-or-remake`, `more-than-one-singer` |

## What an approved song feeds

| Family | Needs | Skipped when |
|---|---|---|
| `song-opening` (من أول نغمة) | clip | `opening-gives-title` |
| `song-artist` (اقرأ خصمك) | singer, three other singers of the Scope | `cover-or-remake`, `more-than-one-singer` |
| `title-completion` (اقرأ خصمك) | title of two words or more | short title |
| `release-year` (مين أقرب) | confirmed year | year unconfirmed |
| `era-timeline` (مين أقرب) | confirmed year, two famous songs around it | no clear pair |
| `lyric-missing-word`, `lyric-to-song` (القنبلة) | lyric line | no line |

- The engine writes the fixed facts (singer, year, options, track) through the existing family-bank path. Hand-written bank entries keep working and win over a library entry for the same song.
- The room a family has left is counted from real entries, not from the declared capacity. When it is empty the engine says the Scope is used up.
- One match must not ask two questions that give each other away, such as the song's opening and then its singer. Reuse the existing subject rule if it already covers this; otherwise add the song's identity to it.

## How songs arrive

1. The finder (`ai/scripts/`) reads the Saudi chart and the store tracks of the listed singers and writes proposals. Nothing it writes is playable content.
2. Admin page «مكتبة الأغاني», phone first: play, then «حلوة» or «لا», with filters by Scope and a count of songs left. One tap decides and the next song appears. An optional tick says the opening gives the title.
3. Approved songs are available to the next batch. Batches are still reviewed as today.

Rerunning the finder adds only songs not seen before.

## Order

1. Part A, already being built: no invented song on any path.
2. Library, finder and Admin page, with Iraqi as the first list.
3. Families of the table above read from the library.
4. Lists for Saudi, Gulf and Moroccan, Bomb lyric lines first; then Egyptian, foreign and Spacetoon.
5. New families, only after the owner sees samples: the title as a drawing, the duet from two photos, what comes next, which show the song is from, the reversed opening.
6. Opening Levantine, sheilat and زمن الطيبين to players: a separate yes.

Steps 1 to 3 are code and go through staging. Merges, production writes and paid batches each need the owner's yes.

## Done means

- A song approved in Admin on staging produces a First Note item, a song-to-singer item and a year item, with no model-written fact, in a test that stubs the model.
- A rejected song is not proposed again, and a song already asked is not asked again in the same family.
- An empty library with no pins gives "used up" and no paid call.
- Every song now pinned still generates exactly as before.
