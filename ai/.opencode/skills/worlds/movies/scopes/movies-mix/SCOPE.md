# Scope: World Cinema («أفلام عالمية»)

- `scopeId`: `movies.movies-mix`
- `worldId`: `movies`
- Player-facing name: «أفلام عالمية».
- Boundary: iconic Hollywood and world cinema outside the three other Movies
  Scopes — the films of Nolan (outside The Dark Knight trilogy), Tarantino,
  Scorsese and Spielberg; The Matrix, Titanic, The Godfather, Avatar,
  Gladiator, Jurassic Park, Fast & Furious, John Wick, Mission: Impossible,
  Fight Club, Forrest Gump, The Shawshank Redemption, Parasite, Dune, Star
  Wars, Top Gun, Home Alone.
- Included: characters, actors, directors, props, vehicles, scenes, lines,
  aliases and code names, Academy Award wins.
- Excluded: superheroes (`superheroes`), fantasy and magic franchises such as
  The Lord of the Rings and Pirates of the Caribbean (`fantasy`), Disney and
  Pixar animation (`disney-pixar`). Box-office gross is
  never asked, and since 2027-01-02 neither is a film's length (owner).
- One Scope per film: a film listed in this Scope's KNOWLEDGE.md is never
  asked in another Movies Scope.
- `excludedChallengeTypeIds`: []
- Safety: no spoilers — no endings, twists or late deaths in a question or
  clue.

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
| 10 | `oscar-count` | كم أوسكار؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 11 | `movie-from-image` | وش اسم الفيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 12 | `character-face` | مين هذي الشخصية؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 13 | `iconic-prop` | وش اسم هالغرض؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 14 | `quote-missing-word` | الكلمة الناقصة | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 15 | `quote-to-movie` | من أي فيلم؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 16 | `mix-why` | ليش سواها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 17 | `mix-moments` | وش صار بعدها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 18 | `mix-rules` | قانون الفيلم | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 19 | `mix-numbers` | أرقام من الشاشة | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 20 | `who-said` | مين قالها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 21 | `which-part` | في أي جزء؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 22 | `character-age` | كم عمره في الفيلم؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 23 | `series-count` | كم جزء نزل؟ | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 24 | `film-length` | كم مدته؟ (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | `closest` |
| 25 | `film-in-drawings` | الفيلم بالرسمات (موقوفة) | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 26 | `whose-shadow` | ظل مين؟ | DO_NOT_FORCE | DO_NOT_FORCE | DO_NOT_FORCE | EXCELLENT | `match` |
| 27 | `who-did` | مين سوّاها؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
| 28 | `not-there` | مين ما كان موجود؟ | DO_NOT_FORCE | EXCELLENT | DO_NOT_FORCE | DO_NOT_FORCE | `multiple_choice` |
