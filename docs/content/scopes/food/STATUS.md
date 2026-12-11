# Food World — STATUS

Coordinator file. Branch `feat/food-world` (from `origin/staging` `db0c8d27`). Nothing committed yet.

## Gate 1 — approved by Muath, 2026-12-10

Scopes (keys confirmed): `saudi-gulf-dishes`, `restaurants-fast-food`, `world-dishes`, `sweets-coffee`,
`arab-cuisine`, `snacks-baqala`.

Approved: every recommended angle in `ANGLES.md` and the six per-scope `ANGLES.md` files.
Not approved (left out): the ⚠️ doubtful angles — voice mimicry in Food, colour recall for restaurants and snacks.

His answers to «يحتاج معاذ»:

1. Overlap with `saudi-arabia/culture-heritage` and `world/peoples-cultures`: questions about the dish itself belong to Food only.
2. Dish image in «لا تحرقها»: at reveal only.
3. Same dish with a different card set: allowed when three or more cards differ.
4. Brands under regional boycott campaigns (McDonald's, Starbucks, KFC): **included**, shown neutrally. His words:
   «علامات عليها مقاطعه ماعلينا فيها صراحه، لان الموضوع مايخصنا». Read by the coordinator as "the boycott is not our
   concern, so no brand is excluded for it" — told back to him in those terms.
5. Saudi coffee: lives in `saudi-gulf-dishes`.
6. Calories: excluded entirely.
7. «لا تحرقها» with a بقالة product instead of a dish: accepted.
8. Yemeni dishes (سلتة، بنت الصحن): in `arab-cuisine`.
9. Scope keys: approved as they are.
10. Voice mimicry: left out.

Other owner decisions the same day:

- «لا تحرقها» is to be generatable by the Content Engine.
- The Food World already exists in production (created by Muath on 2026-12-09), without an image. Staging does not have it.

## Owner corrections, 2026-12-10 (after the first Data passes)

- **«لا تحرقها» ingredients come from common knowledge, not sourced recipes.** His words: «مو لازم نجيب مقادير
  دقيقه، يعني عادي مثلًا في البرقر نحط اشياء معروفه مثلًا خس خيار طماطم … عشان مانضطر نجيب وصفات بحقوق دقيقه».
  The three-source rule is dropped. A dish's correct cards are the ingredients people know it by; the distractors
  stay clearly wrong. The owner's review of the dish list is the approval.
- **Colour recall is in for مين أقرب** (it was left out at Gate 1): a supermarket product with its colour hidden,
  the colour of the chicken in a كبسة, the colour of a burger, and the like.

## State

| Piece | State |
|---|---|
| Families (`ANGLES.md` ×7) | done, approved at Gate 1 |
| Engine skeleton (World, six Scopes, manifest, aliases) | done, uncommitted |
| «لا تحرقها» generation in the engine | in progress (Engine) |
| Family catalogs for RYO / Closest / Bomb from the approved angles | in progress (Engine, after the above) |
| Data: dish records, images, sourced numbers | in progress (Data) |
| Staging DB: ChallengeType, World, board, Scopes | done 2026-12-10 — `la-tahriqha` ChallengeType (active), World `food` «عالم الأكل» (draft, id `6b1ac1d416c20e3228883520`), four-slot board, six Scopes (active). Readiness `limited`: no blockers, no content yet. Created through the Admin API. |
| Production DB | World exists as draft «عالم الأكل» with slug `world-1796835723444` (owner, 2026-12-09); no `la-tahriqha` ChallengeType, no board, no Scopes — owner's to approve at release |
| Trial batches | waiting on the owner's cost approval |

## يحتاج معاذ

- Add the current IP to the Atlas allow-list so staging can be provisioned.
- Approve the trial-batch cost once Engine reports the estimate.
- World banner and icon; the «لا تحرقها» player tutorial.
- Facts marked (يحتاج تحقق) in the scope files stay out of any batch until Data verifies them.
