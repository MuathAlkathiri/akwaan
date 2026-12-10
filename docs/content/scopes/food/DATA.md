# DATA — food (Data role, 2026-12-10)

Data role. Read dates: all sources read 2026-12-10. Files: `content-sources/food/<scope>/`.
Scripts (workbench, git-ignored): `ai/workbench/scripts/food_dish_check.py`, `food_facts.py`, `food_build_numbers.py`.

**Honest summary.** This was a first pass, not a finished one. 14 dishes pass the three-source rule
(all four Scopes with dishes pass the engine validator: `usable` = records). Restaurants and snacks have
**no usable dish**: the brands' own pages block every automated client. The pools are small, so the families
need many repeats or few matches per account until a second pass.

## 1. Method (what "pass" means here)

For each dish: 3 to 4 sources (recipe sites + Wikipedia where it covers ingredients). A script reads each source's
ingredient list (JSON-LD recipe data) or article text and tests every candidate card:
- correct card: present in **every** source's ingredient list, and not marked optional;
- distractor: absent from **every** source's full text (ingredients, method, article);
- present in some but not all, or optional: goes to `neverCard`, never a card.
Then the engine's own card validator (`dishRecordProblems`) ran over every file: 14/14 usable.
Limits you should know: source sites are Wikipedia, 196flavors, RecipeTin Eats, Natasha's Kitchen, SBS, Jamie Oliver,
Taste of Home, QuirkyFoodster, ManusMenu, Cookpad (home cooks), a few others. They are mainstream recipe sites, not
a Saudi culinary authority. A distractor's "absence" is only as strong as those 3-4 sources.

## 2. «لا تحرقها» — dishes per Scope (`dishes.json`)

| Scope | Qualifying dishes | Status |
|---|---|---|
| saudi-gulf-dishes | **2**: بلاليط، كبسة دجاج (سليق removed in the 2026-12-10 audit) | partial (very small) |
| restaurants-fast-food | **0** | blocked |
| world-dishes | **5**: سلطة يونانية، غازباتشو، راتاتوي، رول كاليفورنيا، بيتزا مارغريتا | partial |
| sweets-coffee | **1**: تيراميسو | partial (very small) |
| arab-cuisine | **4**: كشري، تبولة، فتوش، بابا غنوج (شكشوكة removed in the audit) | partial (small) |
| snacks-baqala | **0** | blocked |

Total 12 (was 14 before the 2026-12-10 audit). The engine drew nothing from these before; the six seeded `pending` records are replaced
(restaurants and snacks seeds are left as Engine wrote them: `pending`, unusable).
Records list correct/distractor counts; the rotation pool is the number of correct (5-8) and distractors (4-8) per dish.

### Verdict on the worked examples in the ANGLES files

