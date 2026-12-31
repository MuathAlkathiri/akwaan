# A friend who is far away: design

2026-12-30. Owner decision: the room sends one link; whoever opens it chooses a
**second screen** (a live copy of the room's TV, answering from their phone like
everybody else) or **everything on the phone**. They talk on their own phone
call; we build no camera or microphone chat.

PR 1 is the link, the choice and the second screen. PR 2 is the phone.

## How it works today

- The TV is the host's signed-in page, `/matches/<sessionId>`. It is a screen
  and the match's remote control at once. A copy of it would be a second host.
- Nothing is pushed to the screens but «something changed, revision N». Each
  screen then asks for its own snapshot, composed for whoever asks. A copy is
  one more screen that asks, so it is behind the TV by network time only.
- The server knows two kinds of asker: a signed-in user and a player. Being
  connected as either is recorded: a user counts as the TV, a player as a phone.
- The page already has a third actor, `shared-screen`: a TV without controls.
  Nothing uses it in production.

## What we build in PR 1

### A credential that can only watch

- A link holds a random 192-bit token (`view_…`), stored in its own collection,
  one enabled link per session. Not a JWT, so every guarded HTTP route refuses it
  without being told about it. It is sent in a header or in the socket handshake,
  never in an API address.
- New actor kind `viewer`. It is not a participant and has no presence entry, so
  it is never counted as the TV or as a phone, and holds no barrier.
- The socket has an **allow list** for a viewer: watch, request a snapshot, the
  connection check, and joining a live drawing. Everything else, including any
  command added later, is answered `VIEWER_READ_ONLY` before its handler runs.
  The refusal is not counted among the match's refused commands.
- HTTP for a viewer: open the link, and read a voice take at the reveal.
- The host makes, reads and turns off the link. Turning it off disconnects the
  open copies at once.
- The link stops opening when the match reaches its end screen, or the session is
  finished, cancelled or expired. A copy already open keeps the end screen.
- Three copies a room. Each browser tab has its own id, so a reload replaces its
  own old connection instead of taking a second place.

### The page

`/far/<token>`: the choice, then for the second screen a step with the room's QR
(their phone joins from it) and one tap that opens the copy and unlocks sound.
On a phone, «على شاشة ثانية» says how to open it on the other device instead.
«كل شي على جوالي» opens with PR 2.

The copy is the TV's own shell and router with `shared-screen`. The provider has
a viewer mode in which every command is absent or does nothing, and the page's
API client refuses to send anything but reads and drops the signed-in user's
token: a host who opens the link in their own browser still cannot command.

## Where the host page drives the match, and what the copy does

| Place | On the TV | On the copy |
|---|---|---|
| Subscribing | Presence as the TV | Watches; no presence |
| Fair start (HTTP and socket) | Acknowledges, starts the clock | Has no acknowledge function; server does not ask it |
| «اقرأ خصمك» clip | Ready, unavailable, blocked, retry | Sends none; plays its own clip or not |
| Picture of «القطعة الغريبة» | Acknowledges after decoding | Sends none |
| Sound question in «القنبلة» | Reports loaded or blocked | Sends none; the command is not in its actions |
| Waiting room | Opens the join code, start, split, move, captain, remove, names, Scopes | Shows the room and its QRs; none of these |
| Board | Pick, resume, turn, score, double, captain | Shows the board; none of these |
| Before a challenge | Start, back to the board | Same screen without the two buttons |
| During a challenge | Back to the board, reveal «next», replay, holders | None |
| Result | Continue | None |
| End | Titles button, new game, counted once in statistics | None; titles come by their own clock |
| Refused-command trace | Recorded | Not recorded |

## What the TV's data holds that its picture does not show

The viewer is a player, so its snapshot is not the host's.

Withheld from the copy:

- the next three questions' media addresses (`upcomingMedia`);
- a clip's address before its question opens (`presentationSurface`);
- the song's address while the teams are still bidding in «من أول نغمة»;
- picture descriptions (`altText`), blanked as in the phones-only game;
- a double that was armed and not yet played;
- every host action.

