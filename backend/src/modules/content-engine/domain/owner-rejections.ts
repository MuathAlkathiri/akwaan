/**
 * What the owner turned down, as lessons for the next batch
 * (ENGINE-OWNER-FLOW §6). The reasons are the ones the owner's screen writes
 * (`frontend/.../reject-reasons.ts`): «ممل», «غامض» and «سهل» are all stored
 * as LOW_QUALITY with that bare word as the explanation; what the owner typed
 * beside it is the note.
 */
export const OWNER_TASTE_REASONS = ['ممل', 'غامض', 'سهل'] as const;
export type OwnerTasteReason = (typeof OWNER_TASTE_REASONS)[number];

export const MAX_OWNER_REJECTIONS_PER_FAMILY = 8;
export const MAX_REJECTIONS_OF_OTHER_FAMILIES = 3;
const MAX_LINE_CHARS = 160;

export interface OwnerRejection {
  familyKey: string;
  question: string;
  reason: OwnerTasteReason;
  /** What the owner typed beside the reason, in their own words. */
  note?: string;
}

export const isOwnerTasteReason = (value: unknown): value is OwnerTasteReason =>
  OWNER_TASTE_REASONS.some((reason) => reason === value);

/** One line, cut short: a question as the prompt shows it. */
export const shortLine = (value: string): string => {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > MAX_LINE_CHARS
    ? `${text.slice(0, MAX_LINE_CHARS)}…`
    : text;
};

const lineOf = ({ question, reason, note }: OwnerRejection): string => {
  const why = shortLine(note ?? '');
  return `  - ${shortLine(question)} — ${reason}${why ? `: ${why}` : ''}`;
};

/**
 * The prompt section, for the families this batch writes. Expects newest
 * first; keeps the newest eight of each family. `ofTheWorld` are rejections
 * from anywhere in the World and challenge: the newest three that belong to
 * other families are shown apart, as a lesson about taste.
 */
export function formatOwnerRejections(
  rejections: readonly OwnerRejection[] | undefined,
  familyKeys: ReadonlySet<string>,
  ofTheWorld: readonly OwnerRejection[] = [],
): string | undefined {
  const byFamily = new Map<string, string[]>();
  for (const rejection of rejections ?? []) {
    const { familyKey, question } = rejection;
    if (!shortLine(question) || !familyKeys.has(familyKey)) continue;
    const lines = byFamily.get(familyKey) ?? [];
    if (lines.length >= MAX_OWNER_REJECTIONS_PER_FAMILY) continue;
    byFamily.set(familyKey, [...lines, lineOf(rejection)]);
  }
  const others = ofTheWorld
    .filter(
      ({ familyKey, question }) =>
        shortLine(question) && !familyKeys.has(familyKey),
    )
    .slice(0, MAX_REJECTIONS_OF_OTHER_FAMILIES);
  const sections = [
    ...(byFamily.size
      ? [
          [
            '## رفضها صاحب اللعبة — لا تكتب مثلها',
            ...[...byFamily].flatMap(([familyKey, lines]) => [
              `family ${familyKey}:`,
              ...lines,
            ]),
          ].join('\n'),
        ]
      : []),
    ...(others.length
      ? [
          [
            '## ورفض هذي من أنواع ثانية في نفس التحدي — تجنّب عيبها',
            ...others.map(lineOf),
          ].join('\n'),
        ]
      : []),
  ];
  return sections.length ? sections.join('\n\n') : undefined;
}
