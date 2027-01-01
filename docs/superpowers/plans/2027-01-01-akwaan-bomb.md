# قنبلة أكوان: build plan

Spec: `docs/superpowers/specs/2027-01-01-akwaan-bomb-design.md`, and the contract with the page beside it.
This plan is the server and Admin. The page, and the limits of `/mini`, are pull requests of their own.

## Shape

- `backend/src/modules/akwaan-bomb`
  - `domain/`: question fit and pool pick, name screening, the regions' table, rate limiter. Pure, unit-tested.
  - `persistence/`: `bomb_bombs` (who holds it now), `bomb_turns` (what happened, 30 days),
    `bomb_phones` (the day one last went off there, open turn, questions seen), `bomb_days` (totals, by region too), `bomb_state` (switch, last explosion).
  - `application/`: board, me, offer, catch, swap, start, answer, throw, follow, name, news. A sweeper ends turns nobody answered.
  - `presentation/`: `/bomb/*` for phones, `/admin/bomb` for the switch, the numbers and clearing a name.
- `frontend/src/features/bomb/admin-panel.tsx`: the switch, the days and the names, in «أرقام التجربة».

## Decisions the spec leaves open

- A bomb with nobody waiting is not written until it is caught, so an open costs no write.
- The count is of different phones. A stranger's bomb never returns to a phone it already passed, and a
  friend who sends one back does not raise it twice.
- Options leave the server shuffled and numbered: neither the id nor the order says which is right.
- A picture that does not load is changed once for a question without one, before the clock starts.
- A caught bomb whose seconds never start goes off after 30 seconds.
- The region is fixed by the first turn that names one. A turn without one is in the day's totals alone.
- What a turn did to its region is worked out from the day's row as that turn left it, so it is always true.
- `catch` is safe to repeat: the same phone gets its open question back with the time left.
- A survivor who chooses nothing for 5 minutes: the bomb goes to strangers.
- `PublicJoinRateLimiter` is not used. It holds 5,000 keys for the whole server, shared with joining a match,
  and keeps every timestamp. Many phones would push out the real matches' keys. The bomb has its own
  fixed-window counter.
