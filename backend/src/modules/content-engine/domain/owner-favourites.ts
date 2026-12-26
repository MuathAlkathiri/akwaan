import { shortLine } from './owner-rejections';

/**
 * What the owner loved, as examples for the next batch: the good side of
 * `owner-rejections`. A favourite is a question the owner marked «عجبني»;
 * a plain approval is only shown, more weakly, for a family with none.
 */
export const MAX_FAVOURITES_PER_FAMILY = 5;
export const MAX_FAVOURITES_OF_OTHER_FAMILIES = 3;
export const MAX_APPROVALS_PER_FAMILY = 3;

export interface OwnerExample {
  familyKey: string;
  question: string;
}

export interface OwnerExamples {
  /** Newest first, of any family of the World and challenge. */
  favourites: readonly OwnerExample[];
  /** Newest first. */
  approvals: readonly OwnerExample[];
}

/** The first `each` questions of every family, and `total` in all. */
const firstOf = (
  examples: readonly OwnerExample[],
  each: number,
  total = Infinity,
): Map<string, string[]> => {
  const byFamily = new Map<string, string[]>();
  let kept = 0;
  for (const { familyKey, question } of examples) {
    const text = shortLine(question);
    const lines = byFamily.get(familyKey) ?? [];
    if (!text || lines.length >= each || kept >= total) continue;
    byFamily.set(familyKey, [...lines, `  - ${text}`]);
    kept += 1;
  }
  return byFamily;
};

const section = (
  heading: string,
  byFamily: ReadonlyMap<string, readonly string[]>,
): string[] =>
  byFamily.size
    ? [
        [
          heading,
          ...[...byFamily].flatMap(([familyKey, lines]) => [
            `family ${familyKey}:`,
            ...lines,
          ]),
        ].join('\n'),
      ]
    : [];

/** The prompt section, for the families this batch writes. */
export function formatOwnerExamples(
  examples: OwnerExamples | undefined,
  familyKeys: ReadonlySet<string>,
): string | undefined {
  const favourites = examples?.favourites ?? [];
  const own = firstOf(
    favourites.filter(({ familyKey }) => familyKeys.has(familyKey)),
    MAX_FAVOURITES_PER_FAMILY,
  );
  const others = firstOf(
    favourites.filter(({ familyKey }) => !familyKeys.has(familyKey)),
    MAX_FAVOURITES_OF_OTHER_FAMILIES,
    MAX_FAVOURITES_OF_OTHER_FAMILIES,
  );
  const approvals = firstOf(
    (examples?.approvals ?? []).filter(
      ({ familyKey }) => familyKeys.has(familyKey) && !own.has(familyKey),
    ),
    MAX_APPROVALS_PER_FAMILY,
  );
  const sections = [
    ...section(
      '## أعجبت صاحب اللعبة: خذ روحها ولا تكررها',
      new Map([...own, ...others]),
    ),
    ...section('## قبلها صاحب اللعبة', approvals),
  ];
  return sections.length ? sections.join('\n\n') : undefined;
}
