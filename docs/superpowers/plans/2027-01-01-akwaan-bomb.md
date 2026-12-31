# قنبلة أكوان: build plan

Spec: `docs/superpowers/specs/2027-01-01-akwaan-bomb-design.md`. Page: `/bomb`. Test first.

## Shape

- `backend/src/modules/akwaan-bomb`
  - `domain/`: question fit and pool pick, name screening, cities, rate limiter. Pure, unit-tested.
  - `persistence/`: `bomb_bombs` (who holds it now), `bomb_turns` (what happened, 30 days),
    `bomb_phones` (day lock, open turn, questions seen), `bomb_days` (totals), `bomb_state` (switch, last explosion).
  - `application/`: open, catch, answer, throw, follow, name. A sweeper ends turns nobody answered.
  - `presentation/`: `/bomb/*` for phones, `/admin/bomb` for the switch, the numbers and clearing a name.
- `frontend/src/features/akwaan-bomb`: one state machine, one screen for each state. `/bomb` is static;
  `/bomb/t/<token>` is rewritten to the static `/bomb/friend`. `/bomb/where` turns Vercel's headers into a city key.

## Decisions the spec leaves open

- A bomb with nobody waiting is not written until it is caught, so an open costs no write.
- The count is of different phones. A stranger's bomb never returns to a phone it already passed, and a
  friend who sends one back does not raise it twice.
- Options leave the server shuffled and numbered: neither the id nor the order says which is right.
- A picture that does not load in 6 seconds is changed once for a question without one.
- `catch` is safe to repeat: the same phone gets its open question back with the time left.
- A survivor who chooses nothing for 5 minutes: the bomb goes to strangers.
- `PublicJoinRateLimiter` is not used. It holds 5,000 keys for the whole server, shared with joining a match,
  and keeps every timestamp. Many phones would push out the real matches' keys. The bomb has its own
  fixed-window counter.

## Order

1. Domain, with unit tests. 2. Persistence and use cases, with integration tests on MongoDB: two phones and one
bomb, expired catch, used link, lock at Riyadh midnight, no answer in any response. 3. Admin and the audit log.
4. OpenAPI and the generated client. 5. The page, its sounds and link pictures. 6. The Admin card. 7. Screens at
360x560 to 430x932. 8. Load script on a local server.

`/mini` address limits: a separate branch and pull request.
