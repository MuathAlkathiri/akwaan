# Scope: وسط وجنوب آسيا (central-south-asia)

- `scopeId`: `world.central-south-asia`
- `worldId`: `world`
- Player-facing name: «وسط وجنوب آسيا».
- Boundary: Turkey, the Caucasus, Iran, Central Asia, Pakistan, India, Nepal, Sri Lanka and the Maldives. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): TUR GEO ARM AZE IRN KAZ UZB TKM KGZ TJK AFG PAK IND NPL BTN BGD LKA MDV.
- Map: `frontend/public/maps/travel-call/central-south-asia.json`. Points for a landmark: 3 within 300 km,
  2 within 900 km, 1 within 2000 km. For a country: 3 inside, 2 within 300 km of its border, 1 within 900 km.
- Places: `content-sources/world/central-south-asia/places.json` (18 places: 10 whole countries and 8 landmarks).
- Challenges: رسالة من المسافر، اقرأ خصمك، مين أقرب، القنبلة. Their families are in `KNOWLEDGE.md`.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
