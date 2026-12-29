import { createHash } from 'crypto';
import type {
  CanonicalFamily,
  CanonicalFamilyCatalog,
} from './canonical-family.types';
import { COMPUTED_WRONG, computedTags } from './computed-facts';
import type { EngineFact } from './engine-facts';
import { countryOf } from './country-names';
import { namesAnswer } from './fact-evidence';
import { type EarlyStop, earlyStopReason } from './early-stop';
import type { FactAsk, FactDataset, FactRecipe } from './fact-recipe';
import {
  nestedOptionPair,
  parseFamilyBank,
  type FamilyBankEntry,
} from './family-bank';
import { sourcedNumberSlider } from './sourced-numbers';

/**
 * Stored facts as the fixed items of their family (`family-bank.ts`). The
 * code writes every word around a fact from the recipe, so a batch of them
 * needs no model, and an entry is `once`: a question asked is never asked
 * again.
 */

const WRONG_OPTIONS = 3;
const NO_FACTS = 'ما فيه حقائق مؤكدة جاهزة لها. شغّل جمع الحقائق أول.';

type ValuedFact = EngineFact & { value: string | number; valueKey: string };

/** «تحدي {name}» for a name that already starts with «تحدي» says it once. */
const fill = (template: string, values: Record<string, string>): string =>
  template.replace(
    /(\S+ )?\{(\w+)\}/g,
    (hole, before: string | undefined, name: string) => {
      const value = values[name];
      if (value === undefined) return hole;
      return before && !value.startsWith(before) ? before + value : value;
    },
  );

/** The question a fact is written for: its template's, and its form's. */
const askOf = (recipe: FactRecipe, fact: EngineFact): FactAsk | undefined =>
  recipe.asks.find(
    (ask) =>
      ask.variant === fact.variant &&
      (!ask.forms || ask.forms.includes(fact.form ?? '')),
  );

const isArabic = (value: unknown): boolean =>
  /\p{Script=Arabic}/u.test(String(value));

const readingsOf = (fact: EngineFact) =>
  fact.sources.map(({ name, url, quote }) => ({
    source: name,
    // A bank reading links to https only.
    ...(url.startsWith('https://') ? { url } : {}),
    quote,
  }));

function numberEntry(fact: ValuedFact, ask: FactAsk, dataset?: FactDataset) {
  const [from, to] = fact.names;
  const value = Number(fact.value);
  const prompt = fill(ask.prompt, { from, to });
  return {
    ...(dataset === 'planet-weights'
      ? { brief: `${prompt} ${value}`, subject: [to] }
      : {
          brief: `المسافة بين ${from} و${to} بخط مستقيم`,
          subject: [to, from],
        }),
    prompt,
    correctValue: value,
    slider: { ...sourcedNumberSlider(value, fact.key), unit: ask.unit },
  };
}

interface WrongOne {
  value: string;
  valueKey: string;
  reason: string;
}

/**
 * What may stand beside a true answer, in the order it is tried. A country has
 * believable neighbours: a sports brand is guessed from Germany or Italy, not
 * from Kuwait, so only the answer's own group is offered, the countries other
 * facts prove first.
 */
function wrongOnes(
  fact: ValuedFact,
  ask: FactAsk,
  others: readonly ValuedFact[],
  dataset?: FactDataset,
): WrongOne[] {
  const computed = dataset && COMPUTED_WRONG[dataset]?.(fact.key);
  if (computed) return computed.map((one) => ({ ...one, valueKey: one.value }));
  const shuffled = (ones: readonly WrongOne[]) =>
    ones
      .map((one) => ({
        one,
        rank: createHash('sha256')
          .update(`${fact.key}|${one.valueKey}`)
          .digest('hex'),
      }))
      .sort((a, b) => (a.rank < b.rank ? -1 : 1))
      .map(({ one }) => one);
  const proved = shuffled(
    others.map((other) => ({
      value: String(other.value),
      valueKey: other.valueKey,
      reason: fill(ask.reason ?? '', {
        name: other.names[0],
        value: String(other.value),
      }),
    })),
  );
  if (!ask.near) return proved;
  const listed = (
    ask.near.find((group) => group.includes(String(fact.value))) ?? ask.near[0]
  ).map((value) => ({
    value,
    valueKey: countryOf(value)!,
    reason: fill(ask.nearReason!, { value }),
  }));
  return [
    ...proved.filter((one) =>
      listed.some(({ valueKey }) => valueKey === one.valueKey),
    ),
    ...shuffled(
      listed.filter(
        (one) => !proved.some(({ valueKey }) => valueKey === one.valueKey),
      ),
    ),
  ];
}

/**
 * Three wrong options, each the true answer of another fact of the same
 * question, or a country of the recipe's own list. One this fact's own pages name is left out: it may be right too.
 */