What remains, because the screen itself needs the file. Seeing any of these takes
developer tools on the copy; nothing on the page shows them:

- «اكشفني»: the picture arrives whole and the page draws the covers;
- «من أول نغمة», once answering opens: the whole song file, played for the seconds bought;
- «تذكّر اللون» (in «مين أقرب»): the coloured picture, turned grey by the page;
- the first question, during its 3-2-1 count (every phone has this already).

No answer, accepted spelling, target number or other team's choice is sent before
its reveal. Closing the first three needs pictures and sound cut on the server;
that is a separate decision.

## Time

The copy gets a question when the TV does plus its own network time, and the
deadline is the server's instant on both. The answer is given on the phone, which
is an ordinary phone. We measure the lag with two browsers and report it.

The TV and the phones learn that a question started from the reply to their own
«ready». The copy sends none, so it reads the match again on the server's
`presentation-activated` message. Before that it caught up 2.5 s late, from a
safety re-read, and missed the count.

The copy preloads nothing (the next addresses are withheld), so on a slow line
its picture or sound arrives after the question's words.

## Sound

The step before the copy takes a tap, which unlocks sound as on the TV. A mute
button stays on the copy, because the room's TV is also heard through the call. It
silences the page's cues and every audio or video element, in one place.

## Risks

- **The link is passed on.** It can only watch, three at a time, and the host can
  turn it off. A new link has a new token.
- **A new control is added to the TV later.** Drawn on the copy by mistake, it
  does nothing: the page has no command to send and the server allows none.
- **A challenge screen reads the host's actions to draw something.** It would
  differ on the copy. Compared side by side in the local match.
- **Load.** At most three more snapshot readers a room.

## PR 2: everything on one phone

**No server change.** The far phone is two things that exist already: an ordinary
player (the normal join, seat and credential, so fairness, turns and the phones in
the room are untouched) and, inside its page, the watch-only copy from PR 1 in an
`<iframe>` of the same site. The copy is laid out at 1440x810 and scaled, so it is
the TV as it is, with its own sound.

- **Only on this phone.** `akwaan:far-seat` in local storage holds the match, the
  link and the way chosen. It decides what the phone draws and gives no right.
  Another match's link, or none, leaves the phone as it always was.
- **The copy, or the phone's own full screen** (`copyStandsUp` in `far/far-view.ts`).
  Under the copy stand the challenge's ordinary controls. The phone has the whole
  screen when its own page already holds everything needed to act:
  - football's four challenges, while a question is open. They show the question
    and picture as in the mini game, in the team's wording;
  - a question of الكومبو or إكس أو المتحرك, for both sides;
  - the player's own turn in من أول نغمة and لا تحرقها, and answering in المرحلة;
    drawing in رسمسح; choosing the next challenge;
  - in رسالة من المسافر, the traveller's photo and messages, and the map that is pressed;
  - an open picture of اكشفني. The server sends a player's phone no picture and no
    regions, and still does not. The copy on the same phone hands the page what the
    room's screen has (the picture's address and the regions' places, never a name
    or a description), and `EkshifniPhoneScreen` draws it. A region is opened by
    pressing it. Until the copy has handed it over, the copy itself stays up.
  A clip to watch, and every reveal and result, bring the copy back. A sound needs
  no picture: the copy goes on sounding out of sight.
- **One copy for the whole match.** It moves out of sight and is never unmounted,
  so a sound is not cut and none of the room's three places is lost.
- **Changing the way** («الشاشة» in the header) changes only the stored choice.
  The match under it never remounts, so the seat and the turn stay.
- **Sound.** A browser lets a page sound only from inside a tap, so the phone's
  taps call the copy directly. While the microphone is open the copy's short
  effects wait; a question's own clip goes on.
- **Framing.** `/far/:token/screen` alone may be framed, and by this site alone.

A challenge that later gets a full phone screen needs one line in `copyStandsUp`.
