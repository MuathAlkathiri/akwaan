# Scope: شرق آسيا (east-asia)

- `scopeId`: `world.east-asia`
- `worldId`: `world`
- Player-facing name: «شرق آسيا».
- Boundary: Japan, Korea, China, and south-east Asia from Myanmar to the Philippines. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): CHN JPN KOR PRK MNG TWN HKG MAC VNM LAO KHM THA MMR MYS SGP IDN BRN PHL TLS.
- Map: `frontend/public/maps/travel-call/east-asia.json`. Points for a landmark: 3 within 300 km,
  2 within 900 km, 1 within 2000 km. For a country: 3 inside, 2 within 300 km of its border, 1 within 900 km.
- Places: `content-sources/world/east-asia/places.json` (16 places: 8 whole countries and 8 landmarks).
- Challenges: رسالة من المسافر، اقرأ خصمك، مين أقرب، القنبلة. Their families are in `KNOWLEDGE.md`.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
