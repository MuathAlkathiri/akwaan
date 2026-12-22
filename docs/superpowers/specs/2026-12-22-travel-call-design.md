# «رسالة من المسافر» — Signature of «عالم الدول» — design

Date: 2026-12-22 · Owner: Muath · Status: 🟡 DESIGN APPROVED — NOT IMPLEMENTED (owner, 2026-12-22). Plan: `docs/superpowers/plans/2026-12-22-travel-call.md`
Name: «رسالة من المسافر» (owner, 2026-12-22). Key: `travel-call`.
World: «عالم الدول», eight Scopes (owner, 2026-12-22, §4.1). Player screens approved 2026-12-22 (§12).
Base: `staging`. Related: roadmap §3, §5.5, §8, §10.4, §16.2, §16.11; `OPENING-A-WORLD.md`; World `world`.

## 1. Why

The owner wants to open a new World, with a map challenge that feels new. The roadmap
gives this World, there called «العالم», the Signature «على الخريطة» (approved, never built). Placing a pin on a
map is a well-known game (GeoGuessr), so the pin alone does not set Akwaan apart. Here
the fun is one player texting home from a place only they can see, without naming it.

Prior art (a short web search, 2026-12-22, not exhaustive): pin-on-a-map games, a
printable "forbidden words: geography" card set, and a group activity where players
question an informant and then pin. None found combines the live description, the map and two
teams on phones and a TV.

## 2. Goals, non-goals, anti-goals

Goals
- Someone weak in geography can still be the best player, by describing well.
- Playable with one player in a team.
- Both teams play at the same time, on the same place.
- Points and penalties are the server's alone. No player or host judges anything.

Non-goals
- The other three challenges' content and the opening of the World (a separate project).
- Any spoken description or voice check.
- Zooming or panning the map.
- The drawing challenge (its own design, after this one).

Anti-goals
- The guessing phones or the TV receive the photo, the name or the position early.
- A place that only a geography fan has heard of.
- A photo with a readable sign that names the place.

## 3. Two forms, one screen

| Form | When | Who writes |
|---|---|---|
| **Traveller** (main) | each team has 2+ connected players | one player per team, to their own team |
| **Character** | either team has only 1 | an Akwaan character, the same messages to both teams |

Three rounds. Each round is one place, drawn at random and **the same for both teams**,
played at the same time. Difficulty neither filters nor orders the draw.

The server picks the form at the start of each round, for both teams. If a team shows
fewer than two connected players at that moment, the round waits up to 15 s for them,
then runs in the character form. The next round is a traveller round again once both
teams have two.

### 3.1 Traveller form

1. **Ready.** Phones name each team's traveller and map holder. The clock starts once
   both travellers' photos have loaded.
2. **45 s, both teams at once.**
   - Traveller's phone: the photo, the forbidden words, a text box and what they sent.
     Never the map or the pin.
   - Map holder's phone: the traveller's messages and the map. One pin, movable until
     «ثبّت المكان».
   - Other teammates' phones: the same messages, map and live pin, read-only.
   - TV: the clock, the map without pins, and for each team how many messages it sent
     and whether it has locked. Never the messages themselves.
   - A team sees nothing of the other team's messages or pin.
3. **End.** When both teams have locked, or at 45 s with each pin where it stands. No pin
   gives 0.
4. **Reveal, about 10 s.** The TV shows the photo and name, both pins with their
   distances and points, and both teams' messages side by side. This is the laugh.

A traveller sends at most **5 messages** a round, each up to 60 characters (owner,
2026-12-22). A blocked message does not use one up; it already cost a point.

**Talking is allowed** (owner, 2026-12-22). Teammates may ask aloud «تقصد إيطاليا؟» and the
traveller may write «إيوا». It costs a message, and the opponents, on the same place, hear
the question. Only the traveller has a text box. The traveller never sees the pin; they
only see that their team has locked. If play tests show this makes places too easy, the
server can block bare yes/no messages.

**Forbidden words, checked by the server.** A message holding one never reaches the team.
The traveller sees which word it was, and the team loses 1 point from this round's score,
never below 0. The penalty applies from the first offence and once per blocked message.
The check:
- ignores tashkeel, tatweel, أ/إ/آ, ة/ه, ى/ي and letter case;
- reads through attached prefixes (ال، و، ف، ب، ل، ك);
- joins letters split by spaces, dots or dashes («ب ي ز ا»);
- includes the English name and the item's listed other spellings;
- compares whole words, so «بيتزا» is not «بيزا» and no word is caught by accident from
  letters across two words.
Unlisted misspellings can slip through; they are added to the item when seen.

**Saying it aloud.** The server cannot hear the room. Both teams have the same place, so
whatever a traveller says aloud helps the opponents just as much.

