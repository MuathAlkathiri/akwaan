import { airportDistanceFacts, OUR_AIRPORTS_SOURCE } from './airport-distances';
import { airportRoutes, wrongTrips } from './airport-routes';
import {
  callingCodeFacts,
  CALLING_CODES_SOURCE,
  wrongCallers,
} from './calling-codes';
import type { EngineFact } from './engine-facts';
import type { FactDataset, FactRecipe } from './fact-recipe';
import { planetWeights, PLANET_GRAVITY_SOURCE } from './planet-weights';

type Computed = Pick<
  EngineFact,
  'key' | 'names' | 'value' | 'difficulty' | 'sources'
> &
  // Its template, when the family has more than one.
  Partial<Pick<EngineFact, 'variant' | 'valueKey'>>;

const from = (
  { name, url }: { name: string; url: string },
  quote: string,
  readAt: Date,
) => [{ name, url, quote, readAt }];

const DATASETS: Record<FactDataset, (now: Date) => Computed[]> = {
  'airport-distances': (now) =>
    airportDistanceFacts().map(
      ({ key, from: a, to: b, km, difficulty, quote }) => ({
        key,
        names: [a, b],
        value: km,
        difficulty,
        sources: from(OUR_AIRPORTS_SOURCE, quote, now),
      }),
    ),
  'airport-routes': (now) =>
    airportRoutes().map(({ key, codes, trip, difficulty, quote }, at) => ({
      key,
      variant: at % 2 ? 'trip' : 'ticket',
      names: [codes],
      value: trip,
      valueKey: key,
      difficulty,
      sources: from(OUR_AIRPORTS_SOURCE, quote, now),
    })),
  'calling-codes': (now) =>
    callingCodeFacts().map(({ name, quote, ...fact }) => ({
      ...fact,
      names: [name],
      sources: from(CALLING_CODES_SOURCE, quote, now),
    })),
  'planet-weights': (now) =>
    planetWeights().map(
      ({ key, variant, kilos, body, value, difficulty, quote }) => ({
        key,
        variant,
        names: [String(kilos), body],
        value,
        difficulty,
        sources: from(PLANET_GRAVITY_SOURCE, quote, now),
      }),
    ),
};

/** The wrong options of a computed choice: the code's too, never a model's. */
export const COMPUTED_WRONG: Partial<
  Record<FactDataset, (key: string) => { value: string; reason: string }[]>
> = {
  'airport-routes': wrongTrips,
  'calling-codes': wrongCallers,
};

/** What two questions of one subject share, so one match never holds both. */
export const computedTags = (
  dataset: FactDataset | undefined,
  key: string,
): string[] | undefined =>
  dataset === 'calling-codes' || dataset === 'planet-weights'
    ? [`${dataset}:${key.split('-')[0]}`]
    : undefined;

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
