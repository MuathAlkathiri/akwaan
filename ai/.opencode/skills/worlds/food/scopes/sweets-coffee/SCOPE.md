# Scope: حلا وقهوة (sweets-coffee)

Food redesign (owner, 2026-12-18): `docs/content/scopes/food/REDESIGN-2026-12-18.md`
supersedes the Gate 1 lists (2026-12-10) where they differ. The Scope key is
kept; only the player-facing name changed. Items are the clarity-tested list in
`content-sources/food/sweets-coffee/items.json`; family catalog in `KNOWLEDGE.md`.
Clarity test: shown its picture for three seconds, at least 7 of 10 Saudis aged
18–35 recognise it, or it is out. Dish questions (name, ingredients, picture)
belong to the Food World only; calories are excluded entirely.

- `scopeId`: `food.sweets-coffee`
- `worldId`: `food`
- Player-facing name: «حلا وقهوة» (was «حلويات وقهوة»).
- Boundary: sweets and café drinks common in Saudi Arabia, Saudi and Gulf
  sweets and Saudi coffee included, the coffee tools people know, and the
  café chains operating in Saudi Arabia (owner, 2026-12-21: «الكافيهات تنسأل
  في الحلا والقهوه»).
- Included: كنافة، بسبوسة، أم علي، بقلاوة، قطايف، معمول، مهلبية، رز بحليب،
  لقيمات، كيكة زعفران، سان سباستيان، تشيز كيك، تيراميسو، كيكة الحليب، كيكة
  العسل، ريد فيلفت، كريم كراميل، براونيز، كوكيز، دونات، كرواسون، بان كيك،
  وافل، سينامون رول؛ قهوة سعودية، دلة، سبانش لاتيه، V60، شاي كرك، كابتشينو،
  لاتيه، فلات وايت، إسبريسو، موكا، ماتشا لاتيه، هوت شوكلت؛ café chains:
  ستاربكس، تيم هورتنز، بارنز، هاف مليون، د. كيف.
- Excluded: chocolate bars and packaged sweets (→ snacks-baqala); restaurant
  chains and the doughnut, ice-cream and cinnamon-roll shops (دانكن، كرسبي
  كريم، باسكن روبنز، سينابون → restaurants-fast-food). A café is never asked
  by its bare logo or its name sign.
- Menu questions («من المنيو», owner, 2026-12-22): permanent items on the
  café's own Saudi menu, asked with the café named; sourced in
  `menu-inside.json` beside `items.json`.
- Challenges: اقرأ خصمك، مين أقرب، القنبلة. لا تحرقها is not played here
  (owner, 2026-12-18): the board shows «غير متاح». مين أقرب «كم عمره؟»
  stays paused for thin data; the other مين أقرب families are active.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: no caffeine or health claims; no origin question for baklava,
  kunafa, pavlova or crème brûlée.
