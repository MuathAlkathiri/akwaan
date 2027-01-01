# «أكوان مصغّر» design: one World, two phones, no TV

Status: 🟡 mock approved by the owner on 2026-12-30 («اعتمده ، بس ابغى القوائم ، الصفحات ، الستايلات ، كل شي نفس اللي عندنا بس على عالم واحد بس»). Start approved the same evening: football only, check that everything is right, then add Worlds; camera and mic set aside («اذا بفلوس نخليه على جنب شوي»). Nothing is built yet.

Replaces `2026-12-30-read-your-friend-design.md`.

Mock, for the flow only: `ai/workbench/artifacts/2026-12-30-mini-akwaan/index.html`, https://claude.ai/artifact/DumfUbhqUs2957wKjzRX4s. **Its look is not the reference. The live game's own screens are.**

## Why

People do not finish the trial against مقمق, those who do rarely enter the site, and it feels like another game. So the trial becomes Akwaan itself, one World long, playable without a gathering.

**Success:** more people finish than today (30 of 52 starts, our own tests included), and links bring friends who play. Compare after two weeks.

## The decision

A real Match already has 3 Worlds of 4 challenges. The mini game is **a real Match with one World**, played on phones only. It is not a second game with copied screens.

| | How | For | Against |
|---|---|---|---|
| **A** | **The real Match, size 1, phones only (chosen)** | Same pages, rules, words and questions; a later design change reaches both | The server assumes a TV and 12 tiles; that must be opened carefully |
| B | Extend the trial's own code | Leaves the Match alone | Every screen and rule copied, nine own challenges rebuilt, drifts from the game. Against the owner's request |

## Which real screen appears where

| Step | Existing screen | Change |
|---|---|---|
| Choose a World | The home page's Worlds (`home-worlds.tsx`) at `/try` | One pick instead of three, then «العب ضد خويك» / «العب لحالك ضد مقمق» |
| Room | `waiting-room.tsx`, with its Scopes (`room-scopes.tsx`) | One player a side, one invite link; the Scopes can be changed as today |
| Friend enters | `/join/live-session/<code>` (`player-join-page.tsx`) | None: name, character, mic question |
| Waiting | `JoinWait` (`lobby-phone.tsx`) | None |
| Board | `NextPickPhone` / `NextPickWait` | One World card, plus the score, which only the TV shows today |
| Before a challenge | `PickerStartPhone`, the challenge card | None |
| Challenge | Each challenge's own phone screen | Adds what only the TV shows (below) |
| Challenge result | `ParticipantWaiting` | Adds the answers the TV reveals |
| End | `match-end-phone.tsx` | Adds «العب أكوان مع أصحابك» |

Header, menu, buttons, fonts, colours, characters and sounds are the shared components. No new style file. On a laptop the same phone page is centred. New words appear only where nothing approved exists, and the owner sees them.

## Match changes

- A Match stores its **size** (`3` or `1` World) and its **screens** (`tv` or `phones`). An old Match reads as `3` and `tv`, and behaves exactly as now.
- `MATCH_WORLD_OCCURRENCE_COUNT` and `MATCH_UNIFIED_BOARD_POSITION_COUNT` stop being the only allowed number. Places: `match.ts`, `unified-match-setup.policy.ts`, `unified-match-board.policy.ts`, `match-snapshot.composer.ts`, `unified-match.dto.ts`.
- **No account.** A new `POST /mini-match` makes the session, the one-World Match and the first player's credential together. No user is its controller, so the server does the host-only steps: it begins once both are in and the first player presses «يلا», and it moves on from the last result to the end.
- It spends no token and claims no weekly free Match.
- **Limit:** one mini game per World per day for a phone, and a limit by address, so it does not replace the real game. A phone can clear its memory; that is accepted.
- **Always four challenges.** `POST /mini-match/scopes` draws four Scopes that can play the whole board on phones, by the launch's own draw. Opening the room and changing its Scopes refuse a set that cannot. When no four can, the page says so and no room is made.
- A switch, `MINI_MATCH_ENABLED`. Off, `/try` is today's page. Existing `/try/<pack>` links keep working either way.

## Playing without a TV

1. **Starting.** Most challenges wait for the TV to say it is ready; without one they wait up to 45 seconds. In a `phones` Match both phones stand in for the TV.
2. **Questions.** Real published questions and the normal draw. No separate list. The phone's random id keeps its own no-repeat history, as an account does.
3. **Words that point at a TV or a group.** «عيونكم على الشاشة», «خلوا جوالاتكم بيدكم», «أنت مع <الفريق>» make no sense here. A `phones` Match uses the approved solo wording where it exists, and the side's name is the player's name. Every replacement goes on one list the owner reads.
4. **Length.** The real rounds, unchanged. We time real games before shortening anything.

