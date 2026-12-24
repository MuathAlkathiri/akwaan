# Scope: أفريقيا (africa)

- `scopeId`: `world.africa`
- `worldId`: `world`
- Player-facing name: «أفريقيا».
- Boundary: the non-Arab countries of Africa. Each country belongs to exactly one Scope (owner, 2026-12-22).
- Countries (the server's own list, `TRAVEL_CALL_COUNTRIES` in
  `backend/src/modules/world-content/domain/travel-call-maps.ts`): KEN TZA UGA RWA BDI ETH ERI SSD COD COG GAB GNQ CMR CAF TCD NER NGA BEN TGO GHA CIV BFA MLI SEN GMB GNB GIN SLE LBR CPV STP AGO ZMB MWI MOZ ZWE BWA NAM ZAF LSO SWZ MDG MUS SYC.
- Map: `frontend/public/maps/travel-call/africa.json`. Points for a landmark: 3 within 200 km,
  2 within 600 km, 1 within 1400 km. For a country: 3 inside, 2 within 200 km of its border, 1 within 600 km.
- Places: `content-sources/world/africa/places.json` (not started).
- Challenges: رسالة من المسافر. The World's other three have no family yet.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: the World's rules (`WORLD.md`), first of all that nothing mentions Israel.
