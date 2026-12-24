# Scope: شرق أوروبا (eastern-europe)

- `scopeId`: `world.eastern-europe`
- `worldId`: `world`
- Player-facing name: «شرق أوروبا».
- Boundary: Russia west of the Urals, Ukraine, Poland, Czechia, Hungary and the Balkans. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): RUS UKR BLR MDA POL CZE SVK HUN ROU BGR SRB MNE XKX MKD ALB BIH HRV SVN EST LVA LTU.
- Map: `frontend/public/maps/travel-call/eastern-europe.json`. Points for a landmark: 3 within 150 km,
  2 within 500 km, 1 within 1200 km. For a country: 3 inside, 2 within 150 km of its border, 1 within 500 km.
- Places: `content-sources/world/eastern-europe/places.json` (not started).
- Challenges: رسالة من المسافر. The World's other three have no family yet.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
