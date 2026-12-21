import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { Match, MatchReplayPosition } from '../domain/match';
import { MatchDomainError } from '../domain/match.errors';
import { MatchChallengeLaunchRequirements } from './challenge-launcher.registry';

/**
 * What a position of a replay Match may play (owner, 2026-12-21).
 *
 * A replay never shows a question the finished Match did not. A fixed-deck
 * mechanic gets back only the part of its deck that was shown, in deck order:
 * a Bomb that boomed on its 6th picture replays those 6 and stops there
 * («يوقف عند اللي ظهر»). An on-demand one (المرحلة, XO, قصّ الأثر) gets back
 * what it showed, in order, and draws from nothing else. A position the source never played, played under another mechanic,
 * or played before per-turn questions were recorded, has nothing to replay:
 * it is «غير متاح», never refilled.
 */
export function replayRecordOrUndefined(
  match: Match,
  position: {
    occurrenceIndex: number;
    slotKey: WorldChallengeSlotKey;
    challengeTypeId: string;
  },
  requirements: MatchChallengeLaunchRequirements,
): MatchReplayPosition | undefined {
  const record = match.replayRecordFor(position);
  if (!record) return undefined;
  if (requirements.contentItemCount > 0) {
    // A mechanic that needs an exact deck cannot start on part of one; Bomb
    // declares how few it can play (`replayMinimumItems`).
    return replayShownDeck(record).length >=
      (requirements.replayMinimumItems ?? requirements.contentItemCount)
      ? record
      : undefined;
  }
  return record.presentedContentItemIds.length >=
    (requirements.replayMinimumItems ?? 1)
    ? record
    : undefined;
}

/** The launch deck items that were actually shown, in deck order. */
export function replayShownDeck(record: MatchReplayPosition): string[] {
  const shown = new Set(record.presentedContentItemIds);
  return record.contentItemIds.filter((id) => shown.has(id));
}

/** The launch binding of a replayed position, or a refusal. Never a draw. */
export function replayLaunchContent(
  match: Match,
  position: {
    occurrenceIndex: number;
    slotKey: WorldChallengeSlotKey;
    challengeTypeId: string;
  },
  requirements: MatchChallengeLaunchRequirements,
): string[] {
  const record = replayRecordOrUndefined(match, position, requirements);
  if (!record) {
    throw new MatchDomainError(
      'MATCH_REPLAY_POSITION_UNAVAILABLE',
      'This position has nothing recorded from the original match, so it cannot be replayed',
    );
  }
  // An on-demand mechanic binds no deck; its questions come turn by turn
  // from the recorded sequence, through its own question source.
  return requirements.contentItemCount > 0 ? replayShownDeck(record) : [];
}

/**
 * The recorded per-turn sequence of the position this replay is playing, or
 * undefined when the Match is not a replay. An empty array means nothing is
 * left to serve: the question source reports exhaustion, never a draw.
 */
export function replayedTurnSequence(match: Match): string[] | undefined {
  if (!match.isReplay) return undefined;
  const challenge = match.currentChallenge;
  if (!challenge) return [];
  const position = match
    .unifiedBoard()
    .find(
      (candidate) =>
        candidate.occurrenceIndex === challenge.occurrenceIndex &&
        candidate.slotKey === challenge.slotKey,
    );
  if (!position) return [];
  return (
    match.replayRecordFor({
      occurrenceIndex: challenge.occurrenceIndex,
      slotKey: challenge.slotKey,
      challengeTypeId: position.challengeTypeId,
    })?.presentedContentItemIds ?? []
  );
}
