# Scope: غرب أوروبا (western-europe)

- `scopeId`: `world.western-europe`
- `worldId`: `world`
- Player-facing name: «غرب أوروبا».
- Boundary: western, southern and northern Europe, Greece, Cyprus and the Nordic countries. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): GBR IRL FRA ESP PRT ITA DEU NLD BEL LUX CHE AUT DNK NOR SWE FIN ISL GRC AND MCO SMR LIE MLT VAT CYP.
- Map: `frontend/public/maps/travel-call/western-europe.json`. Points for a landmark: 3 within 150 km,
  2 within 500 km, 1 within 1200 km. For a country: 3 inside, 2 within 150 km of its border, 1 within 500 km.
- Places: `content-sources/world/western-europe/places.json` (26 places: 15 whole countries and 11 landmarks).
- Challenges: رسالة من المسافر، اقرأ خصمك، مين أقرب، القنبلة. Their families are in `KNOWLEDGE.md`.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
