# FIFA / EA SPORTS FC — sourced data

| File | Family | What it holds | How the engine uses it |
|---|---|---|---|
| `fc27-*.json` | the FC card families | the FC27 card deck | see `docs/content/scopes/video-games/fifa/DATA.md` |
| `launch-ratings.json` | before-the-fame «قبل لا يصير نجم» (مين أقرب) | a star's base rating in an old edition, the day the game was released | every row with `"bank": true` is a `bank` entry in `KNOWLEDGE.md` (`domain/family-bank.ts`): its prompt, its rating, and the family's one slider (50–95, step 1) |
| `toty-lineups.json` | not-in-toty «مين مو من TOTY؟» (اقرأ خصمك) | the men's Team of the Year XI of FIFA 12 to FC 26, its 12th man, and the question rows | every question with `"bank": true` is a `bank` entry: three of one line and one player who was not in the XI |
| `cover-stars.json` | cover-star «نجم الغلاف» (المرحلة) | who was on which cover | every row with `"bank": true` is a `bank` entry |
| `old-cards.json` | card-rating (مين الأقرب), card-edition (اقرأ خصمك), card-edition-quick (القنبلة) | the ordinary launch cards of 39 famous players, FIFA 15 to FIFA 22 | `ai/scripts/build_fifa_old_cards.py` writes every row with a `family` into the catalog |
| `event-cards.json` | event-card-player, event-card-name-quick (القنبلة), event-card-name (اقرأ خصمك), event-card-rating (مين الأقرب), and «قنبلة أكوان» | 190 event cards (TOTY, TOTS, FUT Birthday …) of 132 players, two a player at most, FIFA 15 to FIFA 23 | the same script writes the four families (`ai/scripts/fifa_event_cards.py`); the `deck-*` rows are in `bomb-deck.data.json` |

The three families were approved by the owner on 2026-12-19 (F1, F2 and F4 in `docs/content/scopes/video-games/OWNER_IDEAS_COD_FIFA_2026-12-19.md`). All pages were read on 2026-12-19. In every quote « | » separates the page's own fields and «…» marks text left out. Difficulty, reasons and the Arabic spelling of names are judgements, not sourced facts.

The banks were judged with the `akwaan-content-critic` skill, by the same session that wrote them, not by an independent reviewer. Each cut row keeps its reason in `review`.

## launch-ratings.json

- **91 banked, one question per player.** 4 more rows are verified and cut in review. 24 other editions of the same players are confirmed and kept in `confirmedNotBanked`.
- **Launch base rating only.** Winter upgrades are never used.
- **Two sources per row:**
  - FUT.GG's player page, «FIFA History»: every Ultimate Team card per edition. The launch card is the **lowest** base card (Rare or Common), because a winter upgrade adds a second, higher base card. Sports Illustrated states this directly for Salah in FIFA 17: 81 at release, 82 after the winter upgrades, which are the two base cards FUT.GG lists.
  - SoFIFA's launch roster (update `0002`). sofifa.com refuses automated reading, so the rows were read through a public export of those rosters (`github.com/eddwebster/football_analytics`, commit `983556d9`, `data/fifa/raw/male_players_YY.csv`). Each row cites the sofifa.com page the export names; that page itself was not opened.
  - Salah FIFA 14 uses Sports Illustrated in place of SoFIFA.
- **Both sites carry EA's own numbers**, so they agree by copying the same game, not by measuring twice. They are separate sites read separately. FIFA Index was not used: it belongs to FUT.GG's owner and shows the end-of-season rating.
- **33 withheld:**
  - 15 where the sources disagree: Erling Haaland FIFA 20, Harry Kane FIFA 15, Gavi FIFA 22, Rúben Dias FIFA 18, Cole Palmer FIFA 22, Jordan Pickford FIFA 15, Rasmus Højlund FIFA 22, Jack Grealish FIFA 15, Benjamin Šeško FIFA 22, Federico Chiesa FIFA 17, Achraf Hakimi FIFA 18, Joško Gvardiol FIFA 21, Jordan Pickford FIFA 16, Riyad Mahrez FIFA 16, Dayot Upamecano FIFA 17.
  - 18 with one source or none (no base card on FUT.GG, or the player is not in the roster): Ederson FIFA 15, Achraf Hakimi FIFA 17, Jadon Sancho FIFA 18, Rodri FIFA 17, Christopher Nkunku FIFA 17, Enzo Fernández FIFA 21, Luis Díaz FIFA 18, Marcus Thuram FIFA 16, Alessandro Bastoni FIFA 18, Mohammed Kudus FIFA 19, Joško Gvardiol FIFA 20, Youssef En-Nesyri FIFA 17, Nuno Mendes FIFA 21, Bernardo Silva FIFA 15, Marco Asensio FIFA 15, Mohammed Al-Owais FIFA 17, Cole Palmer FIFA 21, Enzo Fernández FIFA 22.
