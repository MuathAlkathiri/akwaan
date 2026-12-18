import type { MatchChallengeLaunchRequirements } from '../../match/application/challenge-launcher.registry';
import { MATCH_SCOPES_PER_OCCURRENCE } from '../../match/domain/match.constants';

/** Matches the stock should serve per account per World (owner, 2026-12-16). */
export const DEFAULT_TARGET_MATCHES = 5;
export const MAX_TARGET_MATCHES = 50;

/**
 * Items one play of a challenge uses, as its launcher states them: the count it
 * prefers when it plays a range (القنبلة: 15, not its floor of 10). An
 * on-demand mechanic binds no deck, so its minimum usable pool speaks for it,
 * or its typical count when it has no minimum. Null when the launcher states
 * none of the three.
 */
export function itemsPerChallenge(
  requirements: Pick<
    MatchChallengeLaunchRequirements,
    | 'contentItemCount'
    | 'preferredContentItemCount'
    | 'minimumUsableContentItems'
    | 'typicalContentItemCount'
  >,
): number | null {
  return (
    Math.max(
      requirements.preferredContentItemCount ?? requirements.contentItemCount,
      requirements.minimumUsableContentItems ?? 0,
    ) ||
    requirements.typicalContentItemCount ||
    null
  );
}

/**
 * Items one cell (World × Scope × challenge) needs to serve `matches` Matches.
 *
 * A Match draws each challenge from the four Scopes picked for its World, so
 * one Scope carries about a quarter of a draw. Items never repeat for an
 * account, so five Matches take five quarters.
 */
export const cellNeed = (matches: number, perChallenge: number): number =>
  Math.ceil((matches * perChallenge) / MATCH_SCOPES_PER_OCCURRENCE);

/** Matches `ready` items still serve, by the same quarter; never over target. */
export const matchesLeft = (
  ready: number,
  perChallenge: number,
  target: number,
): number =>
  Math.min(
    target,
    Math.floor((ready * MATCH_SCOPES_PER_OCCURRENCE) / perChallenge),
  );
