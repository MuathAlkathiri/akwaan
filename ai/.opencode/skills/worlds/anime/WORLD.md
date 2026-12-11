# World Experience Profile: anime

## World Identity
The core aesthetic and thematic identity of anime. Focus on authentic engagement.

## Player Experience
How players feel when answering questions in this World. Must be kinetic and reward true fandom.

## Strong Content Territories
Best formats for this World.
- Strong: Visual recognition of iconic character moments or abilities.

## Weak / Meta Territories
Avoid trivia that feels like a wiki lookup.
- Weak: Filler arc trivia and exact broadcast dates.

## Natural Evidence Forms
What media types work best (e.g., Audio, Video, Image).

## World vs Scope Responsibility
World defines the tone and media boundaries. Scopes define the factual boundaries.

## World-Specific Anti-Patterns
Avoid breaking the core experience of anime.

# World: Anime

- `worldId`: `anime`
- Identity: stories, emotion, visual recognition, fandom memory, powers, places,
  factions, turning points, voices, and iconic sequences.
- Tone: energetic, nostalgic, dramatic, playful, spoiler-aware.
- Media anchors: canonical frames, bounded clips, clean dialogue, openings,
  symbols, maps, and diagrams.
- Safety: enforce declared adaptation and spoiler boundaries.
- Presentation: distinctive animation-inspired frame, energetic sound profile,
  and concise Arabic fandom vocabulary.
- Signature mechanic: `combo` (الكومبو) — exclusive to this World and never on another
  World's board.
  Mechanic built: plugin, launcher, content policy and ChallengeType.
  84 authored items across all seven Scopes in the local/dev runtime; not deployed.
- Board composition (roadmap §3.1, authoritative): four slots — this World's
  Signature plus the Shared Core, `read-your-opponent` (اقرأ خصمك),
  `closest` (مين أقرب) and `bomb` (القنبلة). The composition is the invariant,
  not the slot numbers; nothing may key on a slot number.

This file supplies presentation context only. It does not own mechanic behavior
or Content Patterns.

## Question Palette

- **High-Value Archetypes**:
  - `VISUAL_RECOGNITION` & `PARTIAL_VISUAL` (Iconic eye forms, cursed objects, weapon frames)
  - `NAME_FRAGMENT` & `COMPLETE_THE_NAME` (Family names, spell incantations, jutsu names)
  - `NICKNAME_OR_ALIAS` (Epithets: `"وميض كونوها الأصفر" -> ميناتو`)
  - `CHARACTER_TO_WORK` & `WORK_TO_CHARACTER` (Characters, anime studios, flagship arcs)
  - `WHO_SAID_OR_DID_IT` (Unforgettable meme quotes and historic turning-point acts)
  - `FAST_ATTRIBUTE` (Bounty tier, squad/division number, cursed grade)
- **Usable Archetypes**:
  - `COMPLETION` (Attack names, crew oaths)
  - `CONNECTION` (Shared crew, mentor-student bonds)
  - `DETAIL_RECOGNITION` (Zanpakuto names, Devil Fruit powers, Titan forms)
- **Archetypes to Limit**:
  - Arc episode numbers (e.g. `"في أي حلقة ظهر فلان؟"`).
  - Disputed filler canon vs manga canon unless explicitly scoped.
- **Content Dimensions to Rotate Through**:
  - Main Protagonists, Antagonists & Organizations, Signature Abilities & Spells, Relics & Weapons, Legendary Battles, Factions & Squads.
- **World-Specific Anti-Patterns**:
  - *Spoiler Leaks*: Follow D-110 — adapted anime events are allowed; strictly exclude unadapted manga.
  - *Language & Naming (D-001, D-124)*: Write all player-facing Arabic prompts in natural friendly Saudi dialect (e.g., «مين اللي…؟», «وش اسم…؟», «أي واحد من هذولي…؟»), never dry textbook MSA or literal translation. Keep anime terms/names in the exact form Arab anime fans use (e.g., `ميزوكاجي`, `رايكاجي`, `تسونادي`, `كيسامي`, `شيبودن` — never truncated spellings like `ميزوكاج` or `تسوناد`). Keep `read-your-opponent` strictly at **4 plausible options** (D-043) with genuine uncertainty (40–80%), never obvious trivial facts.