The traveller rotates each round. The map holder is the lobby captain, or the shared
rotation when there is none; when the captain is the traveller, a teammate gets the map.
One player is never both.

**Disconnects.** The clock never pauses, because the other team is playing.
- Traveller drops: messages already sent stay. After 5 s a teammate who is not the map
  holder takes over; if there is none, the map holder plays on with what arrived.
- Map holder drops: a teammate who is not the traveller takes over; if there is none, the
  pin stays where it is until they return or time ends.
- The host's existing challenge pause and replay cover a round that was spoiled.

Today's shared assignment replaces a holder at once and cannot exclude a player, so "never
the traveller" and the 5 s wait are new.

### 3.2 Character form

The same screens, with the character as the sender.

1. Three messages, hard to easy, one every 12 s, to both teams at once. Earlier ones stay.
2. A team locks once, whenever it dares, and cannot change it.
3. The round ends when both have locked, or 12 s after the third message. An unlocked pin
   is then locked as it stands, at the third message's value.
4. The reveal is the same.

## 4. Maps and points

Each Scope has one map: its own region, with the rest of the land drawn faint. No names on
any map. There is no whole-world map: with regional Scopes no place needs one.

Traveller points, by distance (starting values, to tune after play):

| Map | 3 points | 2 points | 1 point |
|---|---|---|---|
| شرق آسيا، وسط وجنوب آسيا، أمريكا الشمالية، أمريكا الجنوبية | ≤ 300 km | ≤ 900 km | ≤ 2,000 km |
| أفريقيا | ≤ 200 km | ≤ 600 km | ≤ 1,400 km |
| غرب أوروبا، شرق أوروبا | ≤ 150 km | ≤ 500 km | ≤ 1,200 km |
| الدول العربية | ≤ 200 km (was 150) | ≤ 400 km | ≤ 800 km |

الدول العربية was widened while building: from Mauritania to Oman, 150 km is only 6 px on a
360 px phone, and the frame cannot be tighter without losing a country.

**Precision on a phone.** A fingertip covers far more than the 3-point circle, so the
player drags: the pin sits above the finger, and a small magnifier shows the spot under
it. The map itself does not zoom or move. On a 360 px phone the 3-point radius must be at
least about 8 px; the builder checks this on the real maps and widens a row that fails.

Character form: the pin must be inside the map's **2-point** distance. Then 3 points if
locked during the first message, 2 during the second, 1 during the third. Outside gives 0.

**The reveal map zooms in** to the area holding both pins and the answer; on the full map,
pins 75 km apart would sit on top of each other.

The higher total wins the challenge and gives the one Match point through the existing
`challenge-win` path. A level total is a tie. There is no extra perfect-clear point.

### 4.1 The eight Scopes

Each country belongs to exactly one Scope.

| Scope | Examples |
|---|---|
| الدول العربية | every Arab country, in Asia or Africa |
| غرب أوروبا | بريطانيا، فرنسا، إيطاليا، إسبانيا، ألمانيا، سويسرا، النمسا، اليونان، دول الشمال |
| شرق أوروبا | روسيا، البوسنة، أوكرانيا، بولندا، التشيك، المجر، البلقان |
| شرق آسيا | اليابان، كوريا، الصين، تايلند، ماليزيا، إندونيسيا |
| وسط وجنوب آسيا | تركيا، الهند، باكستان، جورجيا، المالديف |
| أفريقيا | non-Arab: كينيا، جنوب أفريقيا، نيجيريا، السنغال، إثيوبيا |
| أمريكا الشمالية | أمريكا، كندا، المكسيك، كوبا، جامايكا |
| أمريكا الجنوبية | البرازيل، الأرجنتين، بيرو، كولومبيا، تشيلي |

Greece, the Nordic countries and the Balkans were placed by me, for the owner to check.
Russian places east of the Urals (Baikal) fall outside the شرق أوروبا map and are not used.
Oceania is in no Scope yet.

**Place count for the three doubtful Scopes.** A list from general knowledge, judged for a
Saudi family; not tested with players and photos not checked.

| Scope | Widely known | Known to some | Total |
|---|---|---|---|
| شرق أوروبا | 16 | 20 | 36 |
| أفريقيا | 16 | 16 | 32 |
| أمريكا الجنوبية | 16 | 17 | 33 |

