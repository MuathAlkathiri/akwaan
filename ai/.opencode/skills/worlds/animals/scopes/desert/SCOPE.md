# Scope: Desert (البادية)

Passed Gate 1 on 2026-12-12 (owner). The slug stays `desert`; players see
«البادية». Families and worked examples from the Families role,
`docs/content/scopes/animals/desert/ANGLES.md` (version 2); data state from
`docs/content/scopes/animals/desert/DATA.md` (version 2); family catalog and
fact bank in `KNOWLEDGE.md`.

- `scopeId`: `animals.desert`
- `worldId`: `animals`
- Player-facing name: «البادية».
- The rule of the World (owner): a picture answer is an animal most Saudis
  know at first sight, **with one common Arabic name**.
- Boundary: the 11 picture animals the owner approved: الجمل، المها، الضب،
  القنفذ، العقرب، الأفعى، الأرنب، الحصان، الماعز، الخروف، الجراد. The «خمّن
  المخفي» list (`backend/src/modules/live-game-sessions/domain/qassa-athar-animals.json`)
  gives `scopeId: "desert"` to ten of them; the scorpion is a picture answer
  only (its five columns equal the venomous scorpion's).
- Species (coordinator, 2026-12-12): العقرب = *Androctonus crassicauda*;
  الأفعى = *Cerastes cerastes*, horns showing; الأرنب = the wild Cape hare;
  الحصان = the Arabian horse; الجمل = the dromedary.
- Excluded: الوعل and الجربوع (Gate 1), and every animal outside the eleven.
  An animal belongs to one Scope only; a lookalike from another Scope may
  appear as a wrong option, never as the subject.
- `excludedChallengeTypeIds`: []
- Paused: «الشبيه» (`animal-lookalike`, the only pair, ضب / ورل, failed) and
  «قلّد الحيوان» (`animal-voice-mimic`, coordinator), as in `wild`.
- Safety: no kill, carcass, slaughter or injury picture; no hunting scene;
  nothing about an animal as food; no rider on the horse.
