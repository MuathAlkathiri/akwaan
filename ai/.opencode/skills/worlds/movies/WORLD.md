# World Experience Profile: movies

## World Identity
The core aesthetic and thematic identity of movies. Focus on authentic engagement.

## Player Experience
How players feel when answering questions in this World. Must be kinetic and reward true fandom.

## Strong Content Territories
Best formats for this World.
- Strong: Iconic quotes, signature props, visual cinematography.

## Weak / Meta Territories
Avoid trivia that feels like a wiki lookup.
- Weak: Box office numbers and exact release years.

## Natural Evidence Forms
What media types work best (e.g., Audio, Video, Image).

## World vs Scope Responsibility
World defines the tone and media boundaries. Scopes define the factual boundaries.

## World-Specific Anti-Patterns
Avoid breaking the core experience of movies.

# World: الأفلام (Movies)

- `worldId`: `movies`
- Identity: cinematic, recognizable, fandom-driven films and franchises —
  characters, locations, objects, weapons, powers, factions, relationships,
  scenes, plot events, villains, heroes, and fictional worlds.
- Tone: cinematic, iconic, recognition-led, and discussion-friendly.
- Media anchors: authentic film stills, character frames, location shots, and
  bounded clips (spoiler-safe wording only).
- Safety: spoiler-aware like Series; respect the project's spoiler policy.
  Prefer movie-franchise canon over book/comics canon unless the Scope
  KNOWLEDGE.md explicitly includes it. Never reveal late-film twists, deaths,
  or identity reveals through prompts, clues, or metadata.
- Presentation: cinematic input framing, film-score sound profile, and
  scene-reveal motion.
- Signature mechanic: `laqatha` (القطها) — exclusive to this World and never on
  another World's board.
  Approved 2026-08-29 (§16.5). This **supersedes** the earlier Movies Signature
  «One Clue / بدليل واحد», which §16.2 still lists: the `one-clue` mechanic and
  its catalog still exist but are no longer the forward Signature. The name is
  القطها — not لقطها, not لقّطها. Implemented and verified in source; its
  ChallengeType is not provisioned in the Production database.
- Board composition (roadmap §3.1, authoritative): four slots — this World's
  Signature plus the Shared Core, `read-your-opponent` (اقرأ خصمك),
  `closest` (مين أقرب) and `bomb` (القنبلة). The composition is the invariant,
  not the slot numbers; nothing may key on a slot number.

This World supplies presentation context only.

## Question Palette

- **High-Value Archetypes**:
  - `REVERSE_QUESTION` (Actor -> Iconic role / Oscar-winning character)
  - `REAL_NAME` (Superhero secret identities: `"Batman" -> Bruce Wayne`)
  - `CHARACTER_TO_WORK` & `WORK_TO_CHARACTER` (Franchise villains, signature heroes)
  - `VISUAL_RECOGNITION` (Cinematic frames, iconic prop close-ups)
  - `COMPLETION` (Famous cinematic quote endings)
  - `CAREER_PATH` (Director filmographies, actor franchise progressions)
- **Usable Archetypes**:
  - `NAME_FRAGMENT` (Character/actor names)
  - `SEQUENCE` (Franchise release chronological order)
  - `CONNECTION` (Shared ensemble casts)
  - `ODD_ONE_OUT` (Outlier film from director/franchise)
- **Archetypes to Limit**:
  - Box office exact grosses, release years and a film's length («كم مدته؟»
    stopped, owner 2027-01-02). A number is asked only from inside the story,
    by «أرقام من الشاشة».
  - Who played a role, who directed a film, what two films share: the owner
    stopped these families on 2027-01-02. Ask about the characters and the
    scene: who said it, who did it, who was not there.
  - Background extras without narrative impact.
- **Content Dimensions to Rotate Through**:
  - Heroes & Villains, Directors & Actors, Iconic Props & Vehicles, Plot Climax Moments, Cinematic Universes & Franchises.
- **World-Specific Anti-Patterns**:
  - *Book vs Movie Confusion*: Always anchor canon to the movie universe unless explicitly specified.
