# Scope: الدول العربية (arab-countries)

- `scopeId`: `world.arab-countries`
- `worldId`: `world`
- Player-facing name: «الدول العربية».
- Boundary: every Arab country, in Asia or Africa. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): SAU ARE KWT QAT BHR OMN YEM IRQ SYR LBN JOR PSE EGY SDN LBY TUN DZA MAR MRT SOM DJI COM.
- Map: `frontend/public/maps/travel-call/arab-countries.json`. Points for a landmark: 3 within 200 km,
  2 within 400 km, 1 within 800 km. For a country: 3 inside, 2 within 200 km of its border, 1 within 400 km.
- Places: `content-sources/world/arab-countries/places.json` (29 places: 18 whole countries and 11 landmarks).
- Challenges: رسالة من المسافر، اقرأ خصمك، مين أقرب، القنبلة. Their families are in `KNOWLEDGE.md`.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
