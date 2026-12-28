# Engine search recipes, stage 1: implementation plan

**Goal:** the engine finds and checks facts itself, keeps them in one store, and writes questions from that store with no model call.

**Spec:** `docs/superpowers/specs/2026-12-28-engine-search-recipes-design.md` (completes `2026-12-19-engine-self-growing-facts-design.md`). Approved to build by the owner, 2026-12-28.

**Architecture:** a family in the catalog may carry a `factRecipe`. A collection job, separate from generation, follows the recipe and writes `engine_facts`. `withFactBanks` turns the confirmed facts into `FamilyBankEntry` rows at the place where the song library already does the same (`AuthoringContextService`), so `planFamilyBank` and Bank-Direct write the questions as they do today.

## Global constraints

- Everything is behind `ENGINE_FACT_STORE_ENABLED`, off by default. Off, every family behaves as before.
- Automatic top-up is behind a second key, `ENGINE_FACT_TOPUP_ENABLED`, also off.
- A family without a `factRecipe` is untouched, switch on or off.
- Money: the existing ledger and monthly cap, stage `harvest`, and a cap per collection job. Ledger micros are SAR.
- No paid call in tests: fakes and recorded fixtures only.
- Israel is never mentioned; «الفضاء», never the short spelling.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Which facts does a batch read? | The live store, as the song library does | A stopped fact must not be asked by a batch already waiting |
| A new family with no facts yet | Listed `paused` in the file with `opensWithFacts` | Switch off, the model can never write it from memory |
| `trend-story` | Stays `active` in the file | Switch off it must work as today; switch on it asks stored facts only |
| Airport data | A typed data file in the code | The production image does not carry `content-sources/kashkool` |
| A search with no price in `ENGINE_MODEL_PRICING` | The job refuses to start | Same fail-closed rule as every model |

## Review focus

1. A page that tells the model to accept a fact: the sentence must be on the page and the value in it, and a second site must agree.
2. A search result that leads to an internal address, directly, by DNS or by redirect: refused.
3. Two sites that copied one text: one source.
4. A wrong option that is also right: a value named in the fact's own sources is never a wrong option.
5. A family whose facts are all used: the batch is refused, in a manual batch too.

## Tasks

### 1. Recipe and rules (pure code)
- Create `domain/fact-recipe.ts` (`FactRecipe`, `parseFactRecipe`), `domain/engine-facts.ts` (record, key, status), `domain/fact-evidence.ts` (literal sentence, independence, Saudi evidence, `judgeFact`).
- Modify `canonical-family.types.ts` and `canonical-families.ts`: optional `factRecipe`, in the digest only when set.
- Tests: a malformed recipe refuses the catalog; a catalog without one keeps its digest; status is `confirmed`, `single-source`, `disputed` or `stopped` for the right reason.

### 2. Computed facts
- Create `domain/famous-airports.data.ts` (OurAirports, public domain) and `domain/airport-distances.ts`.
- Tests: RUH–JFK 10480, RUH–JED 852, RUH–LHR 4941 and RUH–HND 8688, each within 1 km; no Israeli airport.

### 3. Facts become bank entries
- Create `domain/fact-bank.ts` (`factEntries`, `withFactBanks`); modify `familyCapacity` for a store-fed family; pass `roomLeft` to manual batches of store-fed families.
- Tests: entries pass the catalog's own rules, are `once`, and go through the generator and the screen with no model call; room equals unused confirmed facts.

### 4. Store and feed
- Create `schemas/engine-fact.schema.ts`, `schemas/engine-fact-run.schema.ts`, `application/fact-feed.service.ts`; wire into `AuthoringContextService`.

### 5. Search and page reading
- Modify `serper-search-cache.ts`: `country` and `language`, in the cache key only when given.
- Create `domain/page-text.ts` (HTML to text) and `infrastructure/safe-page.reader.ts` on the existing guarded transport.
- Tests: internal address, redirect to one, DNS to one, size, time, robots, challenge page.

### 6. Collection job
- Create `application/fact-extractor.service.ts` (the one priced model call), `application/fact-harvest.service.ts`, `application/fact-topup.sweeper.ts`, and an Admin controller to start, view and stop. Modify `EngineBudgetService.reserve` to take a smaller job cap.
- Tests with recorded pages: a brand, a trend, a trend with global coverage only, an unclear trend, a job that reaches its cap, sources that run out.

### 7. Three families and the trends correction
- `airport-distance` (aviation), `brand-country` (brands), a recipe on `trend-story`; correct the weak-territory line in trends. Update `kashkool-world-registration.spec.ts`.

### 8. Verify and open the PR
- Targeted jest, typecheck, eslint on changed files; PR to `staging`; read `Report`.

## Not in this stage
The three paid tests, the other approved families, «stop the family after 5 of the first 10 rejected», and returning a fact whose question was rejected for its wording only.
