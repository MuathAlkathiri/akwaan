# Scope: أمريكا الشمالية (north-america)

- `scopeId`: `world.north-america`
- `worldId`: `world`
- Player-facing name: «أمريكا الشمالية».
- Boundary: the United States, Canada, Mexico, Central America and the Caribbean. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): USA CAN MEX GTM BLZ HND SLV NIC CRI PAN CUB JAM HTI DOM PRI BHS TTO BRB LCA VCT GRD DMA ATG KNA.
- Map: `frontend/public/maps/travel-call/north-america.json`. Points for a landmark: 3 within 300 km,
  2 within 900 km, 1 within 2000 km. For a country: 3 inside, 2 within 300 km of its border, 1 within 900 km.
- Places: `content-sources/world/north-america/places.json` (19 places: 8 whole countries and 11 landmarks).
- Challenges: رسالة من المسافر، اقرأ خصمك، مين أقرب، القنبلة. Their families are in `KNOWLEDGE.md`.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
