/**
 * A typical adult weight is an approximate value: «وزن الموظ حوالي 500 كجم»
 * and "adults weigh 380 to 720 kg" say the same thing. The reader of sources
 * (`FactEvidenceAssessorService`) was told that a different number contradicts
 * a claim, so a typical weight met by a range could be called wrong.
 *
 * What is decided here is only that a weight found in a source is no
 * disagreement. Support still needs the reader to say so.
 */

/** How far outside a source's range a typical weight may fall. */
export const TYPICAL_WEIGHT_TOLERANCE = 0.25;

/** The weight claim as the engine writes it (`qassaAtharFactualClaims`). */
export const isTypicalWeightClaim = (claim: string): boolean =>
  /^وزن .+ البالغ النموذجي حوالي /.test(claim.trim());

const KG_OF_UNIT: Readonly<Record<string, number>> = Object.fromEntries(
  (
    [
      [
        1,
        'kg kgs kilo kilos kilogram kilograms kilogramme kilogrammes كجم كغم كغ كلغ كيلو كيلوغرام كيلوجرام كيلوغراما كيلوجراما',
      ],
      [0.4536, 'lb lbs pound pounds رطل رطلا'],
      [1000, 't ton tons tonne tonnes طن طنا'],
      [0.02835, 'oz ounce ounces'],
      [0.001, 'g gram grams gramme grammes جرام غرام جراما غراما جم غم'],
    ] as const
  ).flatMap(([kg, units]) => units.split(' ').map((unit) => [unit, kg])),
);
const kgOf = (unit: string | undefined): number | null =>
  (unit && KG_OF_UNIT[unit]) || null;

const NUMBER = '(\\d+(?:\\.\\d+)?)';
// Only a word that is a unit: «380 to 720 kg» has no unit called "to".
const UNIT = `(${Object.keys(KG_OF_UNIT).join('|')})(?![a-z\\u0621-\\u064A])`;
const WEIGHT = new RegExp(
  `${NUMBER}\\s*(?:${UNIT})?(?:\\s*(?:-|–|—|to|and|or|إلى|الى|حتى|و)\\s*${NUMBER}\\s*(?:${UNIT})?)?`,
  'g',
);

/** Every weight a text states, as a range in kilograms. */
export function weightsIn(text: string): Array<{ low: number; high: number }> {
  const plain = text
    .toLowerCase()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[\u064B-\u065F\u0640]/g, '')
    .replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1')
    .replace(/٫/g, '.');
  const found: Array<{ low: number; high: number }> = [];
  for (const [, first, firstUnit, second, secondUnit] of plain.matchAll(
    WEIGHT,
  )) {
    const own = kgOf(firstUnit);
    const last = kgOf(secondUnit);
    if (second !== undefined && last !== null) {
      const low = Number(first) * (own ?? last);
      const high = Number(second) * last;
      found.push({ low: Math.min(low, high), high: Math.max(low, high) });
    } else if (own !== null) {
      found.push({ low: Number(first) * own, high: Number(first) * own });
    }
  }
  return found;
}

/** Whether a source's words state a weight this typical one agrees with. */
export const statesNearWeight = (text: string, kg: number): boolean =>
  weightsIn(text).some(
    ({ low, high }) =>
      kg >= low * (1 - TYPICAL_WEIGHT_TOLERANCE) &&
      kg <= high * (1 + TYPICAL_WEIGHT_TOLERANCE),
  );
