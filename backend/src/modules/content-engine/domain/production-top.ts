/** What the pick rule reads of a line of the production list (`InventoryRow`). */
export interface AskableRow {
  paused: boolean;
  awaitingReview: number;
  latestJob: { phase: string } | null;
}

/**
 * Questions worth asking for now: the gap minus what already waits for a
 * decision, so the same gap is not paid for twice; none while the challenge
 * is paused here or its questions are being made. «ولّد الأهم» and the hourly
 * round both ask by it, each with its own gap.
 */
export function askable(row: AskableRow, gap: number): number {
  if (row.paused || row.latestJob?.phase === 'running') return 0;
  return Math.max(0, gap - row.awaitingReview);
}
