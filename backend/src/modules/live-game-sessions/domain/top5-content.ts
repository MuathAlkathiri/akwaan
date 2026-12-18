import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  TOP5_ENTRY_COUNT,
  TOP5_RANKS,
  TOP5_VARIANT,
} from '../../world-content/domain/world-content.constants';

/**
 * What a reviewer must be able to see whole on a «أفضل 5» batch card before
 * approving it in one tap: the title, where the ranking comes from, and ten
 * distinct entries, five ranked 1..5 once each and five traps. Empty when the
 * card is whole.
 *
 * The full contract (instructions, source URL, as-of date, ids) is the
 * compatibility policy's `validateTop5Payload`, which gates publication; this
 * is only the shape a reviewer would otherwise have to open the card to see.
 */
export function top5PayloadProblems(raw: unknown): string[] {
  const payload = (raw ?? {}) as {
    variant?: unknown;
    title?: unknown;
    rankingBasis?: unknown;
    sourceLabel?: unknown;
    entries?: unknown;
  };
  const text = (value: unknown) =>
    typeof value === 'string' ? value.trim() : '';
  const problems: string[] = [];
  if (payload.variant !== TOP5_VARIANT) problems.push('variant');
  if (!text(payload.title)) problems.push('title');
  if (!text(payload.rankingBasis)) problems.push('rankingBasis');
  if (!text(payload.sourceLabel)) problems.push('sourceLabel');
  const entries = Array.isArray(payload.entries)
    ? (payload.entries as Array<{ label?: unknown; rank?: unknown }>)
    : [];
  if (entries.length !== TOP5_ENTRY_COUNT) problems.push('entries');
  const labels = entries.map((entry) => normalizeAnswer(text(entry?.label)));
  if (labels.some((label) => !label) || new Set(labels).size !== labels.length)
    problems.push('labels');
  const ranks = entries
    .map((entry) => entry?.rank)
    .filter((rank) => rank !== null && rank !== undefined)
    .map(Number)
    .sort((a, b) => a - b);
  if (ranks.join(',') !== TOP5_RANKS.join(',')) problems.push('ranks');
  return problems;
}

const FIGURE_IN_LABEL = /^(.*?\S)\s*[(（]\s*([0-9٠-٩][^)）]*?)\s*[)）]\s*$/;

/**
 * A card's name and its figure, kept apart.
 *
 * The figure («474 هدفًا») is part of the answer: it may be shown only when the
 * card is revealed. Older items carry it inside the label —
 * «ليونيل ميسي (474 هدفًا)» — so a label ending in a parenthesised figure is
 * split here, at the door, and the game never shows it during play. An item
 * that already has `valueLabel` keeps it, and its label is left as written.
 */
export function splitTop5Figure(entry: {
  label: string;
  valueLabel?: string;
}): { label: string; valueLabel?: string } {
  const own = entry.valueLabel?.trim();
  if (own) return { label: entry.label, valueLabel: own };
  const match = FIGURE_IN_LABEL.exec(entry.label);
  if (!match) return { label: entry.label };
  return {
    label: match[1],
    valueLabel: match[2].replace(/[٠-٩]/g, (d) =>
      String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)),
    ),
  };
}
