# Scope: Birds (الطيور)

Passed Gate 1 on 2026-12-12 (owner). Families and worked examples from the
Families role, `docs/content/scopes/animals/birds/ANGLES.md` (version 2);
data state from `docs/content/scopes/animals/birds/DATA.md` (version 2);
family catalog and fact bank in `KNOWLEDGE.md`.

- `scopeId`: `animals.birds`
- `worldId`: `animals`
- Player-facing name: «الطيور».
- The rule of the World (owner): a picture answer is an animal most Saudis
  know at first sight, **with one common Arabic name**.
- Boundary: the 15 picture birds the owner approved, which are also the 15
  `scopeId: "birds"` rows of the «خمّن المخفي» list
  (`backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json`):
  الصقر، النسر، البومة، الطاووس، النعامة، البطريق، الببغاء، الحمامة، الهدهد،
  الفلامنجو، الديك، البطة، الغراب، نقّار الخشب، النورس.
- Species (coordinator, 2026-12-12): الصقر = peregrine falcon, perched, never
  in flight; النسر = bald eagle; البومة = barn owl; الببغاء = scarlet macaw;
  الغراب = common raven values, any all-black *Corvus* in the photo; البطة =
  mallard drake; الديك = a rooster.
- Excluded: اللقلق (Gate 1) and the hummingbird; every bird outside the
  fifteen. An animal belongs to one Scope only.
- `excludedChallengeTypeIds`: []
- Paused: «الشبيه» (`animal-lookalike`) and «قلّد الحيوان»
  (`animal-voice-mimic`), across the World.
- Safety: no kill, carcass or injury picture; no hunting or falconry gear
  (glove, hood); nothing about a bird as food.
