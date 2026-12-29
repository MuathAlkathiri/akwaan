# World Experience Profile: music

## World Identity
The core aesthetic and thematic identity of music. Focus on authentic engagement.

## Player Experience
How players feel when answering questions in this World. Must be kinetic and reward true fandom.

## Strong Content Territories
Best formats for this World.
- Strong: The first iconic notes of a track, signature instruments.

## Weak / Meta Territories
Avoid trivia that feels like a wiki lookup.
- Weak: Chart positions and release dates.

## Natural Evidence Forms
What media types work best (e.g., Audio, Video, Image).

## World vs Scope Responsibility
World defines the tone and media boundaries. Scopes define the factual boundaries.

## World-Specific Anti-Patterns
Avoid breaking the core experience of music.

# World: الأغاني (Music)

- `worldId`: `music`
- Identity: audio-first recognition of songs, artists, intros, melodies,
  albums, collaborations, eras, and major music moments across Saudi, Gulf,
  Arabic, and International music.
- Tone: recognition-led, discussion-friendly, and culturally aware.
- Media anchors: short lawful audio snippets (intro, hook, recognizable
  section) and artist frames, attached through the existing media pipeline.
- Safety: no large verbatim lyric banks; no volatile streaming/views/
  followers/chart totals unless explicitly date-bound; no record-label or
  producer-credit trivia.
- Audio design: OpenCode authors the content item, answer, and structured
  media-search intent. The existing AI/Wigolo service performs YouTube search,
  source selection, and audio snippet extraction. OpenCode never searches
  YouTube or downloads audio directly.
- Signature mechanic: `first_note` (من أول نغمة)
  - **Pre-Auction Clue Rule**: The clue exists to help players decide "How many seconds do I need?". Therefore, **Artist Identity is the DEFAULT anchor** (e.g., `الفنان: [artist]`, `الفنانة: [artist]`, `الفرقة: [group]`). Generic AI-style descriptive filler is strictly forbidden. Year/Album exceptions allowed only when Product-justified.
  - Exclusive to this World and never on another World's board. Design approved;
    the mechanic is not built.
- Board composition (roadmap §3.1, authoritative): four slots — this World's
  Signature plus the Shared Core, `read-your-opponent` (اقرأ خصمك),
  `closest` (مين أقرب) and `bomb` (القنبلة). The composition is the invariant,
  not the slot numbers; nothing may key on a slot number.

This World supplies presentation context only.

## Question Palette

- **High-Value Archetypes**:
  - `AUDIO_RECOGNITION` (Song intro chords, melodic hooks, distinctive voice timbre)
  - `COMPLETION` (Very short iconic title/phrase completion: `"الأماكن كلها...؟" -> مشتاقة لك`)
  - `COMPLETE_THE_NAME` (Iconic duo names, album titles: `"محمد...؟" -> عبده`)
  - `REAL_NAME` (Famous stage names -> real first/full name: `"ليدي غاغا" -> ستيفاني`)
  - `CONNECTION` (Shared collaboration, famous duet, shared lyricist/composer)
  - `WORK_TO_CHARACTER` & `CHARACTER_TO_WORK` (Album <-> Song, Singer <-> Signature Track)
  - `VISUAL_RECOGNITION` (Album cover arts with text removed, artist portraits)
- **Usable Archetypes**:
  - `NICKNAME_OR_ALIAS` (e.g. `"فنان العرب" -> محمد عبده`, `"صوت الأرض" -> طلال مداح`)
  - `FAST_ATTRIBUTE` (Artist nationality, primary instrument)
  - `BEFORE_AFTER` (Classic album release sequence)
- **Archetypes to Limit**:
  - Long lyrics: Verbatim lyrics longer than 4 words are strictly forbidden, with one exception (D-141):
    القنبلة's «الكلمة الناقصة» (`lyric-missing-word`) may show one line of the song of up to 6 words, the
    blank included: a single line that never runs into the next line of the song, exactly one blank, and
    the blank is never a word of the song's title. «اسم الأغنية أو الفنان» (`lyric-to-song`) keeps 4 words.
  - Volatile streaming numbers: Views, follower counts, and monthly Spotify listeners are forbidden, with one
    exception (owner, 2026-12-29): مين أقرب's «كم مشاهدة؟» (`view-count`) asks the YouTube views of a song's own
    video, in millions. Code reads the number, never a model; the day it was read is written in the question and
    kept with it. The exception stands above the Scopes' own exclusion lists, except in الشيلات and سبيستون,
    which have no such family.
  - Studio engineer / secondary producer trivia.
- **Content Dimensions to Rotate Through**:
  - Saudi Music, Gulf Classics, Arab Pop/Classics, International Hits, Signature Albums, Legendary Melodies, Iconic Collabs.
- **World-Specific Anti-Patterns**:
  - *Parallel Audio Pipelines*: Audio must only be specified as media intents for downstream retrieval; never download YouTube clips directly during authoring.
