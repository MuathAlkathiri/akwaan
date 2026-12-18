# Scope: سفرة البيت (saudi-gulf-dishes)

Food redesign (owner, 2026-12-18): `docs/content/scopes/food/REDESIGN-2026-12-18.md`
supersedes the Gate 1 lists (2026-12-10) where they differ. The Scope key is
kept; only the player-facing name changed. Items are the clarity-tested list in
`content-sources/food/saudi-gulf-dishes/items.json`; family catalog in `KNOWLEDGE.md`.
Clarity test: shown its picture for three seconds, at least 7 of 10 Saudis aged
18–35 recognise it, or it is out. Dish questions (name, ingredients, picture)
belong to the Food World only; calories are excluded entirely.

- `scopeId`: `food.saudi-gulf-dishes`
- `worldId`: `food`
- Player-facing name: «سفرة البيت» (was «أكلات سعودية وخليجية»).
- Boundary: Saudi everyday home food; the Levantine and Egyptian dishes common
  on Saudi tables; Ramadan and Eid food. It absorbs the clear dishes of the
  retired `arab-cuisine` and the proposed «رمضان والمناسبات».
- Included: كبسة، مندي، مضغوط، مظبي، رز بخاري، مفطح، جريش، قرصان، مرقوق،
  مطازيز، هريس، سليق، معصوب، مطبق، تميس، عريكة، حنيذ، كبدة، صالونة، كليجا،
  بلاليط؛ سمبوسة، شوربة حب، ثريد، فول، شوربة عدس؛ حمص، فلافل، متبل، تبولة،
  فتوش، ورق عنب، كبة، مقلوبة، منسف، محشي كوسا، مسخن، فتة حمص، شيش طاووق،
  كباب، شكشوكة، مناقيش زعتر؛ ملوخية، كشري، مسقعة، مكرونة بشاميل.
- Excluded: dishes most Saudis would not name from a picture (سلتة، بنت
  الصحن); chains (→ restaurants-fast-food); world dishes such as biryani
  (→ world-dishes); sweets and coffee, لقيمات and Saudi coffee included
  (→ sweets-coffee); packaged products (→ snacks-baqala).
- Challenges: لا تحرقها، اقرأ خصمك، مين أقرب، القنبلة.
- `excludedChallengeTypeIds`: []
- Pattern exclusions: none.
- Safety: a region is named only as the dish the Culinary Arts Commission
  designated for it, or «يرتبط تقليديًا بـ»; no "which region cooks it
  better"; no origin question for kabsa, mandi, hummus, falafel, tabbouleh,
  shawarma or maqluba (disputed, some political).
