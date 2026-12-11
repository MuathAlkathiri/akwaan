# Scope: Marine (البحر)

Passed Gate 1 on 2026-12-12 (owner). Families and worked examples from the
Families role, `docs/content/scopes/animals/marine/ANGLES.md` (version 2);
data state from `docs/content/scopes/animals/marine/DATA.md` (version 2);
family catalog and fact bank in `KNOWLEDGE.md`.

- `scopeId`: `animals.marine`
- `worldId`: `animals`
- Player-facing name: «البحر».
- The rule of the World (owner): a picture answer is an animal most Saudis
  know at first sight, **with one common Arabic name**.
- Boundary: the nine picture animals the owner approved: الحوت، الدلفين،
  القرش، الأخطبوط، السلحفاة، حصان البحر، الفقمة، قنديل البحر، نجم البحر.
  الهامور is asked in words only, never as a picture. The «خمّن المخفي» list
  (`backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json`)
  gives `scopeId: "marine"` to the nine less the seahorse (no usable weight),
  plus الهامور.
- Species (coordinator, 2026-12-12): «الحوت» = the humpback whale for the
  photo and the list values (blue-whale facts are asked by naming «الحوت
  الأزرق» in words); الدلفين = bottlenose; القرش = great white; السلحفاة =
  green sea turtle; الفقمة = harbor seal; قنديل البحر = moon jelly.
- Excluded: الحبار and أبو سيف (Gate 1); clownfish and coral were not added.
  Every animal outside the list is out. An animal belongs to one Scope only.
- `excludedChallengeTypeIds`: []
- Paused: «الشبيه» (`animal-lookalike`) and «قلّد الحيوان»
  (`animal-voice-mimic`), across the World.
- Safety: no dead, stranded, dried or caught animal; no fish market or plate;
  no diving-cage bars in a shark picture; no show with trainers or crowd.