- **Haaland in FIFA 20 stays withheld.** Reports say 79 and 80; both sources here say 73 at launch and 79 later.
- **Slider:** 50–95 for every question (owner). Its middle is 72.5, and 10 answers are 72 or 73, so a team that leaves the slider alone would do well on those. That is a QA signal in `challenge-types/closest/SKILL.md`, not a rejection.
- **Wording:** three phrasings in turn (D-004).

## toty-lineups.json

- **15 editions, each XI confirmed whole by two sources:** FIFAUTeam for all but FIFA 19, with Charlie INTEL (FIFA 12 to FC 24), Dexerto (FC 25) or ESPN (FC 26). FIFA 19 uses GamesRadar+ and Charlie INTEL, because FIFAUTeam's FIFA 19 list is missing Mbappé.
- **43 banked**, up to three per edition: forwards, midfielders, defenders. Asking by line keeps each question's text unique (D-007).
- **The 12th man never appears in his edition**, as the answer or as an option: Neymar (FIFA 19), Cristiano Ronaldo (FIFA 20, FIFA 22, FC 24, FC 25), Messi (FIFA 21), Haaland (FIFA 23), Raphinha (FC 26). The spec enforces it.
- **Honourable Mentions:** from FIFA 21 on, some players outside the XI got a smaller TOTY card. Only one banked answer has one: Salah in FIFA 22, the owner's own example. Every question says «الأساسية».
- **Women's TOTY** (from FC 24) is out of this family, so those questions say «للرجال».
- **Cut in review (2):** fifa-13-defenders: Kompany stands out beside three La Liga defenders: no read for اقرأ خصمك (D-040).; fc-24-attackers: Osimhen stands out beside Messi, Haaland and Mbappé: no read for اقرأ خصمك (D-040).

## cover-stars.json