function choiceEntry(
  fact: ValuedFact,
  ask: FactAsk,
  others: readonly ValuedFact[],
  dataset?: FactDataset,
) {
  const [name] = fact.names;
  const prompt = fill(ask.prompt, { name });
  const own = [prompt, ...fact.sources.map(({ quote }) => quote)].join('\n');
  const options = [String(fact.value)];
  const reasons: string[] = [];
  for (const { value, valueKey, reason } of wrongOnes(
    fact,
    ask,
    others,
    dataset,
  )) {
    if (reasons.length === WRONG_OPTIONS) break;
    if (
      valueKey === fact.valueKey ||
      isArabic(value) !== isArabic(fact.value) ||
      namesAnswer(own, { value, valueKey }) ||
      nestedOptionPair([...options, value])
    )
      continue;
    options.push(value);
    reasons.push(reason);
  }
  if (reasons.length < WRONG_OPTIONS) return null;
  return {
    brief: `${prompt} ${fact.value}`,
    subject: [name],
    prompt,
    options,
    reasons,
  };
}

const written = new WeakMap<
  readonly EngineFact[],
  Map<string, FamilyBankEntry[]>
>();

/** The questions a family's askable facts make. `facts` is one Scope's. */
export function factEntries(
  family: Pick<
    CanonicalFamily,
    'familyKey' | 'answerModes' | 'variants' | 'factRecipe'
  >,
  facts: readonly EngineFact[],
): FamilyBankEntry[] {
  const recipe = family.factRecipe;
  if (!recipe) return [];
  // A catalog is read many times for one batch; the facts change once a minute.
  const held = written.get(facts) ?? new Map<string, FamilyBankEntry[]>();
  written.set(facts, held);
  const heldKey = `${family.familyKey}|${JSON.stringify(recipe.asks)}`;
  const kept = held.get(heldKey);
  if (kept) return kept;

  const variantKeys = (family.variants ?? []).map(({ key }) => key);
  const byAsk = new Map<FactAsk, ValuedFact[]>();
  for (const fact of facts) {
    const ask = askOf(recipe, fact);
    if (
      fact.familyKey !== family.familyKey ||
      !ask ||
      fact.value === null ||
      fact.valueKey === null
    )
      continue;
    byAsk.set(ask, [...(byAsk.get(ask) ?? []), fact as ValuedFact]);
  }
  const entries = [...byAsk].flatMap(([ask, group]) => {
    // Each answer once, so a common one is no likelier to be a wrong option.
    const answers = [
      ...new Map(group.map((fact) => [fact.valueKey, fact])).values(),
    ];
    return group.flatMap((fact) => {
      const entry =
        ask.value === 'number'
          ? numberEntry(fact, ask, recipe.dataset)
          : choiceEntry(fact, ask, answers, recipe.dataset);
      const tags = computedTags(recipe.dataset, fact.key);
      if (!entry) return [];
      // The catalog's own rules decide, one fact at a time: one that breaks
      // them is left out, and the family stays open.
      const parsed = parseFamilyBank(
        [
          {
            ...entry,
            key: fact.key,
            variant: ask.variant,
            difficulty: fact.difficulty,
            readings: readingsOf(fact),
            ...(tags ? { tags } : {}),
          },
        ],
        { answerModes: family.answerModes, variantKeys },
      );
      return 'error' in parsed
        ? []
        : // The engine's to say, not a catalog's: the parser drops it.
          parsed.entries.map((one) => ({ ...one, once: true }));
    });
  });
  held.set(heldKey, entries);
  return entries;
}

/**
 * The catalog with its store-fed families' banks. A family with a recipe asks
 * stored facts and nothing else: with none it is closed, and never written by
 * a model from memory. One the owner turned down early (`stops`, by family) is
 * closed too. A family without a recipe is the same object.
 */
export function withFactBanks(
  catalog: CanonicalFamilyCatalog,
  facts: readonly EngineFact[],
  stops: ReadonlyMap<string, EarlyStop> = new Map(),
): CanonicalFamilyCatalog {
  if (!catalog.families.some(({ factRecipe }) => factRecipe)) return catalog;
  return {
    ...catalog,
    families: catalog.families.map((family) => {
      const recipe = family.factRecipe;
      // One the owner paused for another reason stays paused.
      if (!recipe || (family.status === 'paused' && !recipe.opensWithFacts))
        return family;
      const stopped = stops.get(family.familyKey);
      const bank = stopped ? [] : factEntries(family, facts);
      if (!bank.length)
        return {
          ...family,
          capacity: undefined,
          storeFed: true as const,
          status: 'paused' as const,
          pausedReason: stopped ? earlyStopReason(stopped) : NO_FACTS,
        };
      const asked = new Set(bank.map(({ variant }) => variant));
      const opened = new Set(
        recipe.asks
          .filter((ask) => ask.opensWithFacts)
          .map(({ variant }) => variant),
      );
      return {
        ...family,
        capacity: undefined,
        pausedReason: undefined,
        storeFed: true as const,
        status: 'active' as const,
        bank,
        // A template with no fact is not the model's to fill.
        variants: family.variants?.map((variant) =>
          asked.has(variant.key)
            ? opened.has(variant.key)
              ? {
                  ...variant,
                  status: 'active' as const,
                  pausedReason: undefined,
                }
              : variant
            : { ...variant, status: 'paused' as const },
        ),
      };
    }),
  };
}
