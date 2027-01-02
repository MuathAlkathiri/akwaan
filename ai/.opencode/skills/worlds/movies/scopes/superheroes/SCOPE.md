# Scope: Superheroes («أبطال خارقين»)

- `scopeId`: `movies.superheroes` (was `movies.marvel`, widened by the owner
  on 2026-12-11; `marvel` still resolves as an alias)
- `worldId`: `movies`
- Player-facing name: «أبطال خارقين».
- Boundary: live-action superhero cinema — the Marvel Cinematic Universe; DC
  (Batman and The Dark Knight trilogy, Joker, Superman, Wonder Woman, the
  Justice League); Spider-Man in every film series (Raimi, Webb, MCU, the
  Spider-Verse films); X-Men and Wolverine; Deadpool.
- Included: heroes, villains, secret identities, powers, suits, weapons, the
  Infinity Stones, teams, organizations, locations, iconic scenes and lines.
- Excluded: Pixar's The Incredibles (owned by `disney-pixar`); fantasy
  franchises (owned by `fantasy`); comics and TV-only material as an answer
  source unless the fact is unambiguous on screen.
- One Scope per film: a film listed in this Scope's KNOWLEDGE.md is never
  asked in another Movies Scope.
- `excludedChallengeTypeIds`: []
- Safety: no spoilers — no late deaths, identity reveals or endings in a
  question or clue. Names as Arab fans write them, with verified aliases
  (آيرون مان / توني ستارك، باتمان / بروس واين).

## Family matrix

كل عائلة في الكتالوج لها سطر هنا، وفي `SCOPE.md` و`KNOWLEDGE.md` مع بعض؛ إذا نقص سطر السكوب كامل ما يتحمّل (PARITY_DRIFT).

| # | Family | Arabic | القطها | اقرأ خصمك | مين أقرب | القنبلة | Answer Modes |
|---|---|---|---|---|---|---|---|
| 1 | `five-clue-movie-ladder` | خمسة أدلة على الفيلم | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | `laqatha` |
| 2 | `iconic-scene-decision` | وش صار في المشهد؟ (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 3 | `prop-power-rule` | الأداة والقوة والقاعدة (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 4 | `actor-or-voice` | مين الممثل أو الصوت؟ (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 5 | `secret-identity-alias` | الهوية الحقيقية واللقب (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 6 | `odd-movie-out` | الفيلم الدخيل (موقوفة) | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 7 | `character-colour-recall` | تذكّر اللون | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 8 | `movie-timeline` | وين يقع على الخط؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 9 | `voice-mimic` | تقليد الصوت | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 10 | `movie-from-image` | وش اسم الفيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 11 | `character-face` | مين هذي الشخصية؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 12 | `iconic-prop` | وش اسم هالغرض؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 13 | `quote-missing-word` | الكلمة الناقصة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 14 | `quote-to-movie` | من أي فيلم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 15 | `hero-why` | ليش سواها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 16 | `hero-moments` | وش صار بعدها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 17 | `hero-rules` | قانون الفيلم | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 18 | `hero-numbers` | أرقام من الشاشة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 19 | `who-said` | مين قالها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 20 | `which-part` | في أي جزء؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 21 | `character-age` | كم عمره في الفيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 22 | `series-count` | كم جزء نزل؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 23 | `film-length` | كم مدته؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 24 | `film-in-drawings` | الفيلم بالرسمات (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 25 | `whose-shadow` | ظل مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 26 | `who-did` | مين سوّاها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 27 | `not-there` | مين ما كان موجود؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
