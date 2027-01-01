# قنبلة أكوان: design

Date: 2027-01-01. Status: 🟡 DESIGN APPROVED — NOT IMPLEMENTED.

A free page the owner will post on X so that many strangers try Akwaan. It needs no account and no app.
The look and the feel come from the prototype: `ai/workbench/artifacts/launch-bomb/page.html`
(built page: `index.html` in the same folder). The prototype is a picture of the idea, not code to copy.

## Decided by the owner

- The bomb version, not a balloon.
- MANY bombs go round at once, not one. Each has its own count.
- «مقمق» throws the first one. Nobody ever waits for a bomb.
- After a right answer the player throws it on a stranger or on a friend («ارمها على خويك»).
- It blows up on you: that bomb is over, and you get a new one («نفتح له قنبلة جديدة», changed 2027-01-01 after
  the first test; before that the phone was locked until tomorrow). The next person plays normally.
- The names: the last person it blew up on, and who threw it at them.
- Questions come from a deck of picture questions made for it, in three topics picked evenly.

## The rules

1. **Open the page.** The bomb drops into your hands. If a thrown bomb is waiting for anybody, you get it
   (oldest first). If none is waiting, مقمق throws you a new one with a count of 0.
2. **«امسكها»** starts it: one question, choice buttons, 7 seconds.
   «تخطي» under the choices gives another question with its own 7 seconds, twice for every bomb in hand
   (owner, 2027-01-01: the questions are luck). It is no turn, no answer and no explosion, and the skipped question
   counts as seen. After the time is over it is too late.
3. **Right answer:** you survive, the bomb's count goes up by one, and you choose:
   - «ارمها على خويك» (first button): write your name, then share a private link.
     It opens with «فهد رمى عليك قنبلة». The bomb waits for that link only.
   - «ارمها على غريب»: it goes to the next person who opens the page.
4. **Wrong or late:** the whole page falls apart and the bomb is finished. The main button is then
   «العب ضد خويك», to `/mini`; the second is «امسك قنبلة ثانية», a new bomb from مقمق with a count of 0.
   The line under the title says only how many survived before, and nothing when nobody did.
   The player may write a name («اعترف»). Without one the board reads «واحد ما اعترف».
5. **News for the thrower:** while the page is open, and again on the next visit, it says what became of
   the throw: it blew up on them («رميتك فجّرت …»), or they survived. If it blew up, a thrower
   who has not given a name may add one («أنا رميتها»).
6. A friend's link: first phone to press «امسكها» owns it. Used, expired (24 h) and unknown links each
   give a clear line and a normal bomb. A sender cannot catch their own bomb.
7. A bomb handed to someone who closes the page without answering: once the time is up it blew up on
   them. A bomb that was only shown, never caught, goes back to waiting after about a minute.
8. Anybody may play again, whether they survived or not. Suggested pause between turns: none, but never the same question
   twice for one phone while others remain.

## What everybody sees (real numbers only)

- «انفجرت اليوم على N شخص» (the Riyadh day). People, not explosions: twice on one phone is one person.
- «أطول قنبلة اليوم: مرّت على N شخص».
- «آخر مرة انفجرت عند X، ورماها عليه Y».
- This bomb: «مرّت على N شخص وصارت عندك».

Never show an invented number, person or region. With no data yet, leave the line out.
Arabic number words must agree: شخص واحد، شخصين، 3 أشخاص، 11 شخص.

## Questions

- Source: its own deck of picture questions, chosen by the owner (2027-01-01; before that, the published items
  that carry choices): `backend/src/modules/akwaan-bomb/domain/bomb-deck.data.json`, one question on each line.
  To take one out, delete the line with its number. Numbers are never used again. A test checks every line.
- Three topics: anime, football (`ball`) and games. Games are FIFA cards (whose card, which rating) and
  Call of Duty (weapons, maps).
- Each topic is equally likely, whatever its size. Inside games the two games are equally likely, then the two
  kinds of each.
- A phone sees nothing of a topic twice until it has seen all of it.
- «تخطي» brings a topic this turn has not shown, so two skips show all three. If only seen questions are left
  there, a seen one comes rather than the same topic. A new bomb starts with any topic.
- A picture that will not load is changed once for another of the same topic, and costs no skip.
- Fit for 7 seconds: the prompt at most 45 characters, four choices of at most 18, and one picture on our own
  media address. Its file name says nothing about the answer when we name it ourselves.
- Show the choices in a random order.
- A picture must be fully loaded BEFORE the 7 seconds start.
- The correct answer never reaches the browser before the player has answered. The server judges.
  Allow a few seconds of network grace on the server, and count 7 in the page.
- Playing here changes nothing about the account's or match's no-repeat history.
- Nothing is generated. No paid AI anywhere.

