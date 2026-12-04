import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

export type MultipleChoiceOption = { id: string; label: { ar: string } };

export type MultipleChoiceReadResult =
  | { ok: true; options: MultipleChoiceOption[]; correctOptionId: string }
  | { ok: false; reason: 'count' | 'ids' | 'labels' | 'correct' };

/** Moving XO's long-standing floor; a mechanic that needs more asks for an exact count. */
const MIN_OPTIONS = 2;

/**
 * The one reader of an authored multiple-choice payload, shared by every
 * mechanic that taps one of several options. It judges shape only: how many
 * options, whether each has a usable id and label, whether two labels are the
 * same word to a player, and whether the correct id is one of them.
 *
 * Labels are compared through the same Arabic normaliser the answer matcher
 * uses, so «ليون» and «ليـون » (tatweel, trailing space) are one label. A label
 * may be Latin text inside `label.ar`; the normaliser lower-cases it, so
 * «BMW» and «bmw» are one label too.
 */
export function readMultipleChoicePayload(
  payload: unknown,
  opts: { exactCount?: number } = {},
): MultipleChoiceReadResult {
  const record = asRecord(payload);
  const raw = record.options;
  if (!Array.isArray(raw)) return { ok: false, reason: 'count' };
  const countOk =
    opts.exactCount === undefined
      ? raw.length >= MIN_OPTIONS
      : raw.length === opts.exactCount;
  if (!countOk) return { ok: false, reason: 'count' };

  const rows = raw.map(asRecord);
  const ids = rows.map((row) =>
    typeof row.id === 'string' ? row.id.trim() : '',
  );
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
    return { ok: false, reason: 'ids' };
  }

  const labels = rows.map((row) => asRecord(row.label).ar);
  if (
    !labels.every(
      (label): label is string => typeof label === 'string' && !!label.trim(),
    )
  ) {
    return { ok: false, reason: 'labels' };
  }
  const keys = labels.map(labelKey);
  if (new Set(keys).size !== keys.length) {
    return { ok: false, reason: 'labels' };
  }

  const correctOptionId = record.correctOptionId;
  if (typeof correctOptionId !== 'string' || !ids.includes(correctOptionId)) {
    return { ok: false, reason: 'correct' };
  }

  return {
    ok: true,
    // The original option objects, so a caller keeps any field it already ships.
    options: raw as MultipleChoiceOption[],
    correctOptionId,
  };
}

/**
 * The normaliser strips punctuation and symbols, so «+» and «-» would both
 * become an empty string and read as the same label. Fall back to the trimmed
 * text for those, so only genuinely identical labels collide.
 */
function labelKey(label: string): string {
  return normalizeAnswer(label) || label.trim().toLowerCase();
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && 'toObject' in value) {
    const toObject = (value as { toObject?: unknown }).toObject;
    if (typeof toObject === 'function') {
      return (toObject as () => Record<string, unknown>).call(value);
    }
  }
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
