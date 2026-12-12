# Scope: Wild (حيوانات البر)

Replaces the savanna Scope (owner, 2026-12-11): most savanna animals are not
known in Saudi Arabia. Families and worked examples from the Families role,
`docs/content/scopes/animals/wild/ANGLES.md` (version 1); data state from
`docs/content/scopes/animals/wild/DATA.md` (version 1); family catalog and
fact bank in `KNOWLEDGE.md`. The savanna folder under `docs/content/scopes/
animals/savanna/` stays as the historical record.

- `scopeId`: `animals.wild`
- `worldId`: `animals`
- Player-facing name: «حيوانات البر».
- The rule of the Scope (owner): a picture answer is an animal most Saudis
  know at first sight, **with one common Arabic name**.
- Boundary: the 18 animals of the old «خمّن المخفي» list with `scopeId: "wild"`,
  now published Content Items of this Scope (D-138; animals are authored by
  the Content Engine, reviewed and published, not listed in code):
  الأسد، النمر، الذئب، الدب، الثعلب، الضبع، الفيل، الزرافة، الحمار الوحشي،
  وحيد القرن، الغوريلا، القرد، الكنغر، الباندا، التمساح، الغزال، الفهد،
  فرس النهر. The cheetah and the hippo are asked in words and numbers only:
  never a picture answer.
- Excluded: every animal outside those 18. An animal belongs to one Scope
  only (the tiger and the giant panda moved here from `jungle`); a lookalike
  from another Scope may appear as a wrong option, never as the subject.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: مين أقرب between-anchors and colour recall
  (`DO_NOT_FORCE`: no natural line of meaning, and the animals are brown and
  grey); counting.
- Paused: «الشبيه» (`animal-lookalike`, no pair meets the owner's rule,
  ANGLES §3.2) and «قلّد الحيوان» (`animal-voice-mimic`, coordinator).
- Safety: no kill, carcass or injury picture; no hunting scene; nothing about
  an animal as food.
