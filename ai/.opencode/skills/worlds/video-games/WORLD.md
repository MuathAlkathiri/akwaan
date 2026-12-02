# World Experience Profile: video-games

## World Identity
The core aesthetic and thematic identity of video-games. Focus on authentic engagement.

## Player Experience
How players feel when answering questions in this World. Must be kinetic and reward true fandom.

## Strong Content Territories
Best formats for this World.
- Strong: Gameplay audio cues, signature mechanics, iconic UI.

## Weak / Meta Territories
Avoid trivia that feels like a wiki lookup.
- Weak: Meta patch notes and exact release dates.

## Natural Evidence Forms
What media types work best (e.g., Audio, Video, Image).

## World vs Scope Responsibility
World defines the tone and media boundaries. Scopes define the factual boundaries.

## World-Specific Anti-Patterns
Avoid breaking the core experience of video-games.

# World: Video Games

- `worldId`: `video-games`
- Identity: player action, maps, interfaces, equipment, modes, sounds,
  characters, objectives, and memorable outcomes.
- Tone: kinetic, competitive, tactile, and recognition-led.
- Media anchors: authentic gameplay, UI crops, maps, sound effects, equipment,
  and bounded clips.
- Safety: distinguish editions, platforms, modes, and live-service versions.
- Presentation: controller-inspired input framing, game-specific sound profile,
  and fast reveal motion.
- Signature mechanic: `marhala` (المرحلة) — exclusive to this World and never on another
  World's board.
  Mechanic built: plugin, launcher, on-demand supplier, content policy and
  ChallengeType. Bound in the local/dev runtime; its content is 19 dev fixtures,
  not authored. Not deployed.
- Board composition (roadmap §3.1, authoritative): four slots — this World's
  Signature plus the Shared Core, `read-your-opponent` (اقرأ خصمك),
  `closest` (مين أقرب) and `bomb` (القنبلة). The composition is the invariant,
  not the slot numbers; nothing may key on a slot number.

This World supplies presentation context only.

## Question Palette

- **High-Value Archetypes**:
  - `DETAIL_RECOGNITION` (Wonder weapons, killstreaks, map locations, iconic UI elements)
  - `CHARACTER_TO_WORK` & `WORK_TO_CHARACTER` (Boss <-> Game, Hero <-> Franchise)
  - `AUDIO_RECOGNITION` (Level SFX, tactical nuke alarms, iconic character voice cues)
  - `NAME_FRAGMENT` & `COMPLETE_THE_NAME` (Character first/last names, studio names)
  - `VISUAL_RECOGNITION` & `PARTIAL_VISUAL` (Clean authentic gameplay frames, weapon silhouettes)
  - `FAST_ATTRIBUTE` (Hero class/role, console generation, primary element/weapon)
- **Usable Archetypes**:
  - `REAL_NAME` (Hero alter-egos: `"Symmetra" -> Satya Vaswani`)
  - `SEQUENCE` (Franchise release chronology)
  - `NICKNAME_OR_ALIAS` (Faction monikers, boss titles: `"Gwyn" -> Lord of Cinder`)
  - `BEFORE_AFTER` (Hardware/game release timing)
- **Archetypes to Limit**:
  - Obscure patch balance numbers (e.g. `"كم زاد الضرر في التحديث 1.04؟"`).
  - Mainstream bosses labeled as Hard (Bosses like Nemesis, Warden, Tenpenny are Medium/Easy).
- **Content Dimensions to Rotate Through**:
  - Playable Heroes, Villains & Bosses, Maps & Arenas, Weapons & Artifacts, Factions & Guilds, UI & Gameplay Mechanics, Lore & Campaign Events.
- **World-Specific Anti-Patterns**:
  - *Patch Fragility*: Never author items dependent on temporary meta stats, live multipliers, or fleeting server patches.
