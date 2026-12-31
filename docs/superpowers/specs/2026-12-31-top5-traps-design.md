# أفضل 5: «ازرعوا الفخ» — spec (owner approved the rules 2026-12-31)

Status: 🟡 DESIGN APPROVED — NOT IMPLEMENTED. Replaces keep-or-give inside the existing `top-5` mechanic. The challenge keeps its name «أفضل 5», slug `top-5`, its board slot and its content shape.

## Why
The owner: today's challenge is not fun, luck decides too much. He wants knowledge to matter, more laughing and more excitement, and nothing to press beyond choosing.

## Rules
1. A topic shows ten names: five are the real top five, five are not. All ten are visible from the start.
2. Plant: both teams at the same time, secretly, each plants exactly 3 traps on names it believes are NOT in the five and the other team will believe in.
3. Teams alternate. A turn is ONE name; score and turn move by themselves. No keep/give, no continue/stop, no confirm.
   - real name: +1 to the team that opened it, and its rank and figure are shown
   - wrong name trapped by the opponent: +2 to the opponent
   - wrong name not trapped by the opponent: nothing (your own trap on it changes nothing)
   - real name trapped by the opponent: a normal +1; the trap is simply wasted, nothing announced until the topic ends
4. The topic ends when all five real names are open. Then all traps of both teams are shown.
5. Two topics; points add up. The first topic starts with the match's starting team, the second with the other. Level after two: a third topic (starting team again). Still level after three: the team that opened more of the five in the third topic wins (five is odd, so always decided).
6. The Match still gets exactly one point for the winner.

## Timers (mine, not the owner's; keep them constants)
Plant 45 s; on time-out keep the traps chosen so far, never random ones. Pick 20 s; on time-out the turn passes. Suspense about 1.6 s before the truth, trap moment about 3.4 s, other results about 1.8 s. Follow how the other challenges handle pause, abort and a team that never answers, so a topic cannot loop forever.

## Secrecy (the one thing that must not break)
A team's traps go only to that team's own phones. The TV, the host, the other team, the far/remote view and the mini game never receive them, nor any rank, figure or "is real" of an unopened name, in any projection, event or error. The TV may show only that a team has finished planting. Test this on the serialized payloads for every audience.

## Screens
The mock is the visual and wording reference: `index.html` in this folder. Use the real game's components, fonts, colours and characters, not the mock's code.
- TV: title, ten cards, two teams with score, whose turn, how many of the five are left.
- Phone, plant: «ازرعوا 3 أفخاخ» / «على أسماء مو من أفضل 5، وخصمكم يحسبها منهم», ten name buttons, button counts down («باقي فخّين», «باقي فخ واحد», «ازرعوهم»).
- Phone, turn: «مين من الخمسة؟» / «اختاروا اسم واحد»; own traps can be looked at. The other team's phones say whose turn it is.
- Trap moment: the trap drops on the losing team's character while the other character laughs, «فخ!», «<فريق> صاد <فريق>!», «نقطتين لـ…».
- Wrong without a trap: «غلط!», «<name> مو من الخمسة», «بس ما عليه فخ».
- End of topic: scores and both teams' traps.
- The mock's coloured shirts are placeholders: real items hold no shirt or picture. Draw nothing false about a player; a clean name card is fine. Leave room for a picture later.

## Sounds
Suspense, trap bite, laugh, right name, wrong name, win. Reuse the game's own sound system and existing sounds first; new ones must be made in code or already licensed. TV plays them; the phone plays them in the mini game.