- **شرق أوروبا** — widely known: الكرملين والساحة الحمراء، سانت بطرسبرغ، قازان، سوتشي، سراييفو، جسر موستار، كييف، تشيرنوبل، وارسو، كراكوف، براغ، بودابست، قلعة دراكولا، دوبروفنيك، بحيرة بليد، بلغراد. Known to some: فولغوغراد، شلالات كرافيتسا، يايتسه، أوديسا، لفيف، زاكوباني، كارلوفي فاري، بحيرة بالاتون، بوخارست، بليتفيتش، سبليت، تيرانا، ساراندا، كوتور، أوهريد، صوفيا، فارنا، براتيسلافا، تالين، ريغا.
- **أفريقيا** — widely known: كليمنجارو، زنجبار، سيرينغيتي، نيروبي، ماساي مارا، جبل الطاولة في كيب تاون، جوهانسبرغ، شلالات فيكتوريا، مدغشقر، موريشيوس، سيشل، أديس أبابا، لاغوس، داكار، تمبكتو، رأس الرجاء الصالح. Known to some: مومباسا، حديقة كروغر، لاليبيلا، أبوجا، كانو، جزيرة غوري، مسجد جينيه، أكرا، أبيدجان، ياموسوكرو، كينشاسا، كمبالا، غوريلا رواندا، دلتا أوكافانغو، كثبان ناميبيا، دوالا.
- **أمريكا الجنوبية** — widely known: تمثال المسيح في ريو، كوباكابانا، ماراكانا، غابة الأمازون عند ماناوس، ساو باولو، شلالات إيغوازو، بوينس آيرس، ملعب بوكا جونيورز، روساريو، ماتشو بيتشو، ميديلين، بوغوتا، ليما، جزيرة الفصح، سالار دي أويوني، جزر غالاباغوس. Known to some: برازيليا، سلفادور، سانتوس، باتاغونيا، أوشوايا، خطوط نازكا، كوسكو، جبل قوس قزح، كارتاخينا، لاباز، بحيرة تيتيكاكا، سانتياغو، أتاكاما، كيتو، مونتيفيديو، كاراكاس، شلال آنجل.

None reaches 40 widely known places. Recommendation (awaiting the owner): keep all eight
Scopes in the plan, open the World with the other five, and add these three later, starting
from the lists above. The other five were not counted; they look clearly richer.

## 5. One place = one Content Item

- Arabic name, country, position (latitude and longitude), map.
- Photo: real, licensed, no readable text naming the place.
- Forbidden words, 3–5: the place, city and country, and at most two giveaways. Each with
  its English form and common other spellings.
- Three clues in Saudi dialect, hard to easy, none containing a forbidden word.
- Sources for the position and for any fact in the clues.

Both forms need every field, so any item can be played in either. A launch draws three at
random with the normal draw. Only shown places count as used (roadmap §5.5).

Places are ones a Saudi family has heard of or seen, spread over the Scope's
countries. A country as a whole is not a place here, because a pin needs one spot.

Photos go through the existing media library with its rights review. No image generation.

First trial: 24 places, in two or three of the Scopes that open first. Before the World opens: at least 40 per Scope.

### 5.1 Prepared maps and places (owner's idea, 2026-12-22)

- **Eight maps, prepared once** and kept with the project's fixed data, one per Scope. Each
  carries its frame, so a latitude and longitude turn into an exact spot on it.
- **A places list per Scope**, the same pattern as the Food pantry (`content-sources/`): name,
  country, position with its source. The engine draws places from this list only.
- **The model never supplies a position.** It comes from a trusted source and is checked
  automatically: inside the stated country and inside the Scope's map.
- For each place the engine writes the clues and forbidden words and finds the photo; the
  owner reviews those as usual, and sees the place already pinned on its map.

## 6. Approaches considered

1. **Pin only** («على الخريطة» as approved). Cheapest, but it is GeoGuessr and close to
   «مين أقرب».
2. **Traveller only.** The best moment, but unplayable with one player in a team.
3. **Traveller, with the character as the small-team form.** Owner's choice.

Spoken or written description: spoken has more acting, but only people can judge a
forbidden word, which invites disputes and accidental presses on a «قالها!» button. The
owner chose **written**, so the server judges at once. It also lets both teams play the
same place together, since neither overhears the other.

How the map is made: an online map service (cost, names on the map, another dependency),
or **our own drawn map from public-domain outlines** (Natural Earth). The second: no
fees, full control of look and borders, works on a weak connection.

## 7. How it is built

- One new mechanic, key `travel-call`, in the existing gameplay plugin, launcher,
  challenge type, deadline, assignment, reveal and result structure. No parallel system.
- One map component for the phone and the TV, fed by one shared list of map frames.
- The phone sends latitude and longitude. Only the server measures distance and scores.
- Per-player views come from the server (roadmap §10.4). The place's position reaches no
  client before the reveal; the photo and forbidden words reach only the two travellers.