| Challenge | What the phone still needs | Size |
|---|---|---|
| القنبلة | Opponent sees the question; sound questions left out at first | S |
| مين أقرب | Picture, the original colour, both answers at the end | M |
| اقرأ خصمك | Reader sees question and options; picture on the answer screen; clips left out at first | M |
| أفضل 5 (كرة القدم) | The final reveal | M |
| المرحلة (الألعاب) | Board, opponent's question, result | S–M |
| الكومبو (الأنمي) | Answer reveal | S |
| لا تحرقها (الأكل) | Side-by-side reveal | S |
| خمّن المخفي (الحيوانات) | Full guess table | S–M |
| إكس أو (الألغاز) | Little | S |
| رسالة من المسافر (الدول) | Little; its solo form exists | S |
| القطها (الأفلام) | The clues: the server sends phones none | M |
| من أول نغمة (الأغاني) | The song itself: the server removes it for phones | M |

Sending phones what they are denied today happens only in a `phones` Match, and never with a file name or description that gives the answer away.

**Somebody drops.** With one player a side nobody can take over, and today the clock would run on. After 10 seconds away the challenge is paused with the existing pause, and it continues when they return. After 2 minutes the other may end the game, or continue against مقمق once stage 2 exists.

## «لحالك» against مقمق

- مقمق is a real player on the server, always present, and sends the same commands a phone sends. He cannot see anything a player's phone would not get.
- Each challenge needs its own small rule: how often he is right and how long he takes. He must be beatable. His lines come from the trial's `taunts.ts`.
- **Sending your game.** Your answers and their timing are kept with the questions. A friend opens the link any time and plays the same questions; your side answers as you did. Where your turn never came up the same way (a choice in أفضل 5, a read in اقرأ خصمك), مقمق's rule decides, and the page does not claim that it was you.
- Everybody who plays the link appears in one ranking for its owner. Links live 30 days. Names are nicknames.

## Camera and mic

- Off until each person turns their own on. Never needed to play. Only in «ضد خويك».
- Phone to phone, never recorded or stored. Some networks block that and need a paid relay; a price is shown to the owner before anything is bought.
- The call and the Bomb's voice answer may fight over one mic, above all on iPhone. **A small test on real phones comes first.** If they clash, the call goes quiet while the Bomb listens, or the answer is typed.

## Order

Each stage is its own PR to staging, tried by the owner on two real phones before the next.

1. **«ضد خويك» in كرة القدم only**, no camera. The other Worlds show «قريب». Football's World has the slug `test` on staging and production, not `football`; Worlds are opened by the slug they really have.
2. **«لحالك» against مقمق**, كرة القدم only. The old trial stays until this is good, then goes.
3. **Sending your game**, with the ranking.
4. **More Worlds**, once the owner is happy with football: الألعاب، الأنمي، الأكل، الحيوانات، الألغاز، الدول, then الأفلام والأغاني, whose challenges need more.
   - الأنمي، الأكل، الألغاز: built 2026-12-31, waiting for the owner's review. A World opens by any slug it may carry (`MINI_MATCH_WORLD_SLUGS`); a missing one stays «قريب».
   - الألعاب، الحيوانات: built 2026-12-31, waiting for the owner's review. المرحلة shows the board, the rival's question and the roll on both phones; خمّن المخفي shows the full guess table to whoever is waiting, and the clues to whoever is guessing.
   - الأفلام، الأغاني: built 2026-12-31, waiting for the owner's review. القطها sends both phones the same clues at the same moment and leaves out a film whose clue is a sound. من أول نغمة sounds only on the phone that answers, inside its own press; the other phone gets the song only if it steals.
   - A challenge that draws a question per turn (إكس أو، المرحلة) must leave sound and clips out in its own draw too, not only at the launch.
5. **Camera and mic: set aside.** Not started, and no room is prepared for it in the code.

`/try` changes for the public only when stages 1 and 2 are both good, so nobody who comes alone finds an empty page.

## Must be proved

- A normal three-World Match with a TV is unchanged: all its tests pass untouched.
- Each challenge played to the end by two phones, no TV, no long wait.
- No answer reaches a phone early in what the server sends.
- Both people leave and return in the middle; the first player's phone closes; two friends open the same link.
- Small phone, iPhone and Android, one on mobile data.

## For the owner

- **Roadmap.** It says every Match is 3 Worlds, 12 challenges and one shared screen. This adds a second kind. The text needs his yes before anyone edits it.
- **My calls, easy to change:** real questions rather than a fixed set; one game per World per day; real length to begin with; الأفلام later than first suggested, because its clues live only on the TV.
