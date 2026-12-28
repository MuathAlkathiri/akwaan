import { airportDistanceFacts, OUR_AIRPORTS_SOURCE } from './airport-distances';
import type { EngineFact } from './engine-facts';
import type { FactDataset, FactRecipe } from './fact-recipe';

type Computed = Pick<
  EngineFact,
  'key' | 'names' | 'value' | 'difficulty' | 'sources'
>;

const DATASETS: Record<FactDataset, (now: Date) => Computed[]> = {
  'airport-distances': (now) =>
    airportDistanceFacts().map(({ key, from, to, km, difficulty, quote }) => ({
      key,
      names: [from, to],
      value: km,
      difficulty,
      sources: [
        {
          name: OUR_AIRPORTS_SOURCE.name,
          url: OUR_AIRPORTS_SOURCE.url,
          quote,
          readAt: now,
        },
      ],
    })),
};

/** The facts of a `computed` recipe: the code's own maths, confirmed as it is. */
export function computedFacts(
  recipe: FactRecipe,
  at: Pick<EngineFact, 'worldKey' | 'scopeKey' | 'familyKey'> & { now: Date },
): EngineFact[] {
  const { now, ...home } = at;
  if (!recipe.dataset) return [];
  return DATASETS[recipe.dataset](now).map((fact) => ({
    ...home,
    kind: 'computed',
    variant: recipe.asks[0].variant,
    aliases: [],
    form: null,
    valueKey: String(fact.value),
    year: null,
    month: null,
    saudi: [],
    status: 'confirmed',
    reason: null,
    checkedAt: now,
    recheckAt: null,
    ...fact,
  }));
}
