# Scope: مطاعمنا (restaurants-fast-food)

Food redesign (owner, 2026-12-18): `docs/content/scopes/food/REDESIGN-2026-12-18.md`
supersedes the Gate 1 lists (2026-12-10) where they differ. The Scope key is
kept; only the player-facing name changed. Items are the clarity-tested list in
`content-sources/food/restaurants-fast-food/items.json`; family catalog in `KNOWLEDGE.md`.
Clarity test: shown its picture for three seconds, at least 7 of 10 Saudis aged
18–35 recognise it, or it is out. Dish questions (name, ingredients, picture)
belong to the Food World only; calories are excluded entirely.

- `scopeId`: `food.restaurants-fast-food`
- `worldId`: `food`
- Player-facing name: «مطاعمنا» (was «مطاعم ووجبات سريعة»).
- Boundary: chains operating in Saudi Arabia, local and international, and
  their long-standing signature items.
- Included: البيك، هرفي، كودو، الطازج، شاورمر، ماما نورة، الرومانسية،
  مايسترو بيتزا، برقرايززر؛ ماكدونالدز، كنتاكي، برجر كنج، هارديز، بيتزا هت،
  دومينوز، بابا جونز، ليتل سيزرز، صب واي، بوبايز، تكساس تشيكن، شيك شاك،
  فايف قايز، أبلبيز، تشيليز؛ and the doughnut, ice-cream and cinnamon-roll
  shops: دانكن، كرسبي كريم، باسكن روبنز، سينابون. Brands under regional
  boycott campaigns are included (owner, Gate 1).
- Excluded: café chains (ستاربكس، تيم هورتنز، بارنز، هاف مليون، د. كيف) are
  asked in sweets-coffee (owner, 2026-12-21: «الكافيهات تنسأل في الحلا
  والقهوه»); generic dishes that point to no single chain (a plain burger,
  fries); mascots; the dish as a cuisine (→ saudi-gulf-dishes or
  world-dishes); packaged products (→ snacks-baqala).
- Menu questions («من المنيو», owner, 2026-12-22): permanent items on the
  chain's own Saudi menu, asked with the chain named; sourced in
  `menu-inside.json` and `menu-count.json` beside `items.json`.
- Challenges: اقرأ خصمك، مين أقرب، القنبلة. لا تحرقها is not played here
  (owner, 2026-12-18): the board shows «غير متاح».
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: neutral; no taste ranking; no boycott, politics or food-safety
  incidents; no current menu prices (the Big Mac index is pinned to its
  release); no branch counts; no limited-time offers.
