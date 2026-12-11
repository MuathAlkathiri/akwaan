# Scope: Savanna (السافانا)

Approved at Gate 1 (owner, 2026-12-11). Families and worked examples from the
Families role, `docs/content/scopes/animals/savanna/ANGLES.md` (version 2);
data state from `docs/content/scopes/animals/savanna/DATA.md` (version 3);
family catalog and fact bank in `KNOWLEDGE.md`.

- `scopeId`: `animals.savanna`
- `worldId`: `animals`
- Player-facing name: «السافانا» (without «حيوانات» before it).
- Boundary: exactly the 18 animals the reviewed list gives `scopeId: "savanna"`
  in `backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json`:
  الحمار الوحشي، فرس النهر، النو الأزرق، الخنزير الوحشي، السرفال، ذئب الأرض،
  ثعلب الخفاش، الفهد، الضبع المرقط، وحيد القرن الأبيض، الأسد، غزال طومسون،
  ظبي الماء، الهارتبيست، السبرينغبوك، التوبي، الفيل الأفريقي، الزرافة.
- Excluded: every animal outside those 18, even one that lives on the savanna
  (الجاموس الأفريقي، الكلب البري الأفريقي، البابون، الميركات، النعامة) and
  خنزير الأرض (held back in the list as a near-twin of the spotted hyena). An
  animal belongs to one Scope only; a lookalike from another Scope may appear
  as a wrong option, never as the subject.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: مين أقرب between-anchors and colour recall
  (`DO_NOT_FORCE`: no natural line of meaning across savanna animals, and most
  of them are brown or grey, which colour-hue refuses); counting.
- Parked at Gate 1 (not in the catalog as active): «الأثقل / الأسرع»
  (`fastest-heaviest`: weights are visible in «خمّن المخفي» and overlap between
  sexes) and «اسم صغير الحيوان» (`baby-animal-name`: one usable answer inside
  the 18).
- Safety: no kill, carcass or injury picture; no hunting scene; nothing about
  an animal as food.
