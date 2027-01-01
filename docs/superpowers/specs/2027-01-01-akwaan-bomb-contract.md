# قنبلة أكوان: contract between the server and the page

Goes with `2027-01-01-akwaan-bomb-design.md`. Two sessions build from this at the same time.
The server session owns this file. A change is agreed by message before either side builds it.

## Common

- Base path `/bomb`, under the API's usual prefix, envelope and error shape. No account.
- Header `x-bomb-phone`: a random UUID the page makes once and keeps in local storage.
- Region keys: `riyadh`, `western`, `eastern`, `qassim`, `hail`, `tabuk`, `jawf`, `northern-borders`, `bahah`,
  `asir`, `jazan`, `najran`; `outside` for «برا السعودية»; `null` for not known.
- Times are ISO strings. Names are plain text. Every number is real.
- Error codes: `BOMB_OFF`, `BOMB_OFFER_GONE`, `BOMB_TURN_OVER`,
  `BOMB_NAME_REFUSED` (400), `BOMB_BUSY` (429, limits). The others are 409.
- Answers are plain JSON, with no `data` around them. Admin's have it, as elsewhere.

## Reads

`GET /bomb/board`, the same for everybody, may be a few seconds old:

```ts
{
  enabled: boolean;
  blewUpToday: number;
  longestToday: number;
  last: { name: string | null; thrower: Thrower } | null;
  regions: { key: RegionKey; place: number | null; rate: number; turns: number; blewUp: number; needed: number }[];
  yesterdayWinner: RegionKey | null;
  postId: string | null;             // the post on X that results are replies to
}
type Thrower = { kind: 'maqmaq' | 'stranger' | 'friend'; name: string | null; region: RegionKey | null };
```

`rate` is a whole percentage. `needed` is how many turns are missing before the region gets a place.

`GET /bomb/me`:

```ts
{
  lockedUntil: null;                 // nobody is locked; kept for pages opened before that change
  region: RegionKey | 'outside' | null;
  regionFixed: boolean;
  openTurn: {
    turnId: string; stage: 'caught' | 'answering' | 'throwing'; count: number;
    skipsLeft: number;
    question: Question | null;       // null once it is answered
    secondsLeft: number | null;      // only while answering
  } | null;
  news: ThrowState[];            // ended throws this phone has not been shown
}
```

`GET /bomb/throws/:throwId`, only for the phone that threw it:

```ts
type ThrowState = {
  throwId: string;
  to: 'stranger' | 'friend';
  state: 'waiting' | 'caught' | 'survived' | 'blew-up' | 'expired';   // of the person right after
  target: { name: string | null; region: RegionKey | null } | null;
  hops: { region: RegionKey | null }[];                              // where this bomb went after the throw
  bomb: { count: number; blewUp: boolean };
  canName: boolean;                                                  // «أنا رميتها» is still possible
};
```

`POST /bomb/news/seen` `{ throwIds: string[] }`.

## A turn

1. `POST /bomb/offers` `{ link?: string }` →
   `{ offerId, count, from: Thrower, linkState: 'none' | 'ok' | 'used' | 'expired' | 'unknown' | 'own' }`.
   After a bomb went off on this phone the next one is always new: `count` 0, from مقمق. A friend's link still works.
   Anything but `ok` or `none` still carries a normal bomb. The offer goes back after about a minute.
2. `POST /bomb/turns` `{ offerId, region }` →
   `{ turnId, count, skipsLeft, question: { prompt, options: { id, text }[], imageUrl: string | null } }`.
   The answer is never here, and neither is the topic. Sent twice, it returns the same turn.
   Every question has a picture; `null` is only for one caught before the deck of 2027-01-01.
3. `POST /bomb/turns/:turnId/start` when the picture has loaded → `{ seconds: 7 }`. The clock runs from here.
   A turn that never starts goes off after 30 seconds. Sent again, the clock does not begin again.
   Before the start, `POST /bomb/turns/:turnId/swap` `{}` → the same shape as step 2: another question of the
   same topic, with another picture, once, for a picture that will not load. If that reply is lost, `openTurn` in `GET /bomb/me` holds it.
   «تخطي», while the clock runs: `POST /bomb/turns/:turnId/skip` `{ skipsLeft }`, the number the page shows → the same
   shape as step 2, with `skipsLeft` one lower. The page then loads it and sends `start` again: 7 new seconds, and again
   30 seconds at most until that start. Sent twice with the same number, it spends one and returns the same question.
   It is of a topic this turn has not shown: two skips show all three (anime, football, games).
   After the time is over, or when the phone holds no such question: `BOMB_TURN_OVER`; the page then asks how the turn
   ended with an answer of `null`. A swap for a picture is separate: it costs no skip and is there again after one.
   `start`, `swap` and `answer` also take `skipsLeft`, to say which question they are about. About one skipped since:
   `BOMB_TURN_OVER`, and nothing is judged or started. Left out (pages opened before skips): the question in hand.
   A page that is not told `skipsLeft` shows no button.
4. `POST /bomb/turns/:turnId/answer` `{ optionId: string | null }` (`null` means the time ran out) →
   `{ outcome: 'survived' | 'blew-up', correctOptionId, count, lockedUntil: null, regionPlace: { key, place, moved: 'up' | 'down' | 'same' } | null }`.
   `regionPlace` is null without a region, before the region has a place, and from this phone's 4th turn of the day:
   only the first 3 count in `regions`.
   Sent twice, it returns the first result again.
5. After surviving: `POST /bomb/turns/:turnId/throw` `{ to: 'stranger' }` or `{ to: 'friend', name: string }` →
   `{ throwId, link: string | null }`. `link` is a token; the page builds the address `/bomb?from=<token>`.
   Sent twice, it returns the same throw and link.
   Nobody threw it within a few minutes: it goes to a stranger by itself.

## Names

- `POST /bomb/turns/:turnId/name` `{ name }` after blowing up («اعترف»).
- `POST /bomb/throws/:throwId/name` `{ name }` («أنا رميتها»).
- Both → `{ name, shown }`. `shown` is false when somebody else has blown up since, so the board is about them.
- Each is given once. Another name after it: `BOMB_TURN_OVER`.

## Counts

`POST /bomb/counts` `{ event: 'open' | 'link-open' | 'mini-press' | 'share' }`. The server counts everything else itself.

## Admin (server session, page included)

Read and change the switch, clear a name, see the day's counts. Admin sign-in as elsewhere.

`PUT /admin/bomb/post` `{ link }` → `{ data: { postId } }`. The link of a post on X, saved as its number. An empty link
takes it away; any other link is a 400. `GET /admin/bomb` has `postId` too. Phones see a change within seconds.

## Page only

`GET /api/bomb-region` in the Next app reads Vercel's location headers and answers `{ region: RegionKey | 'outside' | null }`.
It stores and logs nothing.

`/bomb/r/<code>` is a result's own address, and `/bomb/r/<code>/card.png` its picture (1200×630, cached for a day):

| Code | Result |
|---|---|
| `b-4` | blew up after 4 |
| `s-5` | survived, as number 5 |
| `f` | thrown at a friend, and it blew up there |
| `s-5-western-1` | any of them, and then the player's region with its place today |

Counts go up to 999 and places from 1 to 12. The page is `/bomb` itself. Any other code is `/bomb` with the normal
picture, and has no picture of its own (404).
