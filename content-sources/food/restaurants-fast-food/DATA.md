# «من المنيو» — sourced data (restaurants-fast-food)

32 questions, checked on 2026-12-22. Each row is the `bank` of its family in `KNOWLEDGE.md`, word for word, so the engine copies it and writes nothing.

| File | Family | Challenge | Rows | Templates |
|---|---|---|---|---|
| `menu-inside.json` | من المنيو: وش فيه؟ | اقرأ خصمك | 19 | `not-in-it` 7, `whats-inside` 7, `what-is-it` 5 |
| `menu-count.json` | من المنيو: كم فيه؟ | مين أقرب | 13 | `how-many` 13 |

## How a row is proved

- **The chain's own Saudi menu settles what is on it.** One official page is enough for that; anything else needs a second, independent source.
- **Wrong options were searched for on the whole menu page**, not only beside the item, by a reviewer who did not write the questions.
- **`checkedOn` is the day the menu was read.** Menus change: read the page again before adding rows about the same chain.
- `difficulty` is a judgement.
- **McDonald's** refuses automated access, so its quotes were read in search results of its Saudi site, not on the pages.
- **Dunkin'** shows part of its menu until a branch is chosen; its muffin group looked complete.
- **Baskin-Robbins** has one site for the region, Saudi Arabia included; it says «approx. 30 scoops», so the question says «تقريبًا».

## Withheld

- **Boston Cream filling (Dunkin')**: The Saudi menu does not describe it, and delivery listings say Bavarian cream while other sources say custard.
- **Nuts in Pralines 'n Cream (Baskin-Robbins)**: Pecan is confirmed for the US and the UAE only; no readable Saudi page.
- **Whopper cooked over flame (Burger King)**: The only Saudi source found is one press release from 2012.
- **What is not in Super Herfy**: The 2025 menu shows no pickles; the July 2026 menu lists them.
- **Meat of the Herfy Tower burger**: No longer on the July 2026 menu.
- **Karak at Dunkin'**: The readable page is only part of the drinks menu, so the wrong options could not be ruled out.
- **What is left for you to do in the Burgerizzr BBQ box**: The answer is in the question, and lighting the coals is also a fair answer.
- **KFC, Popeyes, Domino's, Pizza Hut, Little Caesars, Hardee's, Subway, Kudu, Al Tazaj, Krispy Kreme and others**: No readable official Saudi menu: the site blocks automated access, needs an app, or lists no details.
- **Double Arabo pieces (Shawarmer)**: True (12), but the same question as Al Azeima with one word changed.
- **KFC bucket sizes**: Third-party menus disagree.
- **Largest McNuggets box**: The Saudi pages differ by city (9 or 12).

## Slider

One range for every count, 1–40, so its ends never hint at an answer. The unit is always singular: a plural would hint at a number from 3 to 10.
