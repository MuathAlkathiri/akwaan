/**
 * What the owner turned down, as lessons for the next batch
 * (ENGINE-OWNER-FLOW §6). The reasons are the ones the owner's screen writes
 * (`frontend/.../reject-reasons.ts`): «ممل» and «غامض» are both stored as
 * LOW_QUALITY with that word as the explanation.
 */
export const OWNER_TASTE_REASONS = ['ممل', 'غامض'] as const;
export type OwnerTasteReason = (typeof OWNER_TASTE_REASONS)[number];

export const MAX_OWNER_REJECTIONS_PER_FAMILY = 8;
const MAX_LINE_CHARS = 160;

export interface OwnerRejection {
  familyKey: string;
  question: string;
  reason: OwnerTasteReason;
}

export const isOwnerTasteReason = (
  value: unknown,
): value is OwnerTasteReason =>
  OWNER_TASTE_REASONS.some((reason) => reason === value);

/**
 * The prompt section, for the families this batch writes and no other.
 * Expects newest first; keeps the newest eight of each family.
 */
export function formatOwnerRejections(
  rejections: readonly OwnerRejection[] | undefined,
  familyKeys: ReadonlySet<string>,
): string | undefined {
  const byFamily = new Map<string, string[]>();
  for (const { familyKey, question, reason } of rejections ?? []) {
    const text = question.replace(/\s+/g, ' ').trim();
    if (!text || !familyKeys.has(familyKey)) continue;
    const lines = byFamily.get(familyKey) ?? [];
    if (lines.length >= MAX_OWNER_REJECTIONS_PER_FAMILY) continue;
    const short =
      text.length > MAX_LINE_CHARS ? `${text.slice(0, MAX_LINE_CHARS)}…` : text;
    byFamily.set(familyKey, [...lines, `  - ${short} — ${reason}`]);
  }
  if (byFamily.size === 0) return undefined;
  return [
    '## رفضها صاحب اللعبة — لا تكتب مثلها',
    ...[...byFamily].flatMap(([familyKey, lines]) => [
      `family ${familyKey}:`,
      ...lines,
    ]),
  ].join('\n');
}