| Example | Verdict |
|---|---|
| بلاليط | **survives**. Correct: شعيرية، سكر، هيل، زعفران، بيض، ماء ورد. «سمن» demoted (butter in some). Families' distractors دبس تمر / جوز هند / نشا absent from all four sources: confirmed. |
| كبسة دجاج | **survives with changes**. «دجاج» cannot be a card (dish name). Exactly five correct: رز، هيل، لومي، قرفة، ورق غار. بصل وطماطم صاروا `neverCard` (Wikipedia: onions only optional, tomato only as side sauce). **Families' «قرنفل» fails** (absent from one recipe). **«زعفران» cannot be a distractor** (Wikipedia lists saffron as a kabsa spice). Distractors: سماق، زعتر، شعيرية، بطاطس، حمص حب. |
| سليق دجاج | **removed (audit 2026-12-10)**. Sources give 'ghee or butter' and 'chicken or other meat', so سمن and دجاج are alternatives, not always present; only رز، حليب، مرق remain (3 < 5). Moved to `bombOnly` in `saudi-gulf-dishes/dishes.json`. |
| بيق تيستي، كوارتر باوندر (Saudi menu) | **blocked**: mcdonalds.com (all countries) returns 403 to HTTP and headless. Not verifiable. |
| بيق ماك | **blocked** (same). Wikipedia alone is one source. |
| إندومي ميقورينق (Gulf sachets) | **blocked**: Open Food Facts search now needs an account; brand site not read. |
| بيكنك (wafer vs biscuit) | **blocked** (same). Unverified. |
| بيتزا مارغريتا | **survives**. **Families' distractor «أوريجانو» and «ثوم» are WRONG**: both appear in the Taste of Home margherita recipes. Replacements used: فطر، بيبروني، بصل، فلفل رومي. |
| رول كاليفورنيا | **survives**. سلمون/تونة are found in some sources so are not distractors; used جبن كريمي، جمبري، مانجو، بيض. |
| سلطة يونانية | **survives, one card changed**: «زيتون» **fails** (SBS's version has no olives); «أوريجانو» passes. Families' خبز محمص، بارميزان fine; فجل and خس appear in Wikipedia as additions (never cards). |
| تيراميسو | **survives** with exactly five correct: ماسكربوني، بيض، سكر، قهوة، بسكويت ليدي فنقرز. **كاكاو fails** (chocolate in two recipes). **Eggs: kept as correct** (eggs or yolks in all four sources, one says "egg yolks"; Families' worry about eggless Gulf versions is not in these sources — Engine's call). Alcohol (Marsala etc.) is in the sources and is never a card. |
| كشري | **survives**. Onion IS in all four sources (fried onion), so it is a correct card; حمص حب fails (missing in one) and goes to `neverCard`. |

### Bomb only (failed the rule)
world: غواكامولي (chilli/tomato not unanimous), تزازيكي (lemon, garlic optional), كابريزي (4 ingredients only), بيستو (Wikipedia lists walnut, parsley, almonds), أليو أوليو (parmesan/basil appear), سيفيتشي، موساكا، شوربة البصل الفرنسية. Gulf/arab: هريس (3 stable cards: wheat, meat, cinnamon), لقيمات (cardamom optional), مجدرة (3), مطبق/سمبوسة/ثريد/مندي/جريش/عصيدة (variable, or fewer than 3 usable sources found), حمص (no 5th card; Wikipedia/recipes differ), ملوخية (regional versions differ).

## 3. مين أقرب numbers

| Dataset | File | Status |
|---|---|---|
| Per-capita kg, GCC | `saudi-gulf-dishes/numbers-per-capita.json` | **ready** for poultry, beef, sheep-goat, fish (48 verified rows, 2023+2024); 180 more rows (rice, wheat, dates, milk, eggs, sugar, coffee, tea…) are `single` (FAOSTAT only) |
| Per-capita kg, Arab | `arab-cuisine/numbers-per-capita.json` | **ready** (72 verified); Iraq meat rows withheld (FAOSTAT vs OWID disagree: population denominator) |
| Per-capita kg, world | `world-dishes/numbers-per-capita.json` | **ready** (128 verified); China meat rows withheld (same reason); no pork rows |
| Big Mac index | `restaurants-fast-food/big-mac-index.json` | **partial**: the July 2026 Switzerland (7.30 CHF = US$9.04) and United States ($6.22) rows are now `verified` by a second outlet (CNBC Indonesia, JNS; both quote the Economist index published 2026-07-30). Saudi 19 SAR and every other row stay `single` (Economist GitHub only). TrendForce shows Saudi 5.07 USD for Q1 2026, close to but not the same release, not counted. Saudi 2004 (2.4 SAR) withheld as a data error. Conversion: dollar_price × 3.755, rounded; Switzerland → 34 SAR. |
| Founding / launch years | `restaurants-fast-food/dates-and-facts.json`, `sweets-coffee/…`, `snacks-baqala/…` | **partial**: 16 restaurant/launch years, 2 coffee, 3 snacks verified (en + ar Wikipedia confirm the year). 1 disputed, 18 single, 15 unverified (not read, rate limits or no match). Wikipedia en and ar are one publisher; independence is weak and is stated per record. |

**Wrong or changed vs the Families examples:** Albaik first Riyadh branch: Wikipedia + Arab News say 2018, one other source says 2017: `disputed`, exact year not usable. Albaik Mecca 1990, Medina 2001, Qassim 2015, Jizan 2016, Bahrain 2020, started 1974 in Jeddah: confirmed. Hardees/Subway/Domino's etc. years: not confirmed by both editions (single). The Families note "Big Tasty first released in Saudi Arabia" is **unverified**; Wikipedia gives Big N' Tasty 1997 (US).

## 4. اقرأ خصمك facts (priority 3)

**Mostly not done.** Ready: restaurant firsts above (Albaik cities and years, Herfy 1981 Riyadh, Kudu 16 April 1988 Riyadh, Shawarmer 1999 Riyadh: en+ar Wikipedia and press via web search agree), Starbucks/KFC/Pizza Hut etc. years, Nescafé 1938, Moka pot 1933, Snickers 1930, Twix 1967 (verified rows only). **Not collected** (blocked by time, not by sources): regional homes (مطازيز ← القصيم etc.), alternate names (مجبوس، ثريد/فتة), national dishes (منسف/كشري), name etymologies (موكا، تيراميسو، كابتشينو), product makers and origins (ڤيمتو، Bounty ← Mars 1951). Each is `partial`/`blocked` below.

## 5. Bomb entities (priority 4)

`<scope>/bomb-entities.json` — recognisable entities with spoken aliases (Arabic and English) and picture-ambiguity flags. Counts: saudi-gulf 19, restaurants 10, world 15, sweets-coffee 18, arab 19, snacks 14. This is a naming list from general knowledge, **not** fact-checked; no pictures fetched.

## 6. Per-angle status

| Scope | Angle (family) | Data | Status |
|---|---|---|---|
| all six | لا تحرقها `dish-ingredients` | `dishes.json` | saudi-gulf **partial (3)**; world **partial (5)**; sweets **partial (1)**; arab **partial (5)**; restaurants **blocked**; snacks **blocked** |
| saudi-gulf | القنبلة `food-photo` dish/sweet/ramadan | `bomb-entities.json` (19) | **ready** (names/aliases); pictures by media step; flag visual twins (كبسة/مندي/مضغوط، مطازيز/مرقوق، هريس/جريش) |
| saudi-gulf | اقرأ خصمك `dish-region` | `facts-dish-region.json`: 13 official regional dishes (Culinary Arts Commission, Jan 2024; Saudi Gazette + Saudipedia) + marqooq/Najd verified; 4 ar.wiki-only (مطازيز، عريكة، معصوب، سليق) single; 2 national (جريش، مقشوش) single | **partial: 14 usable, below 15-25**. Wrong example: حنيذ is Aseer officially, not تهامة (`disputed`); مطازيز is Qassim per ar.wiki but Qassim's official dish is كليجا |
| arab-cuisine | اقرأ خصمك `dish-alias` | `arab-cuisine/facts-dish-alias.json`: 5 pairs (كبسة، ثريد، سمبوسة، ورق عنب، كبة) | **partial: 0 usable**. All `single` (en and ar Wikipedia are one publisher). Dropped: harees=jareesh (Saudis treat them as separate dishes), Turkish=Greek coffee (ar page silent), other pairs not found on the page |
| saudi-gulf | مين أقرب `food-per-capita` | numbers file | **ready** |
| restaurants | القنبلة `which-chain` / `mascot` | `bomb-entities.json` (10) | **ready** (names); maker's meal pictures are the media step |
| restaurants | اقرأ خصمك `chain-history` | `dates-and-facts.json` | **partial**: Albaik, Herfy, Kudu, Shawarmer + chain years ready; Riyadh Albaik date disputed |
| restaurants | مين أقرب `big-mac-index` | `big-mac-index.json` | **partial** (single source) |
| restaurants | مين أقرب `order-position` (بين مطعمين) | years above | **ready** for items marked verified (Albaik 1974, Herfy 1981, Kudu 1988, Shawarmer 1999 = anchors) |
| world | القنبلة dish / country | `bomb-entities.json` (15) | **ready** |
| world | اقرأ خصمك `dish-roots`, `odd-dish-out` | none | **blocked**: origins not sourced twice (Paella Valencia, Caesar Tijuana, Ramen from Chinese noodle soup were read once on Wikipedia only) |
| world | مين أقرب `food-per-capita` | numbers file | **ready** |
| sweets-coffee | القنبلة sweet / tool | `bomb-entities.json` (18) | **ready** |
| sweets-coffee | اقرأ خصمك `name-story`, `coffee-build` | none | **blocked** (single-source quotes only in ANGLES) |
| sweets-coffee | مين أقرب `order-position` | Nescafé 1938 and Starbucks 1971 verified; Moka pot 1933 verified | **partial** (few anchors) |
| arab | القنبلة dish | `bomb-entities.json` (19) | **ready** |
| arab | اقرأ خصمك `national-dish`, `dish-alias` | none | **blocked** |
| arab | مين أقرب `food-per-capita` | numbers file (Jordan, Lebanon, Egypt, Morocco, Iraq-held…) | **ready** |
| snacks | القنبلة unwrapped / mascot | `bomb-entities.json` (14) | **ready** (names); label-embossed products flagged |
| snacks | اقرأ خصمك `product-origin`, `who-makes-it` | none | **blocked** |
| snacks | مين أقرب `order-position` (بين نزولين) | Snickers 1930, Twix 1967, Tang 1957 verified; KitKat 1935, Bounty 1951 single | **partial** |

## 7. What blocks what, and what would unblock it


- **McDonald's, Burger King, KFC, Albaik, Herfy official sites**: 403 / JS shells / Akamai bot check, also headless. Unblock: the owner supplies the official ingredient PDFs or screenshots (Saudi menus), or allows a manual read.
- **economist.com Big Mac page**: Cloudflare challenge. Unblock: second source by hand, or accept the GitHub repo alone (MIT, Economist-published).
- **Open Food Facts**: search now needs an account; brand sites (Mars, Nestlé, Cadbury) not read. Unblock: an OFF account or official product pages.
- **Disputed**: Albaik Riyadh 2017 vs 2018 (owner picks or the question avoids it).
- **Single-source or unread facts**: the 15 `unverified` and 18 `single` records stay out of questions.
- Engine note: the ANGLES' «بيق تيستي», «كوارتر باوندر»، «إندومي ميقورينق»، «بيكنك» need the owner-supplied official lists before they become records.


## 8. Second pass, 2026-12-10

- **Audit of the 13 verified dishes**: سليق and شكشوكة removed (see above). فتوش: نعناع، زيت زيتون، ليمون already in neverCard (Wikipedia's definition lists only pita, radishes, cucumber, tomato; sumac 'usually'). غازباتشو: بصل (garnish) and زيت زيتون demoted. The other ten were re-read sentence by sentence; no card is described as optional in a source. Weak point left: ratatouille, tabbouleh, greek-salad, shakshuka-style Wikipedia lines say 'typically/generally made with'; Engine may ask Muath whether that is strict enough.
- **Pool now**: saudi-gulf 2, sweets-coffee 1, world 5, arab 4, restaurants 0, snacks 0. Not extended: sweets and the Arabic-source retries (هريس، لقيمات، مطبق، سمبوسة، ثريد، مجدرة، ملوخية) were not reached; the Arabic Wikipedia API rate-limited repeatedly.
- **Not collected**: dish-roots, odd-dish-out, national-dish, name-story, coffee-build, product-origin, who-makes-it. Still blocked or empty. `food_facts.py` and `specs/fam_alias.py` are ready to run them when time allows.
- **Restaurants and snacks `dishes.json`**: still blocked (no ingredient list from the brand). Unchanged.