## Region (owner, 2027-01-01: the bombs go round the regions of Saudi Arabia)

- Twelve names, used everywhere a place is shown (this replaces the prototype's cities):
  الرياض، الغربية، الشرقية، القصيم، حائل، تبوك، الجوف، الحدود الشمالية، الباحة، عسير، جازان، نجران.
  «الغربية» covers the Makkah and Madinah regions together. A bomb is never said to go off in Makkah or Madinah,
  and neither name appears on this page.
- First guess from Vercel's location headers. Mobile networks often report the wrong city, so the page shows a small
  line, «أنت من الرياض؟», with «غيّرها» beside it: one tap opens the twelve names and «برا السعودية».
  It never stands between the visitor and «امسكها». No guess: the line reads «من وين أنت؟».
- The choice is kept on the phone. After the first turn of the day it is fixed until 00:00 Riyadh, so nobody can
  play for several regions.
- Unknown or outside Saudi: the turn counts in the day's totals, not in the table. The place is left out of the text.
- Never store or log the IP address with a turn. No location permission is asked for.
- The star map shows the twelve regions (one star each, no borders, no damage drawn) and only real hops.
  Nothing real yet: «القنبلة تنتظر أول واحد يدخل».

## The regions' table

- Title «أقوى منطقة اليوم». Ranked by the share of turns answered right, so a small region can beat Riyadh.
- A row: place, region, «نجا 84%», and how many times it blew up there today («انفجرت 31 مرة»).
- A region enters the table after 20 turns that day (a setting). Fewer: listed below without a place,
  «باقي 6 لعبات وتدخل الترتيب». Equal shares: more turns goes first.
- Only a phone's first 3 turns of the day count for its region (added 2027-01-01), so one phone cannot decide a
  place: a region needs at least 7 phones. Later turns play as usual and the page says nothing about the region.
  A turn with no region uses none of the three. The day's other numbers do not use this rule.
- Your own region is marked. After a turn, one line says what it did: «رفعت القصيم إلى المركز 3»; only when true.
- Shown at both endings, below the main button, and from a small link on the first screen. Never before the bomb.
- Sharing the result carries the region: «القصيم الثالثة اليوم، ومنطقتك؟».
- Starts again at 00:00 Riyadh. Yesterday's winner stays as one line. Real numbers only; cached for a few seconds.

## Names

- Optional, 14 characters, letters, digits and spaces only (Arabic or Latin); always drawn as text.
- Refuse the Arabic and English words on a block list, spelling tricks included (repeated letters, spaces,
  digits for letters), and everything `banned-mentions.policy.ts` refuses.
- Admin can clear a name and switch the whole page off, without a deploy.

## Load

One small server (0.5 CPU, 512 MB) also runs the real matches, so the page must be cheap:

- The page itself is static. The deck is part of the server and sits in memory.
- One round trip to catch and one to answer. The board numbers may be cached for a few seconds.
- Following a throw: slow polling that slows further and stops when the page is hidden.
- Atomic updates, so two phones can never hold one bomb.
- Limits per phone are strict; limits per network address are loose, because one mobile network puts very
  many people behind one address. What a phone did is kept by its id only, never the address.
- The switch off, or a server that does not answer, shows a kind line and «العب ضد خويك». Never a blank page.
- Load test on STAGING only, before the post: say how many people a second it holds and what breaks first.

## Sharing

- Web Share where it exists, else a WhatsApp link and a copy button.
- Link pictures (Open Graph): one for the page, one for a friend's link. No player's name in the picture.
- After either ending: share the result («انفجرت عندي بعد 14 شخص»).
- «شارك نتيجتك» as a reply on X (owner, 2027-01-01): when Admin has set a post, the button is a plain link that opens X
  on a reply to it, with the result's address and no words. Without a post it shares as before.
- The result's address shows a picture of it: «انفجرت عندي», «نجيت منها», or «فجّرت خويي» after a throw to a friend that
  blew up, which has the button too. The gold chip says «دورك، عندك 7 ثواني», or the region's place when it is ranked.
- Whoever presses the picture gets a bomb. The address holds no name and no phone.

## Counted, without personal data

opens, catches, right, wrong, late, throws to a stranger, throws to a friend, friend links opened, presses on
«العب ضد خويك». Visible to the owner in Admin beside the trial numbers.

## Out of scope

Accounts, prizes, paid AI, a list of players, chat, any change to matches.

## In the same milestone, its own small PR

`/mini` before the post: `MINI_MATCH_ROOMS_PER_HOUR` (20) and `MINI_MATCH_DRAWS_PER_HOUR` (120) are per network
address and would lock out people on one mobile network. Limit by phone, and loosen the address limit.