- **23 banked**, two sources each: Sports Illustrated, EarlyGame, FIFAUTeam, ran.de, The National and Wikipedia.
- **The cover is named** (العادي, Ultimate, Champions, ICON, a country) when a game had more than one.
- **Cut in review:** fifa-16-uk-henderson: A UK-only cover few players here saw: a blind guess (D-019).
- **Withheld (6):**
  - FIFA 16, Saudi cover: Sources disagree: FIFAUTeam names Yasser Al-Shahrani, Wikipedia names Omar Hawsawi.
  - FIFA 14, Middle East cover: Sources disagree: FIFAUTeam says Gareth Bale, Wikipedia names Mustafa Al-Bassas.
  - FIFA 2002, Saudi cover (Nawaf Al-Temyat): One source only (Wikipedia).
  - FIFA 19 after February 2019 (Neymar, De Bruyne, Dybala): Three stars on a replacement cover; the FIFA 19 question says «أول ما نزلت» instead.
  - FIFA 10, FIFA 11 and FIFA 12: Several stars and a different cover per country (owner's rule).
  - FIFA 21, 22 and 23 standard covers (Mbappé), FC 25 standard (Bellingham): Two sources agree, but these repeat an answer the bank already has in a better question.

## old-cards.json

Asked for by the owner on 2026-12-31: show an old card and ask its edition, or take the rating off and ask for it. No prices. The three families are **open** (his yes, 2027-01-01). All 221 pictures are drawn and stored (his yes, 2027-01-01).

- **271 cards verified, 30 withheld.** 114 in card-rating, 75 in card-edition, 32 in card-edition-quick, 50 spare.
- **FIFA 18 and FIFA 19 are only asked for their rating.** Their card art has «FUT 18» and «FUT 19» printed on it, which answers the edition question.
- **القنبلة uses FIFA 15, 16, 17 and 22 only.** FIFA 20 and FIFA 21 look nearly the same.
- **Two sources per card**, the same two as `launch-ratings.json`: FUT.GG's «FIFA History» (lowest Rare or Common card) and SoFIFA's launch roster. Read on 2026-12-31. The six small numbers, the position and the colours are FUT.GG's alone; no question asks for them.
- **Withheld** (each with its reason in the file):
  - 6: the two sources give another rating (5), or FUT.GG has no ordinary card (1).
  - 18: FUT.GG shows a re-issued card (another version number), so its shirt or numbers may be a later update's.
  - 6: the club on the card is not the club in the launch roster.
- **One card, one question**, across these families and `before-the-fame`: a card shown whole gives its rating away.
- **Not covered:** FIFA 14 and older, and FIFA 23 and newer, are on FUT.GG alone. They need a second source for the launch rating.
- **To add players:** add them to `players`, then run the script with `--fetch` and again without. Cards already in a family stay in it.

### The pictures

FUT.GG draws each old card from separate layers, whose addresses are in each row: a blank frame, the face, the flag and the badge. The rating is text on top. `npm run build:fifa-old-cards` (in `backend`) draws the card the same way, and draws it without the rating for card-rating: the number is never written, so nothing is covered up.

- **How many:** 463 layer files for the 221 cards in use (9 frames, 221 faces, 128 flags, 105 badges), about 3 MB in all. The 12 sample cards took 44 files, 648 KB on disk.
- **Size on screen:** the frame address is 300 or 400 pixels wide and the face 300, so a card may look soft on a TV.
- **Rights:** EA's game art, licence unknown.
- **Arrangement:** checked with the real layers of 12 cards, one or two of each edition. Not laid beside FUT.GG's own drawing. The bundled Archivo font stands in for EA's.
- `--download-pictures` for a card not yet stored needs the owner's yes. The files stay in `ai/workbench/artifacts/` and are never committed. A stored picture's address then goes in the row's `pictures`, and the script writes it into the question. A card asked for its rating has two: `ratingErased` is what the question shows, and `full` is the whole card, shown once the answer is settled (D-145). Questions written before that have no whole card: `backend/src/scripts/card-reveal-backfill.ts` lists them, and writes nothing.

## event-cards.json

Asked for by the owner on 2027-01-01, for variety beside the gold cards. He saw 16 samples and approved the questions, with one change: the player's place is left empty.

- **One source.** The rating, the event's name, the position and the small numbers are FUT.GG's alone, from its «FIFA History» pages. Nothing was checked against a second site, and the owner was told. `old-cards.json` keeps its two sources.
- **190 cards, one question each, two cards a player at most** (owner, the same night: the same player twice reads as the same question twice). The 39 gold-card players keep two each of the first 112, and 93 other famous players were added; those 93 are in this file's own `players`, so the gold families did not change:

  | Where | Question | Cards |
  |---|---|---|
  | القنبلة in a match (`event-card-player`) | «مين اللاعب؟» | 55 |
  | القنبلة in a match (`event-card-name-quick`) | «وش اسم الحدث؟» | 42 |
  | اقرأ خصمك (`event-card-name`) | «وش اسم الحدث؟» | 39 |
  | مين أقرب (`event-card-rating`) | «كم ريت هالبطاقة؟» | 16 |
  | «قنبلة أكوان» (`deck-player`, `deck-event`, `deck-rating`) | «مين اللاعب؟», «وش اسم الحدث؟», «كم الريت؟» | 9, 14, 15 |

- **Never asked for their event**, because it is printed on the card (`printedEvents`): World Cup, and TOTY of FIFA 20, 21, 22 and 23, which have a small «TOTY» crest at the top. Those cards ask for the player or the rating.
- **Never asked for their player**, because the flag, club and position also fit someone else (a judgement, not a sourced fact): the Icons (no club), Benzema Winter Wildcards (a midfielder on it), Ramos and Marcelo Shapeshifters, Marcelo and Griezmann FUT Birthday, Iniesta FIFA 16 (Xavi), Müller and Dybala World Cup. They ask something else, or are not used. Higuaín is asked from FIFA 16: in FIFA 17 Dybala is an Argentine Juventus striker with a TOTS card too.
- **Left out:** goalkeepers (their small numbers have other names), cards FUT.GG has without a face, flag, badge or colour, and the FIFA 17 card FUT.GG calls FUT Birthday (its look does not show it).
- **Options** are events FUT.GG lists for these players in the same edition (`eventsOfEdition`). None is another name for the right one: «In Form» is accepted for Team of the Week and never offered beside it.
- **FIFA 23 cards** are drawn on the FIFA 22 arrangement.
- **Pictures:** 493 layer files (18.5 MB), downloaded on 2027-01-01 with the owner's yes. `npm run build:fifa-old-cards -- --events …` draws each card as its question shows it (with no rating, or with no face and no name; nothing is covered up), and those cards once more, whole, for after the answer. All 190 were looked at.
- **To change a question,** edit this file and run `python3 ai/scripts/build_fifa_old_cards.py --catalog`.
