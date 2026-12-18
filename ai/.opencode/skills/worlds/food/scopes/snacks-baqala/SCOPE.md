# Scope: البقالة (snacks-baqala)

Food redesign (owner, 2026-12-18): `docs/content/scopes/food/REDESIGN-2026-12-18.md`
supersedes the Gate 1 lists (2026-12-10) where they differ. The Scope key is
kept; only the player-facing name changed. Items are the clarity-tested list in
`content-sources/food/snacks-baqala/items.json`; family catalog in `KNOWLEDGE.md`.
Clarity test: shown its picture for three seconds, at least 7 of 10 Saudis aged
18–35 recognise it, or it is out. Dish questions (name, ingredients, picture)
belong to the Food World only; calories are excluded entirely.

- `scopeId`: `food.snacks-baqala`
- `worldId`: `food`
- Player-facing name: «البقالة» (was «سناكات البقالة»).
- Boundary: products on Saudi supermarket and بقالة shelves: chips,
  chocolate, biscuits, drinks, water, dairy, pantry staples, ice cream, candy.
- Included: ليز، شيبس عمان، دوريتوس، برينقلز، جالكسي، كيت كات، سنيكرز،
  بيكنك، أبو ولد، أوريو، لوزين، فيمتو، تانج، باربيكان، نوفا، حليب المراعي،
  نادك، نيدو، البقرة الضاحكة، إندومي، كاتشب هاينز، تونة قودي، رز أبو كاس،
  نسكافيه ٣ في ١، شاي ربيع، ماغنوم، سكيتلز… (full list in items.json).
- Excluded: restaurant meals (→ restaurants-fast-food), desserts you plate
  (→ sweets-coffee); product mascots (removed: the rejected «هالشخصية لأي
  منتج؟»).
- Challenges: اقرأ خصمك، مين أقرب، القنبلة. لا تحرقها is not played here
  (owner, 2026-12-18): the board shows «غير متاح».
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: no health claims about sugar or additives; makers and flavours are
  pinned to a date. In «وش هالمنتج؟» the product name and logo are covered by
  the Gemini clean (D-013). In colour recall the answer is a hue, so the pack
  may show its name; a flavour named after a colour («Red», «Blue») never does.
