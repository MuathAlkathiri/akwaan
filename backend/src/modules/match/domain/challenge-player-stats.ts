/**
 * Who did what in one finished challenge, in the one shape every mechanic
 * writes into its result's `details`.
 *
 * Two fields, both keyed by participant id and both optional, because a result
 * stored before they existed has neither and must still read cleanly:
 *
 * - `details.playerStats` — correct answers per player, for the Match MVP. The
 *   instant of the player's last correct answer rides along so a tie on the
 *   count can go to whoever reached it first.
 * - `details.titleStat` — the single number behind this mechanic's end-of-Match
 *   title (bomb answers while holding, fewest clues at a grab, …). Which way
 *   it ranks and how two challenges of one mechanic combine is the titles
 *   module's business (`match-titles.ts`), not the launcher's.
 *
 * Pure helpers only: a launcher hands over what its runtime recorded and gets
 * the two maps back, so every mechanic counts the same way.
 */
export interface ChallengePlayerStat {
  correct: number;
  /** When this player's last correct answer in the challenge landed. */
  lastCorrectAt?: string;
}

export type ChallengePlayerStats = Record<string, ChallengePlayerStat>;
export type ChallengeTitleStat = Record<string, number>;

export interface PlayerAnswerEntry {
  participantId?: string | null;
  correct: boolean;
  at?: string | null;
}

export interface PlayerValueEntry {
  participantId?: string | null;
  value: number;
}

const idOf = (value: string | null | undefined): string | undefined =>
  typeof value === 'string' && value ? value : undefined;

/**
 * Correct answers per player. An answer with no participant (a timeout, a
 * host skip, a record from before participants were kept) counts for nobody.
 * A player who only answered wrong still appears, at zero, so a recap can tell
 * "played and missed" from "never played".
 */
export function tallyPlayerStats(
  entries: Iterable<PlayerAnswerEntry>,
): ChallengePlayerStats {
  const stats: ChallengePlayerStats = {};
  for (const entry of entries) {
    const participantId = idOf(entry.participantId);
    if (!participantId) continue;
    const stat = (stats[participantId] ??= { correct: 0 });
    if (!entry.correct) continue;
    stat.correct += 1;
    const at = idOf(entry.at);
    if (at && (!stat.lastCorrectAt || at > stat.lastCorrectAt)) {
      stat.lastCorrectAt = at;
    }
  }
  return stats;
}

/** Sum of a value per player (answers while holding, steps moved, …). */
export function sumByParticipant(
  entries: Iterable<PlayerValueEntry>,
): ChallengeTitleStat {
  const out: ChallengeTitleStat = {};
  for (const entry of entries) {
    const participantId = idOf(entry.participantId);
    if (!participantId || !Number.isFinite(entry.value)) continue;
    out[participantId] = (out[participantId] ?? 0) + entry.value;
  }
  return out;
}

/** Each player's smallest value (fewest clues, fewest seconds, …). */
export function minByParticipant(
  entries: Iterable<PlayerValueEntry>,
): ChallengeTitleStat {
  const out: ChallengeTitleStat = {};
  for (const entry of entries) {
    const participantId = idOf(entry.participantId);
    if (!participantId || !Number.isFinite(entry.value)) continue;
    out[participantId] = Math.min(
      out[participantId] ?? Number.POSITIVE_INFINITY,
      entry.value,
    );
  }
  return out;
}

/** Each player's largest value (longest streak, …). */
export function maxByParticipant(
  entries: Iterable<PlayerValueEntry>,
): ChallengeTitleStat {
  const out: ChallengeTitleStat = {};
  for (const entry of entries) {
    const participantId = idOf(entry.participantId);
    if (!participantId || !Number.isFinite(entry.value)) continue;
    out[participantId] = Math.max(
      out[participantId] ?? Number.NEGATIVE_INFINITY,
      entry.value,
    );
  }
  return out;
}