- Messages live inside the challenge's own state and are not kept as a general chat.
- Every expiry must be runnable by the deadline scheduler (roadmap §16.10's lesson).
- The World's challenge lobby, how-to-play example, replay and pause work as elsewhere.
- Look: Akwaan's own theme colours and fonts. The chat mock shows the flow, not the look.

Order:
1. Map, points, reveal and the character form, with a few test places. Staging only.
2. The traveller form, the forbidden-word check and disconnect rules.
3. The 24 trial places, then a real play test with two phones per team.

The World is not opened with step 1 alone.

**Screens first.** The owner approves the player screens before code starts: phone of the
traveller, phone of the map holder, a teammate's read-only phone, TV during play, TV at
the reveal, and the character form.

## 8. Tests that matter

- What each phone and the TV receive, per phase: no photo, name or position early.
- Distance and points at each boundary, on every map, and across the 180° line.
- Form selection per round, the 15 s wait and switching back.
- Forbidden words: each trick listed in §3.1 is caught, and innocent words are not.
- The sixth message is refused, and a blocked one does not count towards the five.
- A blocked message never reaches a teammate, and the penalty never goes below 0.
- One team never receives the other's messages or pin before the reveal.
- Lock, expiry and each disconnect case.
- A 360 px phone with the keyboard open, and a laptop-sized TV screen without scrolling.

## 9. My calls, for the owner to check

1. Both teams get the same place.
2. 45 s, because typing is slower than talking.
3. The penalty: the message is blocked and the team loses 1 point from the round.
4. The TV shows both teams' messages at the reveal, not during play.
5. The traveller does not see the map, so they cannot write "up a bit, left".
6. The distances in §4.

## 10. Open for the owner

**Borders: settled by the Saudi authority's own maps.** The owner asked to follow what Saudi
Arabia uses. The General Authority for Survey and Geospatial Information (GEOSA) publishes
«خارطة دول العالم» and «خارطة المملكة والإقليم المجاور» at
https://www.geosa.gov.sa/ar/Pages/BorderMaps.aspx (both opened and read 2026-12-22):
- They write **فلسطين** and no Israel.
- They show one الصومال, one قبرص, and المغرب with no separate Western Sahara.
- They draw only the Kingdom's borders. Other countries carry a name and no border line.

So our maps: Palestine whole, as one Arab country; Somalia and Cyprus whole; Morocco with no
line at Western Sahara. Ordinary borders between other countries stay, because players need
them. Where GEOSA's maps do not settle it (Golan, Kashmir, Crimea), our call: the Golan in Syria,
and no line drawn through Kashmir or Crimea. The Kingdom's own border follows GEOSA's map, not the
downloaded outlines. We follow their maps; we do not copy their image.

Not checked: whether GEOSA's licence for "map drawing" activities covers a game that draws a
simplified map. Ask the authority before the World opens.

**Banned mention (owner, 2026-12-22).** No question, option, clue, answer, place, flag or map
label mentions Israel, in any World. The engine's existing ban list
(`scope-question-bans.ts`) is per Scope and reads only the prompt, so this needs a rule for all
Scopes that reads the whole item.

**Roadmap.** Approved by the owner 2026-12-22: §16.2, §16.3 and the checklists name
«عالم الدول» and «رسالة من المسافر»; §16.12 is new.

## 11. Left to the builder

Component structure, stored state shape, animation, exact map projection, wording of small
labels, and the character's name and look from the existing Akwaan characters.

## 12. Screens (approved by the owner 2026-12-22; the phone reveal added after, awaiting his look)

Canvas: https://claude.ai/artifact/B3hXUJijVAucgxHhQ2W9hb — seven phone screens at 390 × 844,
three TV screens at 1440 × 720 (the play area only, below the site's own score strip).

Calls made while drawing them:
- A pin's head is the team's own character: the robot for team 1, the monster for team 2.
- On the TV each team's phone shows its sent messages as sealed envelopes, five slots.
- A blocked message stays in the text box, so the traveller edits it instead of retyping.
- The reveal also shows the last blocked message, in red, with the point it cost.
- In the character form the TV shows the messages too, since both teams get the same ones.
- **Phone at the reveal:** the place, the zoomed map with both pins (own pin larger), this
  team's points and why, the next traveller, and the button for whoever moves the room on.
- **Messages are one neutral colour for both teams** (owner, 2026-12-22): the red team's pink
  read as an error. Coral red appears only on a forbidden word or a blocked message, always
  with a ✕. The team shows in the header, the dot, the pin and the column.
- The character is «رائد», the existing astronaut.

Not drawn: a 360 × 640 phone. With the keyboard open the photo must shrink there.
The sample photo (Anfield, already in the repository) shows "L.F.C" on the stand; a real
item needs a photo without it.
