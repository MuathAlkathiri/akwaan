import { createHash } from 'crypto';
import type {
  CanonicalFamily,
  CanonicalFamilyCatalog,
} from './canonical-family.types';
import type { EngineFact } from './engine-facts';
import { namesAnswer } from './fact-evidence';
import type { FactAsk, FactRecipe } from './fact-recipe';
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

const fill = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (hole, name: string) => values[name] ?? hole);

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

function numberEntry(fact: ValuedFact, ask: FactAsk) {
  const [from, to] = fact.names;
  const value = Number(fact.value);
  return {
    brief: `المسافة بين ${from} و${to} بخط مستقيم`,
    subject: [to, from],
    prompt: fill(ask.prompt, { from, to }),
    correctValue: value,
    slider: { ...sourcedNumberSlider(value, fact.key), unit: ask.unit },
  };
}

/**
 * Three wrong options, each the true answer of another fact of the same
 * question. One this fact's own pages name is left out: it may be right too.
 */
function choiceEntry(
  fact: ValuedFact,
  ask: FactAsk,
  others: readonly ValuedFact[],
) {
  const [name] = fact.names;
  const prompt = fill(ask.prompt, { name });
  const own = [prompt, ...fact.sources.map(({ quote }) => quote)].join('\n');
  const options = [String(fact.value)];
  const reasons: string[] = [];
  const ranked = others
    .map((other) => ({
      other,
      rank: createHash('sha256')
        .update(`${fact.key}|${other.valueKey}`)
        .digest('hex'),
    }))
    .sort((a, b) => (a.rank < b.rank ? -1 : 1));
  for (const { other } of ranked) {
    if (reasons.length === WRONG_OPTIONS) break;
    const value = String(other.value);
    if (
      other.valueKey === fact.valueKey ||
      isArabic(value) !== isArabic(fact.value) ||
      namesAnswer(own, { value, valueKey: other.valueKey }) ||
      nestedOptionPair([...options, value])
    )
      continue;
    options.push(value);
    reasons.push(fill(ask.reason ?? '', { name: other.names[0], value }));
  }
  if (reasons.length < WRONG_OPTIONS) return null;
  return { brief: `${prompt} ${fact.value}`, subject: [name], prompt, options, reasons };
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
          ? numberEntry(fact, ask)
          : choiceEntry(fact, ask, answers);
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
 * a model from memory. A family without a recipe is the same object.
 */
export function withFactBanks(
  catalog: CanonicalFamilyCatalog,
  facts: readonly EngineFact[],
): CanonicalFamilyCatalog {
  if (!catalog.families.some(({ factRecipe }) => factRecipe)) return catalog;
  return {
    ...catalog,
    families: catalog.families.map((family) => {
      const recipe = family.factRecipe;
      // One the owner paused for another reason stays paused.
      if (!recipe || (family.status === 'paused' && !recipe.opensWithFacts))
        return family;
      const bank = factEntries(family, facts);
      const {
        capacity: _capacity,
        pausedReason: _pausedReason,
        status: _status,
        ...rest
      } = family;
      if (!bank.length)
        return {
          ...rest,
          storeFed: true as const,
          status: 'paused' as const,
          pausedReason: NO_FACTS,
        };
      const asked = new Set(bank.map(({ variant }) => variant));
      return {
        ...rest,
        storeFed: true as const,
        status: 'active' as const,
        bank,
        // A template with no fact is not the model's to fill.
        variants: family.variants?.map((variant) =>
          asked.has(variant.key)
            ? variant
            : { ...variant, status: 'paused' as const },
        ),
      };
    }),
  };
}

